/**
 * Test cho `src/server/documents/access.ts` — logic phân quyền xem tài liệu,
 * trước đó bị NHÂN ĐÔI y hệt ở 2 route:
 *   - `src/app/api/documents/[id]/download/route.ts`
 *   - `src/app/api/documents/[id]/preview/route.ts`
 *
 * Đây là đường dẫn BẢO MẬT: nếu sửa một bên mà quên bên kia sẽ thành lỗ hổng
 * (tài liệu vụ án + giấy tờ khách của tiếp nhận). Nay gộp một chỗ và khoá bằng test.
 *
 * Hành vi được giữ nguyên:
 * - ADMIN / PRINCIPAL_LAWYER: xem được TẤT CẢ.
 * - Vai trò khác + tài liệu của vụ án: phải là thành viên vụ án.
 * - Vai trò khác + tài liệu của tiếp nhận: phải là người tạo / chủ trì / cộng tác.
 * - Tài liệu không gắn vụ án lẫn tiếp nhận → ĐƯỢC phép (hành vi gốc, không chặn).
 */

import { describe, it, expect } from "vitest";
import {
  canRoleReadAllDocuments,
  isIntakeParticipant,
  documentAccessDenial,
  type DocumentAccessContext
} from "@/server/documents/access";

function ctx(overrides: Partial<DocumentAccessContext> = {}): DocumentAccessContext {
  return {
    role: "LAWYER",
    userId: "u1",
    matterId: null,
    intakeId: null,
    isMatterMember: false,
    intake: null,
    ...overrides
  };
}

describe("canRoleReadAllDocuments", () => {
  it("ADMIN và PRINCIPAL_LAWYER xem được tất cả", () => {
    expect(canRoleReadAllDocuments("ADMIN")).toBe(true);
    expect(canRoleReadAllDocuments("PRINCIPAL_LAWYER")).toBe(true);
  });

  it("các vai trò còn lại KHÔNG được quyền đọc tuốt", () => {
    for (const role of ["LAWYER", "ASSISTANT", "FINANCE"] as const) {
      expect(canRoleReadAllDocuments(role)).toBe(false);
    }
  });
});

describe("isIntakeParticipant", () => {
  const intake = { createdById: "creator", ownerUserId: "owner", coUserIds: ["co1", "co2"] };

  it("người tạo / chủ trì / cộng tác → true", () => {
    expect(isIntakeParticipant(intake, "creator")).toBe(true);
    expect(isIntakeParticipant(intake, "owner")).toBe(true);
    expect(isIntakeParticipant(intake, "co1")).toBe(true);
    expect(isIntakeParticipant(intake, "co2")).toBe(true);
  });

  it("người không liên quan → false", () => {
    expect(isIntakeParticipant(intake, "stranger")).toBe(false);
  });

  it("intake null (bản ghi đã mất) → false", () => {
    expect(isIntakeParticipant(null, "creator")).toBe(false);
  });

  it("coUserIds rỗng / thiếu → vẫn xét creator và owner", () => {
    expect(isIntakeParticipant({ createdById: "a", ownerUserId: null, coUserIds: [] }, "a")).toBe(true);
    expect(isIntakeParticipant({ createdById: "a", ownerUserId: "b", coUserIds: [] }, "b")).toBe(true);
    expect(isIntakeParticipant({ createdById: "a", ownerUserId: null, coUserIds: [] }, "c")).toBe(false);
  });
});

describe("documentAccessDenial", () => {
  it("ADMIN/PRINCIPAL_LAWYER → không bị chặn, bất kể gắn gì", () => {
    for (const role of ["ADMIN", "PRINCIPAL_LAWYER"] as const) {
      expect(documentAccessDenial(ctx({ role, matterId: "m1", isMatterMember: false }))).toBeNull();
      expect(
        documentAccessDenial(ctx({ role, intakeId: "i1", intake: { createdById: "x", ownerUserId: "y", coUserIds: [] } }))
      ).toBeNull();
    }
  });

  it("tài liệu vụ án + KHÔNG phải thành viên → NOT_MATTER_MEMBER", () => {
    expect(documentAccessDenial(ctx({ matterId: "m1", isMatterMember: false })))
      .toBe("NOT_MATTER_MEMBER");
  });

  it("tài liệu vụ án + là thành viên → không chặn", () => {
    expect(documentAccessDenial(ctx({ matterId: "m1", isMatterMember: true }))).toBeNull();
  });

  it("tài liệu tiếp nhận + không liên quan → NOT_INTAKE_PARTICIPANT", () => {
    expect(
      documentAccessDenial(
        ctx({ intakeId: "i1", intake: { createdById: "a", ownerUserId: "b", coUserIds: ["c"] } })
      )
    ).toBe("NOT_INTAKE_PARTICIPANT");
  });

  it("tài liệu tiếp nhận + là người tạo/chủ trì/cộng tác → không chặn", () => {
    const intake = { createdById: "a", ownerUserId: "b", coUserIds: ["c"] };
    for (const uid of ["a", "b", "c"]) {
      expect(documentAccessDenial(ctx({ userId: uid, intakeId: "i1", intake }))).toBeNull();
    }
  });

  it("tài liệu tiếp nhận nhưng bản ghi intake null → NOT_INTAKE_PARTICIPANT (không mở toang)", () => {
    expect(documentAccessDenial(ctx({ intakeId: "i1", intake: null }))).toBe("NOT_INTAKE_PARTICIPANT");
  });

  it("tài liệu không gắn vụ án lẫn tiếp nhận → KHÔNG chặn (hành vi gốc)", () => {
    expect(documentAccessDenial(ctx({ matterId: null, intakeId: null }))).toBeNull();
  });

  it("vụ án được ưu tiên trước tiếp nhận khi có cả hai matterId và intakeId", () => {
    // Hành vi gốc: `if (doc.matterId) ... else if (doc.intakeId) ...`
    expect(
      documentAccessDenial(
        ctx({
          matterId: "m1",
          isMatterMember: true,
          intakeId: "i1",
          intake: { createdById: "khac", ownerUserId: "khac", coUserIds: [] }
        })
      )
    ).toBeNull();
  });
});