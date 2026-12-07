"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Send, Lock, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Checkbox,
  CheckboxContent,
  CheckboxInput,
  CheckboxLabel
} from "@/components/ui/checkbox";
import { addTicketComment } from "@/server/tickets/actions";

interface TicketCommentsProps {
  ticket: {
    id: string;
    comments: {
      id: string;
      content: string;
      isInternal: boolean;
      createdAt: Date;
      author: { id: string; name: string } | null;
    }[];
  };
}

export function TicketComments({ ticket }: TicketCommentsProps) {
  const [isPending, startTransition] = useTransition();
  const [showInternal, setShowInternal] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<{ content: string; isInternal: boolean }>({
    resolver: zodResolver(
      z.object({
        content: z.string().min(1, "Nội dung không được rỗng"),
        isInternal: z.boolean().default(false)
      })
    ),
    defaultValues: {
      content: "",
      isInternal: false
    }
  });

  function onSubmit(values: { content: string; isInternal: boolean }) {
    startTransition(async () => {
      try {
        await addTicketComment({ ticketId: ticket.id, content: values.content, isInternal: values.isInternal });
        toast.success("Đã thêm bình luận");
        reset();
      } catch (err) {
        toast.error("Thất bại", { description: err instanceof Error ? err.message : "" });
      }
    });
  }

  const visibleComments = ticket.comments.filter((c) => showInternal || !c.isInternal);

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Bình luận ({visibleComments.length})</h2>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
          <Checkbox
            checked={showInternal}
            onCheckedChange={setShowInternal}
            className="h-3.5 w-3.5"
          >
            <CheckboxInput />
          </Checkbox>
          <CheckboxLabel>Hiện ghi chú nội bộ</CheckboxLabel>
        </label>
      </header>

      {visibleComments.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Chưa có bình luận nào</p>
      ) : (
        <ol className="space-y-3">
          {visibleComments.map((comment) => (
            <li key={comment.id} className="space-y-2 rounded-lg border border-border bg-card p-4">
              <header className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {comment.isInternal && (
                    <Lock className="h-3.5 w-3.5 text-amber-500" title="Ghi chú nội bộ" />
                  )}
                  <span className="font-medium">{comment.author?.name ?? "Hệ thống"}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(comment.createdAt).toLocaleString("vi-VN")}
                  </span>
                </div>
              </header>
              <div className="whitespace-pre-wrap text-sm">{comment.content}</div>
            </li>
          ))}
        </ol>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 rounded-lg border border-border bg-card p-4">
        <h3 className="text-sm font-medium">Thêm bình luận</h3>
        <div className="space-y-1.5">
          <Label className="text-xs">Nội dung</Label>
          <Textarea
            rows={3}
            placeholder="Nhập bình luận..."
            {...register("content")}
          />
          {errors.content && <p className="text-xs text-destructive">{errors.content.message}</p>}
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
            <Checkbox
              {...register("isInternal")}
              className="h-3.5 w-3.5"
            >
              <CheckboxInput />
            </Checkbox>
            <CheckboxLabel>Ghi chú nội bộ (khách không thấy)</CheckboxLabel>
          </label>
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={isPending} className="gap-1.5">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            <Send className="h-3.5 w-3.5" />
            Gửi
          </Button>
        </div>
      </form>
    </section>
  );
}