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

import { useSession } from "next-auth/react";
import { ArrowRight, XCircle, Loader2, Clock, RotateCcw, AlertCircle } from "lucide-react";
import type { IntakeStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { useIntakeActions, type DialogKind } from "./use-intake-actions";

const DIALOG_COPY: Record<DialogKind, { title: string; description: string; label: string; placeholder: string }> = {
  decline: {
    title: "Đánh dấu không tiếp nhận",
    description:
      "Trạng thái cuối: tiếp nhận này sẽ không chuyển thành vụ án chính thức nữa. Vẫn giữ trong lịch sử.",
    label: "Lý do không tiếp nhận",
    placeholder: "vd: có xung đột chặn với khách hiện có / khách đã rút / ngoài phạm vi nghiệp vụ..."
  },
  revision: {
    title: "Đánh dấu chờ bổ sung",
    description: "Luật sư bù đủ tài liệu có thể bấm「gửi lại duyệt」, khác với không tiếp nhận thật sự.",
    label: "Mục cần bổ sung",
    placeholder: "vd: thiếu bản scan giấy tờ / hợp đồng ủy quyền chưa ký / diễn giải xung đột lợi ích chưa đầy đủ..."
  }
};

function ResubmitBanner({ intakeId }: { intakeId: string }) {
  const { isPending, handleResubmit } = useIntakeActions(intakeId);
  return (
    <div className="flex items-center gap-2">
      <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-700">
        <AlertCircle className="h-3.5 w-3.5" />
        Chờ bổ sung: bù đủ tài liệu có thể gửi lại
      </div>
      <Button size="sm" onClick={handleResubmit} disabled={isPending} className="gap-1.5">
        {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
        Gửi lại
      </Button>
    </div>
  );
}

function WaitingBadge() {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground">
      <Clock className="h-3.5 w-3.5" />
      Chờ quản trị viên/luật sư chính duyệt
    </div>
  );
}

function ReasonDialog({
  dialogKind,
  onClose,
  reason,
  onReasonChange,
  onConfirm,
  isPending
}: {
  dialogKind: DialogKind | null;
  onClose: () => void;
  reason: string;
  onReasonChange: (value: string) => void;
  onConfirm: () => void;
  isPending: boolean;
}) {
  const copy = dialogKind ? DIALOG_COPY[dialogKind] : null;
  return (
    <Dialog open={dialogKind !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{copy?.title}</DialogTitle>
          <DialogDescription>{copy?.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="reason" className="text-xs">
            {copy?.label} *
          </Label>
          <Textarea
            id="reason"
            value={reason}
            onChange={(e) => onReasonChange(e.target.value)}
            placeholder={copy?.placeholder}
            rows={4}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            Huỷ
          </Button>
          <Button onClick={onConfirm} disabled={isPending}>
            {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Xác nhận
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function IntakeActions({
  intakeId,
  status
}: {
  intakeId: string;
  status?: IntakeStatus;
}) {
  const { data: session } = useSession();
  const {
    isPending,
    dialogKind,
    setDialogKind,
    openDialog,
    reason,
    setReason,
    handleConvert,
    handleConfirm
  } = useIntakeActions(intakeId);

  const role = session?.user?.role;
  const canApprove = role === "ADMIN" || role === "PRINCIPAL_LAWYER";

  if (status === "NEEDS_REVISION") return <ResubmitBanner intakeId={intakeId} />;
  if (!canApprove) return <WaitingBadge />;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => openDialog("revision")}
          disabled={isPending}
          className="border-amber-500/40 text-amber-700 hover:bg-amber-500/10"
        >
          <AlertCircle className="mr-1.5 h-3.5 w-3.5" />
          Cần bổ sung
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => openDialog("decline")}
          disabled={isPending}
          className="border-destructive/40 text-destructive hover:bg-destructive/10"
        >
          <XCircle className="mr-1.5 h-3.5 w-3.5" />
          Không tiếp nhận
        </Button>
        <Button size="sm" onClick={handleConvert} disabled={isPending} className="gap-1.5">
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5" />
          )}
          Chuyển thành vụ án chính thức
        </Button>
      </div>

      <ReasonDialog
        dialogKind={dialogKind}
        onClose={() => setDialogKind(null)}
        reason={reason}
        onReasonChange={setReason}
        onConfirm={handleConfirm}
        isPending={isPending}
      />
    </>
  );
}
