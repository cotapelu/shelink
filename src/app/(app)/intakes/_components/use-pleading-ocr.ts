"use client";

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
 * Hook OCR đơn khởi kiện / đơn yêu cầu (tách từ intake-sheet.tsx — CYCLE-AUTO-68).
 * Phần map dữ liệu nằm ở intake-form-lib (thuần), hook chỉ lo I/O + trạng thái.
 * Hành vi giữ nguyên: chỉ điền trường đang trống, xong OCR thì gọi AI gợi ý nguyên nhân.
 */

import { useState } from "react";
import type { UseFormSetValue } from "react-hook-form";
import type { MatterCategory } from "@prisma/client";
import type { IntakeCreateInput } from "@/server/intakes/schemas";
import { usePleadingRun } from "./use-pleading-ocr-run";

type PartyRow = IntakeCreateInput["parties"][number];

export type PleadingOcrWatched = {
  category: MatterCategory;
  causeId: string | undefined;
  causeFreeText: string | undefined;
  claimAmount: number | undefined;
  claimDescription: string | undefined;
  firstAgency: string | undefined;
};

/**
 * Trạng thái + luồng OCR. Tách phần thân `run` ra file anh em để hook ≤20 dòng
 * (gate lint cho file .ts) mà không đổi hành vi.
 */
export function usePleadingOcr({
  setValue,
  appendParty,
  partyCounts,
  watched,
  onSuggestCause
}: {
  setValue: UseFormSetValue<IntakeCreateInput>;
  appendParty: (row: PartyRow) => void;
  partyCounts: () => { opposite: number; third: number };
  watched: PleadingOcrWatched;
  onSuggestCause: (category: MatterCategory, text: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const run = usePleadingRun({ setValue, appendParty, partyCounts, watched, onSuggestCause, setPending });
  return { pending, setPending, run };
}
