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
 * Hàng thông tin cơ bản (loại vụ | thời gian nhận | tên vụ) dùng chung cho mọi loại hình
 * (tách từ intake-sheet.tsx — CYCLE-AUTO-68). Hành vi giữ nguyên.
 */

import { CalendarDays } from "lucide-react";
import type { UseFormSetValue } from "react-hook-form";
import type { MatterCategory } from "@prisma/client";
import { Field } from "./field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { matterCategoryLabel } from "@/lib/enums";
import { INTAKE_CATEGORIES } from "./intake-form-lib";
import type { IntakeCreateInput } from "@/server/intakes/schemas";

function TitleInput({
  register,
  onTouched
}: {
  register: any;
  onTouched: () => void;
}) {
  const titleReg = register("title");
  return (
    <Input
      placeholder="Để trống sẽ tự sinh"
      className="h-10"
      {...titleReg}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
        titleReg.onChange(e);
        onTouched();
      }}
    />
  );
}

function ReceivedAtField({
  receivedAt,
  setValue
}: {
  receivedAt?: Date;
  setValue: UseFormSetValue<IntakeCreateInput>;
}) {
  return (
    <div className="relative">
      <Input
        type="date"
        className="h-10"
        value={receivedAt ? new Date(receivedAt).toISOString().split("T")[0] : ""}
        onChange={(e) =>
          setValue("receivedAt", new Date(e.target.value), { shouldDirty: true })
        }
      />
      <CalendarDays className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}

function CategorySelect({
  value,
  setValue
}: {
  value: MatterCategory;
  setValue: UseFormSetValue<IntakeCreateInput>;
}) {
  return (
    <Select
      value={value}
      onValueChange={(v) => setValue("category", v as MatterCategory)}
    >
      <SelectTrigger className="h-10 bg-background">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {INTAKE_CATEGORIES.map((c) => (
          <SelectItem key={c} value={c}>
            {matterCategoryLabel[c]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function IntakeBasicFields({
  category,
  receivedAt,
  nameLabel,
  titleError,
  register,
  setValue,
  onTitleTouched
}: {
  category: MatterCategory;
  receivedAt?: Date;
  nameLabel: string;
  titleError?: string;
  register: any;
  setValue: UseFormSetValue<IntakeCreateInput>;
  onTitleTouched: () => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[160px_160px_minmax(0,1fr)]">
      <Field label="Loại vụ án" required>
        <CategorySelect value={category} setValue={setValue} />
      </Field>
      <Field label="Thời gian nhận vụ án">
        <ReceivedAtField receivedAt={receivedAt} setValue={setValue} />
      </Field>
      <Field label={nameLabel} error={titleError}>
        <TitleInput register={register} onTouched={onTitleTouched} />
      </Field>
    </div>
  );
}
