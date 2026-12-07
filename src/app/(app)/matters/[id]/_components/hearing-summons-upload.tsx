"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { ScanText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseSummons } from "@/server/ai/parse-summons";

interface HearingSummonsUploadProps {
  procedureMissing: boolean;
  onUpload: (result: any) => void;
}

export function HearingSummonsUpload({ procedureMissing, onUpload }: HearingSummonsUploadProps) {
  const [summonsPending, startSummons] = useTransition();
  const summonsRef = useRef<HTMLInputElement>(null);

  function handleSummonsUpload(file: File) {
    startSummons(async () => {
      try {
        const fd = new FormData();
        fd.append("file", file);
        const result = await parseSummons(fd);
        onUpload(result);
        toast.success("Đã nhận diện giấy triệu tập, vui lòng kiểm tra");
      } catch (err) {
        toast.error("Nhận diện giấy triệu tập thất bại", {
          description: err instanceof Error ? err.message : "vui lòng nhập tay"
        });
      } finally {
        if (summonsRef.current) summonsRef.current.value = "";
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <input
        ref={summonsRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleSummonsUpload(file);
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1.5"
        disabled={summonsPending || procedureMissing}
        onClick={() => summonsRef.current?.click()}
      >
        {summonsPending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <ScanText className="h-3.5 w-3.5" />
        )}
        {summonsPending ? "Đang nhận diện…" : "Tải ảnh giấy triệu tập để nhận diện"}
      </Button>
      <span className="text-[11px] text-muted-foreground">
        Tải ảnh giấy triệu tập, tự động điền thông tin phiên tòa
      </span>
    </div>
  );
}