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

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { runConfirm, runConvert, runResubmit, validateReason } from "./intake-actions-io";

export type DialogKind = "decline" | "revision";

function useReasonDialog() {
  const [dialogKind, setDialogKind] = useState<DialogKind | null>(null);
  const [reason, setReason] = useState("");
  const openDialog = (kind: DialogKind) => {
    setReason("");
    setDialogKind(kind);
  };
  return { dialogKind, setDialogKind, openDialog, reason, setReason };
}

/** Gom toàn bộ state + side-effects của cụm action duyệt tiếp nhận. */
export function useIntakeActions(intakeId: string) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const dialog = useReasonDialog();

  const handleResubmit = () => {
    if (confirm("Xác nhận gửi lại duyệt?")) startTransition(() => runResubmit(intakeId, router));
  };
  const handleConvert = () => {
    if (confirm("Xác nhận chuyển thành vụ án chính thức? Sẽ chiếm một mã vụ án.")) {
      startTransition(() => runConvert(intakeId, router));
    }
  };
  const handleConfirm = () => {
    const kind = dialog.dialogKind;
    if (!kind || !validateReason(kind, dialog.reason)) return;
    startTransition(async () => {
      const ok = await runConfirm(intakeId, kind, dialog.reason, router);
      if (ok) dialog.setDialogKind(null);
    });
  };

  return { isPending, ...dialog, handleResubmit, handleConvert, handleConfirm };
}
