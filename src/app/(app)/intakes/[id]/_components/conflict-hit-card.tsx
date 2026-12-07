/*
 * Thẻ hiển thị một kết quả khớp xung đột (hit) + InfoBar + Field dùng chung.
 */
"use client";

import Link from "next/link";
import { AlertTriangle, Briefcase, ExternalLink } from "lucide-react";
import {
  litigationStandingLabel,
  matterCategoryLabel,
  matterStatusLabel
} from "@/lib/enums";
import type {
  ConflictSeverity,
  ConflictConclusion,
  MatterCategory,
  MatterStatus,
  PartyRole,
  LitigationStanding
} from "@prisma/client";
import { cn } from "@/lib/utils";

export type Hit = {
  id: string;
  hitType: string;
  targetType: string;
  targetId: string;
  matchedName: string;
  matchedField: string;
  matchedValue: string;
  matchedRatio: number | null;
  severity: ConflictSeverity;
  reason: string;
  matter: {
    id: string;
    code: string;
    title: string;
    category: MatterCategory;
    status: MatterStatus;
    intakeDate: Date | null;
    canViewMatter: boolean;
    causeText: string | null;
    ownerName: string | null;
    partyRole: PartyRole | null;
    partyStanding: LitigationStanding | null;
  } | null;
};

export const severityStyle: Record<ConflictSeverity, { color: string; bg: string; label: string }> = {
  BLOCKING: { color: "#DC2626", bg: "rgba(220,38,38,0.10)", label: "Chặn" },
  HIGH: { color: "#EA580C", bg: "rgba(234,88,12,0.10)", label: "Cao" },
  MEDIUM: { color: "#D97706", bg: "rgba(217,119,6,0.10)", label: "Trung bình" },
  LOW: { color: "#65A30D", bg: "rgba(101,163,13,0.10)", label: "Thấp" }
};

export const conclusionLabel: Record<ConflictConclusion, string> = {
  PENDING: "Chờ kết luận",
  SAME_SUBJECT: "Có xung đột",
  DIFFERENT: "Có thể tiếp nhận",
  NEED_INFO: "Thông tin chưa đủ"
};

const partyRoleLabel: Record<PartyRole, string> = {
  CLIENT_PARTY: "Bên ủy quyền",
  OPPOSING_PARTY: "Bên đối phương",
  THIRD_PARTY: "Người thứ ba",
  CO_LITIGANT: "Đồng khởi kiện",
  AGENT: "Người đại diện",
  WITNESS: "Nhân chứng",
  OTHER: "Khác"
};


function MatterFacts({ hit, m }: { hit: Hit; m: NonNullable<Hit["matter"]> }) {
  const causeOrCategory = m.causeText ?? matterCategoryLabel[m.category];
  return (
    <>
      <div className="flex items-center gap-2 text-[12px]">
        <Briefcase className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="font-mono text-[11px] text-muted-foreground">{m.code}</span>
        <span className="truncate font-medium">{m.title}</span>
        {m.canViewMatter && (
          <ExternalLink className="ml-auto h-3 w-3 text-muted-foreground transition-colors group-hover:text-primary" />
        )}
      </div>
      <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <Field label="Ngày tiếp nhận hệ thống">{formatDate(m.intakeDate)}</Field>
        <Field label="Trạng thái hiện tại">{matterStatusLabel[m.status]}</Field>
        <Field label="Nguyên nhân/loại">{causeOrCategory}</Field>
        <Field label="Luật sư chủ trì">{m.ownerName ?? "—"}</Field>
        <Field label="Bên tham gia khớp">
          {hit.matchedName}{" "}
          <span className="text-foreground/70">
            ({m.partyRole ? partyRoleLabel[m.partyRole] : "—"}
            {m.partyStanding ? ` · ${litigationStandingLabel[m.partyStanding]}` : ""})
          </span>
        </Field>
        <Field label="Số giấy tờ">
          {hit.matchedField === "idNumber" ? <span className="font-mono">{hit.matchedValue}</span> : "—"}
        </Field>
      </div>
    </>
  );
}

function HitMatter({ hit }: { hit: Hit }) {
  const m = hit.matter;
  if (!m) return <p className="mt-2 text-[12px] text-muted-foreground">{hit.reason}</p>;
  const facts = <MatterFacts hit={hit} m={m} />;
  if (!m.canViewMatter) {
    return <div className="mt-2 rounded border border-border bg-background p-2.5">{facts}</div>;
  }
  return (
    <Link href={`/matters/${m.id}`} className="group mt-2 block rounded border border-border bg-background p-2.5 hover:border-primary/40">
      {facts}
    </Link>
  );
}

export function HitCard({ hit }: { hit: Hit }) {
  const style = severityStyle[hit.severity];
  return (
    <li
      className="rounded-md border p-3"
      style={{
        borderColor: `${style.color}40`,
        backgroundColor: style.bg
      }}
    >
      {/* Đầu: mức độ + trường khớp */}
      <div className="flex items-center gap-2 text-[11px]">
        <span
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium"
          style={{ color: style.color, background: `${style.color}1A` }}
        >
          <AlertTriangle className="h-3 w-3" />
          {style.label}
        </span>
        <span className="text-muted-foreground">
          {hit.matchedField === "idNumber" ? "Trùng số giấy tờ" : hit.matchedRatio === 1 ? "Trùng tên" : "Tên tương tự"}
        </span>
        {hit.matchedRatio !== null && hit.matchedRatio < 1 && (
          <span className="font-mono text-[10px] text-muted-foreground">
            {(hit.matchedRatio * 100).toFixed(0)}%
          </span>
        )}
      </div>

      <HitMatter hit={hit} />
    </li>
  );
}

export function InfoBar({
  icon,
  tone,
  text,
  children
}: {
  icon: React.ReactNode;
  tone: "info" | "warn";
  text: string;
  children?: React.ReactNode;
}) {
  const colors =
    tone === "warn"
      ? { border: "border-amber-500/30", bg: "bg-amber-500/10", text: "text-amber-700" }
      : { border: "border-sky-500/25", bg: "bg-sky-500/10", text: "text-sky-700" };
  return (
    <div className={cn("rounded-md border p-2.5 text-[12px]", colors.border, colors.bg)}>
      <div className={cn("flex items-center gap-1.5 font-medium", colors.text)}>
        {icon}
        {text}
      </div>
      {children}
    </div>
  );
}

function formatDate(value: Date | string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("vi-VN");
}


function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-1.5">
      <span className="shrink-0 text-muted-foreground/70">{label}：</span>
      <span className="truncate text-foreground/85">{children}</span>
    </div>
  );
}
