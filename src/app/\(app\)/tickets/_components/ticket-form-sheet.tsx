"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger
} from "@/components/ui/dialog";
import { createTicket } from "@/server/tickets/actions";

type TicketCreateInput = {
  title: string;
  description: string;
  clientId: string;
  contactId?: string;
  matterId?: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  channel: "EMAIL" | "PHONE" | "PORTAL" | "CHAT" | "WALK_IN" | "OTHER";
  assigneeId?: string;
};

interface TicketFormSheetProps {
  clients: { id: string; name: string }[];
}

export function TicketFormSheet({ clients }: TicketFormSheetProps) {
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<TicketCreateInput>({
    resolver: zodResolver(
      z.object({
        title: z.string().min(1, "Tiêu đề không được rỗng").max(200),
        description: z.string().optional(),
        clientId: z.string().cuid("Khách hàng không hợp lệ"),
        contactId: z.string().cuid().optional(),
        matterId: z.string().cuid().optional(),
        priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
        channel: z.enum(["EMAIL", "PHONE", "PORTAL", "CHAT", "WALK_IN", "OTHER"]).default("EMAIL"),
        assigneeId: z.string().cuid().optional()
      })
    ),
    defaultValues: {
      title: "",
      description: "",
      clientId: "",
      priority: "MEDIUM",
      channel: "EMAIL"
    }
  });

  function onSubmit(values: TicketCreateInput) {
    startTransition(async () => {
      try {
        await createTicket(values);
        toast.success("Đã tạo ticket");
        reset();
      } catch (err) {
        toast.error("Thất bại", { description: err instanceof Error ? err.message : "" });
      }
    });
  }

  return (
    <Dialog>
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

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1 text-xs">Tiêu đề <span className="text-destructive">*</span></Label>
              <Input
                placeholder="vd: Khiếu nại về tiến độ dự án"
                {...register("title")}
              />
              {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Mô tả</Label>
              <Textarea
                rows={3}
                placeholder="Chi tiết yêu cầu..."
                {...register("description")}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="flex items-center gap-1 text-xs">Khách hàng <span className="text-destructive">*</span></Label>
              <Select
                value={""}
                onValueChange={(v) => register("clientId").onChange({ target: { value: v } })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn khách hàng" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.clientId && <p className="text-xs text-destructive">{errors.clientId.message}</p>}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Liên hệ</Label>
                <Select
                  value={""}
                  onValueChange={(v) => register("contactId").onChange({ target: { value: v } })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn liên hệ (tuỳ chọn)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Không chọn</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Dự án liên quan</Label>
                <Select
                  value={""}
                  onValueChange={(v) => register("matterId").onChange({ target: { value: v } })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn dự án (tuỳ chọn)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Không chọn</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1 text-xs">Ưu tiên</Label>
                <Select
                  {...register("priority")}
                  defaultValue="MEDIUM"
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Thấp</SelectItem>
                    <SelectItem value="MEDIUM">Trung bình</SelectItem>
                    <SelectItem value="HIGH">Cao</SelectItem>
                    <SelectItem value="URGENT">Khẩn cấp</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1 text-xs">Kênh</Label>
                <Select
                  {...register("channel")}
                  defaultValue="EMAIL"
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EMAIL">Email</SelectItem>
                    <SelectItem value="PHONE">Điện thoại</SelectItem>
                    <SelectItem value="PORTAL">Cổng khách</SelectItem>
                    <SelectItem value="CHAT">Chat</SelectItem>
                    <SelectItem value="WALK_IN">Trực tiếp</SelectItem>
                    <SelectItem value="OTHER">Khác</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Phụ trách</Label>
              <Select
                value={""}
                onValueChange={(v) => register("assigneeId").onChange({ target: { value: v } })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn người phụ trách (tuỳ chọn)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Không phân công</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="border-t border-border px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => reset()}
              disabled={isPending}
            >
              Huỷ
            </Button>
            <Button type="submit" disabled={isPending} className="gap-1.5">
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Tạo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}