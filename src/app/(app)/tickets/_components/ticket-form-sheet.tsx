"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger
} from "@/components/ui/dialog";
import { TicketForm } from "./ticket-form";
import type { TicketFormOption } from "./ticket-form-schema";

interface TicketFormSheetProps {
  clients: TicketFormOption[];
  colleagues: TicketFormOption[];
}

export function TicketFormSheet({ clients, colleagues }: TicketFormSheetProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-1.5">
          <Plus className="h-4 w-4" />
          Tạo ticket
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[88vh] w-[92vw] max-w-2xl flex-col gap-0 p-0">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle>Tạo ticket mới</DialogTitle>
          <DialogDescription className="text-xs">
            Ghi nhận yêu cầu/hỗ trợ từ khách hàng
          </DialogDescription>
        </DialogHeader>
        <TicketForm clients={clients} colleagues={colleagues} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
