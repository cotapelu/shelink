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
 * Truy vấn DB cho ngữ cảnh mẫu tài liệu (tách từ `template-engine.ts` — CYCLE-AUTO-71).
 * Tách khỏi phần thuần để `buildContext` chỉ còn điều phối và để test được phần map.
 */

import { prisma } from "./prisma";
import type { ContextUser, MatterContextRow } from "./template-context";
import { MATTER_CONTEXT_INCLUDE } from "./template-context";

/** Chọn các field được phép ghi ngược từ overrides; rỗng → null */
export function pickPatch(
  overrides: Record<string, string>,
  prefix: string,
  fields: string[]
): Record<string, string> | null {
  const patch: Record<string, string> = {};
  for (const f of fields) {
    const value = overrides[`${prefix}.${f}`];
    if (value) patch[f] = value;
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

const FIRM_NAME_KEY = "firmName";
const FIRM_ADDRESS_KEY = "firmAddress";
const FIRM_PHONE_KEY = "firmPhone";

export async function getFirmProfile(): Promise<{ name: string; address: string; phone: string }> {
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: [FIRM_NAME_KEY, FIRM_ADDRESS_KEY, FIRM_PHONE_KEY] } }
  });
  const dict = new Map(rows.map((r) => [r.key, (r.value as { value?: string })?.value ?? ""]));
  return {
    name: dict.get(FIRM_NAME_KEY) || "LawLink 律师事务所",
    address: dict.get(FIRM_ADDRESS_KEY) || "",
    phone: dict.get(FIRM_PHONE_KEY) || ""
  };
}

/**
 * Áp dụng overrides (từ UI inline completion), keys như "client.idNumber" ghi ngược vào bảng.
 * Lưu ý: chỉ ghi lại fields thường thiếu v0.8 (client.idNumber / client.address / opposing.idNumber...).
 * Các field khác bỏ qua, tránh nhầm.
 */
export async function applyOverridesToMatter(matterId: string | undefined, overrides: Record<string, string>) {
  if (!matterId) return;
  const matter = await prisma.matter.findUnique({
    where: { id: matterId },
    select: { primaryClientId: true }
  });
  if (!matter) return;

  // client.* → bảng Client
  const clientPatch = pickPatch(overrides, "client", ["idNumber", "address", "phone"]);
  if (matter.primaryClientId && clientPatch) {
    await prisma.client.update({ where: { id: matter.primaryClientId }, data: clientPatch });
  }

  // opposing.* → OPPOSING_PARTY đầu tiên
  const opposingPatch = pickPatch(overrides, "opposing", ["idNumber", "address", "phone"]);
  if (opposingPatch) {
    const opp = await prisma.party.findFirst({
      where: { matterId, role: "OPPOSING_PARTY" },
      orderBy: { ordinal: "asc" },
      select: { id: true }
    });
    if (opp) await prisma.party.update({ where: { id: opp.id }, data: opposingPatch });
  }
}

/**
 * docxtemplater 错误结构（Errors[].properties.explanation 含具体 tag）。
 * 用类型断言读取，避免引入额外依赖。
 */

/** Người dùng phụ trách (tên/điện thoại cho ngữ cảnh) */
export async function findContextUser(userId: string): Promise<ContextUser> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, phone: true }
  });
}

/** Vụ án kèm đúng quan hệ cần cho ngữ cảnh */
export async function matterContextRow(matterId: string): Promise<MatterContextRow | null> {
  return prisma.matter.findUnique({
    where: { id: matterId },
    include: MATTER_CONTEXT_INCLUDE
  }) as Promise<MatterContextRow | null>;
}
