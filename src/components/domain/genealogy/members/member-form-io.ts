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
 * Các bước IO của form thành viên — tách từ `handleSubmit` trong `MemberForm.tsx`
 * (arrow 41 câu lệnh, cx 22 sau khi tách phần thuần). Mỗi hàm 1 nhiệm vụ, ném
 * lỗi kèm message rõ ràng như bản gốc để `handleSubmit` chỉ còn điều phối.
 *
 * Hành vi được khoá bằng test ở
 * `src/tests/components/domain/genealogy/member-form-io.test.ts`.
 */

import api from "@/lib/api/client";
import API_ENDPOINTS from "@/lib/api/endpoints";

/** Upload ảnh đại diện → URL; lỗi thì ném kèm message từ API */
export async function uploadAvatar(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const uploadResult = await api.post<{ url: string }>("/upload/avatar", formData);
  if (uploadResult.error) throw new Error(uploadResult.error);
  return uploadResult.data?.url || "";
}

/**
 * Lưu thành viên: đang sửa → PATCH, ngược lại → POST. Trả về ID đã lưu
 * (chuỗi rỗng nếu API không trả id — `handleSubmit` sẽ báo lỗi).
 */
export async function savePerson(
  existingId: string | undefined,
  isEditing: boolean,
  personData: unknown
): Promise<string> {
  if (isEditing && existingId) {
    const updateResult = await api.patch(API_ENDPOINTS.PERSONS_UPDATE(existingId), personData);
    if (updateResult.error) throw new Error(updateResult.error);
    return existingId;
  }
  const createResult = await api.post<{ id: string }>(API_ENDPOINTS.PERSONS_CREATE, personData);
  if (createResult.error) throw new Error(createResult.error);
  return createResult.data?.id ?? "";
}

/** Lưu 3 trường riêng tư (chỉ admin) */
export async function savePrivateDetails(
  personId: string,
  values: { phoneNumber: string; occupation: string; currentResidence: string }
): Promise<void> {
  const privateResult = await api.post("/person-details-private", {
    person_id: personId,
    phone_number: values.phoneNumber || null,
    occupation: values.occupation || null,
    current_residence: values.currentResidence || null
  });
  if (privateResult.error) throw new Error(privateResult.error);
}