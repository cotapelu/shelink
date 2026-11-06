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
 * Thân luồng OCR đơn khởi kiện (tách từ use-pleading-ocr.ts — CYCLE-AUTO-68).
 * Hành vi giữ nguyên: chỉ điền trường đang trống, xong OCR thì gọi AI gợi ý nguyên nhân.
 */

import type { RefObject } from "react";
import { toast } from "sonner";
import type { Path, UseFormSetValue } from "react-hook-form";
import type { MatterCategory } from "@prisma/client";
import { parsePleading, type ParsedPleading } from "@/server/ai/parse-pleading";
import type { IntakeCreateInput } from "@/server/intakes/schemas";
import {
  buildPleadingPartyRows,
  pleadingApplyOps,
  pleadingSituationLines
} from "./intake-form-lib";
import type { PleadingOcrWatched } from "./use-pleading-ocr";

type PartyRow = IntakeCreateInput["parties"][number];

/** Sau OCR thì gọi AI gợi ý nguyên nhân (chỉ khi OCR trích được cause / claimDescription) */
function suggestIfPossible(res: ParsedPleading, watched: PleadingOcrWatched, onSuggestCause: (category: MatterCategory, text: string) => void) {
  const text = pleadingSituationLines(res).join("\n");
  if (!text || watched.causeId) return;
  onSuggestCause(watched.category, text);
}

/** Dựng rows bên đối phương / người thứ ba rồi append */
function appendPleadingRows(
  res: ParsedPleading,
  partyCounts: () => { opposite: number; third: number },
  appendParty: (row: PartyRow) => void
) {
  const counts = partyCounts();
  const rows = buildPleadingPartyRows(
    res.plaintiffs ?? [],
    res.thirdParties ?? [],
    counts.opposite,
    counts.third
  );
  [...rows.opposing, ...rows.third].forEach((row) => appendParty(row));
}

export function usePleadingRun(deps: {
  setValue: UseFormSetValue<IntakeCreateInput>;
  appendParty: (row: PartyRow) => void;
  partyCounts: () => { opposite: number; third: number };
  watched: PleadingOcrWatched;
  onSuggestCause: (category: MatterCategory, text: string) => void;
  setPending: (v: boolean) => void;
}) {
  const { setValue, appendParty, partyCounts, watched, onSuggestCause, setPending } = deps;

  return async (file: File, fileRef: RefObject<HTMLInputElement | null>) => {
    setPending(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await parsePleading(fd);
      appendPleadingRows(res, partyCounts, appendParty);
      for (const op of pleadingApplyOps(res, watched)) {
        setValue(op.field as Path<IntakeCreateInput>, op.value, { shouldDirty: true });
      }
      toast.success(
        `Đã nhận diện ${res.plaintiffs.length} nguyên đơn / ${res.thirdParties.length} người thứ ba`,
        { description: "Vui lòng kiểm tra lại các trường có chính xác" }
      );
      suggestIfPossible(res, watched, onSuggestCause);
    } catch (err) {
      toast.error("Nhận diện thất bại", {
        description: err instanceof Error ? err.message : ""
      });
    } finally {
      setPending(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };
}
