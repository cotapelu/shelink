// @ts-nocheck
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  listTickets,
  getTicket,
  createTicket,
  updateTicket,
  deleteTicket,
  addTicketComment
} from "@/server/tickets/actions";
import { createCSAT, listCSAT } from "@/server/tickets/csat-actions";
import { requireSession } from "@/lib/auth/session";
import { audit } from "@/server/audit";
import { revalidatePath } from "next/cache";
import { nextSequenceCode } from "@/lib/code-generator";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/auth/session");
vi.mock("@/server/audit");
vi.mock("next/cache");
vi.mock("@/lib/code-generator");
vi.mock("@/lib/prisma", () => {
  const mock = {
    clientTicket: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn()
    },
    ticketComment: { create: vi.fn(), findMany: vi.fn() },
    clientSatisfaction: {
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn()
    },
    client: { findFirst: vi.fn() },
    contact: { findFirst: vi.fn() },
    matter: { findFirst: vi.fn() },
    $transaction: vi.fn()
  };
  return { prisma: mock };
});

const mockRequireSession = vi.mocked(requireSession, true);
const mockAudit = vi.mocked(audit, true);
const mockRevalidatePath = vi.mocked(revalidatePath, true);
const mockNextSequenceCode = vi.mocked(nextSequenceCode, true);
const mockPrisma = vi.mocked(prisma, true);

// Valid CUIDs: bắt đầu bằng 'c', 25 ký tự
const CUID = (ch: string) => `c${ch.repeat(24)}`;
const CLIENT_ID = CUID("a");
const TICKET_ID = CUID("b");
const CONTACT_ID = CUID("c");
const USER_ID = CUID("u");

function sessionAs(role: string, id = USER_ID) {
  mockRequireSession.mockResolvedValue({
    user: { id, role, name: "Test User" }
  } as any);
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionAs("LAWYER");
  mockNextSequenceCode.mockResolvedValue("TKT-2026-0001");
  // $transaction: hỗ trợ cả callback (createTicket) lẫn mảng (list/listCSAT)
  mockPrisma.$transaction.mockImplementation((arg: any) =>
    typeof arg === "function"
      ? arg({
          clientTicket: {
            create: vi.fn().mockResolvedValue({ id: TICKET_ID, code: "TKT-2026-0001", clientId: CLIENT_ID })
          },
          ticketComment: { create: vi.fn().mockResolvedValue({ id: "comment-1" }) }
        })
      : Promise.all(arg)
  );
});

describe("tickets/actions — phân quyền & phạm vi nhìn thấy", () => {
  it("listTickets: LAWYER bị giới hạn theo clientVisibilityFilter (có client filter)", async () => {
    mockPrisma.clientTicket.findMany.mockResolvedValue([]);
    mockPrisma.clientTicket.count.mockResolvedValue(0);

    await listTickets({});

    const where = mockPrisma.clientTicket.findMany.mock.calls[0][0]?.where as any;
    expect(where.deletedAt).toBeNull();
    // LAWYER: clientVisibilityFilter trả về OR theo matter/intake — không được bỏ trống
    expect(where.client).toBeDefined();
    expect(where.client.OR).toBeDefined();
  });

  it("listTickets: ADMIN không bị lọc theo khách hàng", async () => {
    sessionAs("ADMIN");
    mockPrisma.clientTicket.findMany.mockResolvedValue([]);
    mockPrisma.clientTicket.count.mockResolvedValue(0);

    await listTickets({});

    const where = mockPrisma.clientTicket.findMany.mock.calls[0][0]?.where as any;
    expect(where.client).toEqual({});
  });

  it("getTicket: ném lỗi khi không tìm thấy / không có quyền (IDOR bị chặn)", async () => {
    mockPrisma.clientTicket.findFirst.mockResolvedValue(null);
    await expect(getTicket(TICKET_ID)).rejects.toThrow(/ticket/i);
  });

  it("getTicket: trả về ticket khi trong phạm vi nhìn thấy", async () => {
    const ticket = { id: TICKET_ID, title: "Hỏi thanh toán", comments: [] };
    mockPrisma.clientTicket.findFirst.mockResolvedValue(ticket);
    const result = await getTicket(TICKET_ID);
    expect(result).toEqual(ticket);
    const where = mockPrisma.clientTicket.findFirst.mock.calls[0][0]?.where as any;
    expect(where.id).toBe(TICKET_ID);
    expect(where.deletedAt).toBeNull();
  });

  it("addTicketComment: từ chối khi ticket ngoài phạm vi", async () => {
    mockPrisma.clientTicket.findFirst.mockResolvedValue(null);
    await expect(
      addTicketComment({ ticketId: TICKET_ID, content: "xin chào", isInternal: false })
    ).rejects.toThrow();
  });

  it("addTicketComment: tạo bình luận khi hợp lệ", async () => {
    mockPrisma.clientTicket.findFirst.mockResolvedValue({ id: TICKET_ID, clientId: CLIENT_ID });
    mockPrisma.ticketComment.create.mockResolvedValue({ id: "comment-1" });
    const result = await addTicketComment({ ticketId: TICKET_ID, content: "đã xử lý", isInternal: true });
    expect(result).toEqual({ id: "comment-1" });
    expect(mockPrisma.ticketComment.create).toHaveBeenCalledWith({
      data: { ticketId: TICKET_ID, authorId: USER_ID, content: "đã xử lý", isInternal: true }
    });
  });

  it("updateTicket: LAWYER (không manager) bị từ chối", async () => {
    mockPrisma.clientTicket.findUnique.mockResolvedValue({ id: TICKET_ID, deletedAt: null, resolvedAt: null });
    await expect(updateTicket({ id: TICKET_ID, status: "RESOLVED" })).rejects.toThrow(/ADMIN|PRINCIPAL_LAWYER|quyền/i);
  });

  it("updateTicket: ADMIN cập nhật được; RESOLVED tự ghi resolvedAt", async () => {
    sessionAs("ADMIN");
    mockPrisma.clientTicket.findUnique.mockResolvedValue({ id: TICKET_ID, deletedAt: null, resolvedAt: null });
    mockPrisma.clientTicket.update.mockResolvedValue({ id: TICKET_ID });
    await updateTicket({ id: TICKET_ID, status: "RESOLVED" });
    const data = mockPrisma.clientTicket.update.mock.calls[0][0]?.data as any;
    expect(data.status).toBe("RESOLVED");
    expect(data.resolvedAt).toBeInstanceOf(Date);
    expect(data.id).toBeUndefined(); // không được lọt id vào update data
  });

  it("deleteTicket: soft-delete (set deletedAt), không xoá cứng", async () => {
    sessionAs("ADMIN");
    mockPrisma.clientTicket.findUnique.mockResolvedValue({ id: TICKET_ID, deletedAt: null });
    mockPrisma.clientTicket.update.mockResolvedValue({ id: TICKET_ID });
    await deleteTicket(TICKET_ID);
    const data = mockPrisma.clientTicket.update.mock.calls[0][0]?.data as any;
    expect(data.deletedAt).toBeInstanceOf(Date);
  });
});

