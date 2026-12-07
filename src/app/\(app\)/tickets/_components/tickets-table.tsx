"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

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

interface TicketRow {
  id: string;
  code: string;
  title: string;
  status: string;
  priority: string;
  channel: string;
  clientName: string | null;
  matterLabel: string | null;
  assigneeName: string | null;
  createdAt: Date;
}

interface TicketsTableProps {
  rows: TicketRow[];
}

export function TicketsTable({ rows }: TicketsTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
            <th className="px-4 py-2.5 font-medium">Mã</th>
            <th className="px-4 py-2.5 font-medium">Tiêu đề</th>
            <th className="px-3 py-2.5 font-medium">Trạng thái</th>
            <th className="px-3 py-2.5 font-medium">Ưu tiên</th>
            <th className="px-3 py-2.5 font-medium">Kênh</th>
            <th className="px-3 py-2.5 font-medium">Khách</th>
            <th className="px-3 py-2.5 font-medium">Dự án</th>
            <th className="px-3 py-2.5 font-medium">Phụ trách</th>
            <th className="px-4 py-2.5 text-right font-medium">Tạo lúc</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={9} className="px-4 py-8 text-center text-xs text-muted-foreground">
                Không có ticket nào
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const priorityStyle = PRIORITY_STYLE[row.priority] ?? PRIORITY_STYLE.MEDIUM;
              const statusStyle = STATUS_STYLE[row.status] ?? STATUS_STYLE.OPEN;
              return (
                <tr key={row.id} className="transition-colors hover:bg-popover">
                  <td className="px-4 py-3 font-mono text-[12px]">
                    <Link href={`/tickets/${row.id}`} className="text-foreground hover:text-primary">
                      {row.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/tickets/${row.id}`} className="text-[13px] text-foreground hover:text-primary line-clamp-1">
                      {row.title}
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant="outline" className={`${statusStyle.bg} ${statusStyle.text}`}>
                      {row.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant="outline" className={`${priorityStyle.bg} ${priorityStyle.text}`}>
                      {row.priority}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-xs text-muted-foreground">
                    {CHANNEL_LABELS[row.channel] ?? row.channel}
                  </td>
                  <td className="px-3 py-3 text-xs text-muted-foreground truncate max-w-[140px]">
                    {row.clientName ?? "—"}
                  </td>
                  <td className="px-3 py-3 text-xs text-muted-foreground truncate max-w-[140px]">
                    {row.matterLabel ?? "—"}
                  </td>
                  <td className="px-3 py-3 text-xs text-muted-foreground">
                    {row.assigneeName ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-muted-foreground font-mono">
                    {new Date(row.createdAt).toLocaleDateString("vi-VN")}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}