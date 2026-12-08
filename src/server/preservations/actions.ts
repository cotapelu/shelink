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

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma, type GuaranteeType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/session";
import { audit } from "@/server/audit";
import { assertMatterWritable } from "@/lib/archive/guard";
import { assertCanAssociateMatter, matterAssociationFilter } from "@/lib/permissions";
import {
  preservationCreateSchema,
  preservationUpdateSchema,
  preservationListFilterSchema,
  preservationRenewSchema,
  preservationLiftSchema,
  preservationIdSchema
} from "./schemas";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * List preservation records with optional filters.
 * @param input - Optional filter criteria: status, matterId, search.
 * @returns Array of preservation records with related matter, owner, and recent renewals.
 */
export async function listPreservations(input?: z.input<typeof preservationListFilterSchema>) {
  const session = await requireSession();
  const filter = preservationListFilterSchema.parse(input ?? {});

  const accessWhere: Prisma.PreservationWhereInput = {
    OR: [
      { matter: { deletedAt: null, ...matterAssociationFilter(session.user.id) } },
      { matterId: null, ownerId: session.user.id }
    ]
  };
  const where: Prisma.PreservationWhereInput = { AND: [accessWhere] };
  if (filter.status !== "ALL") where.status = filter.status;
  if (filter.matterId) where.matterId = filter.matterId;
  if (filter.search) {
    where.AND = [
      accessWhere,
      {
        OR: [
          { respondent: { contains: filter.search, mode: "insensitive" } },
          { propertyDetail: { contains: filter.search, mode: "insensitive" } },
          { rulingNumber: { contains: filter.search, mode: "insensitive" } },
          { matter: { title: { contains: filter.search, mode: "insensitive" } } },
          { matter: { internalCode: { contains: filter.search, mode: "insensitive" } } }
        ]
      }
    ];
  }

  return prisma.preservation.findMany({
    where,
    orderBy: [{ status: "asc" }, { expiryDate: "asc" }],
    include: {
      matter: { select: { id: true, internalCode: true, title: true } },
      owner: { select: { id: true, name: true } },
      renewals: { orderBy: { renewedAt: "desc" }, take: 3 }
    }
  });
}

/**
 * Retrieve a single preservation record by ID with permission check.
 * @param id - Preservation record ID.
 * @returns Preservation record with matter, owner, and renewals.
 * @throws {Error} If access denied or record not found.
 */
export async function getPreservation(id: string) {
  const session = await requireSession();
  await assertCanAccessPreservation(session.user.id, id);
  return prisma.preservation.findUnique({
    where: { id },
    include: {
      matter: { select: { id: true, internalCode: true, title: true } },
      owner: { select: { id: true, name: true } },
      renewals: {
        orderBy: { renewedAt: "desc" },
        include: { performedBy: { select: { id: true, name: true } } }
      }
    }
  });
}

type PreservationAccess = {
  id: string;
  matterId: string | null;
  ownerId: string | null;
};

async function assertCanAccessPreservationRecord(userId: string, record: PreservationAccess) {
  if (record.matterId) {
    await assertCanAssociateMatter(userId, record.matterId);
    return;
  }
  if (record.ownerId !== userId) throw new Error("Không có quyền thao tác bản ghi bảo toàn này");
}

async function assertCanAccessPreservation(userId: string, id: string) {
  const record = await prisma.preservation.findUnique({
    where: { id },
    select: { id: true, matterId: true, ownerId: true }
  });
  if (!record) throw new Error("Bản ghi bảo toàn không tồn tại");
  await assertCanAccessPreservationRecord(userId, record);
  return record;
}

