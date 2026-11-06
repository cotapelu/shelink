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
 * Ba nhánh thông tin theo loại vụ (tố tụng / dự án / tư vấn) của form tạo tiếp nhận
 * (tách từ intake-sheet.tsx — CYCLE-AUTO-69). Nhận props dạng nhóm để giảm dòng khai báo.
 * DOM giữ nguyên; KHÔNG nối `() => {}` cho bất kỳ handler nào (bài học AUTO-68).
 */

import type { UseFormSetValue } from "react-hook-form";
import type { ProcedureType } from "@prisma/client";
import { IntakeLitigationFields } from "./intake-litigation-fields";
import { IntakeNonLitigationFields, type Colleague } from "./intake-nonlitigation-fields";
import type { CategoryKind } from "@/lib/enums";
import type { IntakeCreateInput } from "@/server/intakes/schemas";

/** Cụm giá trị theo dõi của form mà 3 nhánh cần dùng */
export type IntakeKindValues = {
  category: IntakeCreateInput["category"];
  causeId: string;
  firstProcedureType?: ProcedureType;
  jurisdiction: string;
  firstAgency?: string;
  ownerUserId?: string;
  coUserIds: string[];
  barFiling?: IntakeCreateInput["barFiling"];
  counterclaim: boolean;
  businessType?: string;
  serviceStart?: Date | string;
  serviceEnd?: Date | string;
  counselType?: string;
};

export function IntakeKindFields({
  kind,
  values,
  procedureOptions,
  agencyOpts,
  colleagues,
  register,
  setValue,
  errors,
  onCauseName
}: {
  kind: CategoryKind;
  values: IntakeKindValues;
  procedureOptions: ProcedureType[];
  agencyOpts: string[];
  colleagues: Colleague[];
  register: any;
  setValue: UseFormSetValue<any>;
  errors: any;
  onCauseName: (name: string) => void;
}) {
  if (kind === "project") {
    return (
      <IntakeNonLitigationFields
        kind="project"
        businessType={values.businessType}
        serviceStart={values.serviceStart}
        serviceEnd={values.serviceEnd}
        ownerUserId={values.ownerUserId}
        coUserIds={values.coUserIds}
        colleagues={colleagues}
        register={register}
        setValue={setValue}
      />
    );
  }

  if (kind === "counsel") {
    return (
      <IntakeNonLitigationFields
        kind="counsel"
        serviceStart={values.serviceStart}
        serviceEnd={values.serviceEnd}
        counselType={values.counselType}
        ownerUserId={values.ownerUserId}
        coUserIds={values.coUserIds}
        colleagues={colleagues}
        register={register}
        setValue={setValue}
      />
    );
  }

  return (
    <IntakeLitigationFields
      category={values.category}
      causeId={values.causeId}
      firstProcedureType={values.firstProcedureType}
      jurisdiction={values.jurisdiction}
      firstAgency={values.firstAgency}
      procedureOptions={procedureOptions}
      agencyOpts={agencyOpts}
      ownerUserId={values.ownerUserId}
      coUserIds={values.coUserIds}
      barFiling={values.barFiling}
      counterclaim={values.counterclaim}
      colleagues={colleagues}
      register={register}
      setValue={setValue}
      errors={errors}
      onCauseName={onCauseName}
    />
  );
}
