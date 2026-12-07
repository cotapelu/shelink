"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Sparkles, Paperclip, FileText } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { recognizeInvoiceFromImage, type RecognizedInvoice } from "@/server/ai/actions";

function renderPreviewRow(label: string, value: React.ReactNode) {
  return <div>{label}: <span className="font-mono text-foreground/85">{value}</span></div>;
}

function FileInput({ file, setFile, setPreview }: { file: File | null; setFile: (f: File | null) => void; setPreview: (p: RecognizedInvoice | null) => void }) {
  return (
    <label className="flex flex-1 cursor-pointer items-center gap-2 rounded border border-border bg-background px-2.5 py-1.5 text-[11px] text-muted-foreground hover:bg-muted/30">
      <Paperclip className="h-3 w-3" />
      {file ? (
        <span className="flex items-center gap-1 text-foreground">
          <FileText className="h-3 w-3" />
          {file.name}
        </span>
      ) : (
        "Chọn hóa đơn (JPG / PNG / PDF)"
      )}
      <input
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={(e) => {
          setFile(e.target.files?.[0] ?? null);
          setPreview(null);
        }}
      />
    </label>
  );
}

function RecognizeButton({ busy, onClick, disabled }: { busy: boolean; onClick: () => void; disabled: boolean }) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={onClick}
      disabled={disabled}
      className="h-8 gap-1 text-[11px]"
    >
      {busy && <Loader2 className="h-3 w-3 animate-spin" />}
      Nhận diện
    </Button>
  );
}

function Preview({ preview }: { preview: RecognizedInvoice | null }) {
  if (!preview) return null;
  return (
    <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-0.5 rounded border border-border bg-background p-2 text-[10.5px] text-muted-foreground">
      {preview.invoiceType && renderPreviewRow("Loại", preview.invoiceType)}
      {preview.invoiceNumber && renderPreviewRow("Số HĐ", preview.invoiceNumber)}
      {preview.invoiceDate && renderPreviewRow("Ngày lập", preview.invoiceDate)}
      {preview.sellerName && renderPreviewRow("Bên bán", preview.sellerName)}
      {preview.buyerName && renderPreviewRow("Bên mua", preview.buyerName)}
      {preview.totalWithTax != null && renderPreviewRow("Tổng cộng tiền thuế", formatCurrency(Number(preview.totalWithTax)))}
    </div>
  );
}

export function InvoiceOcrBlock({
  onRecognized
}: {
  onRecognized: (data: RecognizedInvoice) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<RecognizedInvoice | null>(null);

  const recognize = async () => {
    if (!file) {
      toast.warning("Hãy chọn ảnh hóa đơn trước");
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await recognizeInvoiceFromImage(fd);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      setPreview(res.data);
      onRecognized(res.data);
      toast.success("Đã nhận diện và tự động điền");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Nhận diện thất bại");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5 rounded-md border border-dashed border-border bg-muted/20 p-3">
      <Label className="flex items-center gap-1.5 text-xs">
        <Sparkles className="h-3 w-3 text-primary" />
        Nhận diện hóa đơn bằng AI (tuỳ chọn)
      </Label>
      <p className="text-[11px] text-muted-foreground">
        Tải lên hóa đơn GTGT (JPG / PNG / PDF), sau khi nhận diện sẽ tự điền số HĐ / số tiền / bên bán / ngày lập
      </p>
      <div className="flex items-center gap-2">
        <FileInput file={file} setFile={setFile} setPreview={setPreview} />
        <RecognizeButton busy={busy} onClick={recognize} disabled={!file || busy} />
      </div>
      <Preview preview={preview} />
    </div>
  );
}