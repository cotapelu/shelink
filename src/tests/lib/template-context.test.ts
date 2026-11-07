/*
 * Test suite for template-context builders (CYCLE-AUTO-71)
 * Khoá hành vi map RenderContext sau khi tách khỏi buildContext (cx 35).
 * Các builder la thuần — không cần mock DB.
 */

import { describe, it, expect } from "vitest";
import {
  emptyRenderContext,
  clientSnapshot,
  groupParties,
  matterSummary,
  partyTriplet,
  proceedingSnapshot,
  matterRenderContext
} from "@/lib/template-context";
import { EMPTY_PARTY } from "@/lib/template-context-values";
import type { MatterContextRow } from "@/lib/template-context";

const FIRM = { name: "Văn phòng ABC", address: "HN", phone: "0901" };
const TODAY = new Date("2026-11-06T00:00:00.000Z");

function party(over: Record<string, unknown> = {}) {
  return {
    id: "p1",
    name: "Nguyễn Văn A",
    idNumber: "012345678901",
    phone: "0901",
    address: "HN",
    legalRep: null,
    role: "OPPOSING_PARTY",
    standing: null,
    ordinal: 1,
    partyType: "NATURAL_PERSON",
    enterpriseSocialCode: "",
    enterpriseName: "",
    contactName: "",
    notes: "",
    matterId: "m1",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...over
  } as unknown as MatterContextRow["parties"][number];
}

function matter(over: Record<string, unknown> = {}): MatterContextRow {
  return {
    id: "m1",
    internalCode: "LL-2026-CC-0001",
    title: "Tranh chấp hợp đồng",
    category: "CIVIL_COMMERCIAL",
    causeFreeText: "",
    intakeDate: TODAY,
    claimAmount: null,
    ourStanding: null,
    cause: null,
    primaryClient: null,
    parties: [],
    procedures: [],
    ...over
  } as unknown as MatterContextRow;
}

describe("emptyRenderContext", () => {
  it("không chọn vụ án → toàn bộ rỗng, plaintiffs/defendants/thirds là mảng rỗng", () => {
    const ctx = emptyRenderContext({ firm: FIRM, user: null, today: TODAY });
    expect(ctx.firm).toEqual(FIRM);
    expect(ctx.today).toBe("2026-11-06");
    expect(ctx.lawyer).toEqual({ name: "", phone: "" });
    expect(ctx.matter.code).toBe("");
    expect(ctx.client).toEqual(EMPTY_PARTY);
    expect(ctx.plaintiffs).toEqual([]);
    expect(ctx.defendants).toEqual([]);
    expect(ctx.thirds).toEqual([]);
  });

  it("điền tên/điện thoại luật sư từ user", () => {
    const ctx = emptyRenderContext({
      firm: FIRM, user: { name: "Luật sư B", phone: "0902" }, today: TODAY
    });
    expect(ctx.lawyer).toEqual({ name: "Luật sư B", phone: "0902" });
  });
});

describe("clientSnapshot", () => {
  it("không có khách chính → EMPTY_PARTY", () => {
    expect(clientSnapshot(null)).toEqual(EMPTY_PARTY);
  });

  it("có khách chính → map 4 trường, legalRep rỗng", () => {
    expect(clientSnapshot({
      name: "Công ty ABC", idNumber: "91330100", phone: "0903", address: "HCM"
    } as unknown as MatterContextRow["primaryClient"])).toEqual({
      name: "Công ty ABC", idNumber: "91330100", phone: "0903", address: "HCM", legalRep: ""
    });
  });

  it("trường null → chuỗi rỗng", () => {
    expect(clientSnapshot({
      name: "A", idNumber: null, phone: null, address: null
    } as unknown as MatterContextRow["primaryClient"])).toEqual({
      name: "A", idNumber: "", phone: "", address: "", legalRep: ""
    });
  });
});

describe("groupParties", () => {
  it("không có CLIENT_PARTY → plaintiffs lấy bên ủy quyền chính", () => {
    const g = groupParties({
      primaryClient: null,
      parties: [party(), party({ id: "p2", role: "THIRD_PARTY", name: "Người thứ ba" })]
    });
    expect(g.opposingParties).toHaveLength(1);
    expect(g.thirdParties).toHaveLength(1);
    expect(g.plaintiffs).toEqual([EMPTY_PARTY]);
    expect(g.defendants).toEqual(g.opposingParties);
  });

  it("có CLIENT_PARTY → plaintiffs lấy danh sách đó, không dùng khách chính", () => {
    const g = groupParties({
      primaryClient: { name: "Công ty ABC", idNumber: "91330100", phone: "0903", address: "HCM" } as unknown as MatterContextRow["primaryClient"],
      parties: [party({ role: "CLIENT_PARTY", name: "Nguyễn Văn A" })]
    });
    expect(g.plaintiffs).toHaveLength(1);
    expect(g.plaintiffs[0].name).toBe("Nguyễn Văn A");
  });

  it("vai trò khác (WITNESS...) bị bỏ qua", () => {
    const g = groupParties({
      primaryClient: null,
      parties: [party({ role: "WITNESS" })]
    });
    expect(g.opposingParties).toEqual([]);
    expect(g.thirdParties).toEqual([]);
    expect(g.plaintiffs).toEqual([EMPTY_PARTY]);
  });
});

