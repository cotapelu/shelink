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

/** Khung section dùng chung cho form tạo tiếp nhận (tách từ intake-sheet.tsx — CYCLE-AUTO-68) */

import type { ReactNode } from "react";

const ROMAN_MAP: Record<string, string> = {
  "①": "I",
  "②": "II",
  "③": "III",
  "④": "IV",
  "⑤": "V",
  "⑥": "VI",
  "⑦": "VII",
  "⑧": "VIII",
  "⑨": "IX"
};

export function Section({
  title,
  required,
  headerAction,
  children
}: {
  title: string;
  required?: boolean;
  headerAction?: ReactNode;
  children: ReactNode;
}) {
  // Tách dạng "① Loại vụ án" thành số La Mã + tiêu đề
  const match = title.match(/^([①-⑨])\s+(.+)$/);
  const roman = match ? ROMAN_MAP[match[1]] : null;
  const text = match ? match[2] : title;

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-ll-low">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2.5">
          {roman && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-sm bg-primary/10 px-1.5 text-[0.68rem] font-semibold text-primary">
              {roman}
            </span>
          )}
          <span className="text-base font-semibold tracking-tight">
            {text}
            {required && <span className="ml-1 text-destructive">*</span>}
          </span>
        </h3>
        {headerAction}
      </div>
      <div className="space-y-3.5">{children}</div>
    </section>
  );
}
