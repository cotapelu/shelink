/**
 * Test cho `member-form-io.ts` — 3 bước IO tách từ `handleSubmit`.
 * Khoá: đường PATCH khi sửa, đường POST khi tạo, lỗi API được ném kèm message,
 * và payload của 3 trường riêng tư (null khi rỗng).
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import api from "@/lib/api/client";
import API_ENDPOINTS from "@/lib/api/endpoints";
import { uploadAvatar, savePerson, savePrivateDetails } from "@/components/domain/genealogy/members/member-form-io";

vi.mock("@/lib/api/client", () => ({
  default: { post: vi.fn(), patch: vi.fn() }
}));
vi.mock("@/lib/api/endpoints", () => ({
  default: {
    PERSONS_UPDATE: (id: string) => `/persons/${id}`,
    PERSONS_CREATE: "/persons"
  }
}));

const mockApi = vi.mocked(api);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("uploadAvatar", () => {
  it("upload thành công → trả URL", async () => {
    mockApi.post.mockResolvedValue({ data: { url: "https://x/a.png" } });
    const file = new File(["x"], "a.png", { type: "image/png" });
    await expect(uploadAvatar(file)).resolves.toBe("https://x/a.png");
    expect(mockApi.post).toHaveBeenCalledWith("/upload/avatar", expect.any(FormData));
  });

  it("API trả lỗi → ném kèm message", async () => {
    mockApi.post.mockResolvedValue({ error: "Tệp quá lớn" });
    const file = new File(["x"], "a.png", { type: "image/png" });
    await expect(uploadAvatar(file)).rejects.toThrow("Tệp quá lớn");
  });

  it("không có URL → chuỗi rỗng (hành vi gốc `|| \"\"`)", async () => {
    mockApi.post.mockResolvedValue({ data: {} });
    const file = new File(["x"], "a.png", { type: "image/png" });
    await expect(uploadAvatar(file)).resolves.toBe("");
  });
});

describe("savePerson", () => {
  const personData = { full_name: "A" };

  it("isEditing + có id → PATCH và trả lại chính id đó", async () => {
    mockApi.patch.mockResolvedValue({});
    await expect(savePerson("p1", true, personData)).resolves.toBe("p1");
    expect(mockApi.patch).toHaveBeenCalledWith(API_ENDPOINTS.PERSONS_UPDATE("p1"), personData);
    expect(mockApi.post).not.toHaveBeenCalled();
  });

  it("isEditing nhưng KHÔNG có id → rơi về POST (hành vi gốc)", async () => {
    mockApi.post.mockResolvedValue({ data: { id: "new1" } });
    await expect(savePerson(undefined, true, personData)).resolves.toBe("new1");
    expect(mockApi.patch).not.toHaveBeenCalled();
  });

  it("tạo mới → POST, trả id từ API", async () => {
    mockApi.post.mockResolvedValue({ data: { id: "new2" } });
    await expect(savePerson(undefined, false, personData)).resolves.toBe("new2");
    expect(mockApi.post).toHaveBeenCalledWith(API_ENDPOINTS.PERSONS_CREATE, personData);
  });

  it("API không trả id → chuỗi rỗng (handleSubmit sẽ báo lỗi)", async () => {
    mockApi.post.mockResolvedValue({ data: {} });
    await expect(savePerson(undefined, false, personData)).resolves.toBe("");
  });

  it("lỗi API khi PATCH/POST → ném kèm message", async () => {
    mockApi.patch.mockResolvedValue({ error: "Trùng tên" });
    await expect(savePerson("p1", true, personData)).rejects.toThrow("Trùng tên");
    mockApi.post.mockResolvedValue({ error: "Lỗi mạng" });
    await expect(savePerson(undefined, false, personData)).rejects.toThrow("Lỗi mạng");
  });
});

describe("savePrivateDetails", () => {
  it("gửi đủ 3 trường, giá trị rỗng → null", async () => {
    mockApi.post.mockResolvedValue({});
    await savePrivateDetails("p1", { phoneNumber: "", occupation: "GV", currentResidence: "DN" });
    expect(mockApi.post).toHaveBeenCalledWith("/person-details-private", {
      person_id: "p1",
      phone_number: null,
      occupation: "GV",
      current_residence: "DN"
    });
  });

  it("lỗi API → ném", async () => {
    mockApi.post.mockResolvedValue({ error: "Từ chối" });
    await expect(
      savePrivateDetails("p1", { phoneNumber: "1", occupation: "", currentResidence: "" })
    ).rejects.toThrow("Từ chối");
  });
});