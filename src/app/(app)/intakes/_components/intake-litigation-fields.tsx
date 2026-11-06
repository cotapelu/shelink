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
 * Khối thông tin tố tụng/trọng tài của form tạo tiếp nhận
 * (tách từ intake-sheet.tsx — CYCLE-AUTO-68). Hành vi giữ nguyên.
 */

import type { FieldErrors, UseFormSetValue } from "react-hook-form";
import type { MatterCategory, ProcedureType, BarFilingType } from "@prisma/client";
import { ClaimSection } from "./claim-section";
import { LawyerSection } from "./lawyer-section";
import { IntakeLitigationGrid } from "./intake-litigation-grid";

export function IntakeLitigationFields({
  category,
  causeId,
  firstProcedureType,
  jurisdiction,
  firstAgency,
  procedureOptions,
  agencyOpts,
  ownerUserId,
  coUserIds,
  barFiling,
  counterclaim,
  colleagues,
  register,
  setValue,
  errors,
  onCauseName
}: {
  category: MatterCategory;
  causeId: string;
  firstProcedureType?: ProcedureType;
  jurisdiction: string;
  firstAgency?: string;
  procedureOptions: ProcedureType[];
  agencyOpts: string[];
  ownerUserId?: string;
  coUserIds: string[];
  barFiling?: BarFilingType;
  counterclaim: boolean;
  colleagues: { id: string; name: string; role: string }[];
  register?: any;
  setValue: UseFormSetValue<any>;
  errors: FieldErrors<any>;
  onCauseName: (name: string) => void;
}) {
  return (
    <>
      {/* Nguyên nhân | Thủ tục hiện tại | Địa giới | Cơ quan giải quyết tranh chấp */}
      <IntakeLitigationGrid
        category={category}
        causeId={causeId}
        procedureType={firstProcedureType}
        jurisdiction={jurisdiction}
        agency={firstAgency}
        procedureOptions={procedureOptions}
        agencyOpts={agencyOpts}
        setValue={setValue}
        errors={errors}
        onCauseName={onCauseName}
      />

      <ClaimSection register={register} />

      {/* Luật sư chủ trì | Cộng tác viên | Có cần ghi nhận với Hiệp hội luật sư | Có phản tố(mỗi ô 1/4)*/}
      <LawyerSection
        ownerUserId={ownerUserId}
        coUserIds={coUserIds}
        barFiling={barFiling}
        counterclaim={counterclaim ?? false}
        setValue={setValue}
        errors={errors}
        colleagues={colleagues}
      />
    </>
  );
}
