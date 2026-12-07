"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { addProcedureMemo } from "@/server/procedures/actions";

function ProcedureSelect({
  value,
  procedures,
  disabled,
  onChange
}: {
  value: string;
  procedures: { id: string; label: string }[];
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger>
        <SelectValue placeholder="Chọn thủ tục" />
      </SelectTrigger>
      <SelectContent>
        {procedures.map((p) => (
          <SelectItem key={p.id} value={p.id}>
            {p.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ImportantField({
  label,
  required,
  children
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1 text-xs">
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
    </div>
  );
}

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface AddMemoDialogProps {
  procedures: { id: string; label: string }[];
  defaultProcedureId: string;
  procedureMissing: boolean;
  onClose: (open: boolean) => void;
}

function MemoForm({ procedures, defaultProcedureId, procedureMissing, onClose }: AddMemoDialogProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [memoProcedureId, setMemoProcedureId] = useState(defaultProcedureId);
  const [memoContent, setMemoContent] = useState("");

  useEffect(() => {
    const procId = defaultProcedureId || procedures[0]?.id || "";
    setMemoProcedureId(procId);
    setMemoContent("");
  }, [defaultProcedureId, procedures]);

  function submitMemo() {
    if (!memoProcedureId) {
      toast.error("Vui lòng chọn thủ tục trước");
      return;
    }
    if (!memoContent.trim()) {
      toast.error("Vui lòng nhập nội dung ghi chú");
      return;
    }
    startTransition(async () => {
      try {
        await addProcedureMemo({
          procedureId: memoProcedureId,
          content: memoContent.trim()
        });
        toast.success("Đã thêm ghi chú khác");
        onClose(false);
        router.refresh();
      } catch (err) {
        toast.error("Thêm thất bại", {
          description: err instanceof Error ? err.message : ""
        });
      }
    });
  }

  return (
    <>
      <ImportantField label="Thủ tục" required>
        <ProcedureSelect
          value={memoProcedureId}
          procedures={procedures}
          disabled={procedureMissing}
          onChange={setMemoProcedureId}
        />
      </ImportantField>
      <ImportantField label="Nội dung ghi chú" required>
        <Textarea
          rows={6}
          value={memoContent}
          onChange={(e) => setMemoContent(e.target.value)}
          placeholder="Nhập nội dung ghi chú..."
          disabled={procedureMissing}
        />
      </ImportantField>
    </>
  );
}

function AddMemoDialogWrapper({
  procedures,
  defaultProcedureId,
  procedureMissing,
  onClose
}: AddMemoDialogProps) {
  return <MemoForm procedures={procedures} defaultProcedureId={defaultProcedureId} procedureMissing={procedureMissing} onClose={onClose} />;
}

export { AddMemoDialogWrapper as AddMemoDialog };