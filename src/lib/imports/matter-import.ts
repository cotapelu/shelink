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
 * v0.42 Import hàng loạt vụ án (mục F-6) —— logic thuần (không DB / không phụ thuộc exceljs, dễ viết test).
 * Định nghĩa cột, map text→enum, sinh tiêu đề, suy luận thủ tục đầu, kiểm tra cấu trúc một dòng đều ở đây;
 * Tra DB email luật sư / nguyên nhân (cause) đặt ở server/imports/actions.ts.
 * LƯU Ý: các khoá map tiếng Trung (结案/企业/公司/单位/元) giữ nguyên để nhận dữ liệu Excel cũ.
 */
import type { MatterCategory, MatterStatus, ClientType, PartyType, ProcedureType } from "@prisma/client";

import { matterCategoryLabel, matterStatusLabel } from "@/lib/enums";

/** Định nghĩa cột import (key = field nội bộ, header = tiêu đề cột Excel) */
export interface ImportColumn {
  key: string;
  header: string;
  required: boolean;
  hint?: string;
}

export const IMPORT_COLUMNS: ImportColumn[] = [
  { key: "clientName", header: "Tên khách hàng", required: true },
  { key: "clientIdNumber", header: "Số căn cước khách hàng", required: true, hint: "CMND / Mã số thuế" },
  { key: "clientType", header: "Loại khách hàng", required: false, hint: "Cá nhân / Công ty, mặc định cá nhân" },
  { key: "opposingName", header: "Tên đối phương", required: true },
  { key: "opposingIdNumber", header: "Số căn cước đối phương", required: true },
  { key: "opposingType", header: "Loại đối phương", required: false, hint: "Cá nhân / Công ty, mặc định cá nhân" },
  { key: "category", header: "Loại vụ án", required: true, hint: Object.values(matterCategoryLabel).join(" / ") },
  { key: "status", header: "Trạng thái vụ án", required: true, hint: "Đang xử lý / Đã kết thúc / Đã lưu trữ" },
  { key: "ownerEmail", header: "Email luật sư phụ trách", required: false, hint: "Tìm theo email; để trống thì gán cho người import" },
  { key: "intakeDate", header: "Ngày nhận vụ án", required: false, hint: "YYYY-MM-DD" },
  { key: "cause", header: "Vụ án", required: false, hint: "Tìm trong database; nếu không có dùng text free" },
  { key: "claimAmount", header: "Giá trị yêu cầu", required: false, hint: "Số, đơn vị VNĐ" },
  { key: "clientPhone", header: "Số điện thoại", required: false },
  { key: "jurisdiction", header: "Có thẩm quyền", required: false }
];

export type RawRow = Record<string, string>;

export interface NormalizedRow {
  clientName: string;
  clientIdNumber: string;
  clientType: ClientType;
  clientPhone: string | null;
  opposingName: string;
  opposingIdNumber: string;
  opposingPartyType: PartyType;
  clientPartyType: PartyType;
  category: MatterCategory;
  status: MatterStatus;
  ownerEmail: string | null;
  intakeDate: Date | null;
  causeText: string | null;
  claimAmount: number | null;
  jurisdiction: string | null;
}

/** Tra ngược text → loại vụ án (theo matterCategoryLabel) */
export function parseCategoryLabel(text: string): MatterCategory | null {
  const t = text.trim();
  for (const [key, label] of Object.entries(matterCategoryLabel)) {
    if (label === t) return key as MatterCategory;
  }
  return null;
}

/** Tra ngược text → trạng thái vụ án (tương thích dữ liệu cũ: 结案/已结案 = "Đã kết thúc") */
export function parseStatusLabel(text: string): MatterStatus | null {
  const t = text.trim();
  if (t === "结案" || t === "已结案" || t === "Kết thúc") return "CLOSED";
  for (const [key, label] of Object.entries(matterStatusLabel)) {
    if (label === t) return key as MatterStatus;
  }
  return null;
}

/** Cá nhân / Công ty → ClientType (mặc định cá nhân) */
export function parseClientType(text: string | undefined): ClientType {
  const t = (text ?? "").trim();
  if (t === "Công ty" || t === "企业" || t === "公司" || t === "单位") return "COMPANY";
  return "INDIVIDUAL";
}

/** Cá nhân / Công ty → PartyType (mặc định cá nhân) */
export function parsePartyType(text: string | undefined): PartyType {
  const t = (text ?? "").trim();
  if (t === "Công ty" || t === "企业" || t === "公司" || t === "单位") return "COMPANY";
  return "NATURAL_PERSON";
}

