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
 * Kiểu + hằng số + mapper THUẬN dùng chung cho template-engine và template-context
 * (tách ra để tránh import vòng — CYCLE-AUTO-71).
 */

export interface PartySnapshot {
  name: string;
  idNumber: string;
  phone: string;
  address: string;
  legalRep: string;
}

export interface RenderContext {
  firm: { name: string; address: string; phone: string };
  today: string; // YYYY-MM-DD
  todayCN: string; // 二〇二六年五月二十三日
  lawyer: { name: string; phone: string };
  matter: {
    code: string;
    title: string;
    category: string;
    causeText: string;
    intakeDate: string;
    claimAmount: string; // 中文金额 / "—"
    ourStanding: string;
  };
  client: PartySnapshot;
  opposing: PartySnapshot; // 第一个对方
  third: PartySnapshot; // 第一个第三人
  proceeding: { type: string; caseNo: string; court: string };
  // 数组循环用
  plaintiffs: PartySnapshot[];
  defendants: PartySnapshot[];
  thirds: PartySnapshot[];
  [extra: string]: unknown;
}

export const EMPTY_PARTY: PartySnapshot = {
  name: "",
  idNumber: "",
  phone: "",
  address: "",
  legalRep: ""
};

export const STANDING_VI: Record<string, string> = {
  PLAINTIFF: "Nguyên đơn",
  JOINT_PLAINTIFF: "Cùng nguyên đơn",
  DEFENDANT: "Bị đơn",
  JOINT_DEFENDANT: "Cùng bị đơn",
  THIRD_PARTY: "Người thứ ba",
  APPELLANT: "Người kháng cáo",
  APPELLEE: "Bị kháng cáo",
  RETRIAL_APPLICANT: "Người xin xét xử lại",
  RETRIAL_RESPONDENT: "Bị xin xét xử lại",
  ENFORCEMENT_APPLICANT: "Người yêu cầu thi hành",
  EXECUTED_PERSON: "Bị thi hành",
  COUNTERCLAIM_PLAINTIFF: "Nguyên đơn phản tố",
  COUNTERCLAIM_DEFENDANT: "Bị đơn phản tố",
  CRIMINAL_DEFENDANT: "Bị cáo",
  CRIMINAL_VICTIM: "Người bị hại",
  PRIVATE_PROSECUTOR: "Người tự kiện",
  CRIMINAL_INCIDENTAL_PLAINTIFF: "Nguyên đơn dân sự kèm hình sự",
  ARBITRATION_CLAIMANT: "Người khởi kiện trọng tài",
  ARBITRATION_RESPONDENT: "Bị khởi kiện trọng tài",
  ADMIN_PLAINTIFF: "Nguyên đơn hành chính",
  ADMIN_DEFENDANT: "Bị đơn hành chính",
  ADMIN_RECONSIDERATION_APPLICANT: "Người xin tái xem xét hành chính",
  ADMIN_RECONSIDERATION_RESPONDENT: "Bị xin tái xem xét hành chính",
  NON_LITIGATION_PARTY: "Bên liên quan dự án"
};

export const CATEGORY_VI: Record<string, string> = {
  CIVIL_COMMERCIAL: "Dân sự - Thương mại",
  CRIMINAL: "Hình sự",
  ADMINISTRATIVE: "Hành chính",
  NON_LITIGATION: "Phi tố tụng",
  LEGAL_COUNSEL: "Tư vấn",
  SPECIAL_PROJECT: "Dự án đặc biệt"
};

export function toVietDate(d: Date): string {
  const day = d.getDate();
  const month = d.getMonth() + 1;
  const year = d.getFullYear();
  return `${day} tháng ${month} năm ${year}`;
  // Alternative: return `${day}/${month}/${year}`;
}

export function partyToSnapshot(p: {
  name: string;
  idNumber: string | null;
  phone: string | null;
  address: string | null;
  legalRep: string | null;
}): PartySnapshot {
  return {
    name: p.name,
    idNumber: p.idNumber ?? "",
    phone: p.phone ?? "",
    address: p.address ?? "",
    legalRep: p.legalRep ?? ""
  };
}

