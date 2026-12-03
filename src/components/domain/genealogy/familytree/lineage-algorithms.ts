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
 * Thuật toán dòng họ — phần THUẦN tách ra từ `LineageManager.tsx`
 * (`computeGenerations` 38 câu lệnh / cx 22, `computeBirthOrders` cx 11).
 *
 * Giữ NGUYÊN hành vi gốc (đã khoá bằng 17 test ở
 * `src/tests/components/domain/genealogy/lineage-algorithms.test.ts`):
 * - generation: BFS từ gốc, bậc NHỎ NHẤT thắng khi có nhiều đường tới;
 * - dâu/rể: lấy bậc của vợ/chồng, chạy nhiều vòng để bắc cầu gián tiếp;
 * - người không tới được từ gốc nào → không gán bậc (null);
 * - birth order: năm sinh tăng dần (null cuối), cùng năm theo tên (vi),
 *   bỏ qua dâu/rể, giữ bậc nhỏ nhất qua nhiều nhóm cha mẹ.
 */

import type { Person, Relationship } from "@/types";

/** Quan hệ được coi là "con của" (con ruột + con nuôi) */
function isChildRelationship(r: Relationship): boolean {
  return r.type === "biological_child" || r.type === "adopted_child";
}

/** person_b (con) → danh sách person_a (cha mẹ) */
export function buildChildParentMap(relationships: Relationship[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const r of relationships) {
    if (!isChildRelationship(r)) continue;
    const parents = map.get(r.person_b) ?? [];
    parents.push(r.person_a);
    map.set(r.person_b, parents);
  }
  return map;
}

/** person_a (cha mẹ) → danh sách person_b (con) */
export function buildParentChildrenMap(relationships: Relationship[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const r of relationships) {
    if (!isChildRelationship(r)) continue;
    const children = map.get(r.person_a) ?? [];
    children.push(r.person_b);
    map.set(r.person_a, children);
  }
  return map;
}

/** person → các vợ/chồng (ghi cả hai chiều) */
export function buildSpouseMap(relationships: Relationship[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const r of relationships) {
    if (r.type !== "marriage") continue;
    for (const [from, to] of [[r.person_a, r.person_b], [r.person_b, r.person_a]]) {
      const list = map.get(from) ?? [];
      list.push(to);
      map.set(from, list);
    }
  }
  return map;
}

/** Gốc dòng họ: không có cha mẹ trong bản đồ VÀ không phải dâu/rể */
export function findRoots(persons: Person[], childParents: Map<string, string[]>): Person[] {
  return persons.filter((p) => !childParents.has(p.id) && !p.is_in_law);
}

/** BFS từ gốc: người đến được qua nhiều đường giữ bậc NHỎ NHẤT (shallowest first) */
function assignGenerationsByBfs(
  roots: Person[],
  parentChildren: Map<string, string[]>
): Map<string, number> {
  const genMap = new Map<string, number>();
  const queue = roots.map((r) => ({ id: r.id, gen: 1 }));

  while (queue.length > 0) {
    const { id, gen } = queue.shift()!;
    if (genMap.has(id)) continue;
    genMap.set(id, gen);
    for (const childId of parentChildren.get(id) ?? []) {
      if (!genMap.has(childId)) queue.push({ id: childId, gen: gen + 1 });
    }
  }
  return genMap;
}

/** Dâu/rể lấy bậc của vợ/chồng; nhiều vòng để bắc cầu dâu/rể gián tiếp */
function assignInLawGenerations(
  persons: Person[],
  spouseMap: Map<string, string[]>,
  genMap: Map<string, number>
): void {
  let changed = true;
  while (changed) {
    changed = false;
    for (const p of persons) {
      if (!p.is_in_law || genMap.has(p.id)) continue;
      const spouseGen = (spouseMap.get(p.id) ?? []).find((id) => genMap.has(id));
      if (spouseGen === undefined) continue;
      genMap.set(p.id, genMap.get(spouseGen)!);
      changed = true;
    }
  }
}

/** Bậc thế hệ của từng người (thiếu = chưa gán được, để null) */
export function computeGenerations(
  persons: Person[],
  relationships: Relationship[]
): Map<string, number> {
  const childParents = buildChildParentMap(relationships);
  const parentChildren = buildParentChildrenMap(relationships);
  const spouseMap = buildSpouseMap(relationships);
  const genMap = assignGenerationsByBfs(findRoots(persons, childParents), parentChildren);
  assignInLawGenerations(persons, spouseMap, genMap);
  return genMap;
}

/** Sắp con theo năm sinh (null cuối), cùng năm thì theo tên (locale vi) */
function sortChildrenByBirth(childIds: string[], personsById: Map<string, Person>): string[] {
  return [...childIds].sort((a, b) => {
    const pa = personsById.get(a);
    const pb = personsById.get(b);
    const aYear = pa?.birth_year ?? Infinity;
    const bYear = pb?.birth_year ?? Infinity;
    if (aYear !== bYear) return aYear - bYear;
    return (pa?.full_name ?? "").localeCompare(pb?.full_name ?? "", "vi");
  });
}

/** Thứ tự sinh trong từng nhóm anh chị em (1 = cả); dâu/rể bị bỏ qua */
export function computeBirthOrders(
  persons: Person[],
  relationships: Relationship[]
): Map<string, number> {
  const personsById = new Map(persons.map((p) => [p.id, p]));
  const orderMap = new Map<string, number>();

  for (const [, childIds] of buildParentChildrenMap(relationships)) {
    let order = 1;
    for (const childId of sortChildrenByBirth(childIds, personsById)) {
      const child = personsById.get(childId);
      if (!child || child.is_in_law) continue;
      const current = orderMap.get(childId);
      if (current === undefined || current > order) orderMap.set(childId, order);
      order++;
    }
  }
  return orderMap;
}