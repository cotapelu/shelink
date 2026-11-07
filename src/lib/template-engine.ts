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
 * v0.8 Document template engine
 *
 * Flow:
 *  1. buildContext(matterId, userId, overrides?) build variable context from DB
 *  2. renderDocxBuffer(templateBuffer, context) render with docxtemplater
 *  3. before render detectMissing(variables, context) find unfilled vars, UI popup to complete
 *
 * Template variables use double curly braces: {{firm.name}} / {{client.idNumber}}.
 */
import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import {
  applyOverridesToMatter,
  getFirmProfile,
  matterContextRow,
  findContextUser
} from "./template-context-io";
import {
  emptyRenderContext,
  matterRenderContext
} from "./template-context";
import type { RenderContext } from "./template-context-values";

export type { RenderContext, PartySnapshot } from "./template-context-values";

/**
 * Dựng ngữ cảnh render cho mẫu tài liệu.
 * Điều phối 3 bước (CYCLE-AUTO-71): applyOverrides → tải dữ liệu → map sang RenderContext.
 * Phần map thuần nằm ở `template-context.ts`, truy vấn DB ở `template-context-io.ts`.
 */
export async function buildContext(opts: {
  matterId?: string;
  userId: string;
  overrides?: Record<string, string>;
}): Promise<RenderContext> {
  if (opts.matterId && opts.overrides && Object.keys(opts.overrides).length > 0) {
    await applyOverridesToMatter(opts.matterId, opts.overrides);
  }

  const today = new Date();
  const firm = await getFirmProfile();
  const user = await findContextUser(opts.userId);

  if (!opts.matterId) return emptyRenderContext({ firm, user, today });

  const matter = await matterContextRow(opts.matterId);
  if (!matter) throw new Error("案件不存在");

  return matterRenderContext({ matter, firm, user, today });
}

interface DocxTagError {
  message?: string;
  properties?: {
    id?: string;
    explanation?: string;
    xtag?: string;
    file?: string;
  };
}

interface DocxMultiError extends Error {
  properties?: {
    errors?: DocxTagError[];
    id?: string;
    explanation?: string;
  };
}

/** 1 lỗi tag → "[tag] nguyên nhân" */
function formatDocxTagError(it: DocxTagError): string {
  const tag = it.properties?.xtag ?? it.properties?.id ?? "?";
  const reason = it.properties?.explanation ?? it.message ?? "未知";
  return `[${tag}] ${reason}`;
}

function formatDocxError(err: unknown): string {
  if (!err || typeof err !== "object") return String(err);
  const e = err as DocxMultiError;
  const items = e.properties?.errors ?? [e as unknown as DocxTagError];
  return items.map(formatDocxTagError).join("\n");
}

/**
 * Render docx: nhận template Buffer + context → trả về Buffer đã điền.
 * Template dùng cú pháp {{var}} (double curly), tránh xung đột với "{" trong docx.
 *
 * Khi lỗi, ném exception tiếng Việt chứa tag/nguyên nhân, giúp lawyer xác định field nào hỏng.
 */
export function renderDocxBuffer(
  templateBuffer: Buffer,
  context: RenderContext
): Buffer {
  let zip: PizZip;
  try {
    zip = new PizZip(templateBuffer);
  } catch (err) {
    throw new Error(`Template file corrupted, không thể giải nén：${err instanceof Error ? err.message : String(err)}`);
  }

  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: "{{", end: "}}" }
  });

  try {
    doc.render(context as unknown as Record<string, unknown>);
  } catch (err) {
    throw new Error(`模板渲染失败：\n${formatDocxError(err)}`);
  }

  return doc.getZip().generate({ type: "nodebuffer" }) as Buffer;
}

/** Kiểm tra trong context biến nào empty, trả về list paths bị thiếu (dùng cho UI popup).
 * @param required Danh sách variables khai báo (DocumentTemplate.variables)
 */
export function detectMissing(required: string[], context: RenderContext): string[] {
  const missing: string[] = [];
  for (const path of required) {
    const val = readPath(context, path);
    if (val === undefined || val === null || String(val).trim() === "") {
      missing.push(path);
    }
  }
  return missing;
}

function readPath(obj: unknown, path: string): unknown {
  const parts = path.split(".");
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur && typeof cur === "object" && p in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return undefined;
    }
  }
  return cur;
}
