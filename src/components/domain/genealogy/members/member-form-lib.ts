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
 * Giá trị & kiểm tra form thành viên — phần THUẦN tách ra từ `MemberForm.tsx`
 * (component 628 dòng; hàm chính cx 56 vì ~20 `useState(x?.y || "")`,
 * `handleSubmit` cx 41).
 *
 * **Hai chi tiết hành vi phải giữ nguyên** (đã khoá bằng test):
 * 1. Mọi trường dùng `||` chứ KHÔNG dùng `??` → `birth_year = 0` trong DB bị
 *    hiển thị thành ô trống, `gender = null` thành "male".
 * 2. Ba trường ngày mất chỉ được ghi khi `is_deceased` bật.
 */

import type { Person } from "@/types";

/** Giá trị khởi tạo của toàn bộ state form */
export interface MemberFormValues {
  fullName: string;
  otherNames: string;
  gender: Person["gender"];
  birthYear: number | "";
  birthMonth: number | "";
  birthDay: number | "";
  deathYear: number | "";
  deathMonth: number | "";
  deathDay: number | "";
  isDeceased: boolean;
  isInLaw: boolean;
  birthOrder: number | "";
  avatarUrl: string;
  avatarPreview: string | null;
  note: string;
  phoneNumber: string;
  occupation: string;
  currentResidence: string;
}

/** Chuỗi: nullish/"" → "" (dùng `||` như bản gốc) */
function orEmpty(value: string | null | undefined): string {
  return value || "";
}

/** Giá trị có mặc định: nullish → mặc định */
function orDefault<T>(value: T | null | undefined, fallback: T): T {
  return value || fallback;
}

/**
 * `initialData` → giá trị khởi tạo (mặc định khi tạo mới).
 * Đọc qua một biến trung gian (`d`) thay vì `initialData?.x` ở mỗi trường:
 * optional chaining mỗi dòng làm cyclomatic complexity nhảy lên ~20.
 */
export function memberFormDefaults(initialData?: Person): MemberFormValues {
  const d = initialData ?? ({} as Person);
  return {
    fullName: orEmpty(d.full_name),
    otherNames: orEmpty(d.other_names),
    gender: orDefault(d.gender, "male"),
    birthYear: orDefault<number | "">(d.birth_year, ""),
    birthMonth: orDefault<number | "">(d.birth_month, ""),
    birthDay: orDefault<number | "">(d.birth_day, ""),
    deathYear: orDefault<number | "">(d.death_year, ""),
    deathMonth: orDefault<number | "">(d.death_month, ""),
    deathDay: orDefault<number | "">(d.death_day, ""),
    isDeceased: orDefault(d.is_deceased, false),
    isInLaw: orDefault(d.is_in_law, false),
    birthOrder: orDefault<number | "">(d.birth_order, ""),
    avatarUrl: orEmpty(d.avatar_url),
    avatarPreview: d.avatar_url || null,
    note: orEmpty(d.note),
    phoneNumber: orEmpty(d.phone_number),
    occupation: orEmpty(d.occupation),
    currentResidence: orEmpty(d.current_residence)
  };
}

/** Ô đã nhập (kiểu number) hay còn trống */
function isFilled(value: number | ""): value is number {
  return value !== "";
}

/** Ngoài khoảng [lo, hi] */
function outOfRange(value: number, lo: number, hi: number): boolean {
  return value < lo || value > hi;
}

/** Ngày có vượt ngày cuối tháng không (tháng 1-based; năm trống dùng 2000) */
function exceedsDaysInMonth(day: number, month: number, year: number | ""): boolean {
  const currentYear = isFilled(year) ? year : 2000;
  const daysInMonth = new Date(currentYear, month, 0).getDate();
  return day > daysInMonth;
}

/**
 * Kiểm tra ngày tháng: ô trống được bỏ qua, ngày không vượt ngày cuối tháng
 * (`new Date(year, month, 0)` với tháng 1-based).
 */
