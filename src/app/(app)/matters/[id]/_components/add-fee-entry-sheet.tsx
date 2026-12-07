"use client";

import { useEffect, useState, useTransition } from "react";
import { useForm, useWatch, UseFormRegister, UseFormSetValue, UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import {
  feeEntryCreateSchema,
  type FeeEntryCreateInput
} from "@/server/finance/schemas";
import { listMatterInvoiceRequests } from "@/server/finance/actions";
import { createFeeEntry } from "@/server/finance/billing-actions";
import { InvoiceOcrBlock } from "./invoice-ocr-block";
import {
  FeeTypeField,
  FeeAmountField,
  FeeDateField,
  FeeBillingField,
  FeePartyField,
  FeeMethodField,
  FeeInvoiceLinkField,
  FeeInvoiceNoField,
  FeeNoteField
} from "./fee-entry-fields";

type FormMethods = UseFormReturn<FeeEntryCreateInput>;

export function AddFeeEntrySheet({
  open,
  onOpenChange,
  matterId,
  billings
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  matterId: string;
  billings: { id: string; title: string }[];
}) {
  const [isPending, startTransition] = useTransition();
  const [invoiceRequests, setInvoiceRequests] = useState<
    Awaited<ReturnType<typeof listMatterInvoiceRequests>>
  >([]);

  useEffect(() => {
    if (!open) return;
    listMatterInvoiceRequests(matterId)
      .then(setInvoiceRequests)
      .catch(() => setInvoiceRequests([]));
  }, [open, matterId]);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors }
  } = useForm<FeeEntryCreateInput>({
    resolver: zodResolver(feeEntryCreateSchema),
    defaultValues: {
      matterId,
      billingId: "",
      type: "RECEIVED",
      amount: 0,
      occurredAt: new Date(),
      invoiceNo: "",
      payerOrPayee: "",
      method: "",
      note: ""
    }
  });

  const watchedType = useWatch({ name: "type", control });
  const watchedBillingId = useWatch({ name: "billingId", control });
  const watchedNote = useWatch({ name: "note", control });
  const type = watchedType;

  function onSubmit(values: FeeEntryCreateInput) {
    startTransition(async () => {
      try {
        await createFeeEntry(values);
        toast.success(
          values.type === "RECEIVED" ? "Đã ghi nhận khoản thu, phân chia đã tính tự động" : "Bản ghi đã tạo"
        );
        reset();
        onOpenChange(false);
      } catch (err) {
        toast.error("Thất bại", { description: err instanceof Error ? err.message : "" });
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] w-[92vw] max-w-2xl flex-col gap-0 p-0">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle>Thêm bản ghi thu/chi</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
            <FeeTypeField type={type} setValue={setValue as UseFormSetValue<FeeEntryCreateInput>} />
            <FeeAmountField register={register as UseFormRegister<FeeEntryCreateInput>} error={errors.amount?.message} />
            <FeeDateField register={register as UseFormRegister<FeeEntryCreateInput>} />
            {billings.length > 0 && <FeeBillingField watchedBillingId={watchedBillingId ?? ""} setValue={setValue as UseFormSetValue<FeeEntryCreateInput>} billings={billings} />}
            <FeePartyField register={register as UseFormRegister<FeeEntryCreateInput>} />
            <FeeMethodField register={register as UseFormRegister<FeeEntryCreateInput>} />
            {invoiceRequests.length > 0 && <FeeInvoiceLinkField invoiceRequests={invoiceRequests} setValue={setValue as UseFormSetValue<FeeEntryCreateInput>} watchedNote={watchedNote ?? ""} />}
            <FeeInvoiceNoField register={register as UseFormRegister<FeeEntryCreateInput>} />
            <InvoiceOcrBlock
              onRecognized={(data) => {
                if (data.invoiceNumber)
                  setValue("invoiceNo", data.invoiceNumber, { shouldDirty: true });
                if (data.totalWithTax || data.totalAmount) {
                  setValue("amount", Number(data.totalWithTax ?? data.totalAmount), {
                    shouldDirty: true
                  });
                }
                if (data.sellerName)
                  setValue("payerOrPayee", data.sellerName, { shouldDirty: true });
                if (data.invoiceDate) {
                  const d = new Date(data.invoiceDate);
                  if (!isNaN(d.getTime()))
                    setValue("occurredAt", d, { shouldDirty: true });
                }
              }}
            />
            <FeeNoteField register={register as UseFormRegister<FeeEntryCreateInput>} />
          </div>

          <DialogFooter className="border-t border-border px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Huỷ
            </Button>
            <Button type="submit" disabled={isPending} className="gap-1.5">
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {type === "RECEIVED" ? "Ghi nhận thu (tự phân chia)" : "Lưu"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}