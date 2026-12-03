/**
 * Test cho `procedure-standings.ts` — bảng tra cứu THUẦN thay cho `switch`
 * trong `procedureToStandingOptions` (`src/lib/enums.ts`, cx 25).
 *
 * Hành vi được giữ NGUYÊN như bản gốc, kể cả 2 điểm đáng chú ý:
 * 1. Với mọi loại thủ tục, `side` ("ours"/"opposite") cho CÙNG một kết quả —
 *    bản gốc đã viết `side === "ours" ? [A] : [A]` (hai nhánh giống hệt).
 * 2. Loại lạ / null / undefined → trả TOÀN BỘ vị thế (theo `litigationStandingLabel`).
 */

import { describe, it, expect } from "vitest";
import {
  procedureToStandingOptions,
  allLitigationStandings,
  ALL_LITIGATION_STANDINGS
} from "@/lib/procedure-standings";
import { litigationStandingLabel } from "@/lib/enums";
import type { ProcedureType } from "@prisma/client";

/** Bản đồ kỳ vọng — chép nguyên từ switch gốc (đã đối chiếu từng nhóm case). */
const EXPECTED: Record<string, string[]> = {
  FIRST_INSTANCE: ["PLAINTIFF", "DEFENDANT", "THIRD_PARTY", "COUNTERCLAIM_PLAINTIFF", "COUNTERCLAIM_DEFENDANT"],
  REMAND_FIRST: ["PLAINTIFF", "DEFENDANT", "THIRD_PARTY", "COUNTERCLAIM_PLAINTIFF", "COUNTERCLAIM_DEFENDANT"],
  SECOND_INSTANCE: ["APPELLANT", "APPELLEE", "THIRD_PARTY"],
  REMAND_SECOND: ["APPELLANT", "APPELLEE", "THIRD_PARTY"],
  RETRIAL_REVIEW: ["RETRIAL_APPLICANT", "RETRIAL_RESPONDENT", "THIRD_PARTY"],
  RETRIAL: ["RETRIAL_APPLICANT", "RETRIAL_RESPONDENT", "THIRD_PARTY"],
  PROSECUTORIAL_SUPERVISION: ["RETRIAL_APPLICANT", "RETRIAL_RESPONDENT", "THIRD_PARTY"],
  COMMERCIAL_ARBITRATION: ["ARBITRATION_CLAIMANT", "ARBITRATION_RESPONDENT", "THIRD_PARTY"],
  LABOR_ARBITRATION: ["ARBITRATION_CLAIMANT", "ARBITRATION_RESPONDENT", "THIRD_PARTY"],
  ARBITRATION_SET_ASIDE: ["ARBITRATION_CLAIMANT", "ARBITRATION_RESPONDENT"],
  ARBITRATION_ENFORCEMENT_REVIEW: ["ARBITRATION_CLAIMANT", "ARBITRATION_RESPONDENT"],
  ENFORCEMENT: ["ENFORCEMENT_APPLICANT", "EXECUTED_PERSON", "THIRD_PARTY"],
  ENFORCEMENT_OBJECTION: ["ENFORCEMENT_APPLICANT", "EXECUTED_PERSON", "THIRD_PARTY"],
  INVESTIGATION: ["CRIMINAL_DEFENDANT", "CRIMINAL_VICTIM", "PRIVATE_PROSECUTOR", "CRIMINAL_INCIDENTAL_PLAINTIFF"],
  PROSECUTION_REVIEW: ["CRIMINAL_DEFENDANT", "CRIMINAL_VICTIM", "PRIVATE_PROSECUTOR", "CRIMINAL_INCIDENTAL_PLAINTIFF"],
  DEATH_PENALTY_REVIEW: ["CRIMINAL_DEFENDANT", "CRIMINAL_VICTIM", "PRIVATE_PROSECUTOR", "CRIMINAL_INCIDENTAL_PLAINTIFF"],
  CRIMINAL_ENFORCEMENT: ["CRIMINAL_DEFENDANT", "CRIMINAL_VICTIM", "PRIVATE_PROSECUTOR", "CRIMINAL_INCIDENTAL_PLAINTIFF"],
  COMMUTATION_PAROLE_REVIEW: ["CRIMINAL_DEFENDANT", "CRIMINAL_VICTIM", "PRIVATE_PROSECUTOR", "CRIMINAL_INCIDENTAL_PLAINTIFF"],
  ADMIN_RECONSIDERATION: ["ADMIN_RECONSIDERATION_APPLICANT", "ADMIN_RECONSIDERATION_RESPONDENT", "THIRD_PARTY"],
  ADMIN_NON_LITIGATION_ENFORCEMENT: ["ADMIN_PLAINTIFF", "ADMIN_DEFENDANT", "EXECUTED_PERSON"],
  NON_LITIGATION_PHASE: ["NON_LITIGATION_PARTY"],
  CUSTOM: ["NON_LITIGATION_PARTY"]
};

describe("procedureToStandingOptions", () => {
  it("mỗi loại thủ tục trả đúng danh sách vị thế của bản gốc", () => {
    for (const [proc, expected] of Object.entries(EXPECTED)) {
      expect(procedureToStandingOptions(proc as ProcedureType, "ours")).toEqual(expected);
      expect(procedureToStandingOptions(proc as ProcedureType, "opposite")).toEqual(expected);
    }
  });

  it("hai bên (ours/opposite) luôn cho cùng kết quả — khoá hành vi gốc", () => {
    for (const proc of Object.keys(EXPECTED) as ProcedureType[]) {
      expect(procedureToStandingOptions(proc, "opposite"))
        .toEqual(procedureToStandingOptions(proc, "ours"));
    }
  });

  it("null / undefined → toàn bộ vị thế", () => {
    expect(procedureToStandingOptions(null, "ours")).toEqual(allLitigationStandings());
    expect(procedureToStandingOptions(undefined, "opposite")).toEqual(allLitigationStandings());
  });

  it("loại lạ không có trong bảng → toàn bộ vị thế (giống nhánh default)", () => {
    expect(procedureToStandingOptions("UNKNOWN_PROC" as ProcedureType, "ours"))
      .toEqual(allLitigationStandings());
  });

  it("mỗi lần gọi trả mảng MỚI (consumer có thể sort/mutate an toàn)", () => {
    const a = procedureToStandingOptions("FIRST_INSTANCE", "ours");
    const b = procedureToStandingOptions("FIRST_INSTANCE", "ours");
    expect(a).not.toBe(b);
    a.sort();
    expect(procedureToStandingOptions("FIRST_INSTANCE", "ours")).toEqual(EXPECTED.FIRST_INSTANCE);
  });
});

describe("allLitigationStandings / ALL_LITIGATION_STANDINGS", () => {
  it("đồng bộ với litigationStandingLabel (nguồn nhãn duy nhất)", () => {
    expect(allLitigationStandings()).toEqual(Object.keys(litigationStandingLabel));
    expect([...ALL_LITIGATION_STANDINGS]).toEqual(Object.keys(litigationStandingLabel));
  });

  it("trả mảng mới mỗi lần gọi", () => {
    expect(allLitigationStandings()).not.toBe(allLitigationStandings());
  });
});