/*
 * Server actions cho CSAT/NPS (TD-A5).
 * Phân quyền: Khách hàng tự đánh giá (qua portal) hoặc nhân viên ghi nhận.
 */

"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/session";
import { audit } from "@/server/audit";
import { isManager, clientVisibilityFilter } from "@/lib/permissions";

type Actor = { id: string; role: string };

function assertCanManage(actor: Actor) {
  if (!isManager(actor.role)) {
    throw new Error("[ERROR] CSAT Permission - chỉ ADMIN/PRINCIPAL_LAWYER được thao tác");
  }
}

const csatCreateSchema = z.object({
  clientId: z.string().cuid(),
  matterId: z.string().cuid().optional(),
  ticketId: z.string().cuid().optional(),
  type: z.enum(["CSAT", "NPS"]),
  score: z.number().int().min(1).max(10), // CSAT 1-5, NPS 0-10 (validate ở dưới)
  comment: z.string().optional()
}).refine((data) => {
  if (data.type === "CSAT") return data.score >= 1 && data.score <= 5;
  if (data.type === "NPS") return data.score >= 0 && data.score <= 10;
  return false;
}, { message: "Điểm không hợp lệ cho loại đánh giá", path: ["score"] });

const csatIdSchema = z.object({ id: z.string().cuid() });

async function assertCsatRefs(data: z.infer<typeof csatCreateSchema>, actor: Actor) {
  const client = await prisma.client.findFirst({
    where: { id: data.clientId, deletedAt: null, ...clientVisibilityFilter(actor.id, actor.role) },
    select: { id: true }
  });
  if (!client) throw new Error("[ERROR] CSAT - khách hàng không tồn tại hoặc không có quyền truy cập");
  if (data.ticketId) {
    const ticket = await prisma.clientTicket.findFirst({
      where: { id: data.ticketId, clientId: data.clientId, deletedAt: null },
      select: { id: true }
    });
    if (!ticket) throw new Error("[ERROR] CSAT - ticket không thuộc khách hàng đã chọn");
  }
  if (data.matterId) {
    const matter = await prisma.matter.findFirst({
      where: { id: data.matterId, deletedAt: null },
      select: { id: true }
    });
    if (!matter) throw new Error("[ERROR] CSAT - dự án không tồn tại");
  }
}

export async function createCSAT(input: z.input<typeof csatCreateSchema>) {
  const session = await requireSession();
  const data = csatCreateSchema.parse(input);
  await assertCsatRefs(data, session.user);

  const csat = await prisma.clientSatisfaction.create({
    data: {
      ...data,
      respondedAt: new Date()
    }
  });

  await audit({ userId: session.user.id, action: "CREATE_CSAT", targetType: "ClientSatisfaction", targetId: csat.id, detail: { type: data.type, score: data.score } });
  revalidatePath(`/clients/${data.clientId}`);
  return csat;
}

export async function deleteCSAT(id: string) {
  const session = await requireSession();
  assertCanManage(session.user);
  const { id: csatId } = csatIdSchema.parse({ id });

  const existing = await prisma.clientSatisfaction.findUnique({ where: { id: csatId }, select: { clientId: true } });
  await prisma.clientSatisfaction.delete({ where: { id: csatId } });
  await audit({ userId: session.user.id, action: "DELETE_CSAT", targetType: "ClientSatisfaction", targetId: csatId });
  if (existing) revalidatePath(`/clients/${existing.clientId}`);
}

function csatWhere(
  input: { clientId?: string; matterId?: string; ticketId?: string } | undefined,
  actor: Actor
): Prisma.ClientSatisfactionWhereInput {
  const where: Prisma.ClientSatisfactionWhereInput = {
    client: clientVisibilityFilter(actor.id, actor.role)
  };
  if (input?.clientId) where.clientId = input.clientId;
  if (input?.matterId) where.matterId = input.matterId;
  if (input?.ticketId) where.ticketId = input.ticketId;
  return where;
}

export async function listCSAT(input?: { clientId?: string; matterId?: string; ticketId?: string; page?: number; pageSize?: number }) {
  const session = await requireSession();
  const page = input?.page ?? 1;
  const pageSize = input?.pageSize ?? 20;
  const where = csatWhere(input, session.user);

  const [rows, total] = await prisma.$transaction([
    prisma.clientSatisfaction.findMany({
      where,
      include: {
        client: { select: { id: true, name: true } },
        matter: { select: { id: true, title: true, internalCode: true } },
        ticket: { select: { id: true, code: true, title: true } }
      },
      orderBy: { respondedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize
    }),
    prisma.clientSatisfaction.count({ where })
  ]);
  return { rows, total, page, pageSize };
}