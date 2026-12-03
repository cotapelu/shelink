/**
 * Test cho `lineage-algorithms.ts` — thuật toán THUẦN tách ra từ
 * `familytree/LineageManager.tsx` (`computeGenerations` cx 22 / 38 câu lệnh,
 * `computeBirthOrders` cx 11).
 *
 * Khoá từng đặc tính của thuật toán gốc:
 * - generation: BFS từ gốc (người không có cha mẹ VÀ không phải dâu/rể),
 *   giữ bậc NHỎ NHẤT khi một người có nhiều đường tới;
 * - dâu/rể: lấy bậc của vợ/chồng, chạy nhiều vòng để bắc cầu dâu/rể gián tiếp;
 * - người không tới được từ gốc nào → KHÔNG gán bậc (để null);
 * - birth order: sắp theo năm sinh (null cuối), cùng năm thì theo tên (vi),
 *   BỎ QUA dâu/rể, giữ bậc nhỏ nhất khi có nhiều nhóm cha mẹ.
 */

import { describe, it, expect } from "vitest";
import type { Person, Relationship } from "@/types";
import {
  computeGenerations,
  computeBirthOrders,
  buildChildParentMap,
  buildParentChildrenMap,
  buildSpouseMap,
  findRoots
} from "@/components/domain/genealogy/familytree/lineage-algorithms";

