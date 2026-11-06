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
"use client";

import { useState, useRef } from "react";
import { useForm, useFieldArray, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Section } from "./section";
import { matterCategoryKind, type CategoryKind } from "@/lib/enums";
import { intakeCreateSchema, type IntakeCreateInput } from "@/server/intakes/schemas";
import { CauseRecommendationDialog } from "./cause-recommendation-dialog";
import { CauseAiManualDialog } from "@/app/(app)/matters/_components/cause-ai-manual-dialog";
import { useAutoTitleSuggestion } from "./use-auto-title";
import { useIntakeFormStates } from "./use-intake-form-states";
import { useIntakeSubmit } from "./use-intake-submit";
import { useIntakeYuandian } from "./use-intake-yuandian";
import {
  useAgencyOptions,
  useProcedureOptions,
  useStandingOptions,
  useProcedureReset,
  usePartySyncOnKind,
  useDefaultOwner
} from "./use-intake-derived";
import { IntakeKindFields } from "./intake-kind-fields";
import { IntakeTailSections } from "./intake-tail-sections";
import { IntakeBasicFields } from "./intake-basic-fields";
import type { Colleague } from "./intake-nonlitigation-fields";
import { IntakeSheetFooter, IntakeSheetHeader } from "./intake-sheet-chrome";
import { useIntakeCauseAi } from "./use-intake-cause-ai";
import { usePleadingOcr } from "./use-pleading-ocr";
import { INTAKE_DEFAULTS } from "./intake-form-lib";
import { useIntakeFormValues } from "./use-intake-form-values";

import type { ClientOption } from "@/app/(app)/matters/_components/matters-view";

export type { Colleague };
export type { ClientOption };

