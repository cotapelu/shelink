"use client";

import type { ReactNode } from "react";
import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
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
import type { TicketFormOption, TicketFormValues } from "./ticket-form-schema";

export const NONE = "__none__";

type Option = { value: string; label: string };

export function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1 text-xs">
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
    </div>
  );
}

export function SelectField({
  control,
  name,
  items,
  placeholder,
  disabled
}: {
  control: Control<TicketFormValues>;
  name: keyof TicketFormValues;
  items: readonly Option[];
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Select value={(field.value as string) ?? ""} onValueChange={field.onChange} disabled={disabled}>
          <SelectTrigger>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );
}

export function OptionalSelectField({
  control,
  name,
  items,
  placeholder,
  noneLabel,
  disabled
}: {
  control: Control<TicketFormValues>;
  name: "contactId" | "matterId" | "assigneeId";
  items: readonly Option[];
  placeholder: string;
  noneLabel: string;
  disabled?: boolean;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Select
          value={field.value ?? NONE}
          onValueChange={(v) => field.onChange(v === NONE ? undefined : v)}
          disabled={disabled}
        >
          <SelectTrigger>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>{noneLabel}</SelectItem>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );
}

export function TextFields({
  register,
  errors
}: {
  register: UseFormRegister<TicketFormValues>;
  errors: FieldErrors<TicketFormValues>;
}) {
  return (
    <>
      <Field label="Tiêu đề" required>
        <Input placeholder="vd: Khiếu nại về tiến độ dự án" {...register("title")} />
        {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
      </Field>
      <Field label="Mô tả">
        <Textarea rows={3} placeholder="Chi tiết yêu cầu..." {...register("description")} />
      </Field>
    </>
  );
}

export function ClientField({
  control,
  clients,
  onClientChange
}: {
  control: Control<TicketFormValues>;
  clients: TicketFormOption[];
  onClientChange: (clientId: string) => void;
}) {
  return (
    <Controller
      control={control}
      name="clientId"
      render={({ field }) => (
        <Select
          value={field.value}
          onValueChange={(v) => {
            field.onChange(v);
            onClientChange(v);
          }}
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
      )}
    />
  );
}
