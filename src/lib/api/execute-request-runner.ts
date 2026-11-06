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
 * Phần THỰC THI 1 request + các nhánh xử lý (tách từ `client.ts` — CYCLE-AUTO-70).
 *
 * `client.ts` giữ orchestrator + circuit breaker + lớp ApiClient công khai.
 * Hành vi được khoá bởi 11 test ở `src/tests/lib/api/client.test.ts` —
 * trong đó có 2 lỗi CÓ SẴN được giữ nguyên có chủ ý (xem chú thích trong test).
 */

import { buildUrl, buildHeaders } from './request-builder';
import { getRetryDelay, shouldRetry, DEFAULT_MAX_RETRIES } from './retry-handler';
import { mapStatusCodeToErrorCode, ApiErrorCode } from './error-mapper';
import { generateCorrelationId } from '@/lib/telemetry/correlation-id';
import { recordApiRequest } from '@/lib/telemetry/metrics';
import { getCache, setCache, hasStaleCache, getStaleCache } from '@/lib/cache/fetch-cache';
import {
  prepareBody,
  readResponseJson,
  buildErrorResponse,
  unwrapPayload,
  buildNetworkErrorResponse,
  buildStaleCacheResponse
} from './execute-request-lib';
import type { ApiResponse } from './execute-request-lib';
import type { RequestOptions } from './execute-request-lib';

/** Timeout mặc định 10 giây */
const DEFAULT_TIMEOUT = 10000;

/**
 * Log có cấu trúc, chỉ ở development.
 * Định tuyến đúng hàm console theo `level` — GIỮ NGUYÊN hành vi gốc
 * (info/warn → log/warn, error → error) sau khi gộp 8 khối lặp lại.
 */
function logDev(entry: Record<string, unknown> & { level: string }) {
  if (process.env.NODE_ENV !== 'development') return;
  const method = entry.level === 'error' ? 'error' : entry.level === 'warn' ? 'warn' : 'log';
  console[method](entry);
}

/** AbortController kèm timeoutId để clearTimeout */
export function createTimeoutController(timeout: number): AbortController & { timeoutId: ReturnType<typeof setTimeout> } {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  return { ...controller, timeoutId };
}

/** sleep cho backoff giữa các lần retry */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

type AttemptOutcome<T> = { done: true; value: ApiResponse<T> } | { done: false };

/** Nhánh response không ok: ghi metrics, log, quyết định retry */
function processBadResponse<T>(deps: {
  attempt: number;
  retries: number;
  status: number;
  jsonData: any;
  durationMs: number;
  requestId: string;
  method: string;
  url: string;
  endpoint: string;
}): AttemptOutcome<T> {
  const apiError = buildErrorResponse<T>(deps.status, deps.jsonData, mapStatusCodeToErrorCode);
  recordApiRequest(deps.endpoint, deps.method, deps.status, deps.durationMs, true, apiError.code);

  if (shouldRetry(deps.attempt, deps.retries, new Error(String(apiError.error)), deps.status)) {
    logDev({ level: 'warn', message: 'Retrying request', correlationId: deps.requestId, delay: getRetryDelay(deps.attempt), attempt: deps.attempt + 1, maxRetries: deps.retries, status: deps.status });
    return { done: false };
  }

  logDev({ level: 'error', message: 'API request failed', correlationId: deps.requestId, method: deps.method, url: deps.url, status: deps.status, error: apiError.error, code: apiError.code });
  return { done: true, value: apiError };
}

/** Nhánh thành công: ghi metrics, lưu cache */
function processOkResponse<T>(deps: {
  status: number;
  jsonData: any;
  durationMs: number;
  requestId: string;
  method: string;
  url: string;
  endpoint: string;
  cacheKey: string | null;
}) {
  recordApiRequest(deps.endpoint, deps.method, deps.status, deps.durationMs, false);
  if (deps.cacheKey && deps.jsonData !== undefined) setCache(deps.cacheKey, deps.jsonData as T);
  logDev({ level: 'info', message: 'API request success', correlationId: deps.requestId, method: deps.method, url: deps.url, status: deps.status, durationMs: deps.durationMs, cached: false });
}

/** Nhánh lỗi mạng: retry, stale cache, hoặc trả lỗi */
type NetworkErrorDeps = {
  error: unknown;
  attempt: number;
  retries: number;
  requestId: string;
  method: string;
  url: string;
  endpoint: string;
  cacheKey: string | null;
  onError: (err: Error) => void;
};

/** Nhánh lỗi mạng: retry, trả stale cache, hoặc trả lỗi mạng/timeout */
function processNetworkError<T>(deps: NetworkErrorDeps): AttemptOutcome<T> {
  const err = deps.error as Error;
  deps.onError(err);

  if (shouldRetry(deps.attempt, deps.retries, err)) {
    logDev({ level: 'warn', message: 'Retrying after network error', correlationId: deps.requestId, delay: getRetryDelay(deps.attempt), attempt: deps.attempt + 1, maxRetries: deps.retries, error: err instanceof Error ? err.message : 'Unknown network error' });
    return { done: false };
  }

  recordApiRequest(deps.endpoint, deps.method, 0, 0, true, 'network_error');
  logDev({ level: 'error', message: 'API request failed after retries', correlationId: deps.requestId, method: deps.method, url: deps.url, error: err.message });

  const stale = deps.cacheKey && hasStaleCache(deps.cacheKey)
    ? buildStaleCacheResponse<T>(deps.cacheKey, err, () => getStaleCache<T>(deps.cacheKey!))
    : null;
  if (stale) {
    console.warn(`[Cache] Returning stale data for ${deps.cacheKey} due to network error`);
    return { done: true, value: stale };
  }

  return { done: true, value: buildNetworkErrorResponse<T>(err) };
}

