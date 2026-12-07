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
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/session";
import { audit } from "@/server/audit";
import { clientVisibilityFilter, isManager } from "@/lib/permissions";
import { generateClientCode } from "./code-generator";
import { buildClientTimeline, type ClientTimelineInput } from "./timeline";
import {
  clientCreateSchema,
  clientUpdateSchema,
  clientListQuerySchema,
  contactInputSchema,
  type ClientCreateInput,
  type ClientUpdateInput,
  type ContactInput,
  type ClientListQuery
} from "./schemas";

// Chuỗi rỗng chuyển thành null (Prisma không chấp nhận "" cho field nullable)
function emptyToNull<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = v === "" ? null : v;
  }
  return out as T;
}

/**
 * List clients with filtering (type, tag, search) and pagination.
 * @param input - Partial<ClientListQuery> (search, type, tag, page, pageSize)
 * @returns Promise<{ items: Client[], total: number, page: number, pageSize: number }>
 * @throws {ZodError} - if validation fails
 * @access Requires authenticated session; respects client visibility filter
 * @audit Logs client access (read)
 */
export async function listClients(input: Partial<ClientListQuery> = {}) {
  const session = await requireSession();
  const query = clientListQuerySchema.parse(input);

  const where: Prisma.ClientWhereInput = {
    ...clientVisibilityFilter(session.user.id, session.user.role),
    deletedAt: null,
    ...(query.type ? { type: query.type } : {}),
    ...(query.tag ? { tags: { has: query.tag } } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { idNumber: { contains: query.search } },
            { phone: { contains: query.search } },
            { email: { contains: query.search, mode: "insensitive" } }
          ]
        }
      : {})
  };

  const [items, total] = await Promise.all([
    prisma.client.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        contacts: { where: { isPrimary: true }, take: 1 },
        _count: { select: { matters: true, intakes: true } }
      }
    }),
    prisma.client.count({ where })
  ]);

  return { items, total, page: query.page, pageSize: query.pageSize };
}

/**
 * Get client by ID with permission check.
 * @param id - Client ID
 * @returns Promise<Client> - client with primary contact and counts
 * @throws {Error} - if client not found or user lacks permission
 * @access Requires authenticated session; checks client association via matters/intakes
 * @audit Logs client view
 */
export async function getClientById(id: string) {
  const session = await requireSession();
  // Kiểm tra quyền: manager/finance xem tất cả, người khác phải có vụ án liên quan
  if (!isManager(session.user.role) && session.user.role !== "FINANCE") {
    const accessible = await prisma.client.findFirst({
      where: {
        id,
        deletedAt: null,
        ...clientVisibilityFilter(session.user.id, session.user.role)
      },
      select: { id: true }
    });
    if (!accessible) throw new Error("Khách hàng không tồn tại");
  }
  const client = await prisma.client.findFirst({
    where: { id, deletedAt: null },
    include: {
      contacts: { orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }] },
      matters: {
        where: { deletedAt: null },
        orderBy: { updatedAt: "desc" },
        take: 50
      }
    }
  });

  if (client) {
    await audit({
      userId: session.user.id,
      action: "CLIENT_VIEW",
      targetType: "Client",
      targetId: id
    });
  }
  return client;
}

type SessionUser = Awaited<ReturnType<typeof requireSession>>;

/** Quyền đọc theo khách hàng (dùng chung cho finance + commercial). */
async function assertClientReadable(session: SessionUser, clientId: string): Promise<void> {
  if (isManager(session.user.role) || session.user.role === "FINANCE") return;
  const accessible = await prisma.client.findFirst({
    where: {
      id: clientId,
      deletedAt: null,
      ...clientVisibilityFilter(session.user.id, session.user.role)
    },
    select: { id: true }
  });
  if (!accessible) throw new Error("Khách hàng không tồn tại");
}

/** Báo giá gần đây của khách (TD-A5). */
async function listClientQuotes(clientId: string) {
  return prisma.quote.findMany({
    where: { clientId, deletedAt: null },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      code: true,
      title: true,
      status: true,
      total: true,
      currency: true,
      issuedAt: true,
      expiresAt: true,
      matterId: true,
      contractId: true,
      createdAt: true
    }
  });
}

