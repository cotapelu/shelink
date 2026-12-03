"use client";

import { useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Client, Contact } from "@prisma/client";
import { clientCreateSchema, type ClientCreateInput } from "@/server/clients/schemas";
import { CLIENT_FORM_DEFAULTS, toClientFormValues } from "@/server/clients/form-values";
import { useClientSubmit } from "./use-client-submit";

interface UseClientSheetFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingClient: (Client & { contacts?: Contact[] }) | null;
}

export function useClientSheetForm({ open, onOpenChange, editingClient }: UseClientSheetFormProps) {
  const isEdit = !!editingClient;

  const form = useForm<ClientCreateInput>({
    resolver: zodResolver(clientCreateSchema),
    defaultValues: CLIENT_FORM_DEFAULTS
  });

  const { reset, handleSubmit, control } = form;
  const { append, remove } = useFieldArray({ control, name: "contacts" });

  useEffect(() => {
    if (!open) return;
    // Nghiệp vụ map dữ liệu nằm ở hàm thuần (AGENTS §5.3) — hook chỉ điều phối.
    reset(editingClient ? toClientFormValues(editingClient) : CLIENT_FORM_DEFAULTS);
  }, [editingClient, open, reset]);

  const { isPending, onSubmit } = useClientSubmit({ isEdit, editingClient, onOpenChange });

  return {
    form,
    isPending,
    isEdit,
    onSubmit,
    control,
    append,
    remove
  };
}
