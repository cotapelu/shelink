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
 * Chọn doanh nghiệp từ nguồn tra cứu rồi điền chi tiết (tách từ intake-sheet.tsx — CYCLE-AUTO-68/69).
 * Hành vi giữ nguyên: set 5 trường cơ bản → gọi API lấy chi tiết → điền địa chỉ/đại diện → toast.
 */

import type { Path, UseFormSetValue } from "react-hook-form";
import { toast } from "sonner";
import { getEnterpriseDetail, type EnterpriseSearchItem } from "@/server/yuandian/enterprise";
import type { IntakeCreateInput } from "@/server/intakes/schemas";
import { yuandianClientValues, yuandianDetailOps, yuandianDetailMessage } from "./intake-form-lib";

/** Lấy chi tiết doanh nghiệp rồi điền các trường còn trống (thuần IO) */
async function fetchAndFillDetail(
  candidate: EnterpriseSearchItem,
  deps: {
    setValue: UseFormSetValue<IntakeCreateInput>;
    firstPartyContactName: string | undefined;
    toastId: string | number;
  }
) {
  try {
    const res = await getEnterpriseDetail(candidate.id);
    for (const op of yuandianDetailOps(res.info, deps.firstPartyContactName)) {
      deps.setValue(op.field as Path<IntakeCreateInput>, op.value, { shouldDirty: true });
    }
    toast[res.info ? "success" : "info"](
      yuandianDetailMessage(Boolean(res.info), res.info?.legalRep ?? ""),
      { id: deps.toastId }
    );
  } catch {
    toast.error("Lấy thông tin doanh nghiệp thất bại, vui lòng bổ sung tay", { id: deps.toastId });
  }
}

export function useIntakeYuandian(deps: {
  setValue: UseFormSetValue<IntakeCreateInput>;
  firstPartyContactName: string | undefined;
}) {
  /** Chọn doanh nghiệp: điền 5 trường cơ bản ngay, không cần chờ API */
  function applyCandidate(candidate: EnterpriseSearchItem) {
    for (const f of yuandianClientValues(candidate)) {
      deps.setValue(f.field as Path<IntakeCreateInput>, f.value, {
        shouldDirty: true,
        shouldValidate: Boolean(f.shouldValidate)
      });
    }
  }

  async function pickYuandian(candidate: EnterpriseSearchItem) {
    applyCandidate(candidate);
    const tid = toast.loading("Đang lấy thông tin chi tiết doanh nghiệp...", { duration: 10_000 });
    await fetchAndFillDetail(candidate, { ...deps, toastId: tid });
  }

  return { pickYuandian };
}
