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
 * Luồng submit tạo tiếp nhận (tách từ intake-sheet.tsx — CYCLE-AUTO-68).
 * Hành vi giữ nguyên: guard khách hàng → createIntake → upload contracts → toast → reset → điều hướng.
 */

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createIntake } from "@/server/intakes/actions";
import type { IntakeCreateInput } from "@/server/intakes/schemas";
import { clientPartyMissing, buildIntakePayload } from "./intake-form-lib";
import { uploadContractFiles } from "./intake-submit-io";

/** Tạo tiếp nhận rồi tải hợp đồng kèm theo (thuần IO, không toast) */
async function createIntakeWithContracts(
  values: IntakeCreateInput,
  contracts: File[]
): Promise<string | undefined> {
  const res = await createIntake(values);
  if (contracts.length > 0 && res.id) await uploadContractFiles(res.id, contracts);
  return res.id;
}

/** Dọn form + thông báo + điều hướng sau khi tạo xong */
function finalizeSubmit(
  contracts: File[],
  callbacks: {
    onContractsChange: (files: File[]) => void;
    onTitleTouched: (touched: boolean) => void;
    resetForm: () => void;
    onDone: () => void;
    navigate: (id: string) => void;
  },
  id: string | undefined
) {
  toast.success(
    contracts.length > 0
      ? `Đã gửi tiếp nhận chờ duyệt, tải lên ${contracts.length} hợp đồng`
      : "Đã gửi tiếp nhận chờ duyệt"
  );
  callbacks.onContractsChange([]);
  callbacks.onTitleTouched(false);
  callbacks.resetForm();
  callbacks.onDone();
  if (id) callbacks.navigate(id);
}

/** Gửi form: không đủ khách hàng thì chặn bằng toast (như bản gốc) */
export function useIntakeSubmit(callbacks: {
  contracts: File[];
  onContractsChange: (files: File[]) => void;
  onTitleTouched: (touched: boolean) => void;
  onDone: () => void;
  resetForm: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function submit(values: IntakeCreateInput) {
    if (clientPartyMissing(values.parties)) {
      toast.warning("Vui lòng nhập khách hàng", { description: "Tên khách hàng bắt buộc" });
      return;
    }
    const payload = buildIntakePayload(values);
    startTransition(async () => {
      try {
        finalizeSubmit(
          callbacks.contracts,
          { ...callbacks, navigate: (id) => void router.push(`/intakes/${id}`) },
          await createIntakeWithContracts(payload, callbacks.contracts)
        );
      } catch (err) {
        toast.error("Tạo thất bại", {
          description: err instanceof Error ? err.message : ""
        });
      }
    });
  }

  return { isPending, submit };
}
