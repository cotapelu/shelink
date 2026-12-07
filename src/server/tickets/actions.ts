/*
 * Server actions cho Ticket khách hàng (TD-A5).
 * Phân quyền: ADMIN/PRINCIPAL_LAWYER toàn quyền; vai trò khác chỉ tạo/xem ticket
 * của khách hàng mà mình thấy được (qua clientVisibilityFilter — cùng quy tắc với /clients).
 */

"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/session";
import { audit } from "@/server/audit";
import { isManager, clientVisibilityFilter } from "@/lib/permissions";
import { nextSequenceCode } from "@/lib/code-generator";
import {
  ticketCreateSchema,
  ticketIdSchema,
  ticketListFilterSchema,
  ticketUpdateSchema,
  ticketCommentCreateSchema,
  type TicketCreateInput as TicketCreateData
} from "./schemas";

type Actor = { id: string; role: string; name?: string | null };

const TICKET_INCLUDE = {
  client: { select: { id: true, name: true } },
  contact: { select: { id: true, name: true } },
  matter: { select: { id: true, title: true, internalCode: true } },
  assignee: { select: { id: true, name: true } },
  createdBy: { select: { id: true, name: true } }
} satisfies Prisma.ClientTicketInclude;

function assertCanManage(actor: Actor) {
  if (!isManager(actor.role)) {
    throw new Error("[ERROR] Ticket Permission - chỉ ADMIN/PRINCIPAL_LAWYER được thao tác");
  }
}

/** Where lọc ticket theo quyền xem của actor (quản lý/FINANCE: tất cả; còn lại: khách mình thấy được). */
function visibleTicketWhere(actor: Actor): Prisma.ClientTicketWhereInput {
  return { deletedAt: null, client: clientVisibilityFilter(actor.id, actor.role) };
}

async function loadTicket(id: string) {
  const ticket = await prisma.clientTicket.findUnique({ where: { id } });
  if (!ticket || ticket.deletedAt) throw new Error("[ERROR] Ticket - không tìm thấy - id không đúng hoặc đã xoá");
  return ticket;
}

/** Nạp ticket + kiểm tra quyền xem; throw nếu không thấy/không có quyền. */
async function loadVisibleTicket(id: string, actor: Actor) {
  const ticket = await prisma.clientTicket.findFirst({
    where: { id, ...visibleTicketWhere(actor) },
    include: {
      ...TICKET_INCLUDE,
      comments: {
        include: { author: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" }
      }
    }
  });
  if (!ticket) throw new Error("[ERROR] Ticket - không tìm thấy hoặc không có quyền truy cập");
  return ticket;
}

function buildFilterWhere(filter: z.infer<typeof ticketListFilterSchema>, actor: Actor): Prisma.ClientTicketWhereInput {
  const where: Prisma.ClientTicketWhereInput = visibleTicketWhere(actor);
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

async function assertClientUsable(clientId: string, actor: Actor) {
  const client = await prisma.client.findFirst({
    where: { id: clientId, deletedAt: null, ...clientVisibilityFilter(actor.id, actor.role) },
    select: { id: true }
  });
  if (!client) throw new Error("[ERROR] Ticket - khách hàng không tồn tại hoặc không có quyền truy cập");
}

/** Kiểm tra các tham chiếu của ticket (contact thuộc client, matter tồn tại) + quyền xem khách. */
async function assertTicketReferences(data: TicketCreateData, actor: Actor) {
  await assertClientUsable(data.clientId, actor);
  if (data.contactId) {
    const contact = await prisma.contact.findFirst({
      where: { id: data.contactId, clientId: data.clientId },
      select: { id: true }
    });
    if (!contact) throw new Error("[ERROR] Ticket - liên hệ không thuộc khách hàng đã chọn");
  }
  if (data.matterId) {
    const matter = await prisma.matter.findFirst({
      where: { id: data.matterId, deletedAt: null },
      select: { id: true }
    });
    if (!matter) throw new Error("[ERROR] Ticket - dự án không tồn tại");
  }
}

export async function listTickets(input?: z.input<typeof ticketListFilterSchema>) {
  const session = await requireSession();
  const filter = ticketListFilterSchema.parse(input ?? {});
  const where = buildFilterWhere(filter, session.user);

  const [rows, total] = await prisma.$transaction([
    prisma.clientTicket.findMany({
      where,
      include: TICKET_INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (filter.page - 1) * filter.pageSize,
      take: filter.pageSize
    }),
    prisma.clientTicket.count({ where })
  ]);
  return { rows, total, page: filter.page, pageSize: filter.pageSize };
}

export async function getTicket(id: string) {
  const session = await requireSession();
  const { id: ticketId } = ticketIdSchema.parse({ id });
  return loadVisibleTicket(ticketId, session.user);
}

export async function createTicket(input: z.input<typeof ticketCreateSchema>) {
  const session = await requireSession();
  const data = ticketCreateSchema.parse(input);
  await assertTicketReferences(data, session.user);

  const code = await nextSequenceCode("TKT");
  const ticket = await prisma.$transaction(async (tx) => {
    const created = await tx.clientTicket.create({
      data: { ...data, code, createdById: session.user.id, clientId: data.clientId }
    });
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
  assertCanManage(session.user);

  const { id, ...fields } = data;
  const updateData: Prisma.ClientTicketUpdateInput = { ...fields };
  if (fields.status === "RESOLVED" && !current.resolvedAt) updateData.resolvedAt = new Date();
  if (fields.status === "CLOSED" && !current.closedAt) updateData.closedAt = new Date();

  await prisma.clientTicket.update({ where: { id }, data: updateData });
  await audit({ userId: session.user.id, action: "UPDATE", targetType: "ClientTicket", targetId: id });
  revalidatePath("/tickets");
  revalidatePath(`/tickets/${id}`);
}

export async function deleteTicket(id: string) {
  const session = await requireSession();
  const { id: ticketId } = ticketIdSchema.parse({ id });
  await loadTicket(ticketId);
  assertCanManage(session.user);
  await prisma.clientTicket.update({ where: { id: ticketId }, data: { deletedAt: new Date() } });
  await audit({ userId: session.user.id, action: "DELETE", targetType: "ClientTicket", targetId: ticketId });
  revalidatePath("/tickets");
}

export async function addTicketComment(input: z.input<typeof ticketCommentCreateSchema>) {
  const session = await requireSession();
  const data = ticketCommentCreateSchema.parse(input);
  const ticket = await loadVisibleTicket(data.ticketId, session.user);

  const comment = await prisma.ticketComment.create({
    data: {
      ticketId: ticket.id,
      authorId: session.user.id,
      content: data.content,
      isInternal: data.isInternal
    }
  });

  await audit({ userId: session.user.id, action: "COMMENT", targetType: "ClientTicket", targetId: ticket.id });
  revalidatePath(`/tickets/${ticket.id}`);
  return comment;
}
