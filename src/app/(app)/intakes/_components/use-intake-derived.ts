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
 * Giá trị dẫn xuất + hiệu ứng đồng bộ của form tạo tiếp nhận
 * (tách từ intake-sheet.tsx — CYCLE-AUTO-69). Hành vi giữ nguyên từng nhánh.
 * Mỗi hook ≤20 dòng (gate lint file .ts).
 */

import { useEffect, useMemo } from "react";
import type { UseFormSetValue } from "react-hook-form";
import type { MatterCategory, ProcedureType } from "@prisma/client";
import { agencyOptions } from "@/lib/china-regions";
import { proceduresByCategory } from "@/lib/procedures-by-category";
import { procedureToStandingOptions } from "@/lib/enums";
import type { IntakeCreateInput } from "@/server/intakes/schemas";
import { emptyPartyRow } from "./intake-form-lib";

/** Cơ quan giải quyết khớp theo địa giới */
export function useAgencyOptions(jurisdiction: string) {
  return useMemo(() => agencyOptions(jurisdiction), [jurisdiction]);
}

/** Các thủ tục có thể chọn của loại vụ hiện tại */
export function useProcedureOptions(category: MatterCategory) {
  return useMemo<ProcedureType[]>(() => proceduresByCategory[category] ?? [], [category]);
}

/** Lập trường tố tụng của ta / bên đối phương theo thủ tục đầu tiên */
export function useStandingOptions(firstProcedureType?: ProcedureType) {
  const ours = useMemo(
    () => procedureToStandingOptions(firstProcedureType, "ours"),
    [firstProcedureType]
  );
  const opposite = useMemo(
    () => procedureToStandingOptions(firstProcedureType, "opposite"),
    [firstProcedureType]
  );
  return { ours, opposite };
}

/** Khi đổi loại mà thủ tục cũ không còn hợp lệ thì xóa sạch thủ tục + lập trường */
export function useProcedureReset(
  firstProcedureType: ProcedureType | undefined,
  procedureOptions: ProcedureType[],
  setValue: UseFormSetValue<IntakeCreateInput>
) {
  useEffect(() => {
    if (firstProcedureType && !procedureOptions.includes(firstProcedureType)) {
      setValue("firstProcedureType", undefined);
      setValue("ourStanding", undefined);
    }
  }, [firstProcedureType, procedureOptions, setValue]);
}

/**
 * v0.31: Khi đổi loại thì đồng bộ dòng các bên.
 * Tư vấn / phi tố tụng / chuyên đề: chỉ giữ một dòng bên ủy quyền.
 * Tố tụng/Trọng tài: đảm bảo ít nhất một dòng bên đối ứng.
 */
export function usePartySyncOnKind({
  kind,
  watchedParties,
  appendParty,
  removeParty
}: {
  kind: "litigation" | "project" | "counsel";
  watchedParties: Array<{ role?: string }>;
  appendParty: (row: IntakeCreateInput["parties"][number]) => void;
  removeParty: (index: number) => void;
}) {
  useEffect(() => {
    if (kind === "counsel" || kind === "project") {
      for (let i = watchedParties.length - 1; i >= 1; i--) removeParty(i);
    } else if (!watchedParties.some((x) => x.role === "OPPOSING_PARTY")) {
      appendParty(emptyPartyRow("OPPOSING_PARTY", watchedParties.length + 1));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);
}

/** Đặt người phụ trách mặc định = user hiện tại khi còn trống */
export function useDefaultOwner(
  ownerUserId: string | undefined,
  fallbackId: string | undefined,
  setValue: UseFormSetValue<IntakeCreateInput>
) {
  useEffect(() => {
    if (!ownerUserId && fallbackId) setValue("ownerUserId", fallbackId);
  }, [ownerUserId, fallbackId, setValue]);
}
