/**
 * Test cho `form-values.ts` — phần THUẦN tách ra từ `useClientSheetForm`
 * (useEffect reset có complexity 16 vì 13 toán tử `??` + 1 ternary lồng).
 *
 * Khoá đúng hành vi gốc của effect:
 * - trường nullish → "" (KHÔNG biến thành null — zod schema nhận "" hợp lệ)
 * - 5 trường động (legalRep/cooperationStatus/industry/gender/ethnicity) đọc qua
 *   `as any` vì chưa có trong type Client của Prisma
 * - contacts: map đủ 6 trường + `?? ""`; mảng rỗng → 1 dòng liên hệ trống (isPrimary)
 */

import { describe, it, expect } from "vitest";
import type { Client, Contact } from "@prisma/client";
import {
  CLIENT_FORM_DEFAULTS,
  toClientFormValues,
  type ClientWithContacts
} from "@/server/clients/form-values";

function client(overrides: Partial<Client> = {}): Client {
  return {
    id: "c1",
    name: "Công ty A",
    type: "COMPANY",
    idNumber: "0123456789",
    address: "Hà Nội",
    phone: "0900000000",
    email: "a@example.com",
    source: "Giới thiệu",
    tags: ["vip", "corp"],
    notes: "Ghi chú",
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-02"),
    ...overrides
  } as Client;
}

describe("CLIENT_FORM_DEFAULTS", () => {
  it("mặc định: cá nhân, đã ký, 1 dòng liên hệ trống là chính", () => {
    expect(CLIENT_FORM_DEFAULTS.type).toBe("INDIVIDUAL");
    expect(CLIENT_FORM_DEFAULTS.cooperationStatus).toBe("SIGNED");
    expect(CLIENT_FORM_DEFAULTS.tags).toEqual([]);
    expect(CLIENT_FORM_DEFAULTS.contacts).toHaveLength(1);
    expect(CLIENT_FORM_DEFAULTS.contacts[0]).toMatchObject({
      name: "",
      isPrimary: true
    });
  });
});

describe("toClientFormValues", () => {
  it("map đủ trường, giữ nguyên giá trị có thật", () => {
    expect(toClientFormValues(client())).toEqual({
      name: "Công ty A",
      type: "COMPANY",
      idNumber: "0123456789",
      address: "Hà Nội",
      legalRep: "",
      phone: "0900000000",
      email: "a@example.com",
      source: "Giới thiệu",
      cooperationStatus: "SIGNED",
      industry: "",
      gender: "",
      ethnicity: "",
      tags: ["vip", "corp"],
      notes: "Ghi chú",
      contacts: [{ name: "", title: "", phone: "", email: "", wechat: "", isPrimary: true, notes: "" }]
    });
  });

  it("trường nullish → chuỗi rỗng (không phải null)", () => {
    const values = toClientFormValues(
      client({ idNumber: null, address: null, phone: null, email: null, source: null, notes: null })
    );
    expect(values.idNumber).toBe("");
    expect(values.address).toBe("");
    expect(values.phone).toBe("");
    expect(values.email).toBe("");
    expect(values.source).toBe("");
    expect(values.notes).toBe("");
  });

  it("đọc 5 trường động qua thuộc tính mở rộng", () => {
    const extended = Object.assign(client(), {
      legalRep: "Nguyễn Văn B",
      cooperationStatus: "NEGOTIATING",
      industry: "Xây dựng",
      gender: "MALE",
      ethnicity: "Kinh"
    });
    const values = toClientFormValues(extended as ClientWithContacts);
    expect(values.legalRep).toBe("Nguyễn Văn B");
    expect(values.cooperationStatus).toBe("NEGOTIATING");
    expect(values.industry).toBe("Xây dựng");
    expect(values.gender).toBe("MALE");
    expect(values.ethnicity).toBe("Kinh");
  });

  it("thiếu trường động → fallback '' (và 'SIGNED' cho cooperationStatus)", () => {
    const values = toClientFormValues(client());
    expect(values.legalRep).toBe("");
    expect(values.cooperationStatus).toBe("SIGNED");
    expect(values.gender).toBe("");
  });

  it("contacts: map đủ trường, nullish → ''", () => {
    const withContacts = Object.assign(client(), {
      contacts: [
        { id: "ct1", clientId: "c1", name: "Chị A", title: null, phone: "0911", email: null, wechat: null, isPrimary: false, notes: null, createdAt: new Date(), updatedAt: new Date() }
      ] satisfies Contact[]
    });
    const values = toClientFormValues(withContacts as ClientWithContacts);
    expect(values.contacts).toEqual([
      { name: "Chị A", title: "", phone: "0911", email: "", wechat: "", isPrimary: false, notes: "" }
    ]);
  });

  it("contacts rỗng hoặc thiếu → 1 dòng liên hệ trống (isPrimary)", () => {
    expect(toClientFormValues(Object.assign(client(), { contacts: [] }) as ClientWithContacts).contacts)
      .toEqual(CLIENT_FORM_DEFAULTS.contacts);
    expect(toClientFormValues(client()).contacts)
      .toEqual([{ name: "", title: "", phone: "", email: "", wechat: "", isPrimary: true, notes: "" }]);
  });

  it("trả về object MỚI mỗi lần gọi (không chia sẻ tham chiếu với default)", () => {
    const a = toClientFormValues(client());
    const b = toClientFormValues(client());
    expect(a).not.toBe(b);
    expect(a.contacts).not.toBe(CLIENT_FORM_DEFAULTS.contacts);
    expect(a.contacts[0]).not.toBe(CLIENT_FORM_DEFAULTS.contacts[0]);
  });
});