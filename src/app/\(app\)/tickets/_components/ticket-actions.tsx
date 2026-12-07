"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateTicket } from "@/server/tickets/actions";

const STATUS_OPTIONS = [
  { value: "OPEN", label: "Mới" },
  { value: "IN_PROGRESS", label: "Đang xử lý" },
  { value: "WAITING_CUSTOMER", label: "Chờ khách" },
  { value: "RESOLVED", label: "Đã giải quyết" },
  { value: "CLOSED", label: "Đã đóng" },
  { value: "CANCELLED", label: "Đã hủy" }
] as const;

interface TicketActionsProps {
  ticket: {
    id: string;
    status: string;
  };
}

export function TicketActions({ ticket }: TicketActionsProps) {
  const [isPending, startTransition] = useTransition();

  function handleStatusChange(newStatus: typeof STATUS_OPTIONS[number]["value"]) {
    startTransition(async () => {
      try {
        await updateTicket({ id: ticket.id, status: newStatus });
        toast.success("Đã cập nhật trạng thái");
      } catch (err) {
        toast.error("Thất bại", { description: err instanceof Error ? err.message : "" });
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {STATUS_OPTIONS.map((opt) => (
        <Button
          key={opt.value}
          variant={ticket.status === opt.value ? "default" : "outline"}
          size="sm"
          onClick={() => handleStatusChange(opt.value)}
          disabled={isPending || ticket.status === opt.value}
        >
          {opt.label}
        </Button>
      ))}
    </div>
  );
}