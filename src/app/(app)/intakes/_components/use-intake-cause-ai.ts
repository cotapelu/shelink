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
 * Hook quản lý trạng thái + luồng AI gợi ý nguyên nhân (tách từ intake-sheet.tsx — CYCLE-AUTO-68).
 * Ghép từ 3 hook con để mỗi hàm ≤20 dòng (gate lint .ts). Hành vi giữ nguyên.
 */

import { useState } from "react";
import { toast } from "sonner";
import type { MatterCategory } from "@prisma/client";
import { recommendCause, type CauseRecommendation } from "@/server/ai/recommend-cause";

type CauseAiSituation = { category: MatterCategory; text: string } | null;

/** Gọi model gợi ý nguyên nhân; setters truyền vào để không khoá state trong closure cũ */
async function loadCauseCandidates(s: {
  category: MatterCategory;
  text: string;
  setLoading: (v: boolean) => void;
  setError: (v: string | null) => void;
  setCandidates: (v: CauseRecommendation[]) => void;
}) {
  s.setLoading(true);
  s.setError(null);
  s.setCandidates([]);
  try {
    s.setCandidates(await recommendCause({ category: s.category, situation: s.text }));
  } catch (err) {
    s.setError(err instanceof Error ? err.message : "Gợi ý AI thất bại");
  } finally {
    s.setLoading(false);
  }
}

function useCauseAiTrigger(dialogs: ReturnType<typeof useCauseAiDialogs>) {
  return (category: MatterCategory, text: string) => {
    dialogs.setSituation({ category, text });
    dialogs.setOpen(true);
    void loadCauseCandidates({
      category, text,
      setLoading: dialogs.setLoading,
      setError: dialogs.setError,
      setCandidates: dialogs.setCandidates
    });
  };
}

function useCauseAiDialogs() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState<CauseRecommendation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [situation, setSituation] = useState<CauseAiSituation>(null);
  return {
    open, setOpen, loading, setLoading,
    candidates, setCandidates, error, setError, situation, setSituation
  };
}

function useCauseAiActions(
  dialogs: ReturnType<typeof useCauseAiDialogs>,
  onSelected: (causeId: string, causeName: string) => void
) {
  const trigger = useCauseAiTrigger(dialogs);

  function select(causeId: string, causeName: string) {
    onSelected(causeId, causeName);
    dialogs.setOpen(false);
    toast.success("Đã chọn nguyên nhân do AI gợi ý", { description: causeName });
  }

  function retry() {
    const s = dialogs.situation;
    if (s) trigger(s.category, s.text);
  }

  return { trigger, select, retry };
}

export function useIntakeCauseAi(onSelected: (causeId: string, causeName: string) => void) {
  const dialogs = useCauseAiDialogs();
  const actions = useCauseAiActions(dialogs, onSelected);
  return {
    open: dialogs.open,
    setOpen: dialogs.setOpen,
    loading: dialogs.loading,
    candidates: dialogs.candidates,
    error: dialogs.error,
    trigger: actions.trigger,
    select: actions.select,
    retry: actions.retry
  };
}