/** Phụ thuộc cho 1 lần thử (gom type ra ngoài để mỗi hàm ≤30 dòng) */
type AttemptDeps = {
  url: string;
  fetchOptions: Record<string, unknown>;
  headers: Record<string, string>;
  timeout: number;
  retries: number;
  attempt: number;
  startTime: number;
  requestId: string;
  method: string;
  endpoint: string;
  cacheKey: string | null;
  onError: (err: Error) => void;
};

/** Rút gọn: đã xong thì trả kết quả, chưa thì trả null (nghĩa là retry) */
function firstDone<T>(outcome: AttemptOutcome<T>): ApiResponse<T> | null {
  return outcome.done ? outcome.value : null;
}

/** Nhánh thành công: ghi metrics/cache rồi unwrap payload */
function finishOkResponse<T>(deps: {
  status: number;
  jsonData: unknown;
  durationMs: number;
  requestId: string;
  method: string;
  url: string;
  endpoint: string;
  cacheKey: string | null;
}): ApiResponse<T> {
  processOkResponse<T>(deps);
  return { data: unwrapPayload(deps.jsonData) };
}

/** Nhánh cache-hit: trả ngay, không gọi fetch */
function resolveCacheHit<T>(
  cacheKey: string | null,
  requestId: string,
  method: string,
  url: string
): ApiResponse<T> | null {
  if (!cacheKey) return null;
  const cached = getCache<T>(cacheKey);
  if (cached === null) return null;
  logDev({ level: 'info', message: 'API request (cache hit)', correlationId: requestId, method, url });
  return { data: cached };
}

/**
 * Một lần thử: fetch → đọc JSON → xử lý. Trả `null` nghĩa là cần retry.
 * Tách khỏi vòng retry để giảm complexity của orchestrator (CYCLE-AUTO-70).
 */
async function attemptRequest<T>(deps: AttemptDeps): Promise<ApiResponse<T> | null> {
  const controller = createTimeoutController(deps.timeout);
  logDev({ level: 'info', message: 'API Request', correlationId: deps.requestId, method: deps.method, url: deps.url, attempt: deps.attempt + 1 });

  try {
    const response = await fetch(deps.url, { ...deps.fetchOptions, headers: deps.headers, signal: controller.signal });
    clearTimeout(controller.timeoutId!);
    const jsonData = await readResponseJson(response);

    if (!response.ok) {
      const badDeps = { attempt: deps.attempt, retries: deps.retries, status: response.status, jsonData, durationMs: Date.now() - deps.startTime, requestId: deps.requestId, method: deps.method, url: deps.url, endpoint: deps.endpoint };
      return firstDone(processBadResponse<T>(badDeps));
    }

    const okDeps = { status: response.status, jsonData, durationMs: Date.now() - deps.startTime, requestId: deps.requestId, method: deps.method, url: deps.url, endpoint: deps.endpoint, cacheKey: deps.cacheKey };
    return finishOkResponse<T>(okDeps);
  } catch (error) {
    clearTimeout(controller.timeoutId!);
    const netDeps = { error, attempt: deps.attempt, retries: deps.retries, requestId: deps.requestId, method: deps.method, url: deps.url, endpoint: deps.endpoint, cacheKey: deps.cacheKey, onError: deps.onError };
    return firstDone(processNetworkError<T>(netDeps));
  }
}

/** Chuẩn bị url/headers/body/cacheKey trước khi thực thi */
function prepareRequest(
  token: string | null,
  endpoint: string,
  method: string,
  options: RequestOptions
) {
  const { params, timeout = DEFAULT_TIMEOUT, retries = DEFAULT_MAX_RETRIES, ...fetchOptions } = options;
  const requestId = generateCorrelationId();
  const url = buildUrl(endpoint, params);
  const isFormData = prepareBody(fetchOptions);
  const headers = buildHeaders(
    token,
    options.headers as Record<string, string> | undefined,
    requestId,
    isFormData
  );
  const cacheKey = method === 'GET' && options.useCache !== false ? `${method}:${url}` : null;
  return {
    requestId,
    url,
    headers: headers as unknown as Record<string, string>,
    fetchOptions: fetchOptions as unknown as Record<string, unknown>,
    cacheKey,
    timeout,
    retries
  };
}

/**
 * Orchestrator: chuẩn bị → cache-hit → vòng retry.
 * Logic rẽ đã tách thuần sang `execute-request-lib.ts` và khoá bằng 11 test
 * ở `src/tests/lib/api/client.test.ts` (CYCLE-AUTO-70).
 */
export async function executeRequest<T>(
  token: string | null,
  endpoint: string,
  method: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { requestId, url, headers, fetchOptions, cacheKey, timeout, retries } =
    prepareRequest(token, endpoint, method, options);

  const cached = resolveCacheHit<T>(cacheKey, requestId, method, url);
  if (cached) return cached;

  const startTime = Date.now();
  let lastError: Error | null = null as Error | null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const result = await attemptRequest<T>({
      url, fetchOptions, headers, timeout, retries, attempt, startTime,
      requestId, method, endpoint, cacheKey,
      onError: (err) => { lastError = err; }
    });
    if (result) return result;
    await sleep(getRetryDelay(attempt));
  }

  const finalError: Error | null = lastError;
  return { error: finalError?.message || 'Unknown error', code: ApiErrorCode.UNKNOWN };
}

