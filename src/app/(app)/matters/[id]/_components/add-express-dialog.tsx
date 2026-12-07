"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { createExpress } from "@/server/express/actions";
import { parseExpressLabel } from "@/server/ai/parse-express";

function ImportantField({
  label,
  required,
  children
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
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

interface AddExpressDialogProps {
  matterId: string;
  onClose: (open: boolean) => void;
}

function ExpressFormFields({
  trackingNo,
  setTrackingNo,
  companyCode,
  setCompanyCode,
  direction,
  setDirection,
  purpose,
  setPurpose,
  recipient,
  setRecipient,
  recipientPhone,
  setRecipientPhone,
  expressOcrPending,
  handleExpressOcr,
  expressRef
}: {
  trackingNo: string;
  setTrackingNo: (v: string) => void;
  companyCode: string;
  setCompanyCode: (v: string) => void;
  direction: "OUTBOUND" | "INBOUND";
  setDirection: (v: "OUTBOUND" | "INBOUND") => void;
  purpose: string;
  setPurpose: (v: string) => void;
  recipient: string;
  setRecipient: (v: string) => void;
  recipientPhone: string;
  setRecipientPhone: (v: string) => void;
  expressOcrPending: boolean;
  handleExpressOcr: (file: File) => void;
  expressRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <>
      <ImportantField label="Mã số" required>
        <div className="flex gap-1">
          <Input
            value={trackingNo}
            onChange={(e) => setTrackingNo(e.target.value)}
            placeholder="Nhập tay hoặc tải ảnh để nhận diện"
            className="font-mono"
          />
          <input
            ref={expressRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleExpressOcr(file);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => expressRef.current?.click()}
            disabled={expressOcrPending}
            className="h-9 shrink-0 gap-1"
          >
            {expressOcrPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <ScanLine className="h-3 w-3" />
            )}
            Nhận diện
          </Button>
        </div>
      </ImportantField>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ImportantField label="Hãng chuyển phát">
          <Input
            value={companyCode}
            onChange={(e) => setCompanyCode(e.target.value)}
            placeholder="Để trống sẽ tự nhận diện"
          />
        </ImportantField>
        <ImportantField label="Hướng">
          <Select
            value={direction}
            onValueChange={(value) => setDirection(value as "OUTBOUND" | "INBOUND")}
          >
            <SelectTrigger className="bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="OUTBOUND">Gửi đi (ta → ngoài)</SelectItem>
              <SelectItem value="INBOUND">Nhận (ngoài → ta)</SelectItem>
            </SelectContent>
          </Select>
        </ImportantField>
      </div>
      <ImportantField label="Mục đích" required>
        <Input
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          placeholder="vd: gửi đơn khởi kiện về Toà án"
        />
      </ImportantField>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ImportantField label="Người / đơn vị nhận">
          <Input value={recipient} onChange={(e) => setRecipient(e.target.value)} />
        </ImportantField>
        <ImportantField label="Điện thoại người nhận">
          <Input
            value={recipientPhone}
            onChange={(e) => setRecipientPhone(e.target.value)}
            className="font-mono"
          />
        </ImportantField>
      </div>
    </>
  );
}

function ExpressForm({ matterId, onClose }: { matterId: string; onClose: (open: boolean) => void }) {
  const router = useRouter();
  const [expressOcrPending, startExpressOcr] = useTransition();
  const [, startTransition] = useTransition();
  const expressRef = useRef<HTMLInputElement | null>(null);

  const [trackingNo, setTrackingNo] = useState("");
  const [companyCode, setCompanyCode] = useState("");
  const [direction, setDirection] = useState<"OUTBOUND" | "INBOUND">("OUTBOUND");
  const [purpose, setPurpose] = useState("");
  const [recipient, setRecipient] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");

  function handleExpressOcr(file: File) {
    startExpressOcr(async () => {
      try {
        const fd = new FormData();
        fd.set("file", file);
        const result = await parseExpressLabel(fd);
        if (result.trackingNo) {
          setTrackingNo(result.trackingNo);
          toast.success(`Đã nhận diện mã vận đơn：${result.trackingNo}`);
        } else {
          toast.warning("Chưa nhận diện được mã vận đơn, vui lòng nhập tay");
        }
        if (result.companyCode) setCompanyCode(result.companyCode);
      } catch (err) {
        toast.error("Nhận diện thất bại", {
          description: err instanceof Error ? err.message : ""
        });
      } finally {
        if (expressRef.current) expressRef.current.value = "";
      }
    });
  }

  function submitExpress() {
    if (!trackingNo.trim()) {
      toast.error("Vui lòng nhập hoặc nhận diện mã chuyển phát");
      return;
    }
    if (!purpose.trim()) {
      toast.error("Vui lòng nhập mục đích chuyển phát");
      return;
    }
    startTransition(async () => {
      try {
        await createExpress({
          trackingNo: trackingNo.trim(),
          companyCode: companyCode.trim(),
          direction,
          matterId,
          purpose: purpose.trim(),
          recipient: recipient.trim(),
          recipientPhone: recipientPhone.trim()
        });
        toast.success("Đã thêm bản ghi chuyển phát");
        onClose(false);
        router.refresh();
      } catch (err) {
        toast.error("Thêm thất bại", {
          description: err instanceof Error ? err.message : ""
        });
      }
    });
  }

  return (
    <>
      <ExpressFormFields
        trackingNo={trackingNo}
        setTrackingNo={setTrackingNo}
        companyCode={companyCode}
        setCompanyCode={setCompanyCode}
        direction={direction}
        setDirection={setDirection}
        purpose={purpose}
        setPurpose={setPurpose}
        recipient={recipient}
        setRecipient={setRecipient}
        recipientPhone={recipientPhone}
        setRecipientPhone={setRecipientPhone}
        expressOcrPending={expressOcrPending}
        handleExpressOcr={handleExpressOcr}
        expressRef={expressRef}
      />
    </>
  );
}

function AddExpressDialogWrapper({ matterId, onClose }: { matterId: string; onClose: (open: boolean) => void }) {
  return <ExpressForm matterId={matterId} onClose={onClose} />;
}

export { AddExpressDialogWrapper as AddExpressDialog };