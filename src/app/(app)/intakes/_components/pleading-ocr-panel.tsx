"use client";

/*
 * Copyright 2026 叶森 (Sen Ye) - Original work
 * Copyright 2026 COTAPELU - Modifications and additions
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * This file is part of a derivative work based on the original MIT-licensed project.
 * Original author: 叶森 (Sen Ye) - Copyright 2026
 */

/**
 * Panel "Nhận diện đơn khởi kiện" (tách từ intake-sheet.tsx — CYCLE-AUTO-68).
 * Chỉ hiện khi phía ta là bên bị động (RECEIVING_STANDINGS). Hành vi giữ nguyên.
 */

import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, ScanLine } from "lucide-react";

export function PleadingOcrPanel({
  pending,
  fileRef,
  onPickFile
}: {
  pending: boolean;
  fileRef: RefObject<HTMLInputElement | null>;
  onPickFile: (file: File) => void;
}) {
  return (
    <div className="rounded-md border border-dashed border-primary/40 bg-primary/[0.03] p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="text-xs text-muted-foreground">
          <div className="font-medium text-foreground">
            <ScanLine className="mr-1 inline h-3 w-3 text-primary" />
            Nhận diện đơn khởi kiện / đơn yêu cầu
          </div>
          <p className="mt-0.5">
            Phía ta là bên bị động, có thể tải đơn khởi kiện/đơn yêu cầu của bên đối phương (JPG / PNG / WebP / PDF, ≤ 20MB), AI tự trích chủ thể và yêu cầu của bên đối phương
          </p>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onPickFile(f);
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileRef.current?.click()}
          disabled={pending}
          className="h-7 shrink-0 gap-1"
        >
          {pending ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <ScanLine className="h-3 w-3" />
          )}
          Tải lên nhận diện
        </Button>
      </div>
    </div>
  );
}
