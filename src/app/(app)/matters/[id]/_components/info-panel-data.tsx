"use client";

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

/**
 * Hàm THUẬN + nhánh JSX theo loại vụ của InfoPanel
 * (tách từ `info-panel.tsx` — CYCLE-AUTO-74).
 * Không đổi DOM: chỉ tách khỏi component chính.
 */

import Link from "next/link";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { matterCategoryKind } from "@/lib/enums";
import type { MatterPayload } from "./matter-detail-tabs";
import { InfoRow, Pair } from "./info-panel-parts";

/** Thành viên sắp theo cấp: LEAD → CO_LEAD → ASSISTANT (bản gốc dùng order thủ công) */
const MEMBER_ROLE_ORDER = { LEAD: 0, CO_LEAD: 1, ASSISTANT: 2 } as const;

/** Khách hàng chính: ưu tiên primaryClient, sau đó link isPrimary, rồi link đầu */
function resolvePrimaryClient(matter: MatterPayload) {
  return (
    matter.primaryClient
    ?? matter.clientLinks.find((cl) => cl.isPrimary)?.client
    ?? matter.clientLinks[0]?.client
    ?? null
  );
}

/** Nhãn nhân sự cộng tác (trống → "—") */
function buildCoLabel(others: MatterPayload["members"]) {
  if (others.length === 0) return "\u2014";
  return others
    .map((m) => m.role === "CO_LEAD" ? m.user.name : `${m.user.name} (trợ lý)`)
    .join("，");
}

/** Các bên khác (người thứ ba / bên liên quan); bên đối phương hiển thị ở thủ tục */
function buildOtherParties(matter: MatterPayload) {
  return matter.parties
    .filter((p) => p.role === "THIRD_PARTY" || p.role === "OTHER")
    .map((p) => ({
      id: p.id,
      label: p.role === "THIRD_PARTY" ? "Người thứ ba" : "Bên liên quan",
      name: p.name,
      idNumber: p.partyType !== "NATURAL_PERSON" ? p.enterpriseSocialCode : p.idNumber,
      contactName: p.contactName,
      phone: p.phone
    }));
}

/** Vụ án liên quan, gộp hai chiều rồi khử trùng theo id */
function buildRelatedMatters(matter: MatterPayload) {
  return [
    ...matter.linksFrom.map((l) => l.relatedMatter),
    ...matter.linksTo.map((l) => l.matter)
  ].filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i);
}

/** Mọi giá trị dẫn xuất của InfoPanel — thuần, test được không cần render */
export function computeInfoPanelData(matter: MatterPayload) {
  const sortedMembers = matter.members.slice().sort(
    (a, b) => MEMBER_ROLE_ORDER[a.role] - MEMBER_ROLE_ORDER[b.role]
  );
  const lead = sortedMembers.find((m) => m.role === "LEAD");
  const others = sortedMembers.filter((m) => m.role !== "LEAD");
  const primaryClient = resolvePrimaryClient(matter);
  return {
    sortedMembers,
    lead,
    others,
    primaryClient,
    coLabel: buildCoLabel(others),
    clientIdNumber: primaryClient?.idNumber ?? null,
    otherParties: buildOtherParties(matter),
    relatedMatters: buildRelatedMatters(matter),
    kind: matterCategoryKind(matter.category)
  };
}

/** Định dạng khoảng thời gian; cả hai null → "—" */
export function formatPeriod(s: Date | null, e: Date | null, formatDate: (d: Date) => string) {
  if (!s && !e) return "\u2014";
  return `${s ? formatDate(s) : "\u2014"} ~ ${e ? formatDate(e) : "\u2014"}`;
}

/** Nhánh thông tin riêng theo loại vụ (tố tụng / dự án / tư vấn) */
export function KindRows({
  kind,
  claimCell,
  period,
  matter
}: {
  kind: "litigation" | "project" | "counsel";
  claimCell: React.ReactNode;
  period: (s: Date | null, e: Date | null) => string;
  matter: MatterPayload;
}) {
  if (kind === "project") {
    return (
      <>
        <InfoRow>
          <Pair label="Loại nghiệp vụ">{matter.businessType || "\u2014"}</Pair>
          <Pair label="Giá trị dự án">{claimCell}</Pair>
        </InfoRow>
        <InfoRow>
          <Pair label="Thời gian bắt đầu-kết thúc">
            {period(matter.serviceStart, matter.serviceEnd)}
          </Pair>
          <Pair label="Sản phẩm bàn giao">{matter.deliverables || "\u2014"}</Pair>
        </InfoRow>
      </>
    );
  }

  if (kind === "counsel") {
    return (
      <InfoRow>
        <Pair label="Loại tư vấn">{matter.counselType || "\u2014"}</Pair>
        <Pair label="Thời hạn tư vấn">{period(matter.serviceStart, matter.serviceEnd)}</Pair>
      </InfoRow>
    );
  }

  return (
    <InfoRow>
      <Pair label="Nguyên nhân">{matter.cause?.name ?? matter.causeFreeText ?? "\u2014"}</Pair>
      <Pair label="Giá trị tranh chấp">{claimCell}</Pair>
    </InfoRow>
  );
}

/** Link khách hàng (rỗng → "—") */
export function ClientNameLink({ client }: { client: { id: string; name: string } | null }) {
  if (!client) return <>{"\u2014"}</>;
  return (
    <Link
      href={`/clients/${client.id}`}
      target="_blank"
      rel="noreferrer"
      className="text-primary hover:underline"
    >
      {client.name}
    </Link>
  );
}

/** Số giấy tờ dạng mono (rỗng → "—") */
export function MonoId({ value }: { value: string | null | undefined }) {
  return <span className="font-mono tabular">{value ?? "\u2014"}</span>;
}

/** Hàng "các bên khác" (người thứ ba / bên liên quan), mỗi người 1 hàng */
function OtherPartyRows({ otherParties }: { otherParties: ReturnType<typeof buildOtherParties> }) {
  if (otherParties.length === 0) return null;
  return (
    <>
      {otherParties.map((op) => (
        <InfoRow key={op.id}>
          <Pair label={op.label}>{op.name || "—"}</Pair>
          <Pair label="Số giấy tờ">
            <MonoId value={op.idNumber} />
          </Pair>
        </InfoRow>
      ))}
    </>
  );
}

export { OtherPartyRows };

/** Nút "Sửa" ở header (chỉ khi có quyền) */
export function EditButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      className="h-6 gap-1 text-[11px] text-muted-foreground hover:text-primary"
    >
      <Pencil className="h-3 w-3" strokeWidth={1.8} />
      Sửa
    </Button>
  );
}

/** Ô giá trị dạng mono; rỗng → "—" */
export function ClaimCell({ claimAmount }: { claimAmount: unknown }) {
  if (claimAmount === null || claimAmount === undefined) return <>{"—"}</>;
  return <span className="font-mono tabular">{formatCurrency(Number(claimAmount))}</span>;
}

/** Thông tin cơ bản để mở dialog sửa đội ngũ */
export function buildMatterMeta(matter: MatterPayload) {
  const raw = matter.claimAmount;
  return {
    internalCode: matter.internalCode,
    intakeDate: matter.intakeDate ?? null,
    category: matter.category,
    title: matter.title,
    causeId: matter.causeId ?? null,
    causeFreeText: matter.causeFreeText ?? null,
    claimAmount: raw === null || raw === undefined ? null : Number(raw),
    ourStanding: matter.ourStanding ?? null
  };
}
