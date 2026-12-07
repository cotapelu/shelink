/**
 * Test cho `preview-render.ts` — phần chuyển đổi office → HTML tách ra từ route
 * `/api/documents/[id]/preview` (GET 110 dòng / cx 16).
 *
 * Khoá:
 * - `escapeHtml`: phải escape THẬT (đã có lần entity bị nuốt khiến hàm thành
 *   no-op → XSS trong khung xem trước), nên test kiểm tra payload tấn công;
 * - `excelCellToText`: 4 nhánh của bản gốc (null, rich-text `{text}`, công thức
 *   `{result}`, giá trị thường) — chỗ dễ hiểu sai kiểu ô ExcelJS.
 *
 * Entity được dựng bằng nối chuỗi trong test để không phụ thuộc literal.
 */

import { describe, it, expect } from "vitest";
import {
  escapeHtml,
  excelCellToText,
  EMPTY_DOCX_HTML,
  EMPTY_SHEET_HTML
} from "@/server/documents/preview-render";

const AMP = "&" + "amp;";
const LT = "&" + "lt;";
const GT = "&" + "gt;";
const QUOT = "&" + "quot;";
const APOS = "&" + "#39;";

describe("escapeHtml", () => {
  it("thay đủ 5 ký tự nguy hiểm bằng entity", () => {
    expect(escapeHtml("& < > \" '")).toBe(`${AMP} ${LT} ${GT} ${QUOT} ${APOS}`);
  });

  it("chuỗi thường không đổi", () => {
    expect(escapeHtml("Hợp đồng 2026")).toBe("Hợp đồng 2026");
  });

  it("payload <script> bị vô hiệu hoá", () => {
    const out = escapeHtml(`<script>alert("xss")</script>`);
    expect(out).toBe(`${LT}script${GT}alert(${QUOT}xss${QUOT})${LT}/script${GT}`);
    expect(out).not.toContain("<script>");
  });

  it("không thể phá vỡ thẻ/attribute bằng dấu ngoặc kép", () => {
    const out = escapeHtml(`"><img src=x onerror=alert(1)>`);
    expect(out).toBe(`${QUOT}${GT}${LT}img src=x onerror=alert(1)${GT}`);
  });

  it("& được escape TRƯỚC (không escape hai lần)", () => {
    expect(escapeHtml("<")).toBe(LT);
    expect(escapeHtml("a & b")).toBe(`a ${AMP} b`);
  });
});

describe("excelCellToText", () => {
  it("null / undefined → chuỗi rỗng", () => {
    expect(excelCellToText(null)).toBe("");
    expect(excelCellToText(undefined)).toBe("");
  });

  it("rich text {text} → lấy text", () => {
    expect(excelCellToText({ text: "Nguyễn A", richText: [] })).toBe("Nguyễn A");
  });

  it("rich text {text} null → chuỗi rỗng (không phải 'null'/'undefined')", () => {
    expect(excelCellToText({ text: null })).toBe("");
  });

  it("object không có text/result → '[object Object]' (ĐÚNG hành vi gốc String(v))", () => {
    // Bản gốc rơi vào nhánh `else text = String(v)` nên object lạ vẫn thành
    // "[object Object]". Giữ nguyên, KHÔNG "sửa cho đẹp" — đổi sẽ thay đổi đầu
    // ra xem trước của tệp có kiểu ô bất thường.
    expect(excelCellToText({})).toBe("[object Object]");
    expect(excelCellToText({ hyperlink: "x" })).toBe("[object Object]");
  });

  it("công thức {result} → lấy kết quả tính", () => {
    expect(excelCellToText({ result: 42, formula: "=A1+A2" })).toBe("42");
  });

  it("số / boolean → String", () => {
    expect(excelCellToText(0)).toBe("0");
    expect(excelCellToText(true)).toBe("true");
  });

  it("ngày (Date) → String", () => {
    const d = new Date("2026-01-02T00:00:00.000Z");
    expect(excelCellToText(d)).toBe(String(d));
  });

  it("text được ưu tiên hơn result khi ô có cả hai", () => {
    expect(excelCellToText({ text: "T", result: 99 })).toBe("T");
  });
});

describe("hằng số nội dung rỗng", () => {
  it("đúng chuỗi gốc của route", () => {
    expect(EMPTY_DOCX_HTML).toBe("<p>(Tài liệu rỗng)</p>");
    expect(EMPTY_SHEET_HTML).toBe("<p>(Bảng rỗng)</p>");
  });
});