// Dùng cho cảnh báo dashboard
export async function listExpiringPreservations(daysAhead = 60) {
  const session = await requireSession();
  const end = new Date();
  end.setDate(end.getDate() + daysAhead);

  return prisma.preservation.findMany({
    where: {
      status: { in: ["ACTIVE", "RENEWED"] },
      expiryDate: { lte: end },
      OR: [
        { matter: { deletedAt: null, ...matterAssociationFilter(session.user.id) } },
        { matterId: null, ownerId: session.user.id }
      ]
    },
    orderBy: { expiryDate: "asc" },
    include: {
      matter: { select: { id: true, internalCode: true, title: true } }
    }
  });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Validate ngày + quyền liên kết vụ án trước khi tạo bảo toàn. */
async function assertPreservationClaimable(
  data: { expiryDate: Date; startDate: Date; matterId?: string | null },
  userId: string
) {
  if (data.expiryDate <= data.startDate) {
    throw new Error("Ngày đến hạn phải sau ngày có hiệu lực");
  }
  if (!data.matterId) return;
  const m = await prisma.matter.findUnique({
    where: { id: data.matterId },
    select: { id: true }
  });
  if (!m) throw new Error("Vụ án liên kết không tồn tại");
  await assertCanAssociateMatter(userId, data.matterId);
  await assertMatterWritable(data.matterId);
}

const trimOrNull = (v?: string | null) => {
  const t = v?.trim();
  return t ? t : null;
};
const decimalOrNull = (v?: number | null) => (v != null ? new Prisma.Decimal(v) : null);

function buildPreservationCreateData(data: z.infer<typeof preservationCreateSchema>) {
  return {
    matterId: data.matterId ?? null,
    type: data.type,
    propertyType: data.propertyType,
    amount: decimalOrNull(data.amount),
    respondent: data.respondent.trim(),
    guaranteeType: data.guaranteeType ?? null,
    appliedAt: data.appliedAt ?? null,
    startDate: data.startDate,
    duration: data.duration,
    expiryDate: data.expiryDate,
    court: trimOrNull(data.court),
    rulingNumber: trimOrNull(data.rulingNumber),
    propertyDetail: trimOrNull(data.propertyDetail),
    note: trimOrNull(data.note),
    ownerId: data.ownerId ?? null,
    remindDays: data.remindDays,
    status: "ACTIVE" as const
  };
}

export async function createPreservation(input: z.infer<typeof preservationCreateSchema>) {
  const session = await requireSession();
  const data = preservationCreateSchema.parse(input);

  await assertPreservationClaimable(data, session.user.id);

  const created = await prisma.preservation.create({
    data: buildPreservationCreateData(data),
    select: { id: true, matterId: true }
  });

  await audit({
    userId: session.user.id,
    action: "PRESERVATION_CREATE",
    targetType: "Preservation",
    targetId: created.id,
    detail: { type: data.type, propertyType: data.propertyType }
  });

  revalidatePath("/preservation");
  if (created.matterId) revalidatePath(`/matters/${created.matterId}`);
  return { ok: true, id: created.id };
}

/**
 * Đuôi chung cho mọi thao tác ghi bảo toàn: ghi audit + revalidate (CYCLE-AUTO-77).
 * Trước đây 5 chỗ lặp lại y hệt khối audit({...}) + 2 revalidatePath.
 */
async function finishPreservationWrite(
  userId: string,
  action: string,
  targetId: string,
  matterId: string | null | undefined,
  detail?: Record<string, unknown>
) {
  await audit({ userId, action, targetType: "Preservation", targetId, detail });
  revalidatePath("/preservation");
  if (matterId) revalidatePath(`/matters/${matterId}`);
}

/** Dựng phần "chỉ thị cập nhật" cho bản ghi bảo toàn — THUẦN (CYCLE-AUTO-77).
 * Chỉ đưa field nào client thực sự gửi lên (khác undefined), giống Prisma semantics.
 * Các trường chuỗi rỗng sau trim → null (đúng hành vi gốc `?.trim() || null`).
 */
const PRESERVATION_TEXT_FIELDS = ["court", "rulingNumber", "propertyDetail", "note"] as const;

function buildPreservationPatch(data: {
  amount?: number | null;
  matterId?: string | null;
  ownerId?: string | null;
  guaranteeType?: GuaranteeType | null;
  court?: string | null;
  rulingNumber?: string | null;
  propertyDetail?: string | null;
  note?: string | null;
  [k: string]: unknown;
}): Prisma.PreservationUpdateInput {
  const patch: Prisma.PreservationUpdateInput = {};

  // Trường chuỗi: rỗng sau trim → null
  for (const f of PRESERVATION_TEXT_FIELDS) {
    if (data[f] !== undefined) patch[f] = (data[f] as string | null)?.trim() || null;
  }

  // Số tiền: có giá trị → Decimal, không → null
  if (data.amount !== undefined) {
    patch.amount = data.amount != null ? new Prisma.Decimal(data.amount) : null;
  }

  // Quan hệ + enum: có id/giá trị → connect, rỗng → disconnect/null
  applyPreservationRelations(patch, data);
  if (data.guaranteeType !== undefined) patch.guaranteeType = data.guaranteeType ?? null;

  return patch;
}

/** Gắn connect/disconnect cho 2 quan hệ matter/owner (null/empty → ngắt liên kết) */
function applyPreservationRelations(
  patch: Prisma.PreservationUpdateInput,
  data: { matterId?: string | null; ownerId?: string | null }
) {
  if (data.matterId !== undefined) {
    patch.matter = data.matterId ? { connect: { id: data.matterId } } : { disconnect: true };
  }
  if (data.ownerId !== undefined) {
    patch.owner = data.ownerId ? { connect: { id: data.ownerId } } : { disconnect: true };
  }
}

export async function updatePreservation(input: z.infer<typeof preservationUpdateSchema>) {
  const session = await requireSession();
  const data = preservationUpdateSchema.parse(input);
  const { id, matterId, ...rest } = data;

  const existing = await prisma.preservation.findUnique({
    where: { id },
    select: { id: true, matterId: true }
  });
  if (!existing) throw new Error("Bản ghi bảo toàn không tồn tại");
  if (existing.matterId) {
    await assertCanAssociateMatter(session.user.id, existing.matterId);
    await assertMatterWritable(existing.matterId);
  }
  // Đổi liên kết vụ án: chỉ cần kiểm tra khi thực sự đổi sang một vụ án khác
  if (matterId !== undefined && matterId !== existing.matterId && matterId) {
    await assertCanAssociateMatter(session.user.id, matterId);
    await assertMatterWritable(matterId);
  }

  if (rest.startDate && rest.expiryDate && rest.expiryDate <= rest.startDate) {
    throw new Error("Ngày đến hạn phải sau ngày có hiệu lực");
  }

  const patch: Prisma.PreservationUpdateInput = { ...rest, ...buildPreservationPatch(data) };

  await prisma.preservation.update({ where: { id }, data: patch });

  await finishPreservationWrite(
    session.user.id,
    "PRESERVATION_UPDATE",
    id,
    existing.matterId
  );
  return { ok: true };
}

export async function renewPreservation(input: z.infer<typeof preservationRenewSchema>) {
  const session = await requireSession();
  const data = preservationRenewSchema.parse(input);

  const pres = await prisma.preservation.findUnique({
    where: { id: data.id },
    select: { id: true, expiryDate: true, matterId: true, ownerId: true, status: true }
  });
  if (!pres) throw new Error("Bản ghi bảo toàn không tồn tại");
  await assertCanAccessPreservationRecord(session.user.id, pres);
  if (pres.status === "LIFTED") throw new Error("Bảo toàn đã gỡ bỏ thì không gia hạn được");
  if (pres.matterId) {
    await assertMatterWritable(pres.matterId);
  }
  if (data.newExpiryDate <= pres.expiryDate) {
    throw new Error(`Ngày đến hạn mới phải sau ngày đến hạn cũ (${pres.expiryDate.toISOString().slice(0, 10)})`);
  }

  await prisma.$transaction([
    prisma.preservationRenewal.create({
      data: {
        preservationId: data.id,
        renewedAt: new Date(),
        oldExpiryDate: pres.expiryDate,
        newExpiryDate: data.newExpiryDate,
        renewalDuration: data.renewalDuration,
        note: data.note?.trim() || null,
        performedById: session.user.id
      }
    }),
    prisma.preservation.update({
      where: { id: data.id },
      data: {
        expiryDate: data.newExpiryDate,
        status: "RENEWED"
      }
    })
  ]);

  await audit({
    userId: session.user.id,
    action: "PRESERVATION_RENEW",
    targetType: "Preservation",
    targetId: data.id,
    detail: { newExpiryDate: data.newExpiryDate, days: data.renewalDuration }
  });

  revalidatePath("/preservation");
  if (pres.matterId) revalidatePath(`/matters/${pres.matterId}`);
  return { ok: true };
}

export async function liftPreservation(input: z.infer<typeof preservationLiftSchema>) {
  const session = await requireSession();
  const data = preservationLiftSchema.parse(input);

  const pres = await prisma.preservation.findUnique({
    where: { id: data.id },
    select: { id: true, matterId: true, ownerId: true, note: true }
  });
  if (!pres) throw new Error("Bản ghi bảo toàn không tồn tại");
  await assertCanAccessPreservationRecord(session.user.id, pres);
  if (pres.matterId) {
    await assertMatterWritable(pres.matterId);
  }

  await prisma.preservation.update({
    where: { id: data.id },
    data: {
      status: "LIFTED",
      note: data.note ? `${pres.note ? pres.note + "\n" : ""}[Gỡ bỏ] ${data.note}` : pres.note
    }
  });

  await finishPreservationWrite(
    session.user.id,
    "PRESERVATION_LIFT",
    data.id,
    pres.matterId,
    { note: data.note }
  );
  return { ok: true };
}

export async function deletePreservation(input: z.infer<typeof preservationIdSchema>) {
  const session = await requireSession();
  const data = preservationIdSchema.parse(input);
  if (session.user.role !== "ADMIN" && session.user.role !== "PRINCIPAL_LAWYER") {
    throw new Error("Chỉ quản trị viên hoặc luật sư chính được xoá bản ghi bảo toàn");
  }

  const pres = await prisma.preservation.findUnique({
    where: { id: data.id },
    select: { id: true, matterId: true, ownerId: true }
  });
  if (!pres) throw new Error("Bản ghi bảo toàn không tồn tại");
  await assertCanAccessPreservationRecord(session.user.id, pres);
  if (pres.matterId) {
    await assertMatterWritable(pres.matterId);
  }

  await prisma.preservation.delete({ where: { id: data.id } });

  await audit({
    userId: session.user.id,
    action: "PRESERVATION_DELETE",
    targetType: "Preservation",
    targetId: data.id
  });

  revalidatePath("/preservation");
  if (pres.matterId) revalidatePath(`/matters/${pres.matterId}`);
  return { ok: true };
}