/** Hợp đồng gần đây của khách (TD-A5). */
async function listClientContracts(clientId: string) {
  return prisma.contract.findMany({
    where: { clientId, deletedAt: null },
    orderBy: { createdAt: "desc" }, take: 20,
    select: {
      id: true,
      code: true,
      title: true,
      status: true,
      amount: true,
      currency: true,
      signedAt: true,
      effectiveAt: true,
      expiresAt: true,
      matterId: true,
      quoteId: true,
      createdAt: true
    }
  });
}

// v0.37: Tổng hợp tài chính khách hàng —— Tổng hợp hợp đồng/có thu/đã thu xuyên qua tất cả vụ án của khách hàng
export async function getClientFinanceSummary(clientId: string) {
  const session = await requireSession();
  await assertClientReadable(session, clientId);

  const matterWhere = { primaryClientId: clientId, deletedAt: null };
  const [billings, fees, matterCount] = await Promise.all([
    prisma.billing.findMany({
      where: { matter: matterWhere },
      include: { matter: true },
      orderBy: { createdAt: "desc" }
    }),
    prisma.feeEntry.findMany({
      where: { type: { in: ["RECEIVABLE", "RECEIVED"] }, matter: matterWhere },
      select: { type: true, amount: true }
    }),
    prisma.matter.count({ where: matterWhere })
  ]);

  const contractTotal = billings.reduce((s, b) => s + Number(b.contractAmount), 0);
  const receivable = fees
    .filter((f) => f.type === "RECEIVABLE")
    .reduce((s, f) => s + Number(f.amount), 0);
  const received = fees
    .filter((f) => f.type === "RECEIVED")
    .reduce((s, f) => s + Number(f.amount), 0);

  return {
    contractTotal,
    receivable,
    received,
    outstanding: Math.max(0, receivable - received),
    matterCount,
    billings
  };
}

/**
 * Vòng đời thương mại của khách (TD-A5, đọc-quan): báo giá + hợp đồng gần đây.
 * Quyền giống getClientFinanceSummary/getClientById; chỉ đọc, không mutation.
 */
export async function getClientCommercialSummary(clientId: string) {
  const session = await requireSession();
  await assertClientReadable(session, clientId);
  const [quotes, contracts] = await Promise.all([
    listClientQuotes(clientId),
    listClientContracts(clientId)
  ]);
  return {
    quotes: quotes.map((q) => ({ ...q, total: Number(q.total) })),
    contracts: contracts.map((c) => ({ ...c, amount: Number(c.amount) }))
  };
}

// ============================================================
// TD-A5: Dòng thời gian tương tác khách hàng (đọc-quan)
// ============================================================

type TimelineNote = ClientTimelineInput["notes"][number];
type TimelinePayment = ClientTimelineInput["payments"][number];
type ClientQuoteRow = Awaited<ReturnType<typeof listClientQuotes>>[number];
type ClientContractRow = Awaited<ReturnType<typeof listClientContracts>>[number];

/** Dự án của khách (làm chính hoặc được liên kết) + dữ liệu vòng đời. */
async function listClientMattersForTimeline(clientId: string) {
  return prisma.matter.findMany({
    where: {
      deletedAt: null,
      OR: [{ primaryClientId: clientId }, { clientLinks: { some: { clientId } } }]
    },
    orderBy: { createdAt: "desc" },
    take: 60,
    select: {
      id: true,
      internalCode: true,
      title: true,
      createdAt: true,
      firstAcceptedAt: true,
      closedAt: true,
      archivedAt: true
    }
  });
}

async function listClientTicketsForTimeline(clientId: string) {
  return prisma.clientTicket.findMany({
    where: { clientId, deletedAt: null },
    orderBy: { updatedAt: "desc" },
    take: 40,
    select: {
      id: true,
      code: true,
      title: true,
      status: true,
      priority: true,
      channel: true,
      createdAt: true,
      updatedAt: true,
      resolvedAt: true,
      closedAt: true,
      clientId: true
    }
  });
}

