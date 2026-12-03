/**
 * Test cho `person-mapper.ts` — bản DUY NHẤT của mapPrismaPerson/mapRelationship,
 * trước đó bị copy y hệt ở 2 trang (genealogy/page.tsx + genealogy/persons/page.tsx).
 *
 * Khoá đúng từng chi tiết hành vi:
 * - genderMap 3 giá trị + fallback "other" cho giá trị lạ/undefined
 * - mọi trường tùy chọn: null/undefined → null, chuỗi rỗng GIỮ NGUYÊN (không đổi thành null)
 * - createdAt/updatedAt → ISO string (ném lỗi nếu thiếu — khớp regression guard ở
 *   src/tests/server/genealogy/persons/actions.test.ts về PERSON_LIST_SELECT)
 */

import { describe, it, expect } from "vitest";
import { mapPrismaPerson, mapRelationship, orNull } from "@/server/genealogy/person-mapper";

const createdAt = new Date("2026-01-02T03:04:05.000Z");
const updatedAt = new Date("2026-02-03T04:05:06.000Z");

function person(overrides: Record<string, unknown> = {}) {
  return {
    id: "p1",
    fullName: "Nguyễn A",
    gender: "MALE",
    birthYear: 1990,
    birthMonth: 5,
    birthDay: 20,
    deathYear: null,
    deathMonth: null,
    deathDay: null,
    avatarUrl: null,
    note: null,
    phoneNumber: null,
    occupation: null,
    currentResidence: null,
    isDeceased: false,
    isInLaw: false,
    birthOrder: null,
    generation: null,
    otherNames: null,
    createdAt,
    updatedAt,
    ...overrides,
  };
}

describe("orNull", () => {
  it("null/undefined → null", () => {
    expect(orNull(null)).toBeNull();
    expect(orNull(undefined)).toBeNull();
  });

  it("giá trị falsy hợp lệ (0, '', false) → giữ nguyên", () => {
    expect(orNull(0)).toBe(0);
    expect(orNull("")).toBe("");
    expect(orNull(false)).toBe(false);
  });

  it("giá trị thường → giữ nguyên", () => {
    expect(orNull(7)).toBe(7);
    expect(orNull("ghi chú")).toBe("ghi chú");
  });
});

describe("mapPrismaPerson", () => {
  it("map đủ trường + chuẩn hoá ngày ISO", () => {
    expect(mapPrismaPerson(person())).toEqual({
      id: "p1",
      full_name: "Nguyễn A",
      gender: "male",
      birth_year: 1990,
      birth_month: 5,
      birth_day: 20,
      death_year: null,
      death_month: null,
      death_day: null,
      avatar_url: null,
      note: null,
      phone_number: null,
      occupation: null,
      current_residence: null,
      is_deceased: false,
      is_in_law: false,
      birth_order: null,
      generation: null,
      other_names: null,
      created_at: "2026-01-02T03:04:05.000Z",
      updated_at: "2026-02-03T04:05:06.000Z",
    });
  });

  it("gender: 3 giá trị đúng mã", () => {
    expect(mapPrismaPerson(person({ gender: "MALE" })).gender).toBe("male");
    expect(mapPrismaPerson(person({ gender: "FEMALE" })).gender).toBe("female");
    expect(mapPrismaPerson(person({ gender: "OTHER" })).gender).toBe("other");
  });

  it("gender lạ hoặc undefined → fallback 'other'", () => {
    expect(mapPrismaPerson(person({ gender: "UNKNOWN" })).gender).toBe("other");
    expect(mapPrismaPerson(person({ gender: undefined })).gender).toBe("other");
  });

  it("trường tùy chọn: undefined → null", () => {
    const mapped = mapPrismaPerson(person({ birthYear: undefined, note: undefined }));
    expect(mapped.birth_year).toBeNull();
    expect(mapped.note).toBeNull();
  });

  it("chuỗi rỗng và 0 được giữ nguyên (không biến thành null)", () => {
    const mapped = mapPrismaPerson(
      person({ birthYear: 0, note: "", avatarUrl: "", otherNames: "" })
    );
    expect(mapped.birth_year).toBe(0);
    expect(mapped.note).toBe("");
    expect(mapped.avatar_url).toBe("");
    expect(mapped.other_names).toBe("");
  });

  it("thiếu createdAt/updatedAt → ném lỗi (hợp đồng với PERSON_LIST_SELECT)", () => {
    expect(() => mapPrismaPerson(person({ createdAt: undefined }))).toThrow();
    expect(() => mapPrismaPerson(person({ updatedAt: null }))).toThrow();
  });
});

describe("mapRelationship", () => {
  it("type hạ chữ thường + map from/to person + note null", () => {
    expect(
      mapRelationship({
        id: "r1",
        type: "PARENT_OF",
        fromPersonId: "pa",
        toPersonId: "pb",
        note: null,
        createdAt,
        updatedAt,
      })
    ).toEqual({
      id: "r1",
      type: "parent_of",
      person_a: "pa",
      person_b: "pb",
      note: null,
      created_at: "2026-01-02T03:04:05.000Z",
      updated_at: "2026-02-03T04:05:06.000Z",
    });
  });

  it("note undefined → null", () => {
    const mapped = mapRelationship({
      id: "r2",
      type: "SPOUSE",
      fromPersonId: "a",
      toPersonId: "b",
      createdAt,
      updatedAt,
    });
    expect(mapped.note).toBeNull();
  });
});