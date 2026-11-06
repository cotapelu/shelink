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
 * Hàng 4 ô tình huống tố tụng: Nguyên nhân | Thủ tục | Địa giới | Cơ quan
 * (tách từ intake-sheet.tsx — CYCLE-AUTO-68). Hành vi giữ nguyên.
 * Mỗi ô là 1 component riêng để hàm chính ≤50 dòng.
 */

import type { FieldErrors, UseFormSetValue } from "react-hook-form";
import type { MatterCategory, ProcedureType } from "@prisma/client";
import { Field } from "./field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { procedureTypeLabel } from "@/lib/enums";
import { agencyOptions } from "@/lib/china-regions";
import { suggestHandlingAgency } from "@/lib/procedures-by-category";
import { CauseCombobox } from "@/app/(app)/matters/_components/cause-combobox";
import { JurisdictionSelect } from "./jurisdiction-select";
import type { IntakeCreateInput } from "@/server/intakes/schemas";

// Khi đổi thủ tục thì tự điền cơ quan gợi ý (chỉ khi rỗng)
function handleProcedureChange(
  p: ProcedureType,
  agency: string | undefined,
  setValue: UseFormSetValue<IntakeCreateInput>
) {
  setValue("firstProcedureType", p, { shouldDirty: true });
  setValue("ourStanding", undefined);
  if (!agency || agency.length === 0) setValue("firstAgency", suggestHandlingAgency(p));
}

function AgencySelect({
  value,
  agencyOpts,
  jurisdiction,
  setValue
}: {
  value?: string;
  agencyOpts: string[];
  jurisdiction: string;
  setValue: UseFormSetValue<IntakeCreateInput>;
}) {
  return (
    <Select
      value={value || ""}
      onValueChange={(v) => setValue("firstAgency", v, { shouldDirty: true })}
      disabled={agencyOpts.length === 0}
    >
      <SelectTrigger className="h-10 bg-background">
        <SelectValue placeholder={jurisdiction ? "Chọn cơ quan" : "Chọn địa giới trước"} />
      </SelectTrigger>
      <SelectContent>
        {agencyOpts.map((a) => (
          <SelectItem key={a} value={a}>
            {a}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ProcedureSelect({
  value,
  options,
  agency,
  setValue
}: {
  value?: ProcedureType;
  options: ProcedureType[];
  agency?: string;
  setValue: UseFormSetValue<IntakeCreateInput>;
}) {
  return (
    <Select
      value={value ?? ""}
      onValueChange={(v) => handleProcedureChange(v as ProcedureType, agency, setValue)}
    >
      <SelectTrigger className="h-10 bg-background">
        <SelectValue placeholder="Chọn thủ tục hiện tại" />
      </SelectTrigger>
      <SelectContent>
        {options.map((p) => (
          <SelectItem key={p} value={p}>
            {procedureTypeLabel[p]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function JurisdictionField({
  value,
  agency,
  setValue
}: {
  value: string;
  agency?: string;
  setValue: UseFormSetValue<IntakeCreateInput>;
}) {
  return (
    <JurisdictionSelect
      value={value}
      onChange={(v) => {
        setValue("jurisdiction", v, { shouldDirty: true });
        if (agency && !agencyOptions(v).includes(agency)) {
          setValue("firstAgency", "", { shouldDirty: true });
        }
      }}
    />
  );
}

export function IntakeLitigationGrid({
  category,
  causeId,
  procedureType,
  jurisdiction,
  agency,
  procedureOptions,
  agencyOpts,
  setValue,
  errors,
  onCauseName
}: {
  category: MatterCategory;
  causeId: string;
  procedureType?: ProcedureType;
  jurisdiction: string;
  agency?: string;
  procedureOptions: ProcedureType[];
  agencyOpts: string[];
  setValue: UseFormSetValue<IntakeCreateInput>;
  errors: FieldErrors<IntakeCreateInput>;
  onCauseName: (name: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
      <Field label="Nguyên nhân vụ án" required>
        <CauseCombobox
          category={category}
          value={causeId || ""}
          onChange={(id, name) => {
            setValue("causeId", id, { shouldDirty: true });
            onCauseName(name);
          }}
        />
      </Field>
      <Field label="Thủ tục hiện tại" required error={errors.firstProcedureType?.message}>
        <ProcedureSelect
          value={procedureType}
          options={procedureOptions}
          agency={agency}
          setValue={setValue}
        />
      </Field>
      <Field label="Địa giới">
        <JurisdictionField value={jurisdiction} agency={agency} setValue={setValue} />
      </Field>
      <Field label="Cơ quan giải quyết tranh chấp">
        <AgencySelect
          value={agency}
          agencyOpts={agencyOpts}
          jurisdiction={jurisdiction}
          setValue={setValue}
        />
      </Field>
    </div>
  );
}
