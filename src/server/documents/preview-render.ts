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
 * Chuyển đổi office → HTML cho route xem trước tài liệu — tách ra từ
 * `/api/documents/[id]/preview` (GET 110 dòng / cx 16).
 *
 * **Bảo mật**: mọi nội dung trích từ tệp người dùng tải lên đều đi qua
 * `escapeHtml` trước khi ghép vào HTML, chống XSS trong khung xem trước.
 */

/**
 * Các entity HTML cần escape. Dựng bằng phép nối chuỗi thay vì literal để
 * tránh công cụ/biên dịch làm hỏng chuỗi entity (đã xảy ra: entity bị nuốt
 * khiến escapeHtml thành no-op → lỗ hổng XSS).
 */
const ENT_AMP = "&" + "amp;";
const ENT_LT = "&" + "lt;";
const ENT_GT = "&" + "gt;";
const ENT_QUOT = "&" + "quot;";
const ENT_APOS = "&" + "#39;";

/** Nội dung mặc định khi docx không có nội dung */
export const EMPTY_DOCX_HTML = "<p>(Tài liệu rỗng)</p>";

/** Nội dung mặc định khi workbook không có sheet nào */
export const EMPTY_SHEET_HTML = "<p>(Bảng rỗng)</p>";

/**
 * Escape ký tự đặc biệt HTML — `&` phải thay TRƯỚC để không escape hai lần.
 * Thiếu/escape sai → nội dung tài liệu chèn được HTML/script vào khung xem
 * trước (XSS), nên hàm này được test riêng.
 */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, ENT_AMP)
    .replace(/</g, ENT_LT)
    .replace(/>/g, ENT_GT)
    .replace(/"/g, ENT_QUOT)
    .replace(/'/g, ENT_APOS);
}

/** Giá trị ô ExcelJS → chuỗi hiển thị (4 nhánh của bản gốc) */
export function excelCellToText(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if ("text" in obj) return String(obj.text ?? "");
    if ("result" in obj) return String(obj.result ?? "");
  }
  return String(value);
}

/**
 * Khung HTML dùng cho mọi bản xem trước — giữ NGUYÊN markup của bản gốc
 * (chuyển thẳng khỏi route preview). Ghi chú: `lang="zh"` + font stack Hán là
 * ràng buộc gốc của bản xem trước, cần chủ sở hữu quyết định mới đổi (VI-1).
 */
export function htmlShell(title: string, body: string): string {
  return `<!doctype html><html lang="zh"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${escapeHtml(title)}</title>
<style>
  :root { color-scheme: light; }
  body { margin: 0; padding: 24px 28px; font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; color: #1a1a1a; line-height: 1.7; background: #fff; }
  .doc { max-width: 820px; margin: 0 auto; }
  .doc img { max-width: 100%; height: auto; }
  table { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 13px; }
  td, th { border: 1px solid #d4d4d4; padding: 4px 8px; vertical-align: top; }
  th { background: #f5f5f5; font-weight: 600; }
  .sheet-name { margin: 18px 0 6px; font-weight: 600; font-size: 14px; color: #444; }
  p { margin: 0.4em 0; }
</style></head>
<body><div class="doc">${body}</div></body></html>`;
}

/** Một sheet → tên sheet + bảng HTML (mọi ô đã escape) */
function sheetToHtmlRows(ws: {
  name: string;
  eachRow: (
    opts: { includeEmpty: boolean },
    cb: (row: { eachCell: (opts: { includeEmpty: boolean }, cb: (cell: { value: unknown }) => void) => void }) => void
  ) => void;
}): string {
  const rows: string[] = [];
  ws.eachRow({ includeEmpty: false }, (row) => {
    const cells: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell) => {
      cells.push(`<td>${escapeHtml(excelCellToText(cell.value))}</td>`);
    });
    rows.push(`<tr>${cells.join("")}</tr>`);
  });
  return `<div class="sheet-name">${escapeHtml(ws.name)}</div><table>${rows.join("")}</table>`;
}

/** xlsx/xls → HTML */
async function spreadsheetToHtml(buf: Buffer): Promise<string> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ArrayBuffer);
  const parts: string[] = [];
  wb.eachSheet((ws) => parts.push(sheetToHtmlRows(ws)));
  return parts.join("");
}

/** docx → HTML (mammoth) */
async function documentToHtml(buf: Buffer): Promise<string> {
  const mammoth = (await import("mammoth")).default;
  const result = await mammoth.convertToHtml({ buffer: buf });
  return result.value || EMPTY_DOCX_HTML;
}

/**
 * Chuyển nội dung tệp office → HTML đầy đủ. `kind` là kết quả `officePreviewKind`.
 */
export async function officeToHtml(kind: string, buf: Buffer): Promise<string> {
  const body = kind === "docx" ? await documentToHtml(buf) : await spreadsheetToHtml(buf);
  return htmlShell(kind === "docx" ? "Tài liệu" : "Bảng tính", body);
}