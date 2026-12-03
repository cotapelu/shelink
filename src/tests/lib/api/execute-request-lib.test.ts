/*
 * Test suite for execute-request-lib (CYCLE-AUTO-82)
 *
 * Các hàm THUẦN tách từ `executeRequest` (cx 42) ở AUTO-70. File này test
 * TRỰC TIẾP từng hàm (không cần mock fetch như api/client.test.ts) để khoá
 * hành vi từng nhánh rẽ — nhất là 2 hành vi có chủ ý giữ nguyên:
 *   1. nhánh cache-hit KHÔNG unwrap envelope (lỗi có sẵn)
 *   2. readResponseJson nuốt lỗi JSON → undefined
 */

import { describe, it, expect } from "vitest";
import {
  prepareBody,
  readResponseJson,
  buildErrorResponse,
  unwrapPayload,
  buildNetworkErrorResponse,
  buildStaleCacheResponse,
  shouldUseStaleCache
} from "@/lib/api/execute-request-lib";
import { ApiErrorCode } from "@/lib/api/error-mapper";

describe("prepareBody", () => {
  it("object thường → JSON.stringify", () => {
    const opts: { body?: unknown } = { body: { a: 1 } };
    const isFormData = prepareBody(opts);
    expect(isFormData).toBe(false);
    expect(opts.body).toBe(JSON.stringify({ a: 1 }));
  });

  it("chuỗi → giữ nguyên, không stringify", () => {
    const opts: { body?: unknown } = { body: "raw-string" };
    expect(prepareBody(opts)).toBe(false);
    expect(opts.body).toBe("raw-string");
  });

  it("FormData → giữ nguyên instance, isFormData = true", () => {
    const fd = new FormData();
    fd.set("file", "x");
    const opts: { body?: unknown } = { body: fd };
    expect(prepareBody(opts)).toBe(true);
    expect(opts.body).toBe(fd);
  });

  it("undefined → không đổi, không ném lỗi", () => {
    const opts: { body?: unknown } = {};
    expect(prepareBody(opts)).toBe(false);
    expect(opts.body).toBeUndefined();
  });
});

describe("readResponseJson", () => {
  it("đọc được JSON → trả dữ liệu", async () => {
    const res = { json: async () => ({ ok: true }) };
    await expect(readResponseJson(res)).resolves.toEqual({ ok: true });
  });

  it("JSON lỗi → nuốt lỗi, trả undefined (hành vi gốc)", async () => {
    const res = { json: async () => { throw new Error("not json"); } };
    await expect(readResponseJson(res)).resolves.toBeUndefined();
  });
});

describe("buildErrorResponse", () => {
  it("ưu tiên error → message → fallback theo status", () => {
    expect(buildErrorResponse(404, { error: "Không tìm thấy" }, () => ApiErrorCode.NOT_FOUND))
      .toEqual({ error: "Không tìm thấy", code: ApiErrorCode.NOT_FOUND, status: 404 });

    expect(buildErrorResponse(403, { message: "Cấm" }, () => ApiErrorCode.FORBIDDEN))
      .toEqual({ error: "Cấm", code: ApiErrorCode.FORBIDDEN, status: 403 });

    expect(buildErrorResponse(500, {}, () => ApiErrorCode.SERVER_ERROR))
      .toEqual({ error: "Request failed with status 500", code: ApiErrorCode.SERVER_ERROR, status: 500 });
  });

  it("body null/undefined → vẫn fallback, không ném", () => {
    expect(buildErrorResponse(502, null, () => ApiErrorCode.SERVER_ERROR).error)
      .toBe("Request failed with status 502");
    expect(buildErrorResponse(502, undefined, () => ApiErrorCode.SERVER_ERROR).error)
      .toBe("Request failed with status 502");
  });
});

describe("unwrapPayload", () => {
  it("object có thuộc tính data → lấy data", () => {
    expect(unwrapPayload({ data: { id: "1" }, meta: 2 })).toEqual({ id: "1" });
  });

  it("object KHÔNG có data → trả nguyên", () => {
    expect(unwrapPayload({ id: "1" })).toEqual({ id: "1" });
  });

  it("data = null → vẫn lấy null (hasOwnProperty, không phải truthy)", () => {
    expect(unwrapPayload({ data: null })).toBeNull();
  });

  it("data = 0 / '' / false → vẫn lấy giá trị đó", () => {
    expect(unwrapPayload({ data: 0 })).toBe(0);
    expect(unwrapPayload({ data: "" })).toBe("");
    expect(unwrapPayload({ data: false })).toBe(false);
  });

  it("không phải object → trả nguyên", () => {
    expect(unwrapPayload("text")).toBe("text");
    expect(unwrapPayload(42)).toBe(42);
    expect(unwrapPayload(null)).toBeNull();
    expect(unwrapPayload(undefined)).toBeUndefined();
  });
});

describe("buildNetworkErrorResponse", () => {
  it("AbortError → TIMEOUT", () => {
    const err = new Error("The operation was aborted");
    err.name = "AbortError";
    expect(buildNetworkErrorResponse(err)).toEqual({
      error: "Request timeout",
      code: ApiErrorCode.TIMEOUT
    });
  });

  it("lỗi khác → NETWORK_ERROR kèm message", () => {
    expect(buildNetworkErrorResponse(new Error("ECONNREFUSED"))).toEqual({
      error: "Network error: ECONNREFUSED",
      code: ApiErrorCode.NETWORK_ERROR
    });
  });
});

describe("buildStaleCacheResponse / shouldUseStaleCache", () => {
  it("có dữ liệu cũ → trả kèm error mô tả (hành vi gốc)", () => {
    const res = buildStaleCacheResponse<{ n: number }>("k", new Error("mạng chết"), () => ({ n: 7 }));
    expect(res).toEqual({
      data: { n: 7 },
      error: "Stale cache: mạng chết",
      code: ApiErrorCode.NETWORK_ERROR
    });
  });

  it("không có dữ liệu cũ → null", () => {
    expect(buildStaleCacheResponse("k", new Error("x"), () => null)).toBeNull();
  });

  it("shouldUseStaleCache: có cacheKey VÀ còn dữ liệu cũ", () => {
    expect(shouldUseStaleCache("k", () => true)).toBe(true);
    expect(shouldUseStaleCache(null, () => true)).toBe(false);
    expect(shouldUseStaleCache("k", () => false)).toBe(false);
    expect(shouldUseStaleCache(null, () => false)).toBe(false);
  });
});
