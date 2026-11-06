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
 * Khối các bên liên quan theo loại vụ + panel OCR đơn khởi kiện
 * (tách từ intake-sheet.tsx — CYCLE-AUTO-68). Hành vi giữ nguyên.
 */

import type { RefObject } from "react";
import type { FieldErrors, UseFormSetValue, UseFieldArrayAppend } from "react-hook-form";
import type { LitigationStanding } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Section } from "./section";
import { PartiesSection } from "./parties-section";
import { PleadingOcrPanel } from "./pleading-ocr-panel";
import { emptyPartyRow, RECEIVING_STANDINGS } from "./intake-form-lib";
import type { CategoryKind } from "@/lib/enums";
import type { EnterpriseSearchItem } from "@/server/yuandian/enterprise";
import type { IntakeCreateInput } from "@/server/intakes/schemas";

function AddPartyButton({
  label,
  onAdd
}: {
  label: string;
  onAdd: () => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-8 gap-1.5"
      onClick={onAdd}
    >
      <Plus className="h-3 w-3" />
      {label}
    </Button>
  );
}

/** Section + panel OCR (chỉ bên bị động) + bảng bên — variant tố tụng */
function LitigationParties({
  table: renderTable,
  ourStanding,
  onAdd,
  ocrPending,
  pleadingRef,
  onOcrFile
}: {
  table: (mode: CategoryKind) => React.ReactElement;
  ourStanding?: LitigationStanding;
  onAdd: () => void;
  ocrPending: boolean;
  pleadingRef: RefObject<HTMLInputElement | null>;
  onOcrFile: (file: File) => void;
}) {
  return (
    <Section
      title="Bên liên quan vụ án"
      required
      headerAction={<AddPartyButton label="Thêm bên tham gia" onAdd={onAdd} />}
    >
      {ourStanding && RECEIVING_STANDINGS.has(ourStanding) && (
        <PleadingOcrPanel pending={ocrPending} fileRef={pleadingRef} onPickFile={onOcrFile} />
      )}
      {renderTable("litigation")}
    </Section>
  );
}

/** Variant phi tố tụng: bên ủy quyền + bên đối phương, không lập trường */
function ProjectParties({
  table: renderTable,
  onAdd
}: {
  table: (mode: CategoryKind) => React.ReactElement;
  onAdd: () => void;
}) {
  return (
    <Section
      title="② Bên ủy quyền và bên đối phương"
      headerAction={<AddPartyButton label="Thêm bên đối phương" onAdd={onAdd} />}
    >
      {renderTable("project")}
    </Section>
  );
}

/** Variant tư vấn: chỉ một đơn vị tư vấn */
function CounselParties({
  table: renderTable
}: {
  table: (mode: CategoryKind) => React.ReactElement;
}) {
  return (
    <Section title="② Đơn vị tư vấn" required>
      {renderTable("counsel")}
    </Section>
  );
}

function PartiesTable({
  mode,
  parties,
  watchedParties,
  ourStanding,
  ourStandingOptions,
  oppositeStandingOptions,
  clientId,
  clientOptions,
  setValue,
  errors,
  onRemove,
  onPickYuandian
}: {
  mode: CategoryKind;
  parties: Array<{ id: string }>;
  watchedParties: any[];
  ourStanding?: LitigationStanding;
  ourStandingOptions: LitigationStanding[];
  oppositeStandingOptions: LitigationStanding[];
  clientId: string;
  clientOptions: Array<{ id: string; name: string }>;
  setValue: UseFormSetValue<any>;
  errors: FieldErrors<any>;
  onRemove: (index: number) => void;
  onPickYuandian: (candidate: EnterpriseSearchItem) => void;
}) {
  return (
    <PartiesSection
      mode={mode}
      parties={parties}
      watchedParties={watchedParties}
      ourStanding={ourStanding}
      ourStandingOptions={ourStandingOptions}
      oppositeStandingOptions={oppositeStandingOptions}
      setValue={setValue}
      errors={errors}
      onRemove={onRemove}
      clientId={clientId}
      clientOptions={clientOptions}
      onPickYuandian={onPickYuandian}
    />
  );
}

export function IntakePartiesBlock({
  kind,
  ourStanding,
  parties,
  watchedParties,
  ourStandingOptions,
  oppositeStandingOptions,
  clientId,
  clientOptions,
  setValue,
  errors,
  removeParty,
  appendParty,
  onPickYuandian,
  ocrPending,
  pleadingRef,
  onOcrFile
}: {
  kind: CategoryKind;
  ourStanding?: LitigationStanding;
  parties: Array<{ id: string }>;
  watchedParties: any[];
  ourStandingOptions: LitigationStanding[];
  oppositeStandingOptions: LitigationStanding[];
  clientId: string;
  clientOptions: Array<{ id: string; name: string }>;
  setValue: UseFormSetValue<any>;
  errors: FieldErrors<any>;
  removeParty: (index: number) => void;
  appendParty: UseFieldArrayAppend<IntakeCreateInput, "parties">;
  onPickYuandian: (candidate: EnterpriseSearchItem) => void;
  ocrPending: boolean;
  pleadingRef: RefObject<HTMLInputElement | null>;
  onOcrFile: (file: File) => void;
}) {
  const table = (mode: CategoryKind) => (
    <PartiesTable
      mode={mode}
      parties={parties}
      watchedParties={watchedParties}
      ourStanding={ourStanding}
      ourStandingOptions={ourStandingOptions}
      oppositeStandingOptions={oppositeStandingOptions}
      clientId={clientId}
      clientOptions={clientOptions}
      setValue={setValue}
      errors={errors}
      onRemove={removeParty}
      onPickYuandian={onPickYuandian}
    />
  );

  const addParty = () => appendParty(emptyPartyRow("OPPOSING_PARTY", parties.length + 1));

  if (kind === "project") {
    return <ProjectParties table={table} onAdd={addParty} />;
  }

  if (kind !== "litigation") {
    return <CounselParties table={table} />;
  }

  return (
    <LitigationParties
      table={table}
      ourStanding={ourStanding}
      onAdd={addParty}
      ocrPending={ocrPending}
      pleadingRef={pleadingRef}
      onOcrFile={onOcrFile}
    />
  );
}
