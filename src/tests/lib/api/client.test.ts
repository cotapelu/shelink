/*
 * Test suite for api client (CYCLE-AUTO-70)
 * Khoá hành vi executeRequest (cx 42) TRƯỚC khi tach module.
 * Chi test qua public API: api.get/post/... voi global.fetch bi mock.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { api } from "@/lib/api/client";

const originalFetch = global.fetch;

/** Mock fetch ghi lại các lần gọi để test kiểm tra headers/body */
function mockFetch(impl: (...args: unknown[]) => Promise<Response> | Response) {
  const calls: unknown[][] = [];
  const fn = vi.fn((...args: unknown[]) => {
    calls.push(args);
    return impl(...args);
  });
  return { fn, calls };
}

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return {
    ok: init.status ? init.status >= 200 && init.status < 300 : true,
    status: init.status ?? 200,
    json: async () => body,
    text: async () => JSON.stringify(body)
  } as unknown as Response;
}

describe("api client — executeRequest", () => {
  beforeEach(() => {
    api.setToken(null);
    // Xoá cache giữa các test để không lệch kết quả
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("unwrap envelope: {data:...} -> data", async () => {
    const { fn, calls } = mockFetch(async () => jsonResponse({ data: { id: "1" } }));
    global.fetch = fn as unknown as typeof fetch;

    const res = await api.get<{ id: string }>("/x");
    expect(res.data).toEqual({ id: "1" });
    expect(res.error).toBeUndefined();
    expect(calls.length).toBe(1);
  });

  it("khong co envelope -> tra ve toan bo body", async () => {
    global.fetch = vi.fn(async () => jsonResponse({ id: "2" })) as unknown as typeof fetch;
    const res = await api.get<{ id: string }>("/y");
    expect(res.data).toEqual({ id: "2" });
  });

  it("body khong phai string/FormData -> JSON.stringify", async () => {
    const { fn, calls } = mockFetch(async () => jsonResponse({ data: null }));
    global.fetch = fn as unknown as typeof fetch;

    await api.post("/z", { a: 1 });
    const init = calls[0]?.[1] as unknown as RequestInit;
    expect(init.body).toBe(JSON.stringify({ a: 1 }));
  });

  it("FormData -> KHONG stringify, giữ nguyên instance", async () => {
    const { fn, calls } = mockFetch(async () => jsonResponse({ data: null }));
    global.fetch = fn as unknown as typeof fetch;

    const fd = new FormData();
    fd.set("file", "x");
    await api.post("/upload", fd as unknown as string);
    const init = calls[0]?.[1] as unknown as RequestInit;
    expect(init.body).toBe(fd);
  });

  it("khong ok -> tra error message tu body, code map theo status", async () => {
    global.fetch = vi.fn(async () =>
      jsonResponse({ error: "Khong tim thay" }, { status: 404 })
    ) as unknown as typeof fetch;
    const res = await api.get("/missing");
    expect(res.error).toBe("Khong tim thay");
    expect(res.status).toBe(404);
    expect(res.code).toBeDefined();
  });

  it("khong ok va khong co error/message -> fallback theo status", async () => {
    global.fetch = vi.fn(async () =>
      jsonResponse({}, { status: 500 })
    ) as unknown as typeof fetch;
    // retries = 0 de khong lap
    const res = await api.get("/boom", { retries: 0 });
    expect(res.error).toMatch(/Request failed with status 500/);
    expect(res.status).toBe(500);
  });

  it("retry: lan 1 loi 500, lan 2 thanh cong", async () => {
    const fetchMock = vi
      .fn<(...a: unknown[]) => Promise<Response>>()
      .mockResolvedValueOnce(jsonResponse({}, { status: 500 }))
      .mockResolvedValueOnce(jsonResponse({ data: { ok: true } }));
    global.fetch = fetchMock as unknown as typeof fetch;

    const res = await api.get<{ ok: boolean }>("/flaky", { retries: 1, timeout: 50 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res.data).toEqual({ ok: true });
  });

  it("network error -> error response, khong nem loi", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error("ECONNREFUSED");
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const res = await api.get("/down", { retries: 0, timeout: 50 });
    expect(res.error).toMatch(/Network error: ECONNREFUSED/);
    expect(res.code).toBeDefined();
  });

  it("het retry -> tra Unknown error (vong for ket thuc)", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error("boom");
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    // retries = -1 -> vong for khong chạy lần nào -> nhánh cuối
    const res = await api.get("/never", { retries: -1, timeout: 50 });
    expect(res.error).toBeDefined();
  });

  it("cache hit -> khong goi fetch lai (ghi nhan BUG boc 2 lop)", async () => {
    const { fn, calls } = mockFetch(async () => jsonResponse({ data: { n: 1 } }));
    global.fetch = fn as unknown as typeof fetch;

    const first = await api.get<{ n: number }>("/cached-thing");
    const second = await api.get<{ n: number }>("/cached-thing");
    expect(calls.length).toBe(1);

    // Lan 1: unwrap envelope -> { n: 1 }
    expect(first.data).toEqual({ n: 1 });
    // Lan 2 (cache hit): setCache luu jsonData THO (envelope), nhung nhanh cache-hit
    // tra ve nguyen -> data bi boc 2 lop. Day la BUG CO SAN trong code goc.
    // Khoa dung hanh vi hien tai để refactor không làm thay đổi. Sửa cân quyet dinh
    // cua chu so huu (thay đổi hop đồng phản hồi).
    expect(second.data).toEqual({ data: { n: 1 } });
  });

  it("token mac dinh + override theo request", async () => {
    const { fn, calls } = mockFetch(async () => jsonResponse({ data: null }));
    global.fetch = fn as unknown as typeof fetch;

    api.setToken("root-token");
    await api.get("/auth-default");
    await api.get("/auth-override", { token: "override-token" });

    expect(calls.length).toBe(2);
    const first = calls[0]?.[1] as unknown as RequestInit;
    const second = calls[1]?.[1] as unknown as RequestInit;
    const firstHeaders = first.headers as Record<string, string>;
    const secondHeaders = second.headers as Record<string, string>;
    expect(firstHeaders.Authorization).toContain("root-token");
    expect(secondHeaders.Authorization).toContain("override-token");
  });
});