describe("tickets/actions — createTicket", () => {
  const base = {
    title: "Hỏi về hợp đồng",
    clientId: CLIENT_ID,
    priority: "MEDIUM" as const,
    channel: "EMAIL" as const
  };

  it("thất bại khi khách hàng không tồn tại/không có quyền", async () => {
    mockPrisma.client.findFirst.mockResolvedValue(null);
    await expect(createTicket(base)).rejects.toThrow(/khách hàng/i);
  });

  it("thất bại khi liên hệ không thuộc khách hàng đã chọn", async () => {
    mockPrisma.client.findFirst.mockResolvedValue({ id: CLIENT_ID });
    mockPrisma.contact.findFirst.mockResolvedValue(null);
    await expect(createTicket({ ...base, contactId: CONTACT_ID })).rejects.toThrow(/liên hệ/i);
  });

  it("tạo ticket + comment khởi tạo trong 1 transaction", async () => {
    mockPrisma.client.findFirst.mockResolvedValue({ id: CLIENT_ID });
    const ticket = await createTicket(base);
    expect(mockPrisma.$transaction).toHaveBeenCalled();
    expect(ticket.code).toBe("TKT-2026-0001");
    expect(mockAudit).toHaveBeenCalledWith(expect.objectContaining({ action: "CREATE", targetType: "ClientTicket" }));
    expect(mockRevalidatePath).toHaveBeenCalledWith("/tickets");
  });
});

describe("tickets/csat-actions", () => {
  it("createCSAT: từ chối khi ticket không thuộc khách hàng đã chọn", async () => {
    mockPrisma.client.findFirst.mockResolvedValue({ id: CLIENT_ID });
    mockPrisma.clientTicket.findFirst.mockResolvedValue(null);
    await expect(
      createCSAT({ clientId: CLIENT_ID, ticketId: TICKET_ID, type: "CSAT", score: 5 })
    ).rejects.toThrow(/ticket/i);
  });

  it("createCSAT: tạo đánh giá hợp lệ + revalidate đúng trang khách hàng", async () => {
    mockPrisma.client.findFirst.mockResolvedValue({ id: CLIENT_ID });
    mockPrisma.clientTicket.findFirst.mockResolvedValue({ id: TICKET_ID });
    mockPrisma.clientSatisfaction.create.mockResolvedValue({ id: "csat-1" });
    const result = await createCSAT({ clientId: CLIENT_ID, ticketId: TICKET_ID, type: "CSAT", score: 5 });
    expect(result).toEqual({ id: "csat-1" });
    expect(mockRevalidatePath).toHaveBeenCalledWith(`/clients/${CLIENT_ID}`);
  });

  it("createCSAT: điểm CSAT > 5 bị zod chặn", async () => {
    await expect(
      createCSAT({ clientId: CLIENT_ID, type: "CSAT", score: 9 })
    ).rejects.toThrow();
  });

  it("listCSAT: LAWYER bị giới hạn theo phạm vi khách hàng", async () => {
    mockPrisma.clientSatisfaction.findMany.mockResolvedValue([]);
    mockPrisma.clientSatisfaction.count.mockResolvedValue(0);
    await listCSAT({ clientId: CLIENT_ID });
    const where = mockPrisma.clientSatisfaction.findMany.mock.calls[0][0]?.where as any;
    expect(where.clientId).toBe(CLIENT_ID);
    expect(where.client).toBeDefined();
    expect(where.client.OR).toBeDefined();
  });
});
