/**
 * Test cho `member-form-lib.ts` — phần THUẦN tách ra từ `MemberForm.tsx`
 * (component 731 dòng; hàm chính cx 56 vì ~20 `useState(x?.y || "")`,
 * `handleSubmit` cx 41).
 *
 * Khoá những chi tiết dễ làm mất khi tách:
 * - dùng `||` (KHÔNG phải `??`): giá trị 0 hoặc "" của DB bị thay bằng mặc định
 *   (initialData.birth_year = 0 → "" chứ không phải 0);
 * - `is_deceased` bật thì mới ghi các trường ngày mất;
 * - thứ tự 3 thông báo lỗi kiểm tra ngày tháng;
 * - `new Date(year, month, 0)` là ngày cuối tháng (tháng 1-based).
 */

import { describe, it, expect } from "vitest";
import type { Person } from "@/types";
import {
  memberFormDefaults,
  isValidDate,
  buildPersonValidationError,
  buildPersonData
} from "@/components/domain/genealogy/members/member-form-lib";

function person(overrides: Partial<Person> = {}): Person {
  return {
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
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    is_deceased: false,
    is_in_law: false,
    birth_order: null,
    generation: null,
    other_names: null,
    ...overrides
  } as Person;
}

describe("memberFormDefaults", () => {
  it("không có initialData → mặc định rỗng", () => {
    expect(memberFormDefaults(undefined)).toEqual({
      fullName: "",
      otherNames: "",
      gender: "male",
      birthYear: "",
      birthMonth: "",
      birthDay: "",
      deathYear: "",
      deathMonth: "",
      deathDay: "",
      isDeceased: false,
      isInLaw: false,
      birthOrder: "",
      avatarUrl: "",
      avatarPreview: null,
      note: "",
      phoneNumber: "",
      occupation: "",
      currentResidence: ""
    });
  });

  it("có initialData → map đúng trường", () => {
    const d = memberFormDefaults(
      person({
        full_name: "Trần B",
        other_names: "Bé B",
        gender: "female",
        birth_year: 1985,
        birth_month: 2,
        birth_day: 14,
        is_deceased: true,
        death_year: 2020,
        death_month: 6,
        death_day: 1,
        is_in_law: true,
        birth_order: 2,
        avatar_url: "https://x/a.png",
        note: "ghi chú",
        phone_number: "0909",
        occupation: "Giáo viên",
        current_residence: "Đà Nẵng"
      })
    );
    expect(d).toMatchObject({
      fullName: "Trần B",
      otherNames: "Bé B",
      gender: "female",
      birthYear: 1985,
      birthMonth: 2,
      birthDay: 14,
      isDeceased: true,
      deathYear: 2020,
      deathMonth: 6,
      deathDay: 1,
      isInLaw: true,
      birthOrder: 2,
      avatarUrl: "https://x/a.png",
      avatarPreview: "https://x/a.png",
      note: "ghi chú",
      phoneNumber: "0909",
      occupation: "Giáo viên",
      currentResidence: "Đà Nẵng"
    });
  });

  it("giữ NG/YÊN ngữ nghĩa `||`: birth_year = 0 → '' (không phải 0), gender null → 'male'", () => {
    const d = memberFormDefaults(person({ birth_year: 0, gender: null as unknown as "male", note: "" }));
    expect(d.birthYear).toBe("");
    expect(d.gender).toBe("male");
    expect(d.note).toBe("");
  });
});

describe("isValidDate", () => {
  it("ngày hợp lệ", () => {
    expect(isValidDate(31, 1, 2000)).toBe(true);
    expect(isValidDate(29, 2, 2000)).toBe(true); // 2000 là năm nhuận
  });

  it("ngày ngoài 1..31", () => {
    expect(isValidDate(0, 1, 2000)).toBe(false);
    expect(isValidDay(32)).toBe(false);
  });

  it("tháng ngoài 1..12", () => {
    expect(isValidDate(10, 0, 2000)).toBe(false);
    expect(isValidDate(10, 13, 2000)).toBe(false);
  });

  it("năm < 1", () => {
    expect(isValidDate(10, 5, 0)).toBe(false);
  });

  it("ngày vượt ngày cuối tháng (30/2, 31/4)", () => {
    expect(isValidDate(30, 2, 2001)).toBe(false); // 2001 không nhuận
    expect(isValidDate(31, 4, 2000)).toBe(false); // tháng 4 có 30 ngày
  });

  it("ô trống được bỏ qua (chỉ kiểm phần đã nhập)", () => {
    expect(isValidDate("", "", "")).toBe(true);
    expect(isValidDay(32)).toBe(false); // ngày nhập, tháng trống → không tra ngày cuối tháng
    expect(isValidDate("", 13, "")).toBe(false);
  });
});

