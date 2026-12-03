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
 * Giá trị form Khách hàng — phần THUẦN tách ra từ `useClientSheetForm`.
 *
 * Trước đây `useEffect` reset trong hook có complexity 16 (13 toán tử `??`
 * + ternary lồng cho contacts); nghiệp vụ map dữ liệu nằm trong React component
 * — trái AGENTS.md §5.3. Nay map nằm ở hàm thuần, hook chỉ còn 3 dòng.
 *
 * Hành vi được khoá bởi `src/tests/server/clients/form-values.test.ts`.
 */

import type { Client, Contact } from "@prisma/client";
import type { ClientCreateInput } from "./schemas";

/** Khách hàng kèm contacts (hình dạng hook `useClientSheetForm` nhận vào) */
export type ClientWithContacts = Client & { contacts?: Contact[] };

/** Một dòng liên hệ trống — dùng làm dòng duy nhất khi form tạo mới */
function emptyContact(): ClientCreateInput["contacts"][number] {
  return { name: "", title: "", phone: "", email: "", wechat: "", isPrimary: true, notes: "" };
}

/** Giá trị mặc định của form (tạo mới) */
export const CLIENT_FORM_DEFAULTS: ClientCreateInput = {
  name: "",
  type: "INDIVIDUAL",
  idNumber: "",
  address: "",
  legalRep: "",
  phone: "",
  email: "",
  source: "",
  cooperationStatus: "SIGNED",
  industry: "",
  gender: "",
  ethnicity: "",
  tags: [],
  notes: "",
  contacts: [emptyContact()]
};

/** Chuẩn hoá chuỗi nullish → "" (schema nhận cả "" lẫn undefined) */
function orEmpty(value: string | null | undefined): string {
  return value ?? "";
}

/** Chuẩn hoá 1 dòng liên hệ: mọi trường tùy chọn nullish → "" */
function toContactValues(c: Contact): ClientCreateInput["contacts"][number] {
  return {
    name: c.name,
    title: c.title ?? "",
    phone: c.phone ?? "",
    email: c.email ?? "",
    wechat: c.wechat ?? "",
    isPrimary: c.isPrimary,
    notes: c.notes ?? ""
  };
}

/** Khách hàng (Prisma) → giá trị form; dùng khi mở form SỬA */
export function toClientFormValues(client: ClientWithContacts): ClientCreateInput {
  const c = client as ClientWithContacts & Record<string, unknown>;
  return {
    name: client.name,
    type: client.type,
    idNumber: orEmpty(client.idNumber),
    address: orEmpty(client.address),
    legalRep: orEmpty(c.legalRep as string),
    phone: orEmpty(client.phone),
    email: orEmpty(client.email),
    source: orEmpty(client.source),
    cooperationStatus: (c.cooperationStatus as ClientCreateInput["cooperationStatus"]) ?? "SIGNED",
    industry: orEmpty(c.industry as string),
    gender: (c.gender as ClientCreateInput["gender"]) ?? "",
    ethnicity: orEmpty(c.ethnicity as string),
    tags: client.tags,
    notes: orEmpty(client.notes),
    contacts: client.contacts && client.contacts.length > 0
      ? client.contacts.map(toContactValues)
      : [emptyContact()]
  };
}