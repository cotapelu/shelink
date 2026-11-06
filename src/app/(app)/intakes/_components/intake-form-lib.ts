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
 * Hàm thuần cho form tạo tiếp nhận (tách khỏi intake-sheet.tsx — CYCLE-AUTO-68).
 * Mọi phép map dữ liệu / dựng payload đều nằm ở đây để test được mà không cần render.
 * Hành vi giữ nguyên từng chút so với bản gốc trong component.
 */

import type {
  MatterCategory,
  LitigationStanding,
  PartyRole,
  PartyType
} from "@prisma/client";
import type { IntakeCreateInput } from "@/server/intakes/schemas";
import type { PleadingPartyHint } from "@/server/ai/parse-pleading";

/** Loại vụ án cho phép chọn khi tạo tiếp nhận */
export const INTAKE_CATEGORIES: MatterCategory[] = [
  "CIVIL_COMMERCIAL",
  "LABOR_ARBITRATION",
  "COMMERCIAL_ARBITRATION",
  "CRIMINAL",
  "ADMINISTRATIVE",
  "NON_LITIGATION",
  "LEGAL_COUNSEL",
  "SPECIAL_PROJECT"
];

// Khi phía ta là bên bị động, có thể tải đơn khởi kiện/đơn yêu cầu để OCR nhận diện bên đối phương
export const RECEIVING_STANDINGS = new Set<LitigationStanding>([
  "DEFENDANT",
  "JOINT_DEFENDANT",
  "THIRD_PARTY",
  "COUNTERCLAIM_DEFENDANT",
  "APPELLEE",
  "RETRIAL_RESPONDENT",
  "EXECUTED_PERSON",
  "ARBITRATION_RESPONDENT",
  "ADMIN_DEFENDANT",
  "ADMIN_RECONSIDERATION_RESPONDENT",
  "CRIMINAL_DEFENDANT"
]);

/** Giá trị khởi tạo form (đánh giá `receivedAt` tại thời điểm module load, như bản gốc) */
export const INTAKE_DEFAULTS: IntakeCreateInput = {
  title: "",
  category: "CIVIL_COMMERCIAL",
  causeId: "",
  causeFreeText: "",
  description: "",
  receivedAt: new Date(),
  firstProcedureType: undefined,
  firstAgency: "",
  jurisdiction: "",
  ourStanding: undefined,
  claimAmount: undefined,
  claimDescription: "",
  barFiling: undefined,
  counterclaim: false,
  clientId: "",
  clientName: "",
  clientType: "INDIVIDUAL",
  contactName: "",
  contactPhone: "",
  feeType: undefined,
  feeAmount: undefined,
  contingencyTerms: "",
  feeSchedule: "",
  feeNote: "",
  ownerUserId: "",
  coUserIds: [],
  parties: [
    emptyPartyRow("CLIENT_PARTY", 1),
    emptyPartyRow("OPPOSING_PARTY", 1)
  ]
};

/** Dòng bên liên quan rỗng (literal dùng chung cho defaults/useEffect/nút thêm) */
export function emptyPartyRow(role: PartyRole, ordinal: number) {
  return {
    role,
    standing: undefined,
    ordinal,
    partyType: "NATURAL_PERSON" as PartyType,
    name: "",
    idNumber: "",
    enterpriseSocialCode: "",
    enterpriseName: "",
    phone: "",
    address: "",
    legalRep: "",
    contactName: "",
    notes: ""
  };
}

/**
 * Khi OCR, đoán loại chủ thể theo độ dài idNumber / việc có người đại diện:
 * 18 ký tự có chữ thường là mã số thuế → công ty
 */
export function guessPartyType(
  idNumber?: string,
  legalRep?: string
): "NATURAL_PERSON" | "ORGANIZATION" {
  return (legalRep && legalRep.trim()) ||
    (idNumber && idNumber.length === 18 && /[A-Z]/.test(idNumber))
    ? "ORGANIZATION"
    : "NATURAL_PERSON";
}

type PleadingRow = ReturnType<typeof emptyPartyRow>;

