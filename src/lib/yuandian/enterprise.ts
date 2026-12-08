/*
 * Copyright 2026 叶森 (Sen Ye) - Original work
 * Copyright 2026 COTAPELU - Modifications and additions
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * This file is part of a derivative work based on the original MIT-licensed project.
 * Original author: 叶森 (Sen Ye) - Copyright 2026
 */
/**
 * YuanDian Open Platform - Enterprise Information API (chỉ server-side)
 *
 * Endpoint: GET {baseUrl}/{routeKey}?param=value, header X-API-Key.
 * Dùng chung encryption key từ settings.ts.
 */
import { getYuandianSettings, type ResolvedYuandianSettings } from "./settings";
import { YuandianNotConfiguredError, YuandianApiError } from "./client";

// YuanDian enterprise search candidate
export type EnterpriseCandidate = {
  id: string;
  企业名称: string;
  统一社会信用代码: string;
};

// Mapped enterprise info (English keys)
export type MappedEnterpriseInfo = {
  id: string;
  name: string;
  creditCode: string;
  legalRep: string;
  registeredCapital: string;
  address: string;
  status: string;
  businessScope: string;
  establishedDate: string;
};

// Raw enterprise base info from YuanDian (Chinese keys)
type RawEnterpriseBaseInfo = Record<string, unknown> & {
  id?: string;
};

function getStr(obj: Record<string, unknown>, key: string): string {
  const v = obj[key];
  return typeof v === "string" ? v : "";
}

/**
 * Enterprise name search candidate (rh_enterpriseSearch, 1 POINT per call)
 */
export async function searchEnterpriseCandidates(
  name: string,
  topK = 10,
  resolved?: ResolvedYuandianSettings
): Promise<EnterpriseCandidate[]> {
  const s = resolved ?? (await getYuandianSettings());
  if (!s.configured) throw new YuandianNotConfiguredError();

  const q = name.trim();
  if (!q) return [];

  const url = `${s.baseUrl.replace(/\/$/, "")}/rh_enterpriseSearch?name=${encodeURIComponent(q)}&top_k=${Math.min(topK, 50)}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);

  let json: {
    status?: string;
    code?: number;
    message?: string;
    data?: EnterpriseCandidate[] | null;
  };
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "X-API-Key": s.apiKey,
        Accept: "application/json"
      },
      signal: ctrl.signal
    });
    if (!res.ok) throw new YuandianApiError(`HTTP ${res.status}`, res.status);
    json = await res.json();
  } finally {
    clearTimeout(timer);
  }

  if (json.status !== "success") {
    throw new YuandianApiError(json.message ?? "元典企业搜索失败", json.code ?? 500);
  }
  return json.data ?? [];
}

/**
 * Enterprise base info detail (rh_enterpriseBaseInfo, 10 POINT per call)
 */
export async function getEnterpriseBaseInfo(
  id: string,
  resolved?: ResolvedYuandianSettings
): Promise<MappedEnterpriseInfo | null> {
  const s = resolved ?? (await getYuandianSettings());
  if (!s.configured) throw new YuandianNotConfiguredError();

  const url = `${s.baseUrl.replace(/\/$/, "")}/rh_enterpriseBaseInfo?id=${encodeURIComponent(id)}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30_000);

  let json: {
    status?: string;
    code?: number;
    message?: string;
    data?: RawEnterpriseBaseInfo | null;
  };
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "X-API-Key": s.apiKey,
        Accept: "application/json"
      },
      signal: ctrl.signal
    });
    if (!res.ok) throw new YuandianApiError(`HTTP ${res.status}`, res.status);
    json = await res.json();
  } finally {
    clearTimeout(timer);
  }

  if (json.status !== "success") {
    throw new YuandianApiError(json.message ?? "元典企业详情查询失败", json.code ?? 500);
  }
  if (!json.data) return null;

  const d = json.data as Record<string, unknown>;
  return {
    id: String(d.id ?? id),
    name: getStr(d, "企业名称"),
    creditCode: getStr(d, "统一社会信用代码"),
    legalRep: getStr(d, "法定代表人"),
    registeredCapital: getStr(d, "注册资本"),
    address: getStr(d, "注册地址"),
    status: getStr(d, "经营状态"),
    businessScope: getStr(d, "经营范围"),
    establishedDate: getStr(d, "成立日期")
  };
}