export function isValidDate(
  day: number | "",
  month: number | "",
  year: number | ""
): boolean {
  if (isFilled(day) && outOfRange(day, 1, 31)) return false;
  if (isFilled(month) && outOfRange(month, 1, 12)) return false;
  if (isFilled(year) && year < 1) return false;
  if (isFilled(day) && isFilled(month) && exceedsDaysInMonth(day, month, year)) return false;
  return true;
}

/** Các trường ngày cần kiểm tra */
type DateFields = Pick<
  MemberFormValues,
  "birthYear" | "birthMonth" | "birthDay" | "deathYear" | "deathMonth" | "deathDay" | "isDeceased"
>;

/**
 * Thông báo lỗi kiểm tra form, theo ĐÚNG thứ tự gốc; `null` = hợp lệ.
 * Thứ tự: ngày sinh → ngày mất (chỉ khi is_deceased) → năm mất ≥ năm sinh.
 */
export function buildPersonValidationError(values: DateFields): string | null {
  if (!isValidDate(values.birthDay, values.birthMonth, values.birthYear)) {
    return "Ngày sinh không hợp lệ. Vui lòng kiểm tra lại.";
  }
  if (values.isDeceased && !isValidDate(values.deathDay, values.deathMonth, values.deathYear)) {
    return "Ngày mất không hợp lệ. Vui lòng kiểm tra lại.";
  }
  if (
    values.isDeceased &&
    values.birthYear !== "" &&
    values.deathYear !== "" &&
    values.deathYear < values.birthYear
  ) {
    return "Năm mất phải lớn hơn hoặc bằng năm sinh.";
  }
  return null;
}

/** Ô trống → null; số giữ nguyên (Number() gốc chỉ ép kiểu) */
function toNullableNumber(value: number | ""): number | null {
  return value === "" ? null : Number(value);
}

/** Chuỗi rỗng → null (`||` như bản gốc) */
function toNullableText(value: string): string | null {
  return value || null;
}

/** Các trường ngày: ô trống → null; ngày mất chỉ ghi khi `is_deceased` */
function buildDateFields(
  values: Pick<
    MemberFormValues,
    "birthYear" | "birthMonth" | "birthDay" | "deathYear" | "deathMonth" | "deathDay" | "isDeceased" | "birthOrder"
  >
) {
  return {
    birth_year: toNullableNumber(values.birthYear),
    birth_month: toNullableNumber(values.birthMonth),
    birth_day: toNullableNumber(values.birthDay),
    death_year: values.isDeceased ? toNullableNumber(values.deathYear) : null,
    death_month: values.isDeceased ? toNullableNumber(values.deathMonth) : null,
    death_day: values.isDeceased ? toNullableNumber(values.deathDay) : null,
    birth_order: toNullableNumber(values.birthOrder)
  };
}

/** Các trường chữ: rỗng → null */
function buildTextFields(
  values: Pick<MemberFormValues, "otherNames" | "note">,
  finalAvatarUrl: string
) {
  return {
    other_names: toNullableText(values.otherNames),
    avatar_url: toNullableText(finalAvatarUrl),
    note: toNullableText(values.note)
  };
}

/**
 * Payload gửi API. `finalAvatarUrl` là kết quả upload ảnh (nếu có) — được truyền
 * vào để hàm thuần không phải biết tới IO.
 */
export function buildPersonData(
  values: Pick<MemberFormValues, "fullName" | "gender" | "isDeceased" | "isInLaw"> &
    Parameters<typeof buildDateFields>[0] &
    Parameters<typeof buildTextFields>[0],
  finalAvatarUrl: string
) {
  return {
    full_name: values.fullName,
    gender: values.gender,
    ...buildDateFields(values),
    is_deceased: values.isDeceased,
    is_in_law: values.isInLaw,
    ...buildTextFields(values, finalAvatarUrl)
  };
}