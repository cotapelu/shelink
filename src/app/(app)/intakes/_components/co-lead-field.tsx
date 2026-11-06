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
 * Trường chọn nhiều cộng tác viên (tách từ intake-sheet.tsx — CYCLE-AUTO-68).
 * Hành vi giữ nguyên: bỏ chính người phụ trách, toggle thêm/bỏ.
 */

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "./field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChevronDown } from "lucide-react";
import { userRoleLabel } from "@/lib/enums";

export type LeadColleague = { id: string; name: string; role: string };

function CoLeadTrigger({ chosenNames }: { chosenNames: string }) {
  return (
    <PopoverTrigger asChild>
      <Button
        type="button"
        variant="outline"
        className="h-10 w-full justify-between rounded-sm bg-background font-normal"
      >
        <span className="truncate">
          {chosenNames ? (
            chosenNames
          ) : (
            <span className="text-muted-foreground">Chọn cộng tác viên</span>
          )}
        </span>
        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </Button>
    </PopoverTrigger>
  );
}

function CoLeadList({
  candidates,
  coUserIds,
  onToggle
}: {
  candidates: LeadColleague[];
  coUserIds: string[];
  onToggle: (uid: string) => void;
}) {
  if (candidates.length === 0) {
    return (
      <p className="py-4 text-center text-xs text-muted-foreground">Chưa có cộng tác viên nào</p>
    );
  }
  return (
    <>
      {candidates.map((u) => (
        <label
          key={u.id}
          className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm transition-colors hover:bg-muted/60"
        >
          <Checkbox
            checked={coUserIds.includes(u.id)}
            onCheckedChange={() => onToggle(u.id)}
          />
          <span>{u.name}</span>
          <span className="text-[10px] text-muted-foreground">
            {userRoleLabel[u.role as keyof typeof userRoleLabel]}
          </span>
        </label>
      ))}
    </>
  );
}

export function CoLeadField({
  ownerUserId,
  coUserIds,
  colleagues,
  onToggle
}: {
  ownerUserId?: string;
  coUserIds: string[];
  colleagues: LeadColleague[];
  onToggle: (uid: string) => void;
}) {
  const candidates = colleagues.filter((u) => u.id !== ownerUserId);
  const chosenNames = colleagues.filter((u) => coUserIds.includes(u.id)).map((u) => u.name).join("、");

  return (
    <Field label="Cộng tác viên (chọn nhiều)">
      <Popover>
        <CoLeadTrigger chosenNames={chosenNames} />
        <PopoverContent
          align="start"
          portalled={false}
          className="w-[--radix-popover-trigger-width] p-1.5"
        >
          <div className="max-h-56 space-y-0.5 overflow-y-auto">
            <CoLeadList
              candidates={candidates}
              coUserIds={coUserIds}
              onToggle={onToggle}
            />
          </div>
        </PopoverContent>
      </Popover>
    </Field>
  );
}
