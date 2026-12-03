"use client";

import { useTransition, useCallback } from "react";
import { toast } from "sonner";
import type { SubmitHandler } from "react-hook-form";
import type { Client } from "@prisma/client";
import type { ClientCreateInput } from "@/server/clients/schemas";
import { createClient, updateClient } from "@/server/clients/actions";

interface UseClientSubmitProps {
  isEdit: boolean;
  editingClient: Client | null;
  onOpenChange: (open: boolean) => void;
}

/**
 * Phần SUBMIT của form Khách hàng (tách từ `useClientSheetForm`).
 * Giữ nguyên chuỗi hành vi gốc: gọi action → toast thành công → đóng sheet;
 * lỗi → toast kèm message (hoặc câu mặc định khi lỗi không phải Error).
 */
export function useClientSubmit({ isEdit, editingClient, onOpenChange }: UseClientSubmitProps) {
  const [isPending, startTransition] = useTransition();

  const onSubmit = useCallback<SubmitHandler<ClientCreateInput>>(
    (values) => {
      startTransition(async () => {
        try {
          if (isEdit && editingClient) {
            await updateClient({ id: editingClient.id, ...values });
            toast.success("Khách hàng đã cập nhật");
          } else {
            await createClient(values);
            toast.success("Khách hàng đã tạo");
          }
          onOpenChange(false);
        } catch (err) {
          toast.error("Lưu thất bại", {
            description: err instanceof Error ? err.message : "Vui lòng thử lại sau"
          });
        }
      });
    },
    [isEdit, editingClient, onOpenChange]
  );

  return { isPending, onSubmit };
}