let seq = 0;
function person(overrides: Partial<Person> & { id: string }): Person {
  return {
    full_name: `Người ${overrides.id}`,
    gender: "other",
    birth_year: null,
    birth_month: null,
    birth_day: null,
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

function rel(
  type: Relationship["type"],
  person_a: string,
  person_b: string
): Relationship {
  seq += 1;
  return {
    id: `r${seq}`,
    type,
    person_a,
    person_b,
    note: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z"
  };
}

describe("các bản đồ nội bộ", () => {
  it("child→parents và parent→children chỉ gồm quan hệ con cái (biological/adopted)", () => {
    const rels = [
      rel("biological_child", "p1", "c1"),
      rel("adopted_child", "p1", "c2"),
      rel("marriage", "p1", "s1") // KHÔNG được tính
    ];
    const childParents = buildChildParentMap(rels);
    expect([...childParents.keys()].sort()).toEqual(["c1", "c2"]);
    expect(childParents.get("c1")).toEqual(["p1"]);
    expect(buildParentChildrenMap(rels).get("p1")).toEqual(["c1", "c2"]);
  });

  it("spouse map ghi cả hai chiều", () => {
    const spouses = buildSpouseMap([rel("marriage", "a", "b")]);
    expect(spouses.get("a")).toEqual(["b"]);
    expect(spouses.get("b")).toEqual(["a"]);
  });

  it("gốc = người không có cha mẹ trong bản đồ VÀ không phải dâu/rể", () => {
    const rels = [rel("biological_child", "p1", "c1"), rel("marriage", "c1", "s1")];
    const persons = [person({ id: "p1" }), person({ id: "c1" }), person({ id: "s1", is_in_law: true })];
    expect(findRoots(persons, buildChildParentMap(rels)).map((p) => p.id)).toEqual(["p1"]);
  });
});

describe("computeGenerations", () => {
  it("chuỗi cha → con → cháu được bậc 1/2/3", () => {
    const persons = [person({ id: "a" }), person({ id: "b" }), person({ id: "c" })];
    const rels = [rel("biological_child", "a", "b"), rel("biological_child", "b", "c")];
    const gen = computeGenerations(persons, rels);
    expect(gen.get("a")).toBe(1);
    expect(gen.get("b")).toBe(2);
    expect(gen.get("c")).toBe(3);
  });

  it("nhiều đường tới cùng một người → giữ bậc NHỎ NHẤT", () => {
    // a(1) ─child─▶ b(2) ─child─▶ d   VÀ   a ─child─▶ d (đường ngắn hơn)
    const persons = [person({ id: "a" }), person({ id: "b" }), person({ id: "d" })];
    const rels = [rel("biological_child", "a", "b"), rel("biological_child", "b", "d"), rel("biological_child", "a", "d")];
    expect(computeGenerations(persons, rels).get("d")).toBe(2);
  });

  it("dâu/rể lấy bậc của vợ/chồng", () => {
    const persons = [
      person({ id: "a" }),
      person({ id: "b" }),
      person({ id: "s", is_in_law: true }) // vợ/chồng của b
    ];
    const rels = [rel("biological_child", "a", "b"), rel("marriage", "b", "s")];
    const gen = computeGenerations(persons, rels);
    expect(gen.get("a")).toBe(1);
    expect(gen.get("b")).toBe(2);
    expect(gen.get("s")).toBe(2);
  });

  it("dâu/rể gián tiếp: vợ/chồng cũng là dâu/rể → bắc cầu qua nhiều vòng", () => {
    const persons = [
      person({ id: "a" }),
      person({ id: "b" }),
      person({ id: "s1", is_in_law: true }),
      person({ id: "s2", is_in_law: true }) // vợ/chồng của s1
    ];
    const rels = [rel("biological_child", "a", "b"), rel("marriage", "b", "s1"), rel("marriage", "s1", "s2")];
    const gen = computeGenerations(persons, rels);
    expect(gen.get("s1")).toBe(2);
    expect(gen.get("s2")).toBe(2);
  });

  it("người không liên quan (không cha mẹ, không dâu/rể) vẫn là gốc bậc 1", () => {
    const persons = [person({ id: "lon" }), person({ id: "khac" })];
    const gen = computeGenerations(persons, []);
    expect(gen.get("lon")).toBe(1);
    expect(gen.get("khac")).toBe(1);
  });

  it("dâu/rể không có vợ/chồng trong dữ liệu → không gán bậc (null)", () => {
    const persons = [person({ id: "s", is_in_law: true })];
    expect(computeGenerations(persons, []).has("s")).toBe(false);
  });

  it("con nuôi cũng được nối bậc như con ruột", () => {
    const persons = [person({ id: "a" }), person({ id: "c", is_in_law: false })];
    const gen = computeGenerations(persons, [rel("adopted_child", "a", "c")]);
    expect(gen.get("c")).toBe(2);
  });
});

describe("computeBirthOrders", () => {
  it("sắp theo năm sinh tăng dần trong từng nhóm cha mẹ", () => {
    const persons = [
      person({ id: "p" }),
      person({ id: "c1", birth_year: 1990 }),
      person({ id: "c2", birth_year: 1988 }),
      person({ id: "c3", birth_year: 1995 })
    ];
    const rels = [
      rel("biological_child", "p", "c1"),
      rel("biological_child", "p", "c2"),
      rel("biological_child", "p", "c3")
    ];
    const order = computeBirthOrders(persons, rels);
    expect(order.get("c2")).toBe(1);
    expect(order.get("c1")).toBe(2);
    expect(order.get("c3")).toBe(3);
  });

  it("năm sinh null bị xếp CUỐI", () => {
    const persons = [
      person({ id: "p" }),
      person({ id: "c1", birth_year: 1990 }),
      person({ id: "c2", birth_year: null })
    ];
    const rels = [rel("biological_child", "p", "c1"), rel("biological_child", "p", "c2")];
    const order = computeBirthOrders(persons, rels);
    expect(order.get("c1")).toBe(1);
    expect(order.get("c2")).toBe(2);
  });

  it("cùng năm sinh → theo tên (locale vi)", () => {
    const persons = [
      person({ id: "p" }),
      person({ id: "cb", full_name: "Bê", birth_year: 1990 }),
      person({ id: "ca", full_name: "An", birth_year: 1990 })
    ];
    const rels = [rel("biological_child", "p", "cb"), rel("biological_child", "p", "ca")];
    const order = computeBirthOrders(persons, rels);
    expect(order.get("ca")).toBe(1);
    expect(order.get("cb")).toBe(2);
  });

  it("dâu/rể không được cấp bậc và KHÔNG chiếm số thứ tự", () => {
    const persons = [
      person({ id: "p" }),
      person({ id: "c1", birth_year: 1990 }),
      person({ id: "c2", birth_year: 1988, is_in_law: true })
    ];
    const rels = [rel("biological_child", "p", "c1"), rel("biological_child", "p", "c2")];
    const order = computeBirthOrders(persons, rels);
    expect(order.has("c2")).toBe(false);
    expect(order.get("c1")).toBe(1);
  });

  it("con thuộc 2 nhóm cha mẹ → giữ bậc nhỏ nhất", () => {
    // nhóm p1: [cLate(1995), cShared(1990)] → shared = 2
    // nhóm p2: [cShared(1990)]                → shared = 1
    const persons = [
      person({ id: "p1" }),
      person({ id: "p2" }),
      person({ id: "cShared", birth_year: 1990 }),
      person({ id: "cLate", birth_year: 1995 })
    ];
    const rels = [
      rel("biological_child", "p1", "cLate"),
      rel("biological_child", "p1", "cShared"),
      rel("biological_child", "p2", "cShared")
    ];
    const order = computeBirthOrders(persons, rels);
    expect(order.get("cShared")).toBe(1);
    expect(order.get("cLate")).toBe(2);
  });
});