/**
 * Test cho `parse-summons-lib.ts` — phần THUẦN tách ra từ `parseSummons`
 * (action, cx 25). Khoá đúng hành vi chuẩn hoá dữ liệu OCR:
 * - mỗi trường chuỗi: trim, rỗng → null, thiếu → null
 * - `parties`: phải là mảng, loại bỏ phần tử falsy, không phải mảng → null
 */

import { describe, it, expect } from "vitest";
import { toParsedSummons, orNullTrimmed } from "@/server/ai/parse-summons-lib";

describe("orNullTrimmed", () => {
  it("trim giá trị chuỗi hợp lệ", () => {
    expect(orNullTrimmed("  2024-06-15  ")).toBe("2024-06-15");
  });

  it("chuỗi rỗng / chỉ khoảng trắng → null", () => {
    expect(orNullTrimmed("")).toBeNull();
    expect(orNullTrimmed("   ")).toBeNull();
  });

  it("null / undefined / không phải chuỗi → null", () => {
    expect(orNullTrimmed(null)).toBeNull();
    expect(orNullTrimmed(undefined)).toBeNull();
    expect(orNullTrimmed(42 as unknown as string)).toBeNull();
  });
});

describe("toParsedSummons", () => {
  it("map đủ 6 trường khi OCR trả về đầy đủ", () => {
    expect(
      toParsedSummons({
        hearingDate: "2024-06-15",
        hearingTime: "09:00",
        courtRoom: "Phòng xét xử số 3",
        caseNumber: "01/2024/TLAT",
        judge: "Nguyễn A",
        parties: ["Nguyên đơn", "Bị đơn"]
      })
    ).toEqual({
      hearingDate: "2024-06-15",
      hearingTime: "09:00",
      courtRoom: "Phòng xét xử số 3",
      caseNumber: "01/2024/TLAT",
      judge: "Nguyễn A",
      parties: ["Nguyên đơn", "Bị đơn"]
    });
  });

  it("trim giá trị OCR bị dư khoảng trắng", () => {
    const result = toParsedSummons({ hearingDate: " 2024-06-15 ", judge: "  A  " });
    expect(result.hearingDate).toBe("2024-06-15");
    expect(result.judge).toBe("A");
  });

  it("chuỗi rỗng → null (không trả về '')", () => {
    const result = toParsedSummons({ courtRoom: "", caseNumber: "   " });
    expect(result.courtRoom).toBeNull();
    expect(result.caseNumber).toBeNull();
  });

  it("thiếu trường → null", () => {
    expect(toParsedSummons({})).toEqual({
      hearingDate: null,
      hearingTime: null,
      courtRoom: null,
      caseNumber: null,
      judge: null,
      parties: null
    });
  });

  it("null / undefined vào → toàn bộ null", () => {
    expect(toParsedSummons(null)).toEqual({
      hearingDate: null,
      hearingTime: null,
      courtRoom: null,
      caseNumber: null,
      judge: null,
      parties: null
    });
    expect(toParsedSummons(undefined)).toEqual({
      hearingDate: null,
      hearingTime: null,
      courtRoom: null,
      caseNumber: null,
      judge: null,
      parties: null
    });
  });

  it("parties: loại phần tử falsy (chuỗi rỗng / null / 0) — đúng filter(Boolean) gốc", () => {
    const result = toParsedSummons({ parties: ["A", "", null, "B", undefined, 0] });
    expect(result.parties).toEqual(["A", "B"]);
  });

  it("parties: chuỗi toàn khoảng trắng VẪN được giữ (filter(Boolean) coi ' ' là truthy)", () => {
    expect(toParsedSummons({ parties: [" ", "A"] }).parties).toEqual([" ", "A"]);
  });

  it("parties không phải mảng (chuỗi / null) → null", () => {
    expect(toParsedSummons({ parties: "A, B" }).parties).toBeNull();
    expect(toParsedSummons({ parties: null }).parties).toBeNull();
  });

  it("parties rỗng sau khi lọc → mảng rỗng (không biến thành null)", () => {
    expect(toParsedSummons({ parties: ["", null] }).parties).toEqual([]);
  });
});