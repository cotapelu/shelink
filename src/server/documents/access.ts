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
 * Quyền xem tài liệu — logic THUẦN dùng chung cho các route tài liệu.
 *
 * Trước đây khối kiểm tra quyền này bị **nhân đôi y hệt** ở hai route
 * (`download` và `preview`): sửa một bên mà quên bên kia sẽ tạo lỗ hổng bảo mật
 * trên dữ liệu vụ án và giấy tờ khách của tiếp nhận (anti-pattern Shotgun
 * Surgery §3.2 áp dụng cho đường dẫn bảo mật). Nay gộp một chỗ và có test.
 *
 * Hành vi giữ nguyên:
 * - ADMIN / PRINCIPAL_LAWYER: xem được tất cả;
 * - vai trò khác + tài liệu vụ án: phải là thành viên vụ án;
 * - vai trò khác + tài liệu tiếp nhận: phải là người tạo / chủ trì / cộng tác;
 * - tài liệu không gắn gì: không chặn (hành vi gốc).
 */

/** Vai trò được đọc mọi tài liệu (dùng tại các route tài liệu) */
const FULL_ACCESS_ROLES = ["ADMIN", "PRINCIPAL_LAWYER"] as const;

export function canRoleReadAllDocuments(role: string): boolean {
  return FULL_ACCESS_ROLES.includes(role as (typeof FULL_ACCESS_ROLES)[number]);
}

/** Thông tin tiếp nhận cần cho việc xét quyền */
export type IntakeAccessInfo = {
  createdById: string | null;
  ownerUserId: string | null;
  coUserIds: string[];
};

/** Người dùng có tham gia tiếp nhận không (tạo / chủ trì / cộng tác) */
export function isIntakeParticipant(
  intake: IntakeAccessInfo | null,
  userId: string
): boolean {
  if (!intake) return false;
  return (
    intake.createdById === userId ||
    intake.ownerUserId === userId ||
    intake.coUserIds.includes(userId)
  );
}

/** Dữ liệu đã nạp sẵn để xét quyền (tránh route phải query trong nhánh quyền) */
export interface DocumentAccessContext {
  role: string;
  userId: string;
  /** Tài liệu thuộc vụ án (nếu có) */
  matterId: string | null;
  /** Tài liệu thuộc tiếp nhận (nếu có) */
  intakeId: string | null;
  /** Đã kiểm tra: user có phải thành viên của `matterId` */
  isMatterMember: boolean;
  /** Bản ghi tiếp nhận đã nạp (null nếu không tồn tại) */
  intake: IntakeAccessInfo | null;
}

/** Lý do bị chặn; `null` = được phép */
export type DocumentAccessDenial = "NOT_MATTER_MEMBER" | "NOT_INTAKE_PARTICIPANT";

/**
 * Xét quyền: `null` = được phép, ngược lại trả mã lỗi để route map thành 403.
 * Vụ án được xét TRƯỚC tiếp nhận (đúng thứ tự `if/else if` của bản gốc).
 */
export function documentAccessDenial(ctx: DocumentAccessContext): DocumentAccessDenial | null {
  if (canRoleReadAllDocuments(ctx.role)) return null;

  if (ctx.matterId) {
    return ctx.isMatterMember ? null : "NOT_MATTER_MEMBER";
  }
  if (ctx.intakeId) {
    return isIntakeParticipant(ctx.intake, ctx.userId) ? null : "NOT_INTAKE_PARTICIPANT";
  }
  return null;
}