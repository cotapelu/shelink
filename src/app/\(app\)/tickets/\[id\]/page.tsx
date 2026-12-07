import { notFound } from "next/navigation";
import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { getTicket } from "@/server/tickets/actions";
import { TicketHeader } from "../_components/ticket-header";
import { TicketComments } from "../_components/ticket-comments";
import { TicketActions } from "../_components/ticket-actions";

export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const { id } = await params;
  const ticket = await getTicket(id).catch(() => null);
  if (!ticket) notFound();

  return (
    <div className="space-y-5 max-w-4xl">
      <TicketHeader ticket={ticket} />
      <TicketActions ticket={ticket} />
      <TicketComments ticket={ticket} />
    </div>
  );
}