/** Trường định danh theo loại chủ thể đoán được */
function pleadingIdentityFields(hint: PleadingPartyHint, guessed: PartyType) {
  const natural = guessed === "NATURAL_PERSON";
  return {
    idNumber: natural ? hint.idNumber ?? "" : "",
    enterpriseSocialCode: natural ? "" : hint.idNumber ?? "",
    enterpriseName: natural ? "" : hint.name ?? ""
  };
}

function toPleadingRow(
  hint: PleadingPartyHint,
  role: PartyRole,
  ordinal: number
): PleadingRow {
  const guessed = guessPartyType(hint.idNumber, hint.legalRep);
  return {
    role,
    standing: undefined,
    ordinal,
    partyType: guessed,
    name: hint.name ?? "",
    ...pleadingIdentityFields(hint, guessed),
    phone: hint.phone ?? "",
    address: hint.address ?? "",
    legalRep: hint.legalRep ?? "",
    contactName: "",
    notes: ""
  };
}

/**
 * Dựng các dòng cần append sau khi OCR: bên đối phương (plaintiffs) + người thứ ba.
 * `oppositeCount`/`thirdCount` = số dòng cùng vai trò đang có trong form;
 * ordinal nối tiếp sau chúng (như bản gốc: count + 1 + added).
 */
export function buildPleadingPartyRows(
  plaintiffs: PleadingPartyHint[],
  thirdParties: PleadingPartyHint[],
  oppositeCount: number,
  thirdCount: number
): { opposing: PleadingRow[]; third: PleadingRow[] } {
  const opposing = plaintiffs.map((p, i) =>
    toPleadingRow(p, "OPPOSING_PARTY", oppositeCount + 1 + i)
  );
  const third = thirdParties.map((p, i) =>
    toPleadingRow(p, "THIRD_PARTY", thirdCount + 1 + i)
  );
  return { opposing, third };
}

/** Dòng mô tả tình huống gửi AI gợi ý nguyên nhân sau OCR */
export function pleadingSituationLines(res: {
  cause?: string;
  claimDescription?: string;
  plaintiffs: { name?: string }[];
  court?: string;
}): string[] {
  const lines: string[] = [];
  if (res.cause) lines.push(`Nguyên nhân nhận diện OCR: ${res.cause}`);
  if (res.claimDescription) lines.push(`Yêu cầu khởi kiện: ${res.claimDescription}`);
  const oppPartyNames = res.plaintiffs.map((p) => p.name).filter(Boolean).join("、");
  if (oppPartyNames) lines.push(`Các bên đối phương: ${oppPartyNames}`);
  if (res.court) lines.push(`Địa giới: ${res.court}`);
  return lines;
}

/**
 * Bên ủy quyền luôn là dòng CLIENT_PARTY. Thiếu tên → không cho gửi
 * (component hiện toast, logic kiểm tra nằm ở đây để test được).
 */
export function clientPartyMissing(
  parties: IntakeCreateInput["parties"] | undefined
): boolean {
  const client = (parties ?? []).find((p) => p.role === "CLIENT_PARTY");
  return !client || !client.name?.trim();
}

/**
 * Tách bên ủy quyền (parties) lên trường client* tầng cao;
 * phần còn lại giữ trong parties. Dùng khi submit.
 */
export function buildIntakePayload(values: IntakeCreateInput): IntakeCreateInput {
  const all = values.parties ?? [];
  const client = all.find((p) => p.role === "CLIENT_PARTY");
  if (!client) return { ...values, parties: [] };
  const isOrg = client.partyType === "ORGANIZATION";
  return {
    ...values,
    clientName: client.name.trim(),
    clientType: isOrg ? "COMPANY" : "INDIVIDUAL",
    clientIdNumber: (isOrg ? client.enterpriseSocialCode : client.idNumber) ?? "",
    clientAddress: client.address ?? "",
    clientLegalRep: client.legalRep ?? "",
    contactName: client.contactName ?? "",
    contactPhone: client.phone ?? "",
    parties: all.filter((p) => p.role !== "CLIENT_PARTY")
  };
}

/**
 * Các trường cần điền sau OCR — CHỈ điền trường đang trống (như bản gốc).
 * Dùng chung cho luồng OCR trong hook use-pleading-ocr.
 */
type FieldOp = { field: string; value: string | number };

