"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";

const PRIORITY_STYLE: Record<string, { bg: string; text: string }> = {
  LOW: { bg: "bg-slate-500/15", text: "text-slate-300" },
  MEDIUM: { bg: "bg-blue-500/15", text: "text-blue-300" },
  HIGH: { bg: "bg-amber-500/15", text: "text-amber-300" },
  URGENT: { bg: "bg-red-500/15", text: "text-red-300" }
};

const CHANNEL_LABELS: Record<string, string> = {
  EMAIL: "Email",
  PHONE: "Điện thoại",
  PORTAL: "Cổng khách",
  CHAT: "Chat",
  WALK_IN: "Trực tiếp",
  OTHER: "Khác"
};

const STATUS_STYLE: Record<string, { bg: string; text: string }> = {
  OPEN: { bg: "bg-sky-500/15", text: "text-sky-300" },
  IN_PROGRESS: { bg: "bg-blue-500/15", text: "text-blue-300" },
  WAITING_CUSTOMER: { bg: "bg-amber-500/15", text: "text-amber-300" },
  RESOLVED: { bg: "bg-emerald-500/15", text: "text-emerald-300" },
  CLOSED: { bg: "bg-slate-500/15", text: "text-slate-300" },
  CANCELLED: { bg: "bg-red-500/15", text: "text-red-300" }
};

interface TicketHeaderProps {
  ticket: {
    id: string;
    code: string;
    title: string;
    status: string;
    priority: string;
    channel: string;
    description?: string | null;
    client?: { id: string; name: string } | null;
    contact?: { id: string; name: string } | null;
    matter?: { id: string; title: string; internalCode: string } | null;
    assignee?: { id: string; name: string } | null;
    createdAt: Date;
    resolvedAt?: Date | null;
    closedAt?: Date | null;
    createdBy?: { name: string } | null;
  };
}

export function TicketHeader({ ticket }: TicketHeaderProps) {
  const priorityStyle = PRIORITY_STYLE[ticket.priority] ?? PRIORITY_STYLE.MEDIUM;
  const statusStyle = STATUS_STYLE[ticket.status] ?? STATUS_STYLE.OPEN;

  return (
    <header className="space-y-3">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-medium truncate">{ticket.title}</h1>
            <Badge variant="outline" className={`${statusStyle.bg} ${statusStyle.text}`}>
              {ticket.status}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            <span className="font-mono">{ticket.code}</span> · Khách hàng:
            {ticket.client && (
              <Link href={`/clients/${ticket.client.id}`} className="hover:underline ml-1">
                {ticket.client.name}
              </Link>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <p className="text-[11px] text-muted-foreground">Ưu tiên</p>
          <Badge variant="outline" className={`${priorityStyle.bg} ${priorityStyle.text}`}>
            {ticket.priority}
          </Badge>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] text-muted-foreground">Kênh</p>
          <Badge variant="outline">{CHANNEL_LABELS[ticket.channel] ?? ticket.channel}</Badge>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] text-muted-foreground">Dự án liên quan</p>
          {ticket.matter ? (
            <Link href={`/matters/${ticket.matter.id}`} className="text-sm text-muted-foreground hover:underline">
              {ticket.matter.internalCode ?? ticket.matter.title}
            </Link>
          ) : (
            <span className="text-sm text-muted-foreground">—</span>
          )}
        </div>
        <div className="space-y-1">
          <p className="text-[11px] text-muted-foreground">Phụ trách</p>
          {ticket.assignee ? (
            <span className="text-sm text-muted-foreground">{ticket.assignee.name}</span>
          ) : (
            <span className="text-sm text-muted-foreground">—</span>
          )}
        </div>
      </div>

      {ticket.description && (
        <div className="rounded-lg border border-border bg-background p-4">
          <p className="text-sm text-muted-foreground">Mô tả</p>
          <p className="mt-1 whitespace-pre-wrap text-sm">{ticket.description}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span>Tạo bởi: {ticket.createdBy?.name ?? "—"}</span>
        <span>·</span>
        <span>Tạo lúc: {new Date(ticket.createdAt).toLocaleString("vi-VN")}</span>
        {ticket.resolvedAt && (
          <>
            <span>·</span>
            <span>Giải quyết: {new Date(ticket.resolvedAt).toLocaleString("vi-VN")}</span>
          </>
        )}
        {ticket.closedAt && (
          <>
            <span>·</span>
            <span>Đóng: {new Date(ticket.closedAt).toLocaleString("vi-VN")}</span>
          </>
        )}
      </div>
    </header>
  );
}