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
 * Khối thông tin phi tố tụng (dự án/tư vấn) của form tạo tiếp nhận
 * (tách từ intake-sheet.tsx — CYCLE-AUTO-68). Hành vi giữ nguyên.
 */

import type { UseFormSetValue } from "react-hook-form";
import { Field } from "./field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COUNSEL_TYPES, PROJECT_BUSINESS_TYPES } from "@/lib/enums";
import { CoLeadField, type LeadColleague } from "./co-lead-field";

export type Colleague = { id: string; name: string; role: string };

function LeadField({
  ownerUserId,
  colleagues,
  setValue
}: {
  ownerUserId?: string;
  colleagues: Colleague[];
  setValue: UseFormSetValue<any>;
}) {
  return (
    <Field label="Luật sư chủ trì" required>
      <Select
        value={ownerUserId ?? ""}
        onValueChange={(v) => setValue("ownerUserId", v, { shouldDirty: true })}
      >
        <SelectTrigger className="h-10 bg-background">
          <SelectValue placeholder="Chọn luật sư chủ trì" />
        </SelectTrigger>
        <SelectContent>
          {colleagues.map((u) => (
            <SelectItem key={u.id} value={u.id}>
              {u.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function DateInput({
  label,
  value,
  onChange
}: {
  label: string;
  value?: Date | string;
  onChange: (v: Date | undefined) => void;
}) {
  return (
    <Field label={label}>
      <Input
        type="date"
        value={value ? new Date(value).toISOString().split("T")[0] : ""}
        onChange={(e) =>
          onChange(e.target.value ? new Date(e.target.value) : undefined)
        }
      />
    </Field>
  );
}

function CounselTypeSelect({
  value,
  setValue
}: {
  value?: string;
  setValue: UseFormSetValue<any>;
}) {
  return (
    <Select
      value={value || ""}
      onValueChange={(v) => setValue("counselType", v, { shouldDirty: true })}
    >
      <SelectTrigger className="h-10 bg-background">
        <SelectValue placeholder="Chọn loại tư vấn" />
      </SelectTrigger>
      <SelectContent>
        {COUNSEL_TYPES.map((t) => (
          <SelectItem key={t} value={t}>
            {t}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function BusinessTypeSelect({
  value,
  setValue
}: {
  value?: string;
  setValue: UseFormSetValue<any>;
}) {
  return (
    <Select
      value={value || ""}
      onValueChange={(v) => setValue("businessType", v, { shouldDirty: true })}
    >
      <SelectTrigger className="h-10 bg-background">
        <SelectValue placeholder="Chọn loại nghiệp vụ" />
      </SelectTrigger>
      <SelectContent>
        {PROJECT_BUSINESS_TYPES.map((t) => (
          <SelectItem key={t} value={t}>
            {t}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ProjectScopeFields({ register }: { register: any }) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
      <Field label="Phạm vi / Nội dung dịch vụ" className="sm:col-span-3">
        <Input
          placeholder="vd: phạm vi thẩm định, danh mục rà soát hợp đồng, thiết kế cấu trúc giao dịch..."
          {...register("serviceScope")}
        />
      </Field>
      <Field label="Sản phẩm bàn giao">
        <Input placeholder="vd: ý kiến pháp lý / báo cáo thẩm định" {...register("deliverables")} />
      </Field>
    </div>
  );
}

function ProjectFields({
  businessType,
  serviceStart,
  serviceEnd,
  register,
  setValue
}: {
  businessType?: string;
  serviceStart?: Date | string;
  serviceEnd?: Date | string;
  register: any;
  setValue: UseFormSetValue<any>;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
        <Field label="Loại nghiệp vụ">
          <BusinessTypeSelect value={businessType} setValue={setValue} />
        </Field>
        <Field label="Số tiền dự án">
          <Input
            type="number"
            inputMode="decimal"
            step="0.01"
            placeholder="0.00"
            className="font-mono"
            {...register("claimAmount", { valueAsNumber: true })}
          />
        </Field>
        <DateInput
          label="Thời gian bắt đầu"
          value={serviceStart}
          onChange={(v) => setValue("serviceStart", v, { shouldDirty: true })}
        />
        <DateInput
          label="Thời gian kết thúc"
          value={serviceEnd}
          onChange={(v) => setValue("serviceEnd", v, { shouldDirty: true })}
        />
      </div>
      <ProjectScopeFields register={register} />
    </>
  );
}

function CounselFields({
  counselType,
  serviceStart,
  serviceEnd,
  register,
  setValue
}: {
  counselType?: string;
  serviceStart?: Date | string;
  serviceEnd?: Date | string;
  register: any;
  setValue: UseFormSetValue<any>;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
        <Field label="Loại tư vấn">
          <CounselTypeSelect value={counselType} setValue={setValue} />
        </Field>
        <DateInput
          label="Hạn tư vấn · từ"
          value={serviceStart}
          onChange={(v) => setValue("serviceStart", v, { shouldDirty: true })}
        />
        <DateInput
          label="Hạn tư vấn · đến"
          value={serviceEnd}
          onChange={(v) => setValue("serviceEnd", v, { shouldDirty: true })}
        />
        <Field label="Điện thoại đầu mối">
          <Input className="font-mono" placeholder="SĐT người đầu mối" {...register("contactPhone")} />
        </Field>
      </div>
      <Field label="Phạm vi / Nội dung dịch vụ">
        <Input
          placeholder="vd: tư vấn pháp lý thường xuyên, rà soát hợp đồng, ý kiến pháp lý chuyên đề..."
          {...register("serviceScope")}
        />
      </Field>
    </>
  );
}

/**
 * Hàng chọn Luật sư chủ trì + Cộng tác viên (dùng cho cả dự án & tư vấn).
 * Tách riểng để mỗi hàm ≤50 dòng (CYCLE-AUTO-68). Hành vi giữ nguyên.
 */
export function TeamRow({
  ownerUserId,
  coUserIds,
  colleagues,
  setValue
}: {
  ownerUserId?: string;
  coUserIds: string[];
  colleagues: LeadColleague[];
  setValue: UseFormSetValue<any>;
}) {
  function toggleCo(uid: string) {
    const next = coUserIds.includes(uid)
      ? coUserIds.filter((id) => id !== uid)
      : [...coUserIds, uid];
    setValue("coUserIds", next, { shouldDirty: true });
  }

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <LeadField ownerUserId={ownerUserId} colleagues={colleagues} setValue={setValue} />
      <CoLeadField
        ownerUserId={ownerUserId}
        coUserIds={coUserIds}
        colleagues={colleagues}
        onToggle={toggleCo}
      />
    </div>
  );
}

export function IntakeNonLitigationFields({
  kind,
  businessType,
  serviceStart,
  serviceEnd,
  counselType,
  ownerUserId,
  coUserIds,
  colleagues,
  register,
  setValue
}: {
  kind: "project" | "counsel";
  businessType?: string;
  serviceStart?: Date | string;
  serviceEnd?: Date | string;
  counselType?: string;
  ownerUserId?: string;
  coUserIds: string[];
  colleagues: LeadColleague[];
  register: any;
  setValue: UseFormSetValue<any>;
}) {
  const fields = kind === "project" ? (
    <ProjectFields
      businessType={businessType}
      serviceStart={serviceStart}
      serviceEnd={serviceEnd}
      register={register}
      setValue={setValue}
    />
  ) : (
    <CounselFields
      counselType={counselType}
      serviceStart={serviceStart}
      serviceEnd={serviceEnd}
      register={register}
      setValue={setValue}
    />
  );

  return (
    <>
      {fields}
      {/* Luật sư chủ trì | Cộng tác viên (mỗi ô 1/2)*/}
      <TeamRow
        ownerUserId={ownerUserId}
        coUserIds={coUserIds}
        colleagues={colleagues}
        setValue={setValue}
      />
    </>
  );
}
