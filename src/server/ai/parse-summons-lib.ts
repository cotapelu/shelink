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
 * Chuẩn hoá kết quả OCR giấy triệu tập — phần THUẦN tách ra từ `parseSummons`
 * (server action, complexity 25). Hành vi giữ nguyên từng chi tiết, đã khoá
 * bằng test ở `src/tests/server/ai/parse-summons-lib.test.ts`.
 */

import type { ParsedSummons } from "./parse-summons";

/** Trim chuỗi; rỗng/không phải chuỗi → null (OCR hay trả về "" hoặc thiếu trường) */
export function orNullTrimmed(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

/** JSON thô từ model → dạng `ParsedSummons` đã chuẩn hoá */
export function toParsedSummons(parsed: unknown): ParsedSummons {
  const raw = (parsed ?? {}) as Record<string, unknown>;
  return {
    hearingDate: orNullTrimmed(raw.hearingDate),
    hearingTime: orNullTrimmed(raw.hearingTime),
    courtRoom: orNullTrimmed(raw.courtRoom),
    caseNumber: orNullTrimmed(raw.caseNumber),
    judge: orNullTrimmed(raw.judge),
    // GIỮ NGUYÊN hành vi gốc `filter(Boolean)`: chỉ bỏ phần tử falsy — kể cả
    // chuỗi toàn khoảng trắng (" " là truthy nên vẫn được giữ lại).
    parties: Array.isArray(raw.parties)
      ? ((raw.parties as unknown[]).filter(Boolean) as string[])
      : null
  };
}