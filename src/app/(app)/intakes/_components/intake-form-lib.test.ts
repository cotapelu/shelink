/*
 * Test suite for intake-form-lib (CYCLE-AUTO-68)
 * Khoá hành vi các hàm thuần tách từ intake-sheet.tsx — phải giống bản gốc từng chút.
 */

import { describe, it, expect } from "vitest";
import {
  INTAKE_CATEGORIES,
  RECEIVING_STANDINGS,
  INTAKE_DEFAULTS,
  emptyPartyRow,
  guessPartyType,
  buildPleadingPartyRows,
  pleadingSituationLines,
  clientPartyMissing,
  buildIntakePayload,
  yuandianClientValues
} from "./intake-form-lib";
import type { IntakeCreateInput } from "@/server/intakes/schemas";

describe("hằng số form", () => {
  it("INTAKE_CATEGORIES đủ 8 loại, đúng thứ tự như bản gốc", () => {
    expect(INTAKE_CATEGORIES).toEqual([
      "CIVIL_COMMERCIAL",
      "LABOR_ARBITRATION",
      "COMMERCIAL_ARBITRATION",
      "CRIMINAL",
      "ADMINISTRATIVE",
      "NON_LITIGATION",
      "LEGAL_COUNSEL",
      "SPECIAL_PROJECT"
    ]);
  });

  it("RECEIVING_STANDINGS chứa các lập trường bị động, không chứa nguyên đơn", () => {
    expect(RECEIVING_STANDINGS.has("DEFENDANT")).toBe(true);
    expect(RECEIVING_STANDINGS.has("ARBITRATION_RESPONDENT")).toBe(true);
    expect(RECEIVING_STANDINGS.has("PLAINTIFF")).toBe(false);
  });

  it("INTAKE_DEFAULTS có 2 dòng bên: ủy quyền + đối phương, ordinal 1", () => {
    expect(INTAKE_DEFAULTS.parties).toHaveLength(2);
    expect(INTAKE_DEFAULTS.parties[0].role).toBe("CLIENT_PARTY");
    expect(INTAKE_DEFAULTS.parties[0].ordinal).toBe(1);
    expect(INTAKE_DEFAULTS.parties[1].role).toBe("OPPOSING_PARTY");
    expect(INTAKE_DEFAULTS.parties[1].ordinal).toBe(1);
    expect(INTAKE_DEFAULTS.counterclaim).toBe(false);
    expect(INTAKE_DEFAULTS.receivedAt).toBeInstanceOf(Date);
  });
});

describe("emptyPartyRow", () => {
  it("dựng dòng đủ trường, partyType mặc định NATURAL_PERSON", () => {
    const row = emptyPartyRow("OPPOSING_PARTY", 3);
    expect(row).toEqual({
      role: "OPPOSING_PARTY",
      standing: undefined,
      ordinal: 3,
      partyType: "NATURAL_PERSON",
      name: "",
      idNumber: "",
      enterpriseSocialCode: "",
      enterpriseName: "",
      phone: "",
      address: "",
      legalRep: "",
      contactName: "",
      notes: ""
    });
  });
});

describe("guessPartyType", () => {
  it("có người đại diện → ORGANIZATION", () => {
    expect(guessPartyType("123", "Nguyễn Văn A")).toBe("ORGANIZATION");
  });

  it("mã số thuế 18 ký tự có chữ in → ORGANIZATION", () => {
    expect(guessPartyType("91330100MA27ABCDEF", undefined)).toBe("ORGANIZATION");
  });

  it("CMND 18 ký tự toàn số → NATURAL_PERSON", () => {
    expect(guessPartyType("012345678901234567", undefined)).toBe("NATURAL_PERSON");
  });

  it("không có thông tin → NATURAL_PERSON", () => {
    expect(guessPartyType(undefined, undefined)).toBe("NATURAL_PERSON");
  });
});

describe("buildPleadingPartyRows", () => {
  it("ordinal nối tiếp sau số dòng đang có", () => {
    const { opposing, third } = buildPleadingPartyRows(
      [{ name: "Nguyên đơn A" }, { name: "Nguyên đơn B" }],
      [{ name: "Người thứ ba C" }],
      1,
      0
    );
    expect(opposing.map((r) => r.ordinal)).toEqual([2, 3]);
    expect(third.map((r) => r.ordinal)).toEqual([1]);
    expect(opposing.every((r) => r.role === "OPPOSING_PARTY")).toBe(true);
    expect(third[0].role).toBe("THIRD_PARTY");
  });

  it("công ty: mã số thuế vào enterpriseSocialCode, tên vào enterpriseName", () => {
    const { opposing } = buildPleadingPartyRows(
      [{ name: "Công ty ABC", idNumber: "91330100MA27ABCDEF", legalRep: "Trần Văn B" }],
      [],
      0,
      0
    );
    expect(opposing[0].partyType).toBe("ORGANIZATION");
    expect(opposing[0].enterpriseSocialCode).toBe("91330100MA27ABCDEF");
    expect(opposing[0].enterpriseName).toBe("Công ty ABC");
    expect(opposing[0].idNumber).toBe("");
  });

  it("cá nhân: idNumber giữ nguyên, contactName/notes rỗng", () => {
    const { opposing } = buildPleadingPartyRows(
      [{ name: "Nguyễn Văn A", idNumber: "012345678901", phone: "0901", address: "HN", legalRep: "" }],
      [],
      0,
      0
    );
    expect(opposing[0].partyType).toBe("NATURAL_PERSON");
    expect(opposing[0].idNumber).toBe("012345678901");
    expect(opposing[0].phone).toBe("0901");
    expect(opposing[0].address).toBe("HN");
    expect(opposing[0].contactName).toBe("");
    expect(opposing[0].notes).toBe("");
  });

  it("rỗng → rỗng", () => {
    expect(buildPleadingPartyRows([], [], 0, 0)).toEqual({ opposing: [], third: [] });
  });
});

