"use client";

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

interface HearingCourtFieldsProps {
  procedures: { id: string; label: string }[];
  proceduresDetail: Record<string, { handlingAgency?: string | null; panel?: string | null; jurisdiction?: string | null }>;
  procedureMissing: boolean;
  hearingProcedureId: string;
  setHearingProcedureId: (v: string) => void;
  hearingJudge: string;
  setHearingJudge: (v: string) => void;
  hearingContact: string;
  setHearingContact: (v: string) => void;
  hearingNotes: string;
  setHearingNotes: (v: string) => void;
  autoHearingTitle: (procId: string) => void;
}

export function HearingCourtFields({
  procedures,
  proceduresDetail,
  procedureMissing,
  hearingProcedureId,
  setHearingProcedureId,
  hearingJudge,
  setHearingJudge,
  hearingContact,
  setHearingContact,
  hearingNotes,
  setHearingNotes,
  autoHearingTitle
}: HearingCourtFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1 text-xs">
            Thủ tục
            <span className="text-destructive">*</span>
          </Label>
          <Select
            value={hearingProcedureId || undefined}
            onValueChange={(value) => {
              setHearingProcedureId(value);
              autoHearingTitle(value);
            }}
            disabled={procedureMissing}
          >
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
        </div>
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1 text-xs">
            Toà xét xử
          </Label>
          <Input
            readOnly
            value={proceduresDetail[hearingProcedureId]?.handlingAgency ?? "—"}
            className="bg-muted/50 text-muted-foreground"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1 text-xs">
            Chủ tọa / Trọng tài viên
          </Label>
          <Input
            value={hearingJudge}
            onChange={(e) => setHearingJudge(e.target.value)}
            disabled={procedureMissing}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1 text-xs">
            Liên hệ
          </Label>
          <Input
            value={hearingContact}
            onChange={(e) => setHearingContact(e.target.value)}
            placeholder="SĐT thẩm phán / thư ký"
            disabled={procedureMissing}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label className="flex items-center gap-1 text-xs">
          Ghi chú
        </Label>
        <Textarea
          rows={4}
          value={hearingNotes}
          onChange={(e) => setHearingNotes(e.target.value)}
          disabled={procedureMissing}
        />
      </div>
    </>
  );
}