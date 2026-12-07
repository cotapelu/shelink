"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { PRIORITY_STYLE, CHANNEL_LABELS, STATUS_STYLE } from "./ticket-styles";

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