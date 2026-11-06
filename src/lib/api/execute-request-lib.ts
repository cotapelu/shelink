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
 * Các hàm THUẦN tách từ `executeRequest` (CYCLE-AUTO-70).
 * Giữ nguyên từng nhánh rẽ và thứ tự fallback của bản gốc — đã khoá bằng
 * 11 test ở `src/tests/lib/api/client.test.ts`.
 *
 * HAI HÀNH VI ĐƯỢC KHOÁ NGUYÊN DẠNG (gồm lỗi có sẵn — xem test):
 * 1. `unwrapPayload` chỉ chạy trên đường THÀNH CÔNG; nhánh cache-hit trả
 *    envelope thô → consumer nhận data bọc 2 lớp.
 * 2. `readResponseJson` nuốt lỗi JSON → `undefined` (không ném).
 */

import { ApiErrorCode } from "./error-mapper";

/** Kiểu dùng chung cho client + runner (để tránh import vòng) */
export type ApiResponse<T> = {
  data?: T;
  error?: string;
  code?: ApiErrorCode;
  status?: number;
};

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
  timeout?: number;
  retries?: number;
  useCache?: boolean;
  token?: string; // per-request token override
}

/** Body không phải FormData và không phải string thì JSON.stringify (như bản gốc) */
export function prepareBody(fetchOptions: { body?: unknown }): boolean {
  const rawBody = fetchOptions.body;
  const isFormData = rawBody instanceof FormData;
  if (rawBody !== undefined && !isFormData && typeof rawBody !== "string") {
    fetchOptions.body = JSON.stringify(rawBody);
  }
  return isFormData;
}

/** Đọc JSON nhưng nuốt lỗi parse → undefined (hành vi bản gốc) */
export async function readResponseJson(response: { json(): Promise<unknown> }) {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/** Lỗi có cấu trúc khi response không ok: ưu tiên error > message > fallback theo status */
export function buildErrorResponse<T>(
  status: number,
  jsonData: any,
  toCode: (status: number) => ApiErrorCode
): ApiResponse<T> {
  const errorMessage =
    jsonData?.error || jsonData?.message || `Request failed with status ${status}`;
  return { error: errorMessage, code: toCode(status), status };
}

/**
 * Unwrap envelope: chỉ áp dụng khi body là object có thuộc tính `data`.
 * Lưu ý: nhánh cache-hit KHÔNG đi qua hàm này (đó là lỗi có sẵn).
 */
export function unwrapPayload(jsonData: any): any {
  return jsonData != null &&
    typeof jsonData === "object" &&
    Object.prototype.hasOwnProperty.call(jsonData, "data")
    ? jsonData.data
    : jsonData;
}

/** Lỗi mạng/timeout: AbortError → TIMEOUT, còn lại → NETWORK_ERROR */
export function buildNetworkErrorResponse<T>(error: Error): ApiResponse<T> {
  const isAbort = error.name === "AbortError";
  return {
    error: isAbort ? "Request timeout" : `Network error: ${error.message}`,
    code: isAbort ? ApiErrorCode.TIMEOUT : ApiErrorCode.NETWORK_ERROR
  };
}

/** Trả stale cache khi còn dữ liệu cũ và request đang dùng cache */
export function buildStaleCacheResponse<T>(
  cacheKey: string | null,
  error: Error,
  getStale: () => T | null
): ApiResponse<T> | null {
  const stale = getStale();
  if (stale === null) return null;
  return {
    data: stale,
    error: `Stale cache: ${error.message}`,
    code: ApiErrorCode.NETWORK_ERROR
  };
}

/** Điều kiện dùng stale cache: có cacheKey (đang bật cache) và còn dữ liệu cũ */
export function shouldUseStaleCache(cacheKey: string | null, hasStale: () => boolean): boolean {
  return Boolean(cacheKey) && hasStale();
}
