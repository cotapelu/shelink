"use client";

/**
 * Dialog thêm sự kiện quan trọng - entry point, delegates to type-specific dialogs.
 * Tách khỏi procedure-content.tsx để giảm complexity.
 */

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Gavel, AlertTriangle, Package, StickyNote } from "lucide-react";
import { AddHearingDialog } from "./add-hearing-dialog";
import { AddDeadlineDialog } from "./add-deadline-dialog";
import { AddExpressDialog } from "./add-express-dialog";
import { AddMemoDialog } from "./add-memo-dialog";

type ImportantFilter = "hearing" | "deadline" | "express" | "memo";

const importantTypeMeta: Record<ImportantFilter, { label: string; icon: React.ElementType }> = {
  hearing: { label: "Xét xử", icon: Gavel },
  deadline: { label: "Thời hạn", icon: AlertTriangle },
  express: { label: "Chuyển phát", icon: Package },
  memo: { label: "Ghi chú", icon: StickyNote }
};

interface ImportantItemDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  matterId: string;
  defaultType: ImportantFilter;
  procedures: { id: string; label: string }[];
  defaultProcedureId: string;
  hearingCounts: Record<string, number>;
  proceduresDetail: Record<string, { handlingAgency?: string | null; panel?: string | null; jurisdiction?: string | null }>;
}

export function ImportantItemDialog({
  open,
  onOpenChange,
  matterId,
  defaultType,
  procedures,
  defaultProcedureId,
  hearingCounts,
  proceduresDetail
}: ImportantItemDialogProps) {
  const [type, setType] = useState<ImportantFilter>(defaultType);

  const needsProcedure = type !== "express";
  const procedureMissing = needsProcedure && procedures.length === 0;
  const submitLabel = `Thêm${importantTypeMeta[type].label}`;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] max-w-2xl flex-col gap-0 p-0">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle>Thêm Quan trọng</DialogTitle>
          <DialogDescription className="text-xs">
            Chọn loại sự kiện và nhập thông tin trong một cửa sổ
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="border-b border-border px-6 py-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(importantTypeMeta) as ImportantFilter[]).map((key) => {
                const Icon = importantTypeMeta[key].icon;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setType(key)}
                    className={cn(
                      "flex h-9 items-center justify-center gap-1.5 rounded-md border px-2 text-xs transition-colors",
                      type === key
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {importantTypeMeta[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
            {procedureMissing && (
              <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700">
                Vui lòng thêm thủ tục vụ án trước, rồi mới nhập lịch xét xử, thời hạn quan trọng hoặc ghi chú khác.
              </div>
            )}

            {type === "hearing" && (
              <AddHearingDialog
                procedures={procedures}
                defaultProcedureId={defaultProcedureId}
                hearingCounts={hearingCounts}
                proceduresDetail={proceduresDetail}
                procedureMissing={procedureMissing}
                onClose={onOpenChange}
              />
            )}

            {type === "deadline" && (
              <AddDeadlineDialog
                procedures={procedures}
                defaultProcedureId={defaultProcedureId}
                procedureMissing={procedureMissing}
                onClose={onOpenChange}
              />
            )}

            {type === "express" && (
              <AddExpressDialog
                matterId={matterId}
                onClose={onOpenChange}
              />
            )}

            {type === "memo" && (
              <AddMemoDialog
                procedures={procedures}
                defaultProcedureId={defaultProcedureId}
                procedureMissing={procedureMissing}
                onClose={onOpenChange}
              />
            )}
          </div>

          <DialogFooter className="border-t border-border px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Huỷ
            </Button>
            <Button
              type="submit"
              disabled={procedureMissing}
              className="gap-1.5"
            >
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}