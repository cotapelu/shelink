"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { parseSummons } from "@/server/ai/parse-summons";
import { addHearing } from "@/server/procedures/actions";

const CN_NUM: Record<number, string> = {
  1: "1", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9", 10: "10"
};

function toDateTimeInput(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

interface HearingFormProps {
  procedures: { id: string; label: string }[];
  defaultProcedureId: string;
  hearingCounts: Record<string, number>;
  proceduresDetail: Record<string, { handlingAgency?: string | null; panel?: string | null; jurisdiction?: string | null }>;
  procedureMissing: boolean;
  onClose: (open: boolean) => void;
  onSummonsUpload: (file: File) => void;
}

export function HearingForm({
  procedures,
  defaultProcedureId,
  hearingCounts,
  proceduresDetail,
  procedureMissing,
  onClose,
  onSummonsUpload
}: HearingFormProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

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
    onSummonsUpload(file);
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

  return { hearingProcedureId, setHearingProcedureId, hearingTitle, setHearingTitle, hearingStartsAt, setHearingStartsAt, hearingRoom, setHearingRoom, hearingAddress, setHearingAddress, hearingJudge, setHearingJudge, hearingContact, setHearingContact, hearingNotes, setHearingNotes, autoHearingTitle, handleSummonsUpload, submitHearing };
}