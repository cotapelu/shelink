import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { listTickets } from "@/server/tickets/actions";
import { listClients } from "@/server/clients/actions";
import { listActiveColleagues } from "@/server/users/actions";
import { TicketsTable } from "./_components/tickets-table";
import { TicketFormSheet } from "./_components/ticket-form-sheet";

const STATUS_TABS = ["", "OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED", "CANCELLED"] as const;
const TAB_LABELS: Record<string, string> = {
  "": "Tất cả",
  OPEN: "Mới",
  IN_PROGRESS: "Đang xử lý",
  WAITING_CUSTOMER: "Chờ khách",
  RESOLVED: "Đã giải quyết",
  CLOSED: "Đã đóng",
  CANCELLED: "Đã hủy"
};

export default async function TicketsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireSession();
  const params = await searchParams;
  const statusParam = ["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED", "CANCELLED"].includes(
    params.status ?? ""
  )
    ? (params.status as "OPEN" | "IN_PROGRESS" | "WAITING_CUSTOMER" | "RESOLVED" | "CLOSED" | "CANCELLED")
    : undefined;
  const [{ rows, total }, clientsResult, colleagues] = await Promise.all([
    listTickets({ status: statusParam, search: params.q }),
    listClients({ pageSize: 100 }),
    listActiveColleagues()
  ]);
  const clients = clientsResult.items.map((c) => ({ id: c.id, name: c.name }));

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-xl font-medium">Ticket khách hàng</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Quản lý yêu cầu/phiếu hỗ trợ từ khách hàng. ({total})
          </p>
        </div>
        <TicketFormSheet clients={clients} colleagues={colleagues} />
      </header>

      <nav className="flex gap-1 text-xs">
        {STATUS_TABS.map((s) => (
          <Link
            key={s || "all"}
            href={s ? `/tickets?status=${s}` : "/tickets"}
            className={`rounded-md px-2.5 py-1 ${(params.status ?? "") === s ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted/40"}`}
          >
            {TAB_LABELS[s] ?? s}
          </Link>
        ))}
      </nav>

      <TicketsTable
        rows={rows.map((t) => ({
          id: t.id,
          code: t.code,
          title: t.title,
          status: t.status,
          priority: t.priority,
          channel: t.channel,
          clientName: t.client?.name ?? null,
          matterLabel: t.matter ? (t.matter.internalCode ?? t.matter.title) : null,
          assigneeName: t.assignee?.name ?? null,
          createdAt: t.createdAt
        }))}
      />
    </div>
  );
}