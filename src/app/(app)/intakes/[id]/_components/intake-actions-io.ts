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
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  declineIntake,
  convertIntakeToMatter,
  markIntakeNeedsRevision,
  resubmitIntake
} from "@/server/intakes/actions";
import type { DialogKind } from "./use-intake-actions";

export type Router = ReturnType<typeof useRouter>;

export function errorToast(err: unknown) {
  toast.error("Thao tác thất bại", {
    description: err instanceof Error ? err.message : ""
  });
}

export async function runResubmit(intakeId: string, router: Router) {
  try {
    await resubmitIntake(intakeId);
    toast.success("Đã gửi lại duyệt");
    router.refresh();
  } catch (err) {
    errorToast(err);
  }
}

export async function runConvert(intakeId: string, router: Router) {
  try {
    const res = await convertIntakeToMatter(intakeId);
    toast.success(`Đã chuyển thành vụ án ${res.internalCode}`);
    router.push(`/matters/${res.matterId}`);
  } catch (err) {
    errorToast(err);
  }
}

export async function runConfirm(
  intakeId: string,
  kind: DialogKind,
  reason: string,
  router: Router
): Promise<boolean> {
  try {
    if (kind === "decline") {
      await declineIntake({ id: intakeId, reason });
      toast.success("Đã đánh dấu không tiếp nhận");
    } else {
      await markIntakeNeedsRevision({ id: intakeId, reason });
      toast.success("Đã đánh dấu chờ bổ sung, luật sư bù xong có thể gửi lại");
    }
    router.refresh();
    return true;
  } catch (err) {
    errorToast(err);
    return false;
  }
}

export function validateReason(kind: DialogKind, reason: string): boolean {
  if (reason.trim()) return true;
  toast.warning(kind === "decline" ? "Hãy nhập lý do không tiếp nhận" : "Hãy nhập diễn giải bổ sung");
  return false;
}
