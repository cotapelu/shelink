"use client";

import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Paperclip, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioChips } from "@/components/ui/radio-chips";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import {
  billingCreateSchema,
  type BillingCreateInput
} from "@/server/finance/schemas";
import { createBilling } from "@/server/finance/billing-actions";
import { uploadDocument } from "@/server/documents/document-upload";
import { FinanceFormField } from "./finance-form-field";

type StatusOption = { value: "DRAFT" | "ACTIVE" | "CLOSED"; label: string };

const statusOptions: StatusOption[] = [
  { value: "DRAFT", label: "Nháp" },
  { value: "ACTIVE", label: "Đang hiệu lực" },
  { value: "CLOSED", label: "Đã thanh toán xong" }
];

export function AddBillingSheet({
  open,
  onOpenChange,
  matterId
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  matterId: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [contractFile, setContractFile] = useState<File | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors }
  } = useForm<BillingCreateInput>({
    resolver: zodResolver(billingCreateSchema),
    defaultValues: {
      matterId,
      title: "",
      contractAmount: 0,
      schedule: "",
      status: "ACTIVE"
    }
  });

  const watchedStatus = useWatch({ name: "status", control });

  function onSubmit(values: BillingCreateInput) {
    startTransition(async () => {
      try {
        await createBilling(values);
        if (contractFile) {
          const fd = new FormData();
          fd.set("matterId", matterId);
          fd.set("name", contractFile.name);
          fd.set("category", "CONTRACT");
          fd.set("encrypted", "true");
          fd.set("tags", `Hợp đồng,${values.title}`);
          fd.set("file", contractFile);
          await uploadDocument(fd);
          toast.success("Hợp đồng đã tạo, tệp đính kèm đã mã hoá lưu vào kho");
        } else {
          toast.success("Hợp đồng đã tạo");
        }
        reset();
        setContractFile(null);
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
          <DialogTitle>Thêm hợp đồng</DialogTitle>
          <DialogDescription className="text-xs">
            Một vụ án có thể có nhiều hợp đồng (vd ủy quyền theo giai đoạn). Có thể tải kèm bản scan hợp đồng, sau khi mã hoá lưu vào kho thì thuộc kho tài liệu của vụ.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
            <FinanceFormField label="Tên hợp đồng" required error={errors.title?.message}>
              <Input
                placeholder="vd: Hợp đồng ủy quyền - giai đoạn sơ thẩm"
                {...register("title")}
              />
            </FinanceFormField>

            <FinanceFormField label="Giá trị hợp đồng (VNĐ)" required>
              <Input
                type="number"
                step="0.01"
                className="font-mono tabular"
                {...register("contractAmount", { valueAsNumber: true })}
              />
            </FinanceFormField>

            <FinanceFormField label="Trạng thái">
              <RadioChips
                size="sm"
                items={statusOptions}
                value={watchedStatus}
                onChange={(v) => setValue("status", v as BillingCreateInput["status"])}
              />
            </FinanceFormField>

            <FinanceFormField label="Ngày ký">
              <Input type="date" {...register("signedAt", { valueAsDate: true })} />
            </FinanceFormField>

            <FinanceFormField label="Thoả thuận thanh toán theo giai đoạn">
              <Textarea
                rows={3}
                placeholder="vd: thu 30% khi ký, thu 30% khi tiếp nhận, thu 40% sau khi bản án có hiệu lực"
                {...register("schedule")}
              />
            </FinanceFormField>

            <FinanceFormField label="Tệp đính kèm hợp đồng (tuỳ chọn)">
              <label className="flex cursor-pointer items-center gap-2 rounded border border-dashed border-border px-3 py-3 text-[12px] text-muted-foreground hover:bg-muted/30">
                <Paperclip className="h-3.5 w-3.5" />
                {contractFile ? (
                  <span className="flex items-center gap-1 text-foreground">
                    <FileText className="h-3 w-3" />
                    {contractFile.name}
                    <span className="ml-1 text-[10px] text-muted-foreground">
                      ({(contractFile.size / 1024).toFixed(0)} KB)
                    </span>
                  </span>
                ) : (
                  "Chọn tệp PDF / docx, khi gửi sẽ tự mã hoá lưu vào kho"
                )}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => setContractFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </FinanceFormField>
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
              Tạo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}