// ============================================================
// v0.26: Enterprise aggregation summary (rh_enterpriseAggregationSummary, 10 POINT per call)
// ============================================================

/** 聚合接口返回各模块统计的通用结构。律师视角主要看「总数」。 */
export type EnterpriseStat = {
  /** 模块名（"失信被执行人统计" 等，去掉"统计"后缀） */
  category: string;
  /** 该模块总记录数 */
  total: number;
  /** 起诉方计数（仅涉诉相关模块） */
  asPlaintiff?: number;
  /** 应诉方计数（仅涉诉相关模块） */
  asDefendant?: number;
  /** Top 维度摘要（如年份/法院/类型分布），最多 5 项 */
  top?: { key: string; count: number }[];
};

export type EnterpriseRiskLevel = "HIGH" | "MEDIUM" | "LOW" | "NONE";

export type EnterpriseSummary = {
  id: string;
  name: string;
  /** 核心风险（律师重点关注） */
  coreRisks: EnterpriseStat[];
  /** 涉诉概况 */
  litigation: EnterpriseStat[];
  /** 辅助信息（变更/担保/股权出质/IP 等） */
  auxiliary: EnterpriseStat[];
  /** 整体风险等级 — 用于 UI 顶部红绿灯 */
  level: EnterpriseRiskLevel;
};

// Lawyer core concerns: 5 risk categories - highlight when hit
const CORE_RISK_KEYS = [
  "失信被执行人统计",
  "被执行人统计",
  "股权冻结统计",
  "严重违法统计",
  "经营异常统计"
] as const;

// Litigation-related
const LITIGATION_KEYS = [
  "法院公告统计",
  "开庭公告统计",
  "行政处罚统计",
  "欠税公告统计"
] as const;

// Auxiliary dimensions
const AUXILIARY_KEYS = [
  "变更记录统计",
  "对外担保统计",
  "股权出质统计",
  "对外投资统计",
  "商标统计",
  "专利统计",
  "软件著作权统计",
  "作品著作权统计",
  "网站备案统计"
] as const;

// Top dimension key per category (aggregation API field names vary)
const TOP_FIELD_BY_CATEGORY: Record<string, string> = {
  失信被执行人统计: "执行法院",
  被执行人统计: "执行法院",
  股权冻结统计: "执行法院",
  严重违法统计: "类别",
  经营异常统计: "列入经营异常名录原因",
  法院公告统计: "法院",
  开庭公告统计: "审理法院",
  行政处罚统计: "决定机关",
  欠税公告统计: "欠税税种",
  变更记录统计: "变更项目",
  对外担保统计: "主债权种类",
  股权出质统计: "状态",
  对外投资统计: "投资经营状态",
  商标统计: "类别",
  专利统计: "申请公布年份",
  软件著作权统计: "批准年份",
  作品著作权统计: "类别",
  网站备案统计: "单位性质"
};

function pickStat(
  raw: Record<string, unknown>,
  rawKey: string
): EnterpriseStat | null {
  const node = raw[rawKey];
  if (!node || typeof node !== "object") return null;
  const obj = node as Record<string, unknown>;
  // Total count
  const total = typeof obj["总数"] === "number" ? (obj["总数"] as number) : 0;
  // Plaintiff/Defendant counts (only for litigation modules)
  const asPlaintiff =
    typeof obj["起诉方"] === "number" ? (obj["起诉方"] as number) : undefined;
  const asDefendant =
    typeof obj["应诉方"] === "number" ? (obj["应诉方"] as number) : undefined;
  const topField = TOP_FIELD_BY_CATEGORY[rawKey];
  let top: { key: string; count: number }[] | undefined;
  if (topField) {
    const arr = obj[topField];
    if (Array.isArray(arr)) {
      top = arr
        .slice(0, 5)
        .filter(
          (x): x is { key: string; count: number } =>
            !!x &&
            typeof x === "object" &&
            typeof (x as { key?: unknown }).key === "string" &&
            typeof (x as { count?: unknown }).count === "number"
        )
        .map((x) => ({ key: x.key, count: x.count }));
    }
  }
  // Remove "统计" suffix from category name
  return {
    category: rawKey.replace(/统计$/, ""),
    total,
    asPlaintiff,
    asDefendant,
    top
  };
}