function pleadingTextFieldOps(
  res: { cause?: string; claimDescription?: string; court?: string },
  current: { causeFreeText?: string; claimDescription?: string; firstAgency?: string }
): FieldOp[] {
  const ops: FieldOp[] = [];
  if (res.cause && !current.causeFreeText) ops.push({ field: "causeFreeText", value: res.cause });
  if (res.claimDescription && !current.claimDescription) {
    ops.push({ field: "claimDescription", value: res.claimDescription });
  }
  if (res.court && !current.firstAgency) ops.push({ field: "firstAgency", value: res.court });
  return ops;
}

function pleadingAmountOp(
  res: { claimAmount?: number },
  current: { claimAmount?: number }
): FieldOp[] {
  if (typeof res.claimAmount !== "number" || current.claimAmount) return [];
  return [{ field: "claimAmount", value: res.claimAmount }];
}

export function pleadingApplyOps(
  res: {
    cause?: string;
    claimAmount?: number;
    claimDescription?: string;
    court?: string;
  },
  current: {
    causeFreeText?: string;
    claimAmount?: number;
    claimDescription?: string;
    firstAgency?: string;
  }
): FieldOp[] {
  return [...pleadingTextFieldOps(res, current), ...pleadingAmountOp(res, current)];
}

/** Tên các bên đối ứng trong form (dùng cho context gợi ý AI) */
export function opposingPartyNames(
  parties: Array<{ role?: string; name?: string }>
): string[] {
  return (parties ?? [])
    .filter((p) => p.role === "OPPOSING_PARTY")
    .map((p) => p.name)
    .filter(Boolean) as string[];
}

/**
 * Dòng gợi ý ngữ cảnh cho dialog nhập tay nguyên nhân — thuần, test được.
 * Giữ nguyên nội dung 3 nhánh của bản gốc.
 */
export function buildCauseContextHints(input: {
  causeFreeText?: string;
  claimDescription?: string;
  oppositeNames: string[];
}): string[] {
  const lines: string[] = [];
  if (input.causeFreeText) lines.push(`Nguyên nhân nhận diện OCR: ${input.causeFreeText}`);
  if (input.claimDescription) lines.push(`Yêu cầu khởi kiện: ${input.claimDescription}`);
  if (input.oppositeNames.length) {
    lines.push(`Các bên đối phương: ${input.oppositeNames.join("、")}`);
  }
  return lines;
}

/** Thông tin cần điền sau khi lấy chi tiết doanh nghiệp (chỉ khi chưa có người liên hệ) */
export function yuandianDetailOps(
  detail: { address: string; legalRep: string } | null | undefined,
  firstPartyContactName: string | undefined
): Array<{ field: string; value: string }> {
  if (!detail) return [];
  const ops = [
    { field: "parties.0.address", value: detail.address },
    { field: "parties.0.legalRep", value: detail.legalRep }
  ];
  if (detail.legalRep && !firstPartyContactName) {
    ops.push({ field: "parties.0.contactName", value: detail.legalRep });
  }
  return ops;
}

/** Thông báo sau khi lấy chi tiết doanh nghiệp (giữ đúng 3 nhánh của bản gốc) */
export function yuandianDetailMessage(
  hasInfo: boolean,
  legalRep: string
): string {
  if (!hasInfo) return "Không tìm thấy thông tin chi tiết, đã điền thông tin cơ bản";
  return legalRep
    ? `Đã điền: Người đại diện ${legalRep}`
    : "Đã điền thông tin doanh nghiệp";
}

/** Các trường cần setValue khi chọn doanh nghiệp từ nguồn tra cứu (dòng bên ủy quyền = parties[0]) */
export function yuandianClientValues(candidate: {
  name: string;
  creditCode: string;
}): Array<{ field: string; value: string; shouldValidate?: boolean }> {
  return [
    { field: "clientId", value: "" },
    { field: "parties.0.partyType", value: "ORGANIZATION" },
    { field: "parties.0.name", value: candidate.name },
    { field: "parties.0.enterpriseName", value: candidate.name },
    { field: "parties.0.enterpriseSocialCode", value: candidate.creditCode, shouldValidate: true }
  ];
}
