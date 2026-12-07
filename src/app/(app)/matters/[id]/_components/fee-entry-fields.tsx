"use client";

import { useForm, UseFormRegister, UseFormSetValue, UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FinanceFormField } from "./finance-form-field";
import { formatCurrency } from "@/lib/utils";

type FeeEntryFormMethods = UseFormReturn<import("@/server/finance/schemas").FeeEntryCreateInput>;

export function FeeTypeField({
  type,
  setValue
}: {
  type: string;
  setValue: UseFormSetValue<import("@/server/finance/schemas").FeeEntryCreateInput>;
}) {
  return (
    <FinanceFormField label="Loại" required>
      <FeeTypeRadioChips type={type} setValue={setValue} />
    </FinanceFormField>
  );
}

function FeeTypeRadioChips({
  type,
  setValue
}: {
  type: string;
  setValue: UseFormSetValue<import("@/server/finance/schemas").FeeEntryCreateInput>;
}) {
  const items = [
    { value: "RECEIVABLE" as const, label: "Phải thu" },
    { value: "RECEIVED" as const, label: "Đã thu", accent: "#16a34a" },
    { value: "REFUND" as const, label: "Hoàn tiền", accent: "#dc2626" },
    { value: "COST" as const, label: "Chi phí" }
  ] as const;

  return (
    <select
      value={type}
      onChange={(e) => setValue("type", e.target.value as never)}
      className="w-full flex items-center gap-1.5 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {items.map((item) => (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      ))}
    </select>
  );
}

export function FeeAmountField({
  register,
  error
}: {
  register: UseFormRegister<import("@/server/finance/schemas").FeeEntryCreateInput>;
  error?: string;
}) {
  return (
    <FinanceFormField label="Số tiền (VNĐ)" required error={error}>
      <Input
        type="number"
        step="0.01"
        className="font-mono tabular"
        {...register("amount", { valueAsNumber: true })}
      />
    </FinanceFormField>
  );
}

export function FeeDateField({
  register
}: {
  register: UseFormRegister<import("@/server/finance/schemas").FeeEntryCreateInput>;
}) {
  return (
    <FinanceFormField label="Ngày phát sinh" required>
      <Input
        type="date"
        {...register("occurredAt", { valueAsDate: true })}
      />
    </FinanceFormField>
  );
}

export function FeeBillingField({
  watchedBillingId,
  setValue,
  billings
}: {
  watchedBillingId: string;
  setValue: UseFormSetValue<import("@/server/finance/schemas").FeeEntryCreateInput>;
  billings: { id: string; title: string }[];
}) {
  return (
    <FinanceFormField label="Hợp đồng liên kết">
      <FeeBillingSelect
        value={watchedBillingId || "none"}
        onValueChange={(v) => setValue("billingId", v === "none" ? "" : v)}
        billings={billings}
      />
    </FinanceFormField>
  );
}

function FeeBillingSelect({
  value,
  onValueChange,
  billings
}: {
  value: string;
  onValueChange: (v: string) => void;
  billings: { id: string; title: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <option value="none">Không liên kết</option>
      {billings.map((b) => (
        <option key={b.id} value={b.id}>
          {b.title}
        </option>
      ))}
    </select>
  );
}

export function FeePartyField({
  register
}: {
  register: UseFormRegister<import("@/server/finance/schemas").FeeEntryCreateInput>;
}) {
  return (
    <FinanceFormField label="Bên trả / Bên nhận">
      <Input placeholder="vd Công ty TNHH Xây dựng Thanh Thạch" {...register("payerOrPayee")} />
    </FinanceFormField>
  );
}

export function FeeMethodField({
  register
}: {
  register: UseFormRegister<import("@/server/finance/schemas").FeeEntryCreateInput>;
}) {
  return (
    <FinanceFormField label="Phương thức">
      <Input placeholder="Chuyển khoản / Tiền mặt / Ví điện tử" {...register("method")} />
    </FinanceFormField>
  );
}

export function FeeInvoiceLinkField({
  invoiceRequests,
  setValue,
  watchedNote
}: {
  invoiceRequests: any[];
  setValue: UseFormSetValue<import("@/server/finance/schemas").FeeEntryCreateInput>;
  watchedNote: string;
}) {
  return (
    <FinanceFormField
      label="Hóa đơn yêu cầu liên kết"
      hint="Chọn sẽ tự điền số tiền; đã xuất thì điền số hóa đơn thật, chưa xuất thì điền dấu giữ chỗ req:xxxxxxxx"
    >
      <FeeInvoiceSelect
        invoiceRequests={invoiceRequests}
        setValue={setValue}
        watchedNote={watchedNote}
      />
    </FinanceFormField>
  );
}

function FeeInvoiceSelect({
  invoiceRequests,
  setValue,
  watchedNote
}: {
  invoiceRequests: any[];
  setValue: UseFormSetValue<import("@/server/finance/schemas").FeeEntryCreateInput>;
  watchedNote: string;
}) {
  return (
    <select
      value="none"
      onChange={(e) => {
        const v = e.target.value;
        if (v === "none") return;
        const req = invoiceRequests.find((r) => r.id === v);
        if (!req) return;
        setValue("amount", Number(req.amount), { shouldDirty: true });
        const invoiceNoValue = req.invoiceNo ?? `req:${req.id.slice(0, 8)}`;
        setValue("invoiceNo", invoiceNoValue, { shouldDirty: true });
        const existing = watchedNote ?? "";
        const noteText = req.invoiceNo
          ? `HĐ yêu cầu liên kết #${req.id.slice(0, 8)}${req.title ? " (" + req.title + ")" : ""}`
          : `HĐ yêu cầu liên kết (chưa xuất) #${req.id.slice(0, 8)}${req.title ? " (" + req.title + ")" : ""}`;
        setValue("note", existing ? `${existing}\n${noteText}` : noteText, {
          shouldDirty: true
        });
      }}
      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <option value="none">Không liên kết</option>
      {invoiceRequests.map((r) => (
        <option key={r.id} value={r.id}>
          {formatCurrency(Number(r.amount))} ·{" "}
          {r.title ?? "Chưa đặt tên"} ·{" "}
          {r.invoiceNo ? `Đã xuất ${r.invoiceNo}` : r.status}
        </option>
      ))}
    </select>
  );
}

export function FeeInvoiceNoField({
  register
}: {
  register: UseFormRegister<import("@/server/finance/schemas").FeeEntryCreateInput>;
}) {
  return (
    <FinanceFormField label="Số hóa đơn">
      <Input className="font-mono" {...register("invoiceNo")} />
    </FinanceFormField>
  );
}

export function FeeNoteField({
  register
}: {
  register: UseFormRegister<import("@/server/finance/schemas").FeeEntryCreateInput>;
}) {
  return (
    <FinanceFormField label="Ghi chú">
      <Textarea rows={2} {...register("note")} />
    </FinanceFormField>
  );
}