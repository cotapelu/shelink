"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface HearingBasicFieldsProps {
  hearingTitle: string;
  setHearingTitle: (v: string) => void;
  hearingStartsAt: string;
  setHearingStartsAt: (v: string) => void;
  hearingRoom: string;
  setHearingRoom: (v: string) => void;
  hearingAddress: string;
  setHearingAddress: (v: string) => void;
  procedureMissing: boolean;
}

export function HearingBasicFields({
  hearingTitle,
  setHearingTitle,
  hearingStartsAt,
  setHearingStartsAt,
  hearingRoom,
  setHearingRoom,
  hearingAddress,
  setHearingAddress,
  procedureMissing
}: HearingBasicFieldsProps) {
  return (
    <>
      <div className="space-y-1.5">
        <Label className="flex items-center gap-1 text-xs">
          Chủ đề
          <span className="text-destructive">*</span>
        </Label>
        <Input
          value={hearingTitle}
          onChange={(e) => setHearingTitle(e.target.value)}
          placeholder="vd: phiên tòa lần 1"
          disabled={procedureMissing}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1 text-xs">
            Thời gian xét xử
            <span className="text-destructive">*</span>
          </Label>
          <Input
            type="datetime-local"
            value={hearingStartsAt}
            onChange={(e) => setHearingStartsAt(e.target.value)}
            disabled={procedureMissing}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1 text-xs">
            Phòng xét xử
          </Label>
          <Input
            value={hearingRoom}
            onChange={(e) => setHearingRoom(e.target.value)}
            placeholder="vd: Phòng xét xử số 3"
            disabled={procedureMissing}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label className="flex items-center gap-1 text-xs">
          Địa điểm xét xử
        </Label>
        <Input
          value={hearingAddress}
          onChange={(e) => setHearingAddress(e.target.value)}
          placeholder="vd: số XX đường XX, Toà án XX"
          disabled={procedureMissing}
        />
      </div>
    </>
  );
}