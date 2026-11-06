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
 * Gom giá trị form cho 2 khối tiêu hao nhiều props: `IntakeKindFields` và context gợi ý AI
 * (tách từ intake-sheet.tsx — CYCLE-AUTO-69). Hành vi giữ nguyên.
 */

import { buildCauseContextHints, opposingPartyNames } from "./intake-form-lib";
import type { IntakeCreateInput } from "@/server/intakes/schemas";
import type { IntakeKindValues } from "./intake-kind-fields";

export type IntakeKindWatch = {
  category: IntakeCreateInput["category"];
  causeId?: string;
  firstProcedureType?: IntakeCreateInput["firstProcedureType"];
  jurisdiction: string;
  firstAgency?: string;
  ownerUserId?: string;
  coUserIds: string[];
  barFiling?: IntakeCreateInput["barFiling"];
  counterclaim?: boolean;
  businessType?: string;
  serviceStart?: Date | string;
  serviceEnd?: Date | string;
  counselType?: string;
};

/** Phần dùng lại nguyên trạng (không cần ép kiểu / mặc định) */
function kindValuesAsIs(w: IntakeKindWatch) {
  return {
    firstProcedureType: w.firstProcedureType,
    jurisdiction: w.jurisdiction,
    firstAgency: w.firstAgency,
    ownerUserId: w.ownerUserId,
    coUserIds: w.coUserIds,
    barFiling: w.barFiling,
    businessType: w.businessType,
    serviceStart: w.serviceStart,
    serviceEnd: w.serviceEnd,
    counselType: w.counselType
  };
}

export function buildKindValues(watched: IntakeKindWatch): IntakeKindValues {
  return {
    category: watched.category,
    causeId: watched.causeId ?? "",
    counterclaim: watched.counterclaim ?? false,
    ...kindValuesAsIs(watched)
  };
}

/** Chuỗi gợi ý ngữ cảnh cho dialog nhập tay nguyên nhân (thuần) */
export function buildAiContextHints(watched: {
  causeFreeText?: string;
  claimDescription?: string;
  parties?: Array<{ role?: string; name?: string }>;
}): string {
  return buildCauseContextHints({
    causeFreeText: watched.causeFreeText,
    claimDescription: watched.claimDescription,
    oppositeNames: opposingPartyNames(watched.parties ?? [])
  }).join("\n");
}

/** Hook mỏng gói 2 hàm thuần trên (không state) */
export function useIntakeFormValues(
  kind: IntakeKindWatch,
  ai: Parameters<typeof buildAiContextHints>[0]
) {
  return {
    kindValues: buildKindValues(kind),
    aiContextHints: buildAiContextHints(ai)
  };
}
