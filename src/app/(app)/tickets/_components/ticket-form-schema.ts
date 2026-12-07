import { z } from "zod";

export const ticketFormSchema = z.object({
  title: z.string().min(1, "Tiêu đề không được rỗng").max(200),
  description: z.string().optional(),
  clientId: z.string().cuid("Khách hàng không hợp lệ"),
  contactId: z.string().cuid().optional(),
  matterId: z.string().cuid().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  channel: z.enum(["EMAIL", "PHONE", "PORTAL", "CHAT", "WALK_IN", "OTHER"]),
  assigneeId: z.string().cuid().optional()
});

export type TicketFormValues = z.infer<typeof ticketFormSchema>;

export interface TicketFormOption {
  id: string;
  name: string;
}

export interface TicketMatterOption {
  id: string;
  label: string;
}

export const PRIORITY_ITEMS = [
  { value: "LOW", label: "Thấp" },
  { value: "MEDIUM", label: "Trung bình" },
  { value: "HIGH", label: "Cao" },
  { value: "URGENT", label: "Khẩn cấp" }
] as const;

export const CHANNEL_ITEMS = [
  { value: "EMAIL", label: "Email" },
  { value: "PHONE", label: "Điện thoại" },
  { value: "PORTAL", label: "Cổng khách" },
  { value: "CHAT", label: "Chat" },
  { value: "WALK_IN", label: "Trực tiếp" },
  { value: "OTHER", label: "Khác" }
] as const;
