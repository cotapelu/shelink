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
 * Vị thế tố tụng theo loại thủ tục — bảng tra cứu THUẦN.
 *
 * Trước đây là `switch` 25 nhánh bên trong `procedureToStandingOptions`
 * (`src/lib/enums.ts`, complexity 25). Chuyển sang bảng tra cứp cấp module:
 * - giữ NGUYÊN hành vi từng case (đã khoá bằng test ở
 *   `src/tests/lib/procedure-standings.test.ts`);
 * - chỉ import TYPE từ `enums.ts` (bị xoá lúc biên dịch) nên KHÔNG tạo
 *   import vòng — tránh anti-pattern Circular Dependency (GOAL §3.2 #5);
 * - trả về bản SAO của mảng: consumer (form tiếp nhận, panel thủ tục) có thể
 *   sort/mutate không làm hỏng bảng dùng chung.
 */

import type { LitigationStanding, ProcedureType } from "@prisma/client";

/** Danh sách đầy đủ vị thế — phải khớp key của `litigationStandingLabel` (test khoá). */
export const ALL_LITIGATION_STANDINGS: LitigationStanding[] = [
  "PLAINTIFF",
  "JOINT_PLAINTIFF",
  "DEFENDANT",
  "JOINT_DEFENDANT",
  "THIRD_PARTY",
  "COUNTERCLAIM_PLAINTIFF",
  "COUNTERCLAIM_DEFENDANT",
  "APPELLANT",
  "APPELLEE",
  "RETRIAL_APPLICANT",
  "RETRIAL_RESPONDENT",
  "ENFORCEMENT_APPLICANT",
  "EXECUTED_PERSON",
  "CRIMINAL_DEFENDANT",
  "CRIMINAL_VICTIM",
  "PRIVATE_PROSECUTOR",
  "CRIMINAL_INCIDENTAL_PLAINTIFF",
  "ARBITRATION_CLAIMANT",
  "ARBITRATION_RESPONDENT",
  "ADMIN_PLAINTIFF",
  "ADMIN_DEFENDANT",
  "ADMIN_RECONSIDERATION_APPLICANT",
  "ADMIN_RECONSIDERATION_RESPONDENT",
  "NON_LITIGATION_PARTY"
];

/** Bản sao toàn bộ vị thế (mảng mới mỗi lần gọi) */
export function allLitigationStandings(): LitigationStanding[] {
  return [...ALL_LITIGATION_STANDINGS];
}

/** Nhóm vị thế theo loại thủ tục — gộp các `case` bị lặp của bản gốc. */
const FIRST_INSTANCE_STANDINGS: LitigationStanding[] = [
  "PLAINTIFF",
  "DEFENDANT",
  "THIRD_PARTY",
  "COUNTERCLAIM_PLAINTIFF",
  "COUNTERCLAIM_DEFENDANT"
];

const SECOND_INSTANCE_STANDINGS: LitigationStanding[] = [
  "APPELLANT",
  "APPELLEE",
  "THIRD_PARTY"
];

const RETRIAL_STANDINGS: LitigationStanding[] = [
  "RETRIAL_APPLICANT",
  "RETRIAL_RESPONDENT",
  "THIRD_PARTY"
];

const ARBITRATION_STANDINGS: LitigationStanding[] = [
  "ARBITRATION_CLAIMANT",
  "ARBITRATION_RESPONDENT",
  "THIRD_PARTY"
];

const ARBITRATION_RULING_STANDINGS: LitigationStanding[] = [
  "ARBITRATION_CLAIMANT",
  "ARBITRATION_RESPONDENT"
];

const ENFORCEMENT_STANDINGS: LitigationStanding[] = [
  "ENFORCEMENT_APPLICANT",
  "EXECUTED_PERSON",
  "THIRD_PARTY"
];

const CRIMINAL_STANDINGS: LitigationStanding[] = [
  "CRIMINAL_DEFENDANT",
  "CRIMINAL_VICTIM",
  "PRIVATE_PROSECUTOR",
  "CRIMINAL_INCIDENTAL_PLAINTIFF"
];

const ADMIN_RECONSIDERATION_STANDINGS: LitigationStanding[] = [
  "ADMIN_RECONSIDERATION_APPLICANT",
  "ADMIN_RECONSIDERATION_RESPONDENT",
  "THIRD_PARTY"
];

const ADMIN_ENFORCEMENT_STANDINGS: LitigationStanding[] = [
  "ADMIN_PLAINTIFF",
  "ADMIN_DEFENDANT",
  "EXECUTED_PERSON"
];

const NON_LITIGATION_STANDINGS: LitigationStanding[] = ["NON_LITIGATION_PARTY"];

/**
 * Vị thế theo TỪNG PHÍA (ta / đối phương). Bản gốc chỉ có nhóm sơ thẩm viết
 * ternary theo `side`, nhưng hai nhánh giống hệt — giữ lại cấu trúc đó để phản
 * ánh đúng ý định gốc (về sau có thể cho hai bên khác nhau được).
 */
type SideStandings = { ours: LitigationStanding[]; opposite: LitigationStanding[] };

/**
 * Bảng tra cứu chính: loại thủ tục → vị thế hợp lệ.
 * Giá trị là mảng dùng chung cho cả hai phía, hoặc bản đồ riêng từng phía.
 */
const PROCEDURE_STANDINGS: Partial<
  Record<ProcedureType, LitigationStanding[] | SideStandings>
> = {
  FIRST_INSTANCE: { ours: FIRST_INSTANCE_STANDINGS, opposite: FIRST_INSTANCE_STANDINGS },
  REMAND_FIRST: FIRST_INSTANCE_STANDINGS,
  SECOND_INSTANCE: SECOND_INSTANCE_STANDINGS,
  REMAND_SECOND: SECOND_INSTANCE_STANDINGS,
  RETRIAL_REVIEW: RETRIAL_STANDINGS,
  RETRIAL: RETRIAL_STANDINGS,
  PROSECUTORIAL_SUPERVISION: RETRIAL_STANDINGS,
  COMMERCIAL_ARBITRATION: ARBITRATION_STANDINGS,
  LABOR_ARBITRATION: ARBITRATION_STANDINGS,
  ARBITRATION_SET_ASIDE: ARBITRATION_RULING_STANDINGS,
  ARBITRATION_ENFORCEMENT_REVIEW: ARBITRATION_RULING_STANDINGS,
  ENFORCEMENT: ENFORCEMENT_STANDINGS,
  ENFORCEMENT_OBJECTION: ENFORCEMENT_STANDINGS,
  INVESTIGATION: CRIMINAL_STANDINGS,
  PROSECUTION_REVIEW: CRIMINAL_STANDINGS,
  DEATH_PENALTY_REVIEW: CRIMINAL_STANDINGS,
  CRIMINAL_ENFORCEMENT: CRIMINAL_STANDINGS,
  COMMUTATION_PAROLE_REVIEW: CRIMINAL_STANDINGS,
  ADMIN_RECONSIDERATION: ADMIN_RECONSIDERATION_STANDINGS,
  ADMIN_NON_LITIGATION_ENFORCEMENT: ADMIN_ENFORCEMENT_STANDINGS,
  NON_LITIGATION_PHASE: NON_LITIGATION_STANDINGS,
  CUSTOM: NON_LITIGATION_STANDINGS
};

/**
 * Theo loại thủ tục + phía (ta / đối phương) trả về vị thế hợp lệ.
 * `side` giữ trong chữ ký để tương thích API cũ; bản gốc đã cho CÙNG kết quả
 * cho cả hai phía ở mọi loại thủ tục (hai nhánh ternary giống hệt).
 */
export function procedureToStandingOptions(
  proc: ProcedureType | null | undefined,
  side: "ours" | "opposite"
): LitigationStanding[] {
  const entry = proc ? PROCEDURE_STANDINGS[proc] : undefined;
  if (!entry) return allLitigationStandings();
  if (Array.isArray(entry)) return [...entry];
  return [...(side === "ours" ? entry.ours : entry.opposite)];
}