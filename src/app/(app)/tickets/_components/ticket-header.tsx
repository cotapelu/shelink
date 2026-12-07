"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { PRIORITY_STYLE, CHANNEL_LABELS, STATUS_STYLE } from "./ticket-styles";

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

      <TicketStats ticket={ticket} />

      {ticket.description && (
        <div className="rounded-lg border border-border bg-background p-4">
          <p className="text-sm text-muted-foreground">Mô tả</p>
          <p className="mt-1 whitespace-pre-wrap text-sm">{ticket.description}</p>
        </div>
      )}

      <TicketFooter ticket={ticket} />
    </header>
  );
}
function TicketStats({ ticket }: TicketHeaderProps) {
  const priorityStyle = PRIORITY_STYLE[ticket.priority] ?? PRIORITY_STYLE.MEDIUM;
  return (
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
        <span className="text-sm text-muted-foreground">{ticket.assignee?.name ?? "—"}</span>
      </div>
    </div>
  );
}

function TicketFooter({ ticket }: TicketHeaderProps) {
  return (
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
  );
}