const RISK_RULES: Array<{ level: EnterpriseRiskLevel; keys: string[] }> = [
  // HIGH: Judgment debtor (strongest signal of refusal to comply)
  { level: "HIGH", keys: ["失信被执行人"] },
  // MEDIUM: Executed person / equity freeze / serious violation
  { level: "MEDIUM", keys: ["被执行人", "股权冻结", "严重违法"] },
  // LOW: Only business abnormality (often non-credit issues like annual filing/address)
  { level: "LOW", keys: ["经营异常"] }
];

function computeRiskLevel(coreRisks: EnterpriseStat[]): EnterpriseRiskLevel {
  const m = new Map(coreRisks.map((s) => [s.category, s.total]));
  for (const rule of RISK_RULES) {
    if (rule.keys.some((k) => (m.get(k) ?? 0) > 0)) return rule.level;
  }
  return "NONE";
}

/**
 * Enterprise aggregation summary (rh_enterpriseAggregationSummary, 10 POINT per call)
 *
 * Accepts enterprise ID or unified social credit code (at least one required).
 */
export async function getEnterpriseSummary(
  identifier: { id?: string; socialCode?: string },
  resolved?: ResolvedYuandianSettings
): Promise<EnterpriseSummary | null> {
  if (!identifier.id && !identifier.socialCode) {
    throw new Error("企业 ID 与统一社会信用代码至少传一个");
  }
  const s = resolved ?? (await getYuandianSettings());
  if (!s.configured) throw new YuandianNotConfiguredError();

  const url = buildSummaryUrl(s.baseUrl, identifier);

  const json = await fetchEnterpriseSummaryJson(url, s.apiKey);

  if (json.status !== "success") {
    throw new YuandianApiError(
      json.message ?? "元典企业聚合查询失败",
      json.code ?? 500
    );
  }
  if (!json.data) return null;

  return buildSummary(json.data, identifier);
}

function buildSummaryUrl(baseUrl: string, identifier: { id?: string; socialCode?: string }): string {
  const params = new URLSearchParams();
  if (identifier.id) params.set("id", identifier.id);
  if (identifier.socialCode) params.set("tyshxydm", identifier.socialCode);
  return `${baseUrl.replace(/\/$/, "")}/rh_enterpriseAggregationSummary?${params.toString()}`;
}

function buildSummary(
  d: Record<string, unknown>,
  identifier: { id?: string; socialCode?: string }
): EnterpriseSummary {
  const pickGroup = (keys: readonly string[]) =>
    keys.map((k) => pickStat(d, k)).filter((x): x is EnterpriseStat => !!x);
  const coreRisks = pickGroup(CORE_RISK_KEYS);

  return {
    id: typeof d.id === "string" ? d.id : (identifier.id ?? ""),
    name: typeof d.name === "string" ? d.name : "",
    coreRisks,
    litigation: pickGroup(LITIGATION_KEYS),
    auxiliary: pickGroup(AUXILIARY_KEYS),
    level: computeRiskLevel(coreRisks)
  };
}

type AggregationResponse = {
  status?: string;
  code?: number;
  message?: string;
  data?: Record<string, unknown> | null;
};

async function fetchEnterpriseSummaryJson(url: string, apiKey: string): Promise<AggregationResponse> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60_000);
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { "X-API-Key": apiKey, Accept: "application/json" },
      signal: ctrl.signal
    });
    if (!res.ok) throw new YuandianApiError(`HTTP ${res.status}`, res.status);
    return (await res.json()) as AggregationResponse;
  } finally {
    clearTimeout(timer);
  }
}