describe("matterSummary", () => {
  it("claimAmount null → gạch ngang; ourStanding null → rỗng", () => {
    const s = matterSummary(matter());
    expect(s.code).toBe("LL-2026-CC-0001");
    expect(s.claimAmount).toBe("—");
    expect(s.ourStanding).toBe("");
    expect(s.intakeDate).toBe("2026-11-06");
  });

  it("có claimAmount → kèm đơn vị tiền", () => {
    expect(matterSummary(matter({ claimAmount: 1000000 })).claimAmount).toContain("1000000");
  });

  it("ưu tiên cause.name, không có thì causeFreeText", () => {
    expect(matterSummary(matter({ cause: { name: "Tranh chấp mua bán" }, causeFreeText: "abc" })).causeText).toBe("Tranh chấp mua bán");
    expect(matterSummary(matter({ cause: null, causeFreeText: "abc" })).causeText).toBe("abc");
    expect(matterSummary(matter()).causeText).toBe("");
  });
});

describe("partyTriplet / proceedingSnapshot", () => {
  it("thiếu bên đối ứng / người thứ ba → EMPTY_PARTY", () => {
    const t = partyTriplet({
      clientParty: EMPTY_PARTY, opposingParties: [], thirdParties: []
    });
    expect(t.client).toEqual(EMPTY_PARTY);
    expect(t.opposing).toEqual(EMPTY_PARTY);
    expect(t.third).toEqual(EMPTY_PARTY);
  });

  it("lấy bên đầu tiên của mỗi nhóm", () => {
    const a = { name: "A", idNumber: "", phone: "", address: "", legalRep: "" };
    const b = { name: "B", idNumber: "", phone: "", address: "", legalRep: "" };
    expect(partyTriplet({
      clientParty: a, opposingParties: [a, b], thirdParties: [b]
    })).toEqual({ client: a, opposing: a, third: b });
  });

  it("không có thủ tục → proceeding rỗng", () => {
    expect(proceedingSnapshot(undefined)).toEqual({ type: "", caseNo: "", court: "" });
  });

  it("có thủ tục → map type/caseNumber/handlingAgency", () => {
    expect(proceedingSnapshot({
      type: "FIRST_INSTANCE", caseNumber: "01/2026", handlingAgency: "TAND Q1"
    } as unknown as MatterContextRow["procedures"][number])).toEqual({
      type: "FIRST_INSTANCE", caseNo: "01/2026", court: "TAND Q1"
    });
  });
});

describe("matterRenderContext", () => {
  it("ghép đầy đủ các phần: firm/lawyer/matter/3 bên/proceeding/plaintiffs/defendants/thirds", () => {
    const m = matter({
      primaryClient: { name: "Công ty ABC", idNumber: "91330100", phone: "0903", address: "HCM" },
      parties: [
        party({ role: "CLIENT_PARTY", name: "Nguyễn Văn A" }),
        party({ id: "p2", name: "Bên B" }),
        party({ id: "p3", role: "THIRD_PARTY", name: "Người thứ ba" })
      ],
      procedures: [{
        type: "FIRST_INSTANCE", caseNumber: "01/2026", handlingAgency: "TAND Q1"
      }]
    });
    const ctx = matterRenderContext({ matter: m, firm: FIRM, user: { name: "LS B", phone: "0902" }, today: TODAY });

    expect(ctx.firm).toEqual(FIRM);
    expect(ctx.today).toBe("2026-11-06");
    expect(ctx.lawyer).toEqual({ name: "LS B", phone: "0902" });
    expect(ctx.matter.code).toBe("LL-2026-CC-0001");
    expect(ctx.client.name).toBe("Công ty ABC");
    expect(ctx.opposing.name).toBe("Bên B");
    expect(ctx.third.name).toBe("Người thứ ba");
    expect(ctx.proceeding).toEqual({ type: "FIRST_INSTANCE", caseNo: "01/2026", court: "TAND Q1" });
    expect(ctx.plaintiffs.map((p) => p.name)).toEqual(["Nguyễn Văn A"]);
    expect(ctx.defendants.map((p) => p.name)).toEqual(["Bên B"]);
    expect(ctx.thirds.map((p) => p.name)).toEqual(["Người thứ ba"]);
  });

  it("không có thủ tục + không có bên → proceeding rỗng, opposing/third là EMPTY_PARTY", () => {
    const ctx = matterRenderContext({ matter: matter(), firm: FIRM, user: null, today: TODAY });
    expect(ctx.proceeding).toEqual({ type: "", caseNo: "", court: "" });
    expect(ctx.opposing).toEqual(EMPTY_PARTY);
    expect(ctx.third).toEqual(EMPTY_PARTY);
    expect(ctx.plaintiffs).toEqual([EMPTY_PARTY]);
  });
});