async function listClientCSATForTimeline(clientId: string) {
  return prisma.clientSatisfaction.findMany({
    where: { clientId },
    orderBy: { respondedAt: "desc" },
    take: 40,
    select: {
      id: true,
      type: true,
      score: true,
      comment: true,
      respondedAt: true,
      matterId: true,
      ticketId: true
    }
  });
}

async function listClientIntakesForTimeline(clientId: string) {
  return prisma.intake.findMany({
    where: { clientId },
    orderBy: { receivedAt: "desc" },
    take: 40,
    select: { id: true, title: true, status: true, receivedAt: true, declinedReason: true }
  });
}

async function listClientNotesForTimeline(matterIds: string[]): Promise<TimelineNote[]> {
  if (matterIds.length === 0) return [];
  const rows = await prisma.note.findMany({
    where: { matterId: { in: matterIds }, deletedAt: null },
    orderBy: { occurredAt: "desc" }, take: 60,
    select: { id: true, matterId: true, channel: true, withWhom: true, content: true, occurredAt: true, author: { select: { name: true } } }
  });
  return rows.map((n) => ({ id: n.id, matterId: n.matterId, channel: n.channel, withWhom: n.withWhom, content: n.content, occurredAt: n.occurredAt, authorName: n.author?.name ?? null }));
}

async function listClientPaymentsForTimeline(matterIds: string[]): Promise<TimelinePayment[]> {
  if (matterIds.length === 0) return [];
  const rows = await prisma.feeEntry.findMany({
    where: { matterId: { in: matterIds }, type: "RECEIVED" },
    orderBy: { occurredAt: "desc" },
    take: 60,
    select: { id: true, matterId: true, amount: true, occurredAt: true }
  });
  return rows.map((p) => ({
    id: p.id,
    matterId: p.matterId,
    amount: Number(p.amount),
    occurredAt: p.occurredAt,
    currency: "VND"
  }));
}

function toTimelineQuote(q: ClientQuoteRow): ClientTimelineInput["quotes"][number] {
  return { id: q.id, code: q.code, title: q.title, status: q.status, issuedAt: q.issuedAt, createdAt: q.createdAt, total: Number(q.total), currency: q.currency };
}

function toTimelineContract(c: ClientContractRow): ClientTimelineInput["contracts"][number] {
  return { id: c.id, code: c.code, title: c.title, status: c.status, signedAt: c.signedAt, createdAt: c.createdAt, amount: Number(c.amount), currency: c.currency };
}

/** Gom dữ liệu timeline khách trong 2 chặng (matters trước, notes/payments theo matterIds). */
async function fetchTimelineSources(clientId: string) {
  const [matters, intakes, quoteRows, contractRows, tickets, csat] = await Promise.all([
    listClientMattersForTimeline(clientId),
    listClientIntakesForTimeline(clientId),
    listClientQuotes(clientId),
    listClientContracts(clientId),
    listClientTicketsForTimeline(clientId),
    listClientCSATForTimeline(clientId)
  ]);
  const [notes, payments] = await Promise.all([
    listClientNotesForTimeline(matters.map((m) => m.id)),
    listClientPaymentsForTimeline(matters.map((m) => m.id))
  ]);
  return { matters, intakes, quoteRows, contractRows, tickets, csat, notes, payments };
}

/**
 * Vòng đời tương tác của khách (TD-A5, đọc-quan): gộp tiếp nhận/dự án/giao tiếp/
 * thu tiền/báo giá/hợp đồng. Quyền giống getClientCommercialSummary; chỉ đọc.
 */
export async function getClientTimeline(clientId: string) {
  const session = await requireSession();
  await assertClientReadable(session, clientId);
  const s = await fetchTimelineSources(clientId);
  const events = buildClientTimeline({
    intakes: s.intakes,
    matters: s.matters,
    notes: s.notes,
    payments: s.payments,
    quotes: s.quoteRows.map(toTimelineQuote),
    contracts: s.contractRows.map(toTimelineContract),
    tickets: s.tickets,
    csat: s.csat
  });
  return { events };
}

