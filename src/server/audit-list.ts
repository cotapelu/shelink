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
"use server";

/**
 * v0.22: Tra AuditLog (phát lại audit, chỉ admin)
 */
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/session";

export type AuditFilter = {
  userId?: string;
  action?: string;
  targetType?: string;
  startStr?: string; // yyyy-MM-dd
  endStr?: string;
  limit?: number;
  cursor?: string; // id bản ghi cuối của trang trước
};

export type AuditEntry = {
  id: string;
  createdAt: Date;
  action: string;
  targetType: string | null;
  targetId: string | null;
  detail: unknown;
  ip: string | null;
  user: { id: string; name: string } | null;
};

export type AuditListResult = {
  items: AuditEntry[];
  nextCursor: string | null;
};

async function requireAdmin() {
  const session = await requireSession();
  if (session.user.role !== "ADMIN" && session.user.role !== "PRINCIPAL_LAWYER") {
    throw new Error("Chỉ quản trị viên / luật sư chính được xem log audit");
  }
  return session;
}

function parseDate(s: string | undefined): Date | undefined {
  if (!s) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return undefined;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function buildAuditWhere(filter: AuditFilter): Record<string, unknown> {
  const where: Record<string, unknown> = {};
  if (filter.userId) where.userId = filter.userId;
  if (filter.action) where.action = filter.action;
  if (filter.targetType) where.targetType = filter.targetType;
  const start = parseDate(filter.startStr);
  const end = parseDate(filter.endStr);
  if (start || end) where.createdAt = buildDateRange(start, end);
  return where;
}

function buildDateRange(start?: Date, end?: Date): Record<string, Date> {
  const range: Record<string, Date> = {};
  if (start) range.gte = start;
  if (end) {
    const exclusiveEnd = new Date(end);
    exclusiveEnd.setDate(exclusiveEnd.getDate() + 1);
    range.lt = exclusiveEnd;
  }
  return range;
}

export async function listAuditLogs(filter: AuditFilter): Promise<AuditListResult> {
  await requireAdmin();
  const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);

  const where = buildAuditWhere(filter);

  const items = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit + 1,
    ...(filter.cursor ? { cursor: { id: filter.cursor }, skip: 1 } : {}),
    select: {
      id: true,
      createdAt: true,
      action: true,
      targetType: true,
      targetId: true,
      detail: true,
      ip: true,
      user: { select: { id: true, name: true } }
    }
  });

  const hasMore = items.length > limit;
  const trimmed = hasMore ? items.slice(0, limit) : items;
  return {
    items: trimmed,
    nextCursor: hasMore ? trimmed[trimmed.length - 1].id : null
  };
}

/**
 * Lấy mọi action / targetType / user đã xuất hiện, dùng cho dropdown lọc ở frontend.
 * Truy vấn distinct trực tiếp, số kết quả có hạn (trong nghiệp vụ loại action có hạn).
 */
export async function getAuditFilterOptions(): Promise<{
  actions: string[];
  targetTypes: string[];
  users: { id: string; name: string }[];
}> {
  await requireAdmin();
  const [actionsRaw, targetsRaw, users] = await Promise.all([
    prisma.auditLog.findMany({
      select: { action: true },
      distinct: ["action"],
      take: 200
    }),
    prisma.auditLog.findMany({
      where: { targetType: { not: null } },
      select: { targetType: true },
      distinct: ["targetType"],
      take: 100
    }),
    prisma.user.findMany({
      where: { active: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" }
    })
  ]);
  return {
    actions: actionsRaw.map((r) => r.action).sort(),
    targetTypes: targetsRaw.map((r) => r.targetType!).sort(),
    users
  };
}
