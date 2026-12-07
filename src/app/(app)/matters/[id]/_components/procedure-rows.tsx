"use client";

/**
 * Các component dòng hiển thị trong thẻ "Quan trọng" (procedure-content).
 * Tách khỏi procedure-content.tsx để giảm complexity và độ dài file.
 */

import { Calendar, Trash2, Check, ArrowDownToLine, ArrowUpFromLine, StickyNote } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn, daysUntil } from "@/lib/utils";
import type { Deadline, Hearing, ProcedureMemo } from "@prisma/client";
import type { ExpressItem } from "./info-extras";

type DeadlineRowItem = Deadline & { procLabel: string };
type HearingRowItem = Hearing & { procLabel: string };
type MemoRowItem = ProcedureMemo & { procLabel: string };

const deadlineCategoryLabel: Record<string, string> = {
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

function ProcTag({ label }: { label: string }) {
  return (
    <Badge
      variant="outline"
      className="shrink-0 border-border bg-muted/40 px-1 text-[9px] font-normal text-muted-foreground"
    >
      {label}
    </Badge>
  );
}

function DeadlineStatusContent({ d }: { d: DeadlineRowItem }) {
  const days = daysUntil(d.dueAt);
  if (d.completed) return "Đã hoàn thành";
  if (days < 0) return <span className="text-destructive">Quá hạn {-days}d</span>;
  if (days === 0) return <span className="text-[#FBBF24]">Hôm nay</span>;
  if (days <= d.remindDays) return <span className="text-[#FBBF24]">{days}d</span>;
  return <span>{days}d</span>;
}

function DeadlineTitle({ d, multiProc }: { d: DeadlineRowItem; multiProc: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <span
        className={cn(
          "truncate text-[12.5px] font-medium",
          d.completed && "line-through text-muted-foreground"
        )}
      >
        {d.title}
      </span>
      <Badge variant="outline" className="h-5 shrink-0 px-1.5 text-[9px]">
        {deadlineCategoryLabel[d.category] ?? d.category}
      </Badge>
      {multiProc && <ProcTag label={d.procLabel} />}
    </div>
  );
}

function DeadlineTimeInfo({ d }: { d: DeadlineRowItem }) {
  return (
    <div className="flex flex-col items-end gap-1 text-right">
      <div className="font-mono text-xs tabular">
        <DeadlineStatusContent d={d} />
      </div>
      <div className="font-mono text-[10px] text-muted-foreground tabular">
        {new Date(d.dueAt).toLocaleDateString("zh-CN")}
      </div>
    </div>
  );
}

export function DeadlineRow({
  d,
  multiProc,
  onToggle,
  onDelete,
  pending,
  canManage
}: {
  d: DeadlineRowItem;
  multiProc: boolean;
  onToggle: () => void;
  onDelete: () => void;
  pending: boolean;
  canManage: boolean;
}) {
  return (
    <li
      className={cn(
        "group flex items-center gap-3 py-2 text-xs transition-colors",
        d.completed && "opacity-50"
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        disabled={pending || !canManage}
        className={cn(
          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
          d.completed
            ? "border-primary bg-primary text-primary-foreground"
            : "border-input hover:border-primary"
        )}
        aria-label={d.completed ? "Đánh dấu chưa hoàn thành" : "Đánh dấu hoàn thành"}
      >
        {d.completed && <Check className="h-2.5 w-2.5" />}
      </button>

      <div className="flex-1 overflow-hidden">
        <DeadlineTitle d={d} multiProc={multiProc} />
        {d.basis && (
          <div className="mt-0.5 text-[11px] text-muted-foreground">{d.basis}</div>
        )}
      </div>

      <DeadlineTimeInfo d={d} />

      {canManage && (
        <button
          type="button"
          onClick={onDelete}
          className="opacity-0 transition-opacity group-hover:opacity-100"
          aria-label="Xóa"
        >
          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
        </button>
      )}
    </li>
  );
}

export function HearingRow({
  h,
  multiProc,
  onDelete,
  canManage
}: {
  h: HearingRowItem;
  multiProc: boolean;
  onDelete: () => void;
  canManage: boolean;
}) {
  const upcoming = new Date(h.startsAt) > new Date();
  return (
    <li className="group flex items-center gap-3 py-2 text-xs">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Calendar className="h-3.5 w-3.5" strokeWidth={1.8} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[12.5px] font-medium">{h.title}</span>
          {multiProc && <ProcTag label={h.procLabel} />}
        </div>
        <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
          {h.room || h.address || h.judge
            ? [h.room, h.address, h.judge].filter(Boolean).join(" · ")
            : "Chưa điền thông tin tòa án"}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 text-right">
        <Badge variant="outline" className="h-5 px-1.5 text-[9px]">
          {upcoming ? "Chưa diễn ra" : "Đã diễn ra"}
        </Badge>
        <span className="font-mono text-[10px] tabular text-muted-foreground">
          {new Date(h.startsAt).toLocaleString("zh-CN", {
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
          })}
        </span>
      </div>
      {canManage && (
        <button
          type="button"
          onClick={onDelete}
          className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
        >
          <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
        </button>
      )}
    </li>
  );
}

export function ExpressRow({
  item,
  onDelete,
  canManage
}: {
  item: ExpressItem;
  onDelete: () => void;
  canManage: boolean;
}) {
  const isOutbound = item.direction === "OUTBOUND";
  return (
    <li className="group flex items-center gap-3 py-2 text-xs">
      <span
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md",
          isOutbound
            ? "bg-orange-500/10 text-orange-600"
            : "bg-emerald-500/10 text-emerald-600"
        )}
      >
        {isOutbound ? (
          <ArrowUpFromLine className="h-3.5 w-3.5" strokeWidth={1.8} />
        ) : (
          <ArrowDownToLine className="h-3.5 w-3.5" strokeWidth={1.8} />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[12.5px] font-medium">{item.purpose}</span>
          <Badge variant="outline" className="h-5 shrink-0 px-1.5 text-[9px]">
            {isOutbound ? "Gửi đi" : "Nhận"}
          </Badge>
        </div>
        <div className="mt-0.5 truncate font-mono text-[11px] tabular text-muted-foreground">
          {item.companyCode ?? "Chờ nhận dạng"} · {item.trackingNo}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 text-right">
        <div className="max-w-[96px] truncate text-[11px] text-foreground/80">
          {item.lastState ?? "Chờ theo dõi"}
        </div>
        <div className="font-mono text-[10px] tabular text-muted-foreground">
          {item.lastUpdateAt
            ? new Date(item.lastUpdateAt).toLocaleDateString("zh-CN")
            : new Date(item.createdAt).toLocaleDateString("zh-CN")}
        </div>
      </div>
      {canManage && (
        <button
          type="button"
          onClick={onDelete}
          className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
          aria-label="Xóa"
        >
          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
        </button>
      )}
    </li>
  );
}

export function MemoRow({
  memo,
  multiProc,
  onDelete,
  canManage
}: {
  memo: MemoRowItem;
  multiProc: boolean;
  onDelete: () => void;
  canManage: boolean;
}) {
  return (
    <li className="group flex items-start gap-3 py-2 text-xs">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <StickyNote className="h-3.5 w-3.5" strokeWidth={1.8} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="whitespace-pre-wrap break-words text-[12.5px] leading-relaxed">
          {memo.content}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          {multiProc && <ProcTag label={memo.procLabel} />}
          <span className="font-mono tabular">
            {new Date(memo.createdAt).toLocaleDateString("zh-CN")}
          </span>
        </div>
      </div>
      {canManage && (
        <button
          type="button"
          onClick={onDelete}
          className="mt-1 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
          aria-label="Xóa"
        >
          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
        </button>
      )}
    </li>
  );
}