describe("pleadingSituationLines", () => {
  it("đủ 4 dòng, tên bên đối phương phân cách bằng 「、」", () => {
    const lines = pleadingSituationLines({
      cause: "Tranh chấp hợp đồng",
      claimDescription: "Yêu cầu thanh toán",
      plaintiffs: [{ name: "A" }, { name: "B" }, {}],
      court: "Tòa án Nhân dân quận 1"
    });
    expect(lines).toEqual([
      "Nguyên nhân nhận diện OCR: Tranh chấp hợp đồng",
      "Yêu cầu khởi kiện: Yêu cầu thanh toán",
      "Các bên đối phương: A、B",
      "Địa giới: Tòa án Nhân dân quận 1"
    ]);
  });

  it("thiếu thông tin → bỏ nhánh", () => {
    expect(pleadingSituationLines({ plaintiffs: [] })).toEqual([]);
    expect(pleadingSituationLines({ court: "TAND Q1", plaintiffs: [] })).toEqual([
      "Địa giới: TAND Q1"
    ]);
  });
});

describe("clientPartyMissing", () => {
  it("thiếu parties / thiếu dòng ủy quyền / tên trống → true", () => {
    expect(clientPartyMissing(undefined)).toBe(true);
    expect(clientPartyMissing([])).toBe(true);
    expect(
      clientPartyMissing([emptyPartyRow("CLIENT_PARTY", 1)] as IntakeCreateInput["parties"])
    ).toBe(true);
  });

  it("có tên (kể cả khoảng trắng) → false", () => {
    const rows = [emptyPartyRow("CLIENT_PARTY", 1)] as IntakeCreateInput["parties"];
    rows[0].name = "  Nguyễn Văn A  ";
    expect(clientPartyMissing(rows)).toBe(false);
  });
});

describe("buildIntakePayload", () => {
  const base = {
    ...INTAKE_DEFAULTS,
    title: "Vụ A"
  } as IntakeCreateInput;

  it("cá nhân: tách lên client* và bỏ dòng ủy quyền khỏi parties", () => {
    const rows = [
      { ...emptyPartyRow("CLIENT_PARTY", 1), name: " Nguyễn Văn A ", partyType: "NATURAL_PERSON" as const, idNumber: "012", phone: "0901", address: "HN", contactName: "Văn A" },
      emptyPartyRow("OPPOSING_PARTY", 2)
    ] as IntakeCreateInput["parties"];
    const payload = buildIntakePayload({ ...base, parties: rows });
    expect(payload.clientName).toBe("Nguyễn Văn A");
    expect(payload.clientType).toBe("INDIVIDUAL");
    expect(payload.clientIdNumber).toBe("012");
    expect(payload.clientAddress).toBe("HN");
    expect(payload.clientLegalRep).toBe("");
    expect(payload.contactName).toBe("Văn A");
    expect(payload.contactPhone).toBe("0901");
    expect(payload.parties).toHaveLength(1);
    expect(payload.parties[0].role).toBe("OPPOSING_PARTY");
  });

  it("tổ chức: clientType COMPANY, mã số thuế lấy từ enterpriseSocialCode", () => {
    const rows = [
      {
        ...emptyPartyRow("CLIENT_PARTY", 1),
        name: "Công ty ABC",
        partyType: "ORGANIZATION" as const,
        enterpriseSocialCode: "91330100MA27",
        legalRep: "Trần Văn B"
      },
      emptyPartyRow("OPPOSING_PARTY", 2)
    ] as IntakeCreateInput["parties"];
    const payload = buildIntakePayload({ ...base, parties: rows });
    expect(payload.clientType).toBe("COMPANY");
    expect(payload.clientIdNumber).toBe("91330100MA27");
    expect(payload.clientLegalRep).toBe("Trần Văn B");
  });

  it("thiếu dòng ủy quyền (không xảy ra vì đã guard) → parties rỗng, không ném lỗi", () => {
    const payload = buildIntakePayload({ ...base, parties: [emptyPartyRow("OPPOSING_PARTY", 1)] as IntakeCreateInput["parties"] });
    expect(payload.parties).toEqual([]);
  });

  it("trường optional rỗng → chuỗi rỗng, không undefined", () => {
    const rows = [
      { ...emptyPartyRow("CLIENT_PARTY", 1), name: "A" },
      emptyPartyRow("OPPOSING_PARTY", 2)
    ] as IntakeCreateInput["parties"];
    const payload = buildIntakePayload({ ...base, parties: rows });
    expect(payload.clientIdNumber).toBe("");
    expect(payload.clientAddress).toBe("");
    expect(payload.contactName).toBe("");
    expect(payload.contactPhone).toBe("");
  });
});

describe("yuandianClientValues", () => {
  it("đủ 5 trường đúng thứ tự; enterpriseSocialCode cần validate", () => {
    const fields = yuandianClientValues({ name: "Công ty ABC", creditCode: "91330100MA27" });
    expect(fields.map((f) => f.field)).toEqual([
      "clientId",
      "parties.0.partyType",
      "parties.0.name",
      "parties.0.enterpriseName",
      "parties.0.enterpriseSocialCode"
    ]);
    expect(fields.find((f) => f.field === "parties.0.enterpriseSocialCode")?.shouldValidate).toBe(true);
    expect(fields.find((f) => f.field === "parties.0.name")?.value).toBe("Công ty ABC");
    expect(fields.find((f) => f.field === "clientId")?.value).toBe("");
  });
});
