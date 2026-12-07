"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { addDeadline } from "@/server/procedures/actions";

type DeadlineCategory = "LIMITATION" | "EVIDENCE" | "APPEAL" | "PERFORMANCE" | "RESPONSE" | "ENFORCEMENT" | "ARBITRATION_SET_ASIDE" | "PRESERVATION" | "CUSTOM";

const deadlineCategoryLabel: Record<DeadlineCategory, string> = {
  LIMITATION: "Thời hiệu khởi kiện",
  EVIDENCE: "Thời hạn chứng minh",
  APPEAL: "Thời hiệu kháng cáo",
  PERFORMANCE: "Thời hạn thực hiện",
  RESPONSE: "Thời hạn trả lời",
  ENFORCEMENT: "Yêu cầu thi hành",
  ARBITRATION_SET_ASIDE: "Thời hạn xin hủy án trọng tài",
  PRESERVATION: "Thời hạn bảo toàn",
  CUSTOM: "Khác"
};

function toDateInputLocal(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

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

interface AddDeadlineDialogProps {
  procedures: { id: string; label: string }[];
  defaultProcedureId: string;
  procedureMissing: boolean;
  onClose: (open: boolean) => void;
}

function DeadlineFormFields({
  procedures,
  defaultProcedureId,
  procedureMissing,
  deadlineProcedureId,
  setDeadlineProcedureId,
  deadlineTitle,
  setDeadlineTitle,
  deadlineCategory,
  setDeadlineCategory,
  deadlineDueAt,
  setDeadlineDueAt,
  deadlineBasis,
  setDeadlineBasis,
  deadlineRemindDays,
  setDeadlineRemindDays
}: {
  procedures: { id: string; label: string }[];
  defaultProcedureId: string;
  procedureMissing: boolean;
  deadlineProcedureId: string;
  setDeadlineProcedureId: (v: string) => void;
  deadlineTitle: string;
  setDeadlineTitle: (v: string) => void;
  deadlineCategory: DeadlineCategory;
  setDeadlineCategory: (v: DeadlineCategory) => void;
  deadlineDueAt: string;
  setDeadlineDueAt: (v: string) => void;
  deadlineBasis: string;
  setDeadlineBasis: (v: string) => void;
  deadlineRemindDays: number;
  setDeadlineRemindDays: (v: number) => void;
}) {
  return (
    <>
      <ImportantField label="Thủ tục" required>
        <ProcedureSelect
          value={deadlineProcedureId}
          procedures={procedures}
          disabled={procedureMissing}
          onChange={setDeadlineProcedureId}
        />
      </ImportantField>
      <ImportantField label="Tên thời hạn" required>
        <Input
          value={deadlineTitle}
          onChange={(e) => setDeadlineTitle(e.target.value)}
          placeholder="vd: hạn chứng minh / ngày hết thời hiệu kháng cáo"
          disabled={procedureMissing}
        />
      </ImportantField>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ImportantField label="Loại thời hạn">
          <Select
            value={deadlineCategory}
            onValueChange={(value: DeadlineCategory) => setDeadlineCategory(value)}
            disabled={procedureMissing}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(deadlineCategoryLabel) as DeadlineCategory[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {deadlineCategoryLabel[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </ImportantField>
        <ImportantField label="Ngày đến hạn" required>
          <Input
            type="date"
            value={deadlineDueAt}
            onChange={(e) => setDeadlineDueAt(e.target.value)}
            disabled={procedureMissing}
          />
        </ImportantField>
      </div>
      <ImportantField label="Cơ sở tính">
        <Input
          value={deadlineBasis}
          onChange={(e) => setDeadlineBasis(e.target.value)}
          placeholder="vd: ngày nhận bản án 2026-05-01 + 15 ngày"
          disabled={procedureMissing}
        />
      </ImportantField>
      <ImportantField label="Nhắc trước (ngày)">
        <Input
          type="number"
          min={0}
          max={60}
          className="font-mono tabular"
          value={deadlineRemindDays}
          onChange={(e) => setDeadlineRemindDays(Number(e.target.value))}
          disabled={procedureMissing}
        />
      </ImportantField>
    </>
  );
}

function DeadlineForm({
  procedures,
  defaultProcedureId,
  procedureMissing,
  onClose
}: AddDeadlineDialogProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [deadlineProcedureId, setDeadlineProcedureId] = useState(defaultProcedureId);
  const [deadlineTitle, setDeadlineTitle] = useState("");
  const [deadlineCategory, setDeadlineCategory] = useState<DeadlineCategory>("CUSTOM");
  const [deadlineDueAt, setDeadlineDueAt] = useState(toDateInputLocal());
  const [deadlineBasis, setDeadlineBasis] = useState("");
  const [deadlineRemindDays, setDeadlineRemindDays] = useState(3);

  useEffect(() => {
    const procId = defaultProcedureId || procedures[0]?.id || "";
    setDeadlineProcedureId(procId);
    setDeadlineTitle("");
    setDeadlineCategory("CUSTOM");
    setDeadlineDueAt(toDateInputLocal());
    setDeadlineBasis("");
    setDeadlineRemindDays(3);
  }, [defaultProcedureId, procedures]);

  function submitDeadline() {
    if (!deadlineProcedureId) {
      toast.error("Vui lòng chọn thủ tục trước");
      return;
    }
    if (!deadlineTitle.trim()) {
      toast.error("Vui lòng nhập tên thời hạn");
      return;
    }
    const dueAt = new Date(`${deadlineDueAt}T00:00:00`);
    if (Number.isNaN(dueAt.getTime())) {
      toast.error("Vui lòng nhập ngày đến hạn hợp lệ");
      return;
    }
    startTransition(async () => {
      try {
        await addDeadline({
          procedureId: deadlineProcedureId,
          title: deadlineTitle.trim(),
          category: deadlineCategory,
          dueAt,
          basis: deadlineBasis.trim(),
          remindDays: deadlineRemindDays
        });
        toast.success("Đã thêm thời hạn quan trọng");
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
      <DeadlineFormFields
        procedures={procedures}
        defaultProcedureId={defaultProcedureId}
        procedureMissing={procedureMissing}
        deadlineProcedureId={deadlineProcedureId}
        setDeadlineProcedureId={setDeadlineProcedureId}
        deadlineTitle={deadlineTitle}
        setDeadlineTitle={setDeadlineTitle}
        deadlineCategory={deadlineCategory}
        setDeadlineCategory={setDeadlineCategory}
        deadlineDueAt={deadlineDueAt}
        setDeadlineDueAt={setDeadlineDueAt}
        deadlineBasis={deadlineBasis}
        setDeadlineBasis={setDeadlineBasis}
        deadlineRemindDays={deadlineRemindDays}
        setDeadlineRemindDays={setDeadlineRemindDays}
      />
    </>
  );
}

function AddDeadlineDialogWrapper({
  procedures,
  defaultProcedureId,
  procedureMissing,
  onClose
}: AddDeadlineDialogProps) {
  return <DeadlineForm procedures={procedures} defaultProcedureId={defaultProcedureId} procedureMissing={procedureMissing} onClose={onClose} />;
}

export { AddDeadlineDialogWrapper as AddDeadlineDialog };