export function IntakeSheet({
  open,
  onOpenChange,
  clientOptions,
  colleagues
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  clientOptions: ClientOption[];
  colleagues: Colleague[];
}) {
 const { data: session } = useSession();
  const [contracts, setContracts] = useState<File[]>([]);
  const pleadingRef = useRef<HTMLInputElement>(null);
  const [aiManualOpen, setAiManualOpen] = useState(false);

  const methods = useForm<IntakeCreateInput>({
    resolver: zodResolver(intakeCreateSchema),
    defaultValues: { ...INTAKE_DEFAULTS, ownerUserId: session?.user?.id ?? "" }
  });
  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors }
  } = methods;

  const { fields: parties, append: appendParty, remove: removeParty } = useFieldArray({
    control,
    name: "parties"
  });

  const watched = useIntakeFormStates(control);
  const {
    category,
    firstProcedureType,
    clientId,
    feeType,
    ownerUserId,
    receivedAt,
    jurisdiction,
    firstAgency: firstAgencyWatched,
    ourStanding,
    parties: watchedParties,
    causeFreeText,
    claimAmount,
    claimDescription,
    causeId: causeIdWatched
  } = watched;

  // v0.31: Loại vụ quyết định cấu trúc form (tố tụng/trọng tài vs phi tố tụng/chuyên đề vs tư vấn)
  const kind: CategoryKind = matterCategoryKind(category);
  const nameLabel =
    kind === "counsel" ? "Tên vấn đề tư vấn" : kind === "project" ? "Tên dự án" : "Tên vụ án";

  const agencyOpts = useAgencyOptions(jurisdiction);
  const procedureOptions = useProcedureOptions(category);
  const { ours: ourStandingOptions, opposite: oppositeStandingOptions } =
    useStandingOptions(firstProcedureType);

  // Truyền control/setValue trực tiếp: hook này gọi ở component body, NGOÀI
  // <FormProvider> render bên dưới, nên useFormContext trả null
  const { setTitleTouched } = useAutoTitleSuggestion({
    control: methods.control,
    setValue: methods.setValue
  });

  // AI gợi ý nguyên nhân (dialog + luồng chọn)
  const causeAi = useIntakeCauseAi((id) => setValue("causeId", id, { shouldDirty: true }));

  // OCR đơn khởi kiện: bên đối phương / người thứ ba nối tiếp sau dòng đang có
  const pleadingOcr = usePleadingOcr({
    setValue,
    appendParty,
    partyCounts: () => ({
      opposite: (watchedParties ?? []).filter((x) => x?.role === "OPPOSING_PARTY").length,
      third: (watchedParties ?? []).filter((x) => x?.role === "THIRD_PARTY").length
    }),
    watched: {
      category,
      causeId: causeIdWatched,
      causeFreeText,
      claimAmount,
      claimDescription,
      firstAgency: firstAgencyWatched
    },
    onSuggestCause: (cat, text) => void causeAi.trigger(cat, text)
  });

  useProcedureReset(firstProcedureType, procedureOptions, setValue);
  usePartySyncOnKind({
    kind,
    watchedParties: (watchedParties ?? []) as { role?: string }[],
    appendParty,
    removeParty
  });
  useDefaultOwner(ownerUserId, session?.user?.id, setValue);

  const { isPending, submit: onSubmit } = useIntakeSubmit({
    contracts,
    onContractsChange: setContracts,
    onTitleTouched: setTitleTouched,
    onDone: () => onOpenChange(false),
    resetForm: () => reset({ ...INTAKE_DEFAULTS, ownerUserId: session?.user?.id ?? "" })
  });

  const { pickYuandian: handlePickYuandian } = useIntakeYuandian({
    setValue,
    firstPartyContactName: watchedParties[0]?.contactName
  });

  const { kindValues, aiContextHints } = useIntakeFormValues(watched, watched);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[92vw] max-w-[780px] flex-col gap-0 overflow-hidden border-border bg-background p-0 shadow-2xl">
        <IntakeSheetHeader />
        <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto bg-muted/35 px-6 py-5">
            {/* ① Thông tin cơ bản (dùng chung: loại / tên / tiếp nhận / phụ trách)*/}
            <Section title="Thông tin cơ bản" required>
              <IntakeBasicFields
                category={category}
                receivedAt={receivedAt}
                nameLabel={nameLabel}
                titleError={errors.title?.message}
                register={register}
                setValue={setValue}
                onTitleTouched={() => setTitleTouched(true)}
              />

              {/* Thông tin riêng theo loại vụ: tố tụng/trọng tài | dự án | tư vấn */}
              <IntakeKindFields
                kind={kind}
                values={kindValues}
                procedureOptions={procedureOptions}
                agencyOpts={agencyOpts}
                colleagues={colleagues}
                register={register}
                setValue={setValue}
                errors={errors}
                onCauseName={() => {}}
              />
            </Section>

            <IntakeTailSections
              kind={kind}
              ourStanding={ourStanding}
              parties={parties}
              watchedParties={watchedParties}
              ourStandingOptions={ourStandingOptions}
              oppositeStandingOptions={oppositeStandingOptions}
              clientId={clientId}
              clientOptions={clientOptions}
              feeType={feeType}
              contracts={contracts}
              register={register}
              setValue={setValue}
              errors={errors}
              removeParty={removeParty}
              appendParty={appendParty}
              onPickYuandian={handlePickYuandian}
              ocrPending={pleadingOcr.pending}
              onOcrPendingChange={pleadingOcr.setPending}
              onOcrFile={(f) => pleadingOcr.run(f, pleadingRef)}
              pleadingRef={pleadingRef}
              onContractsChange={setContracts}
            />
          </div>

          <IntakeSheetFooter
            pending={isPending}
            onCancel={() => onOpenChange(false)}
            onSubmit={() => handleSubmit(onSubmit)()}
          />
        </form>
        </FormProvider>
      </DialogContent>
      <CauseRecommendationDialog
        open={causeAi.open}
        loading={causeAi.loading}
        candidates={causeAi.candidates}
        errorMessage={causeAi.error}
        onSelect={causeAi.select}
        onOpenChange={causeAi.setOpen}
        onRetry={causeAi.retry}
      />
      <CauseAiManualDialog
        open={aiManualOpen}
        onOpenChange={setAiManualOpen}
        category={category}
        contextHints={aiContextHints}
        onSelect={causeAi.select}
      />
    </Dialog>
  );
}
