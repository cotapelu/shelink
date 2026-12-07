"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ScanText, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { addHearing } from "@/server/procedures/actions";
import { parseSummons } from "@/server/ai/parse-summons";
import { HearingSummonsUpload } from "./hearing-summons-upload";
import { HearingBasicFields } from "./hearing-basic-fields";
import { HearingCourtFields } from "./hearing-court-fields";

const CN_NUM: Record<number, string> = {
  1: "1", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9", 10: "10"
};

function toDateTimeInput(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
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

interface AddHearingDialogProps {
  procedures: { id: string; label: string }[];
  defaultProcedureId: string;
  hearingCounts: Record<string, number>;
  proceduresDetail: Record<string, { handlingAgency?: string | null; panel?: string | null; jurisdiction?: string | null }>;
  procedureMissing: boolean;
  onClose: (open: boolean) => void;
}

export function AddHearingDialog({
  procedures,
  defaultProcedureId,
  hearingCounts,
  proceduresDetail,
  procedureMissing,
  onClose
}: AddHearingDialogProps) {
  const router = useRouter();
  const [summonsPending, startSummons] = useTransition();
  const [, startTransition] = useTransition();
  const summonsRef = useRef<HTMLInputElement>(null);

  const [hearingProcedureId, setHearingProcedureId] = useState(defaultProcedureId);
  const [hearingTitle, setHearingTitle] = useState("");
  const [hearingStartsAt, setHearingStartsAt] = useState(toDateTimeInput());
  const [hearingRoom, setHearingRoom] = useState("");
  const [hearingAddress, setHearingAddress] = useState("");
  const [hearingJudge, setHearingJudge] = useState("");
  const [hearingContact, setHearingContact] = useState("");
  const [hearingNotes, setHearingNotes] = useState("");

  useEffect(() => {
    const procId = defaultProcedureId || procedures[0]?.id || "";
    const proc = procedures.find((p) => p.id === procId);
    const count = (hearingCounts[procId] ?? 0) + 1;
    const numStr = CN_NUM[count] ?? String(count);
    setHearingProcedureId(procId);
    setHearingTitle(proc ? `${proc.label}lần xét xử thứ ${numStr}` : "");
    setHearingStartsAt(toDateTimeInput());
    setHearingRoom("");
    setHearingAddress("");
    setHearingJudge("");
    setHearingContact("");
    setHearingNotes("");
  }, [defaultProcedureId, procedures, hearingCounts]);

  function autoHearingTitle(procId: string) {
    const proc = procedures.find((p) => p.id === procId);
    if (!proc) return;
    const count = (hearingCounts[procId] ?? 0) + 1;
    const numStr = CN_NUM[count] ?? String(count);
    setHearingTitle(`${proc.label}lần xét xử thứ ${numStr}`);
  }

  function handleSummonsUpload(file: File) {
    startSummons(async () => {
      try {
        const fd = new FormData();
        fd.append("file", file);
        const result = await parseSummons(fd);
        if (result.hearingDate && result.hearingTime) {
          setHearingStartsAt(`${result.hearingDate}T${result.hearingTime}`);
        } else if (result.hearingDate) {
          setHearingStartsAt(`${result.hearingDate}T09:00`);
        }
        if (result.courtRoom) setHearingRoom(result.courtRoom);
        if (result.judge) setHearingJudge(result.judge);
        if (result.caseNumber || result.parties) {
          const parts: string[] = [];
          if (result.caseNumber) parts.push(`Số án: ${result.caseNumber}`);
          if (result.parties?.length) parts.push(`Các bên: ${result.parties.join(", ")}`);
          setHearingNotes(parts.join("\n"));
        }
        toast.success("Đã nhận diện giấy triệu tập, vui lòng kiểm tra");
      } catch (err) {
        toast.error("Nhận diện giấy triệu tập thất bại", {
          description: err instanceof Error ? err.message : "vui lòng nhập tay"
        });
      } finally {
        if (summonsRef.current) summonsRef.current.value = "";
      }
    });
  }

  function submitHearing() {
    if (!hearingProcedureId) {
      toast.error("Vui lòng chọn thủ tục trước");
      return;
    }
    if (!hearingTitle.trim()) {
      toast.error("Vui lòng nhập chủ đề phiên tòa");
      return;
    }
    const startsAt = new Date(hearingStartsAt);
    if (Number.isNaN(startsAt.getTime())) {
      toast.error("Vui lòng nhập thời gian phiên tòa hợp lệ");
      return;
    }
    startTransition(async () => {
      try {
        await addHearing({
          procedureId: hearingProcedureId,
          title: hearingTitle.trim(),
          startsAt,
          endsAt: undefined,
          room: hearingRoom.trim(),
          address: hearingAddress.trim(),
          judge: hearingJudge.trim(),
          contact: hearingContact.trim(),
          notes: hearingNotes.trim()
        });
        toast.success("Đã thêm lịch xét xử");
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
      <HearingSummonsUpload
        procedureMissing={procedureMissing}
        onUpload={handleSummonsUpload}
      />
      <HearingBasicFields
        hearingTitle={hearingTitle}
        setHearingTitle={setHearingTitle}
        hearingStartsAt={hearingStartsAt}
        setHearingStartsAt={setHearingStartsAt}
        hearingRoom={hearingRoom}
        setHearingRoom={setHearingRoom}
        hearingAddress={hearingAddress}
        setHearingAddress={setHearingAddress}
        procedureMissing={procedureMissing}
      />
      <HearingCourtFields
        procedures={procedures}
        proceduresDetail={proceduresDetail}
        procedureMissing={procedureMissing}
        hearingProcedureId={hearingProcedureId}
        setHearingProcedureId={setHearingProcedureId}
        hearingJudge={hearingJudge}
        setHearingJudge={setHearingJudge}
        hearingContact={hearingContact}
        setHearingContact={setHearingContact}
        hearingNotes={hearingNotes}
        setHearingNotes={setHearingNotes}
        autoHearingTitle={autoHearingTitle}
      />
    </>
  );
}