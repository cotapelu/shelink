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
 * Mapper THUẦN Prisma Person/Relationship → kiểu dùng chung `Person`/`Relationship`
 * của tầng UI (snake_case).
 *
 * Trước đây `mapPrismaPerson` bị copy y hệt (30 dòng) ở 2 trang:
 * `genealogy/page.tsx` và `genealogy/persons/page.tsx` — anti-pattern Shotgun
 * Surgery (§3.2), và mỗi bản đều có complexity 16 (14 toán tử `??` + 1 `||`).
 * Nay gộp về một nơi, dùng `orNull` để rút các toán tử nullish ra khỏi hàm map.
 *
 * Lưu ý hợp đồng: `createdAt`/`updatedAt` bắt buộc có trong select gọi hàm này
 * (nếu thiếu → `.toISOString()` ném lỗi). Regression guard ở
 * `src/tests/server/genealogy/persons/actions.test.ts` (lỗi /genealogy 500 đã sửa ở AUTO-56).
 */

import type { Person, Relationship } from "@/types";

/** Mã giới tính Prisma → giá trị dùng trong UI */
const GENDER_CODE_MAP: Record<string, "male" | "female" | "other"> = {
  MALE: "male",
  FEMALE: "female",
  OTHER: "other",
};

/** Chuẩn hoá nullish → null; giữ nguyên mọi giá trị khác (kể cả 0, "", false) */
export function orNull<T>(value: T | null | undefined): T | null {
  return value ?? null;
}

/** Person (Prisma select) → Person kiểu UI */
export function mapPrismaPerson(p: any): Person {
  return {
    id: p.id,
    full_name: p.fullName,
    gender: GENDER_CODE_MAP[p.gender] || "other",
    birth_year: orNull(p.birthYear),
    birth_month: orNull(p.birthMonth),
    birth_day: orNull(p.birthDay),
    death_year: orNull(p.deathYear),
    death_month: orNull(p.deathMonth),
    death_day: orNull(p.deathDay),
    avatar_url: orNull(p.avatarUrl),
    note: orNull(p.note),
    phone_number: orNull(p.phoneNumber),
    occupation: orNull(p.occupation),
    current_residence: orNull(p.currentResidence),
    is_deceased: p.isDeceased,
    is_in_law: p.isInLaw,
    birth_order: orNull(p.birthOrder),
    generation: orNull(p.generation),
    other_names: orNull(p.otherNames),
    created_at: p.createdAt.toISOString(),
    updated_at: p.updatedAt.toISOString(),
  };
}

/** Relationship (Prisma select) → Relationship kiểu UI */
export function mapRelationship(r: any): Relationship {
  return {
    id: r.id,
    type: r.type.toLowerCase() as any,
    person_a: r.fromPersonId,
    person_b: r.toPersonId,
    note: orNull(r.note),
    created_at: r.createdAt.toISOString(),
    updated_at: r.updatedAt.toISOString(),
  };
}