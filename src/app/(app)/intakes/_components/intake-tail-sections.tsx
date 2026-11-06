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
 * Ba khối cuối form: bên liên quan / phí / tài liệu (tách từ intake-sheet.tsx — CYCLE-AUTO-69).
 * Nhận props dạng nhóm. DOM + handler giữ nguyên (không nối `() => {}` — bài học AUTO-68).
 */

import type { RefObject } from "react";
import type { UseFormSetValue } from "react-hook-form";
import type { LitigationStanding } from "@prisma/client";
import { Section } from "./section";
import { FeeSection } from "./fee-section";
import { DocumentsSection } from "./documents-section";
import { IntakePartiesBlock } from "./intake-parties-block";
import type { CategoryKind } from "@/lib/enums";
import type { EnterpriseSearchItem } from "@/server/yuandian/enterprise";
import type { ClientOption } from "@/app/(app)/matters/_components/matters-view";

export function IntakeTailSections({
  kind,
  ourStanding,
  parties,
  watchedParties,
  ourStandingOptions,
  oppositeStandingOptions,
  clientId,
  clientOptions,
  feeType,
  contracts,
  register,
  setValue,
  errors,
  removeParty,
  appendParty,
  onPickYuandian,
  ocrPending,
  onOcrPendingChange,
  onOcrFile,
  pleadingRef,
  onContractsChange
}: {
  kind: CategoryKind;
  ourStanding?: LitigationStanding;
  parties: Array<{ id: string }>;
  watchedParties: any[];
  ourStandingOptions: LitigationStanding[];
  oppositeStandingOptions: LitigationStanding[];
  clientId: string;
  clientOptions: ClientOption[];
  feeType?: string;
  contracts: File[];
  register: any;
  setValue: UseFormSetValue<any>;
  errors: any;
  removeParty: (index: number) => void;
  appendParty: (row: any) => void;
  onPickYuandian: (candidate: EnterpriseSearchItem) => void;
  ocrPending: boolean;
  onOcrPendingChange: (pending: boolean) => void;
  onOcrFile: (file: File) => Promise<void>;
  pleadingRef: RefObject<HTMLInputElement | null>;
  onContractsChange: (files: File[]) => void;
}) {
  return (
    <>
      <IntakePartiesBlock
        kind={kind}
        ourStanding={ourStanding}
        parties={parties}
        watchedParties={watchedParties}
        ourStandingOptions={ourStandingOptions}
        oppositeStandingOptions={oppositeStandingOptions}
        clientId={clientId}
        clientOptions={clientOptions}
        setValue={setValue}
        errors={errors}
        removeParty={removeParty}
        appendParty={appendParty}
        onPickYuandian={onPickYuandian}
        ocrPending={ocrPending}
        pleadingRef={pleadingRef}
        onOcrFile={onOcrFile}
      />

      {/* 3. Phí luật sư */}
      <Section title={kind === "counsel" ? "Phí tư vấn" : "Phí luật sư"}>
        <FeeSection
          kind={kind}
          feeType={feeType as never}
          register={register}
          setValue={setValue}
          errors={errors}
        />
      </Section>

      <DocumentsSection
        contracts={contracts}
        onContractsChange={onContractsChange}
        ocrPending={ocrPending}
        onOcrPendingChange={onOcrPendingChange}
        onPleadingFile={onOcrFile}
      />
    </>
  );
}