/** helper nhỏ cho ca "ngày nhập, tháng trống" */
function isValidDay(day: number | "") {
  return isValidDate(day, "", "");
}

describe("buildPersonValidationError", () => {
  const base: {
    birthYear: number;
    birthMonth: number;
    birthDay: number;
    deathYear: number | "";
    deathMonth: number | "";
    deathDay: number | "";
    isDeceased: boolean;
  } = {
    birthYear: 1990,
    birthMonth: 5,
    birthDay: 20,
    deathYear: "",
    deathMonth: "",
    deathDay: "",
    isDeceased: false
  };

  it("hợp lệ → null", () => {
    expect(buildPersonValidationError(base)).toBeNull();
  });

  it("ngày sinh sai → đúng thông báo và ĐỨNG TRƯỚC", () => {
    expect(buildPersonValidationError({ ...base, birthDay: 32 }))
      .toBe("Ngày sinh không hợp lệ. Vui lòng kiểm tra lại.");
  });

  it("ngày mất sai (chỉ khi isDeceased) → thông báo riêng", () => {
    expect(buildPersonValidationError({
      ...base,
      isDeceased: true,
      deathYear: 2020,
      deathMonth: 6,
      deathDay: 31
    })).toBe("Ngày mất không hợp lệ. Vui lòng kiểm tra lại.");
  });

  it("năm mất < năm sinh → thông báo so sánh", () => {
    expect(buildPersonValidationError({
      ...base,
      isDeceased: true,
      deathYear: 1989,
      deathMonth: 6,
      deathDay: 1
    })).toBe("Năm mất phải lớn hơn hoặc bằng năm sinh.");
  });

  it("năm mất = năm sinh → hợp lệ", () => {
    expect(buildPersonValidationError({
      ...base,
      isDeceased: true,
      deathYear: 1990,
      deathMonth: 6,
      deathDay: 1
    })).toBeNull();
  });

  it("không phải isDeceased → bỏ qua toàn bộ kiểm tra ngày mất", () => {
    expect(buildPersonValidationError({
      ...base,
      isDeceased: false,
      deathYear: 1800,
      deathMonth: 99,
      deathDay: 99
    })).toBeNull();
  });
});

describe("buildPersonData", () => {
  const base: {
    fullName: string;
    gender: "male" | "female" | "other";
    birthYear: number | "";
    birthMonth: number | "";
    birthDay: number | "";
    deathYear: number | "";
    deathMonth: number | "";
    deathDay: number | "";
    isDeceased: boolean;
    isInLaw: boolean;
    birthOrder: number | "";
    otherNames: string;
    note: string;
  } = {
    fullName: "Nguyễn A",
    gender: "male",
    birthYear: 1990,
    birthMonth: 5,
    birthDay: 20,
    deathYear: "",
    deathMonth: "",
    deathDay: "",
    isDeceased: false,
    isInLaw: false,
    birthOrder: "",
    otherNames: "",
    note: ""
  };

  it("ô trống → null; số giữ nguyên số", () => {
    expect(buildPersonData(base, "")).toEqual({
      full_name: "Nguyễn A",
      gender: "male",
      birth_year: 1990,
      birth_month: 5,
      birth_day: 20,
      death_year: null,
      death_month: null,
      death_day: null,
      is_deceased: false,
      is_in_law: false,
      birth_order: null,
      other_names: null,
      avatar_url: null,
      note: null
    });
  });

  it("isDeceased bật → ghi đủ 3 trường ngày mất", () => {
    const data = buildPersonData(
      { ...base, isDeceased: true, deathYear: 2020, deathMonth: 6, deathDay: 1 },
      "https://x/a.png"
    );
    expect(data.death_year).toBe(2020);
    expect(data.death_month).toBe(6);
    expect(data.death_day).toBe(1);
    expect(data.avatar_url).toBe("https://x/a.png");
  });

  it("isDeceased TẮT nhưng có dữ liệu ngày mất → vẫn null (đúng hành vi gốc)", () => {
    const data = buildPersonData({ ...base, isDeceased: false, deathYear: 2020 }, "");
    expect(data.death_year).toBeNull();
  });

  it("chuỗi rỗng ở other_names/note/avatar → null", () => {
    const data = buildPersonData(base, "");
    expect(data.other_names).toBeNull();
    expect(data.note).toBeNull();
    expect(data.avatar_url).toBeNull();
  });

  it("có giá trị → giữ nguyên", () => {
    const data = buildPersonData(
      { ...base, otherNames: "Bé", note: "nc", birthOrder: 3 },
      "u"
    );
    expect(data.other_names).toBe("Bé");
    expect(data.note).toBe("nc");
    expect(data.birth_order).toBe(3);
    expect(data.avatar_url).toBe("u");
  });
});