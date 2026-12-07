/*
 * Zod schemas cho Ticket khách hàng (TD-A5).
 */

import { z } from "zod";

export const ticketCreateSchema = z.object({
  title: z.string().min(1, "Tiêu đề không được rỗng").max(200),
  description: z.string().optional(),
  clientId: z.string().cuid(),
  contactId: z.string().cuid().optional(),
  matterId: z.string().cuid().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  channel: z.enum(["EMAIL", "PHONE", "PORTAL", "CHAT", "WALK_IN", "OTHER"]).default("EMAIL"),
  assigneeId: z.string().cuid().optional()
});

export const ticketUpdateSchema = ticketCreateSchema.partial().extend({
  id: z.string().cuid(),
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED", "CANCELLED"]).optional()
});

export const ticketIdSchema = z.object({ id: z.string().cuid() });

export const ticketListFilterSchema = z.object({
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(100).default(20),
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED", "CANCELLED"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  clientId: z.string().cuid().optional(),
  assigneeId: z.string().cuid().optional(),
  search: z.string().optional()
});

export const ticketCommentCreateSchema = z.object({
  ticketId: z.string().cuid(),
  content: z.string().min(1, "Nội dung không được rỗng"),
  isInternal: z.boolean().default(false)
});

export type TicketCreateInput = z.infer<typeof ticketCreateSchema>;
export type TicketUpdateInput = z.infer<typeof ticketUpdateSchema>;
export type TicketCommentCreateInput = z.infer<typeof ticketCommentCreateSchema>;