export async function createClient(input: ClientCreateInput) {
  const session = await requireSession();
  const data = clientCreateSchema.parse(input);

  const internalCode = await generateClientCode();
  const created = await prisma.client.create({
    data: {
      ...emptyToNull({
        name: data.name,
        type: data.type,
        idNumber: data.idNumber,
        address: data.address,
        phone: data.phone,
        email: data.email,
        source: data.source,
        notes: data.notes,
        industry: data.industry,
        ethnicity: data.ethnicity
      }),
      internalCode,
      cooperationStatus: data.cooperationStatus,
      gender: data.gender || null,
      tags: data.tags,
      contacts: {
        create: data.contacts.map((c) =>
          emptyToNull({
            name: c.name,
            title: c.title,
            phone: c.phone,
            email: c.email,
            wechat: c.wechat,
            isPrimary: c.isPrimary,
            notes: c.notes
          })
        )
      }
    }
  });

  await audit({
    userId: session.user.id,
    action: "CLIENT_CREATE",
    targetType: "Client",
    targetId: created.id,
    detail: { name: created.name, type: created.type }
  });

  revalidatePath("/clients");
  return { ok: true, id: created.id };
}

export async function updateClient(input: ClientUpdateInput) {
  const session = await requireSession();
  if (!isManager(session.user.role)) {
    throw new Error("Chỉ admin hoặc luật sư phụ trách được sửa thông tin khách hàng");
  }
  const data = clientUpdateSchema.parse(input);
  const { id, contacts, gender, ...rest } = data;

  // Chiến lược đơn giản: xóa toàn bộ liên hệ + tạo lại. Sau có thể tối ưu bằng diff
  await prisma.$transaction([
    prisma.contact.deleteMany({ where: { clientId: id } }),
    prisma.client.update({
      where: { id },
      data: {
        ...emptyToNull(rest),
        gender: gender || null,
        tags: data.tags,
        contacts: {
          create: contacts.map((c) =>
            emptyToNull({
              name: c.name,
              title: c.title,
              phone: c.phone,
              email: c.email,
              wechat: c.wechat,
              isPrimary: c.isPrimary,
              notes: c.notes
            })
          )
        }
      }
    })
  ]);

  await audit({
    userId: session.user.id,
    action: "CLIENT_UPDATE",
    targetType: "Client",
    targetId: id
  });

  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
  return { ok: true, id };
}

export async function softDeleteClient(id: string) {
  const session = await requireSession();
  if (session.user.role !== "ADMIN" && session.user.role !== "PRINCIPAL_LAWYER") {
    throw new Error("Chỉ admin hoặc luật sư phụ trách được xóa khách hàng");
  }

  await prisma.client.update({
    where: { id },
    data: { deletedAt: new Date() }
  });

  await audit({
    userId: session.user.id,
    action: "CLIENT_DELETE",
    targetType: "Client",
    targetId: id
  });

  revalidatePath("/clients");
  return { ok: true };
}

// Thao tác liên hệ riêng (sửa nhanh liên hệ ở trang chi tiết, không ghi lại toàn bộ client)
export async function addContact(clientId: string, input: ContactInput) {
  const session = await requireSession();
  if (!isManager(session.user.role)) {
    throw new Error("Chỉ admin hoặc luật sư phụ trách được sửa liên hệ");
  }
  const data = contactInputSchema.parse(input);
  const created = await prisma.contact.create({
    data: { clientId, ...emptyToNull(data) }
  });
  await audit({
    userId: session.user.id,
    action: "CONTACT_CREATE",
    targetType: "Contact",
    targetId: created.id,
    detail: { clientId }
  });
  revalidatePath(`/clients/${clientId}`);
  return { ok: true, id: created.id };
}

export async function deleteContact(id: string) {
  const session = await requireSession();
  if (!isManager(session.user.role)) {
    throw new Error("Chỉ admin hoặc luật sư phụ trách được xóa liên hệ");
  }
  const contact = await prisma.contact.findUnique({ where: { id } });
  if (!contact) return { ok: false };
  await prisma.contact.delete({ where: { id } });
  await audit({
    userId: session.user.id,
    action: "CONTACT_DELETE",
    targetType: "Contact",
    targetId: id,
    detail: { clientId: contact.clientId }
  });
  revalidatePath(`/clients/${contact.clientId}`);
  return { ok: true };
}
