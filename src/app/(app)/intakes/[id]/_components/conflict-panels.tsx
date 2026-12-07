/*
 * Các panel con của khối tra cứu xung đột: tổng quan, gợi ý cùng tên / trùng số giấy tờ,
 * và bảng kết luận. Tách khỏi conflict-section.tsx để mỗi hàm nhỏ, rõ trách nhiệm.
 */
"use client";

import Link from "next/link";
import { Info, AlertTriangle, ExternalLink, HelpCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { InfoBar, conclusionLabel } from "./conflict-hit-card";
import type { LatestCheck } from "./conflict-section";

export function CheckSummary({ latestCheck }: { latestCheck: NonNullable<LatestCheck> }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/20 p-2.5 text-[12px]">
      <span className="font-mono text-[11px] text-muted-foreground">
        {new Date(latestCheck.checkedAt).toLocaleString("vi-VN")}
      </span>
      <span className="text-muted-foreground">·</span>
      <span>
        Khớp xung đột{" "}
        <span className="font-mono text-foreground">{latestCheck.hits.length}</span>
      </span>
      <Badge
        variant="outline"
        className={cn(
          "ml-1 text-[10px]",
          latestCheck.conclusion === "SAME_SUBJECT" && "border-destructive/40 text-destructive",
          latestCheck.conclusion === "DIFFERENT" && "border-[#65A30D]/40 text-[#65A30D]",
          latestCheck.conclusion === "NEED_INFO" && "border-amber-500/40 text-amber-600"
        )}
      >
        {conclusionLabel[latestCheck.conclusion]}
      </Badge>
      {latestCheck.decidedBy && (
        <span className="ml-auto text-[11px] text-muted-foreground">
          {latestCheck.decidedBy.name} ·{" "}
          {latestCheck.decidedAt ? new Date(latestCheck.decidedAt).toLocaleDateString("vi-VN") : ""}
        </span>
      )}
    </div>
  );
}

export function SameNameHints({ items }: { items: { clientId: string; name: string }[] }) {
  if (items.length === 0) return null;
  return (
    <InfoBar
      icon={<Info className="h-3.5 w-3.5" />}
      tone="info"
      text={`Kho khách đã có ${items.length} bản ghi cùng tên (chỉ gợi ý, không phải xung đột)`}
    >
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {items.map((c) => (
          <Link
            key={c.clientId}
            href={`/clients/${c.clientId}`}
            className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5 text-[11px] hover:border-primary/40 hover:text-primary"
          >
            {c.name}
            <ExternalLink className="h-2.5 w-2.5" />
          </Link>
        ))}
      </div>
    </InfoBar>
  );
}

export function IdMatchedHints({ items }: { items: { clientId: string; name: string; idNumber: string }[] }) {
  if (items.length === 0) return null;
  return (
    <InfoBar
      icon={<AlertTriangle className="h-3.5 w-3.5" />}
      tone="warn"
      text={`CMND / mã số thuế khớp chính xác với ${items.length} bản ghi trong kho khách, vui lòng kiểm tra thủ công có cùng chủ thể`}
    >
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {items.map((c) => (
          <Link
            key={c.clientId}
            href={`/clients/${c.clientId}`}
            className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-700 hover:bg-amber-500/15"
          >
            {c.name} <span className="font-mono opacity-60">{c.idNumber}</span>
            <ExternalLink className="h-2.5 w-2.5" />
          </Link>
        ))}
      </div>
    </InfoBar>
  );
}

const CONCLUSION_BUTTONS = [
  { value: "SAME_SUBJECT", label: "Có xung đột (không tiếp nhận)", className: "text-destructive border-destructive/40 hover:bg-destructive/10" },
  { value: "DIFFERENT", label: "Có thể tiếp nhận", className: "border-[#65A30D]/40 text-[#65A30D] hover:bg-[#65A30D]/10" },
  { value: "NEED_INFO", label: "Thông tin chưa đủ, chờ bổ sung", className: "" }
] as const;

export function ConclusionPanel({
  conclusionNote,
  onNoteChange,
  onSetConclusion,
  isPending
}: {
  conclusionNote: string;
  onNoteChange: (value: string) => void;
  onSetConclusion: (conclusion: "SAME_SUBJECT" | "DIFFERENT" | "NEED_INFO") => void;
  isPending: boolean;
}) {
  return (
    <div className="rounded-md border border-border bg-background p-3">
      <div className="mb-2 flex items-center gap-2">
        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
        <h3 className="text-[13px] font-medium">Đánh dấu kết luận</h3>
      </div>
      <Textarea
        value={conclusionNote}
        onChange={(e) => onNoteChange(e.target.value)}
        placeholder="Bổ sung (vd: đã đối chiếu xác nhận khác chủ thể; hoặc đã công bố rủi ro và có đồng ý bằng văn bản)"
        rows={2}
        className="mb-2 text-[12px]"
      />
      <div className="flex flex-wrap gap-2">
        {CONCLUSION_BUTTONS.map((btn) => (
          <Button
            key={btn.value}
            variant="outline"
            size="sm"
            onClick={() => onSetConclusion(btn.value)}
            disabled={isPending}
            className={btn.className}
          >
            {btn.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

export function NoHitsNotice() {
  return (
    <div className="rounded-md border border-[#65A30D]/30 bg-[#65A30D]/10 p-3 text-sm">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 text-[#65A30D]" />
        <span className="text-foreground">Không khớp vụ án lịch sử, hệ thống đã đánh dấu có thể tiếp nhận</span>
      </div>
    </div>
  );
}

