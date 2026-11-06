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

/** Header/footer của dialog tạo tiếp nhận (tách từ intake-sheet.tsx — CYCLE-AUTO-68) */

import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

export function IntakeSheetHeader() {
  return (
    <DialogHeader className="border-b border-border bg-card px-6 py-4">
      <div className="pr-8">
        {/* Tiêu đề căn hàng với 「Chờ duyệt」 */}
        <div className="flex items-center justify-between gap-4">
          <DialogTitle className="text-xl">Tạo tiếp nhận mới</DialogTitle>
          <span className="rounded-sm border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
            Chờ duyệt
          </span>
        </div>
        <DialogDescription className="mt-1 text-sm">
          Sau khi gửi sẽ vào&ldquo;Chờ duyệt&rdquo;, do quản trị / luật sư chủ nhiệm xác nhận rồi chuyển thành vụ án chính thức
        </DialogDescription>
      </div>
    </DialogHeader>
  );
}

export function IntakeSheetFooter({
  pending,
  onCancel,
  onSubmit
}: {
  pending: boolean;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  return (
    <DialogFooter className="border-t border-border bg-card px-6 py-4">
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        disabled={pending}
      >
        Hủy
      </Button>
      <Button type="submit" onClick={onSubmit} disabled={pending} className="gap-1.5 px-5">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        Gửi xét duyệt
      </Button>
    </DialogFooter>
  );
}
