export const PRIORITY_STYLE: Record<string, { bg: string; text: string }> = {
  LOW: { bg: "bg-slate-500/15", text: "text-slate-300" },
  MEDIUM: { bg: "bg-blue-500/15", text: "text-blue-300" },
  HIGH: { bg: "bg-amber-500/15", text: "text-amber-300" },
  URGENT: { bg: "bg-red-500/15", text: "text-red-300" }
};

export const CHANNEL_LABELS: Record<string, string> = {
  EMAIL: "Email",
  PHONE: "Điện thoại",
  PORTAL: "Cổng khách",
  CHAT: "Chat",
  WALK_IN: "Trực tiếp",
  OTHER: "Khác"
};

export const STATUS_STYLE: Record<string, { bg: string; text: string }> = {
  OPEN: { bg: "bg-sky-500/15", text: "text-sky-300" },
  IN_PROGRESS: { bg: "bg-blue-500/15", text: "text-blue-300" },
  WAITING_CUSTOMER: { bg: "bg-amber-500/15", text: "text-amber-300" },
  RESOLVED: { bg: "bg-emerald-500/15", text: "text-emerald-300" },
  CLOSED: { bg: "bg-slate-500/15", text: "text-slate-300" },
  CANCELLED: { bg: "bg-red-500/15", text: "text-red-300" }
};

export const STATUS_LABELS: Record<string, string> = {
  OPEN: "Mới",
  IN_PROGRESS: "Đang xử lý",
  WAITING_CUSTOMER: "Chờ khách",
  RESOLVED: "Đã giải quyết",
  CLOSED: "Đã đóng",
  CANCELLED: "Đã hủy"
};