/** Phân tích ngày nhận vụ án: nhận YYYY-MM-DD / YYYY/MM/DD (bên gọi đã định dạng ngày Excel thành chuỗi) */
export function parseImportDate(text: string | undefined): Date | null {
  const t = (text ?? "").trim();
  if (!t) return null;
  const m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (!m) return null;
  const [, y, mo, d] = m;
  const date = new Date(Number(y), Number(mo) - 1, Number(d));
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

/** Phân tích giá trị: bỏ dấu phẩy/￥/元 rồi đổi thành số (giữ ký tự cũ để nhận dữ liệu Excel cũ) */
export function parseAmount(text: string | undefined): number | null {
  const t = (text ?? "").trim().replace(/[,¥￥\s元]/g, "");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Tiêu đề vụ án: `Khách hàng và Bên đối phương Nguyên nhân` (không lặp khoảng trắng) */
export function buildMatterTitle(clientName: string, opposingName: string, cause: string | null): string {
  const base = `${clientName.trim()} và ${opposingName.trim()}`;
  const c = (cause ?? "").trim();
  return c ? `${base} ${c}` : base;
}

/** Thủ tục đầu tiên: suy luận nhất quán với chuyển đổi tiếp nhận (convertIntakeToMatter) */
export function firstProcedureTypeFor(category: MatterCategory): ProcedureType {
  return category === "CIVIL_COMMERCIAL" ||
    category === "CRIMINAL" ||
    category === "ADMINISTRATIVE"
    ? ("FIRST_INSTANCE" as ProcedureType)
    : ("NON_LITIGATION_PHASE" as ProcedureType);
}

export interface RowValidation {
  errors: string[];
  normalized: NormalizedRow | null;
}

/** Kiểm tra trường bắt buộc; trả về giá trị (có thể rỗng) và ghi lỗi nếu thiếu. */
function requiredField(raw: RawRow, key: string, missingMsg: string, errors: string[]): string {
  const value = (raw[key] ?? "").trim();
  if (!value) errors.push(missingMsg);
  return value;
}

/** Parse trường enum bắt buộc: báo lỗi thiếu hoặc không nhận diện được. */
function requiredEnum<T>(
  raw: RawRow,
  key: string,
  parse: (text: string) => T | null,
  missingMsg: string,
  invalidMsg: (text: string) => string,
  errors: string[]
): T | null {
  const text = (raw[key] ?? "").trim();
  if (!text) {
    errors.push(missingMsg);
    return null;
  }
  const value = parse(text);
  if (!value) errors.push(invalidMsg(text));
  return value;
}

/** Parse trường số tiền không bắt buộc. */
function optionalAmount(raw: RawRow, key: string, errors: string[]): number | null {
  const text = (raw[key] ?? "").trim();
  if (!text) return null;
  const amount = parseAmount(text);
  if (amount === null) errors.push(`Giá trị yêu cầu「${text}」không phải số hợp lệ`);
  return amount;
}

/** Parse trường ngày không bắt buộc. */
function optionalDate(raw: RawRow, key: string, errors: string[]): Date | null {
  const text = (raw[key] ?? "").trim();
  if (!text) return null;
  const date = parseImportDate(text);
  if (!date) errors.push(`Ngày nhận vụ án「${text}」định dạng phải là YYYY-MM-DD`);
  return date;
}

/** Kiểm tra cấu trúc một dòng + chuẩn hoá enum/số/ngày (không gồm tra DB) */
/** 4 trường định danh bắt buộc (khách hàng / đối phương). */
function parseIdentityFields(raw: RawRow, errors: string[]) {
  return {
    clientName: requiredField(raw, "clientName", "Thiếu tên khách hàng", errors),
    clientIdNumber: requiredField(raw, "clientIdNumber", "Thiếu số căn cước khách hàng", errors),
    opposingName: requiredField(raw, "opposingName", "Thiếu tên đối phương", errors),
    opposingIdNumber: requiredField(raw, "opposingIdNumber", "Thiếu số căn cước đối phương", errors)
  };
}

/** 2 trường enum bắt buộc: loại vụ án + trạng thái. */
function parseCategoryAndStatus(raw: RawRow, errors: string[]) {
  const category = requiredEnum(
    raw, "category", parseCategoryLabel,
    "Thiếu loại vụ án",
    (t) => `Loại vụ án「${t}」không nhận diện được`,
    errors
  );
  const status = requiredEnum(
    raw, "status", parseStatusLabel,
    "Thiếu trạng thái vụ án",
    (t) => `Trạng thái vụ án「${t}」không nhận diện được (Đang xử lý/Đã kết thúc/Đã lưu trữ)`,
    errors
  );
  return { category, status };
}

/** Kiểm tra cấu trúc một dòng + chuẩn hoá enum/số/ngày (không gồm tra DB) */
export function validateRow(raw: RawRow): RowValidation {
  const errors: string[] = [];

  const identity = parseIdentityFields(raw, errors);
  const { category, status } = parseCategoryAndStatus(raw, errors);
  const intakeDate = optionalDate(raw, "intakeDate", errors);
  const claimAmount = optionalAmount(raw, "claimAmount", errors);

  if (errors.length > 0 || !category || !status) {
    return { errors, normalized: null };
  }

  return {
    errors,
    normalized: buildNormalizedRow(raw, {
      ...identity,
      category,
      status,
      intakeDate,
      claimAmount
    })
  };
}

/** Gom các trường đã parse thành NormalizedRow (tách khỏi validateRow để giữ hàm ngắn). */
function buildNormalizedRow(
  raw: RawRow,
  base: {
    clientName: string;
    clientIdNumber: string;
    opposingName: string;
    opposingIdNumber: string;
    category: MatterCategory;
    status: MatterStatus;
    intakeDate: Date | null;
    claimAmount: number | null;
  }
): NormalizedRow {
  const get = (k: string) => (raw[k] ?? "").trim();
  return {
    ...base,
    clientType: parseClientType(get("clientType")),
    clientPhone: get("clientPhone") || null,
    opposingPartyType: parsePartyType(get("opposingType")),
    clientPartyType: parsePartyType(get("clientType")),
    ownerEmail: get("ownerEmail") || null,
    causeText: get("cause") || null,
    jurisdiction: get("jurisdiction") || null
  };
}
