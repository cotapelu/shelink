"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { createTicket } from "@/server/tickets/actions";
import {
  CHANNEL_ITEMS,
  PRIORITY_ITEMS,
  ticketFormSchema,
  type TicketFormOption,
  type TicketFormValues
} from "./ticket-form-schema";
import { useClientRelated } from "./use-client-related";
import {
  ClientField,
  Field,
  OptionalSelectField,
  SelectField,
  TextFields
} from "./ticket-form-fields";

interface TicketFormProps {
  clients: TicketFormOption[];
  colleagues: TicketFormOption[];
  onDone: () => void;
}

export function TicketForm({ clients, colleagues, onDone }: TicketFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setValue,
    formState: { errors }
  } = useForm<TicketFormValues>({
    resolver: zodResolver(ticketFormSchema),
    defaultValues: { title: "", description: "", clientId: "", priority: "MEDIUM", channel: "EMAIL" }
  });
  const clientId = watch("clientId");
  const { contacts, matters, loadingRelated } = useClientRelated(clientId);

  function onSubmit(values: TicketFormValues) {
    startTransition(async () => {
      try {
        await createTicket(values);
        toast.success("Đã tạo ticket");
        reset();
        onDone();
        router.refresh();
      } catch (err) {
        toast.error("Thất bại", { description: err instanceof Error ? err.message : "" });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
        <TextFields register={register} errors={errors} />

        <Field label="Khách hàng" required>
          <ClientField
            control={control}
            clients={clients}
            onClientChange={() => {
              setValue("contactId", undefined);
              setValue("matterId", undefined);
            }}
          />
          {errors.clientId && <p className="text-xs text-destructive">{errors.clientId.message}</p>}
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Liên hệ">
            <OptionalSelectField
              control={control}
              name="contactId"
              items={contacts.map((c) => ({ value: c.id, label: c.name }))}
              placeholder="Chọn liên hệ (tuỳ chọn)"
              noneLabel="Không chọn"
              disabled={loadingRelated || !clientId}
            />
          </Field>
          <Field label="Dự án liên quan">
            <OptionalSelectField
              control={control}
              name="matterId"
              items={matters.map((m) => ({ value: m.id, label: m.label }))}
              placeholder="Chọn dự án (tuỳ chọn)"
              noneLabel="Không chọn"
              disabled={loadingRelated || !clientId}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Ưu tiên">
            <SelectField control={control} name="priority" items={PRIORITY_ITEMS} />
          </Field>
          <Field label="Kênh">
            <SelectField control={control} name="channel" items={CHANNEL_ITEMS} />
          </Field>
        </div>

        <Field label="Phụ trách">
          <OptionalSelectField
            control={control}
            name="assigneeId"
            items={colleagues.map((c) => ({ value: c.id, label: c.name }))}
            placeholder="Chọn người phụ trách (tuỳ chọn)"
            noneLabel="Không phân công"
          />
        </Field>
      </div>

      <DialogFooter className="border-t border-border px-6 py-4">
        <Button type="button" variant="outline" onClick={onDone} disabled={isPending}>
          Huỷ
        </Button>
        <Button type="submit" disabled={isPending} className="gap-1.5">
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Tạo
        </Button>
      </DialogFooter>
    </form>
  );
}
