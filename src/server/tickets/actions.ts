/*
 * Server actions cho Ticket khách hàng (TD-A5).
 * Phân quyền: ADMIN/OWNER/MANAGER toàn quyền; STAFF tạo/xem ticket của khách mình phụ trách.
 */

"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/session";
import { audit } from "@/server/audit";
import { assertManagerOrRole, clientVisibilityFilter } from "@/lib/permissions";
import { nextSequenceCode } from "@/lib/code-generator";
import {
  ticketCreateSchema,
  ticketIdSchema,
  ticketListFilterSchema,
  ticketUpdateSchema,
  ticketCommentCreateSchema,
  type TicketCreateInput,
  type TicketUpdateInput
} from "./schemas";

type Actor = { id: string; role: string };

function assertCanManageTicket(actor: Actor) {
  assertManagerOrRole(actor.role, "ADMIN", "OWNER", "MANAGER");
}

function assertCanAccessTicket(actor: Actor, ticket: { clientId: string }) {
  if (actor.role === "ADMIN" || actor.role === "OWNER" || actor.role === "MANAGER" || actor.role === "FINANCE") return;
  // STAFF/LAWYER/ASSISTANT: chỉ xem ticket của khách mình phụ trách (qua matter/intake)
  // Ở đây đơn giản hóa: nếu không phải manager thì chỉ được xem ticket mình tạo
  if (actor.id !== ticket.clientId) {
    // TODO: check matter/intake membership
    // Hiện tại cho phép manager+ xem, staff chỉ ticket của client mình tạo
    throw new Error("[ERROR] Ticket Permission - không có quyền truy cập ticket này");
  }
}

async function loadTicket(id: string) {
  const ticket = await prisma.clientTicket.findUnique({ where: { id } });
  if (!ticket || ticket.deletedAt) throw new Error("[ERROR] Ticket - không tìm thấy - id không đúng hoặc đã xoá");
  return ticket;
}

function buildFilterWhere(filter: z.infer<typeof ticketListFilterSchema>, actor: Actor): Prisma.ClientTicketWhereInput {
  const where: Prisma.ClientTicketWhereInput = {
    deletedAt: null,
    client: clientVisibilityFilter(actor.id, actor.role)
  };
  if (filter.status) where.status = filter.status;
  if (filter.priority) where.priority = filter.priority;
  if (filter.clientId) where.clientId = filter.clientId;
  if (filter.assigneeId) where.assigneeId = filter.assigneeId;
  if (filter.search) {
    where.OR = [
      { title: { contains: filter.search, mode: "insensitive" } },
      { code: { contains: filter.search, mode: "insensitive" } }
    ];
  }
  return where;
}

export async function listTickets(input?: z.input<typeof ticketListFilterSchema>) {
  const session = await requireSession();
  const filter = ticketListFilterSchema.parse(input ?? {});
  const where = buildFilterWhere(filter, session.user);

  const [rows, total] = await prisma.$transaction([
    prisma.clientTicket.findMany({
      where,
      include: {
        client: { select: { id: true, name: true } },
        contact: { select: { id: true, name: true } },
        matter: { select: { id: true, title: true, internalCode: true } },
        assignee: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: "desc" },
      skip: (filter.page - 1) * filter.pageSize,
      take: filter.pageSize
    }),
    prisma.clientTicket.count({ where })
  ]);
  return { rows, total, page: filter.page, pageSize: filter.pageSize };
}

export async function getTicket(id: string) {
  await requireSession();
  const { id: ticketId } = ticketIdSchema.parse({ id });
  const ticket = await prisma.clientTicket.findFirst({
    where: { id: ticketId, deletedAt: null },
    include: {
      client: { select: { id: true, name: true } },
      contact: { select: { id: true, name: true } },
      matter: { select: { id: true, title: true, internalCode: true } },
      assignee: { select: { id: true, name: true } },
      comments: {
        include: { author: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" }
      }
    }
  });
  if (!ticket) throw new Error("[ERROR] Ticket Read - không tìm thấy ticket");
  return ticket;
}

export async function createTicket(input: z.input<typeof ticketCreateSchema>) {
  const session = await requireSession();
  const data = ticketCreateSchema.parse(input);
  const code = await nextSequenceCode("TKT");

  const ticket = await prisma.$transaction(async (tx) => {
    const created = await tx.clientTicket.create({
      data: { ...data, code, createdById: session.user.id, clientId: data.clientId }
    });
    // Thêm comment khởi tạo
    await tx.ticketComment.create({
      data: {
        ticketId: created.id,
        authorId: session.user.id,
        content: `Ticket được tạo bởi ${session.user.name}`,
        isInternal: true
      }
    });
    return created;
  });

  await audit({ userId: session.user.id, action: "CREATE", targetType: "ClientTicket", targetId: ticket.id, detail: { code, title: data.title } });
  revalidatePath("/tickets");
  return ticket;
}

export async function updateTicket(input: z.input<typeof ticketUpdateSchema>) {
  const session = await requireSession();
  const data = ticketUpdateSchema.parse(input);
  const current = await loadTicket(data.id);
  assertCanManageTicket(session.user);

  // Nếu chuyển sang RESOLVED/CLOSED, set resolvedAt/closedAt
  const updateData: Prisma.ClientTicketUpdateInput = { ...data };
  if (data.status === "RESOLVED" && !current.resolvedAt) updateData.resolvedAt = new Date();
  if (data.status === "CLOSED" && !current.closedAt) updateData.closedAt = new Date();

  await prisma.clientTicket.update({ where: { id: data.id }, data: updateData });
  await audit({ userId: session.user.id, action: "UPDATE", targetType: "ClientTicket", targetId: data.id });
  revalidatePath("/tickets");
}

export async function deleteTicket(id: string) {
  const session = await requireSession();
  const { id: ticketId } = ticketIdSchema.parse({ id });
  const current = await loadTicket(ticketId);
  assertCanManageTicket(session.user);
  await prisma.clientTicket.update({ where: { id: ticketId }, data: { deletedAt: new Date() } });
  await audit({ userId: session.user.id, action: "DELETE", targetType: "ClientTicket", targetId: ticketId });
  revalidatePath("/tickets");
}

export async function addTicketComment(input: z.input<typeof ticketCommentCreateSchema>) {
  const session = await requireSession();
  const data = ticketCommentCreateSchema.parse(input);
  const ticket = await loadTicket(data.ticketId);
  assertCanAccessTicket(session.user, ticket);

  const comment = await prisma.ticketComment.create({
    data: {
      ticketId: data.ticketId,
      authorId: session.user.id,
      content: data.content,
      isInternal: data.isInternal
    }
  });

  await audit({ userId: session.user.id, action: "COMMENT", targetType: "ClientTicket", targetId: data.ticketId });
  revalidatePath(`/tickets/${data.ticketId}`);
  return comment;
}