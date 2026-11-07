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
 * Các builder THUẦN dựng RenderContext cho mẫu tài liệu
 * (tách từ `template-engine.ts` — CYCLE-AUTO-71).
 *
 * `buildContext` (cx 35) giờ chỉ làm: applyOverrides → tải dữ liệu → map.
 * Toàn bộ phần map nằm ở đây, không DB, dễ test.
 */

import type { Prisma } from "@prisma/client";
import { partyToSnapshot, EMPTY_PARTY, toVietDate, CATEGORY_VI, STANDING_VI } from "./template-context-values";
import type { PartySnapshot, RenderContext } from "./template-context-values";

/** Truy vấn vụ án kèm quan hệ cần cho ngữ cảnh */
export const MATTER_CONTEXT_INCLUDE = {
  cause: { select: { name: true } },
  primaryClient: true,
  parties: { orderBy: [{ role: "asc" }, { ordinal: "asc" }] },
  procedures: { orderBy: { order: "asc" }, where: { engagement: "ENGAGED" }, take: 1 }
} satisfies Prisma.MatterInclude;

/** Kiểu bản ghi vụ án kèm đúng quan hệ ở trên (suy từ Prisma, không khai tay) */
export type MatterContextRow = Prisma.MatterGetPayload<{ include: typeof MATTER_CONTEXT_INCLUDE }>;
export type ContextUser = { name: string; phone: string | null } | null;

/** Ngữ cảnh rỗng khi chưa chọn vụ án (dùng cho xem trước mẫu) */
export function emptyRenderContext(opts: {
  firm: { name: string; address: string; phone: string };
  user: ContextUser;
  today: Date;
}): RenderContext {
  return {
    firm: opts.firm,
    today: opts.today.toISOString().slice(0, 10),
    todayCN: toVietDate(opts.today),
    lawyer: { name: opts.user?.name ?? "", phone: opts.user?.phone ?? "" },
    matter: {
      code: "",
      title: "",
      category: "",
      causeText: "",
      intakeDate: "",
      claimAmount: "\u2014",
      ourStanding: ""
    },
    client: EMPTY_PARTY,
    opposing: EMPTY_PARTY,
    third: EMPTY_PARTY,
    proceeding: { type: "", caseNo: "", court: "" },
    plaintiffs: [],
    defendants: [],
    thirds: []
  };
}

/** Bên ủy quyền chính; không có thì EMPTY_PARTY */
export function clientSnapshot(client: MatterContextRow["primaryClient"]): PartySnapshot {
  if (!client) return EMPTY_PARTY;
  return {
    name: client.name,
    idNumber: client.idNumber ?? "",
    phone: client.phone ?? "",
    address: client.address ?? "",
    legalRep: ""
  };
}

/** Gom nhóm các bên theo role + sinh plaintiffs/defenders */
export function groupParties(matter: {
  primaryClient: MatterContextRow["primaryClient"];
  parties: MatterContextRow["parties"];
}) {
  const opposingParties = matter.parties
    .filter((p) => p.role === "OPPOSING_PARTY")
    .map(partyToSnapshot);
  const thirdParties = matter.parties
    .filter((p) => p.role === "THIRD_PARTY")
    .map(partyToSnapshot);
  const clientPartiesFromParty = matter.parties
    .filter((p) => p.role === "CLIENT_PARTY")
    .map(partyToSnapshot);

  const clientParty = clientSnapshot(matter.primaryClient);

  // 兜底按 role: ưu tiên danh sách CLIENT_PARTY, không có thì dùng bên ủy quyền chính
  const plaintiffs =
    clientPartiesFromParty.length > 0 ? clientPartiesFromParty : [clientParty];

  return { opposingParties, thirdParties, clientParty, plaintiffs, defendants: opposingParties };
}

/** Trường tóm tắt vụ án trong ngữ cảnh */
export function matterSummary(matter: MatterContextRow): RenderContext["matter"] {
  const claimAmount = matter.claimAmount ? `${matter.claimAmount} 元` : "\u2014";
  const standing = matter.ourStanding;
  return {
    code: matter.internalCode,
    title: matter.title,
    category: CATEGORY_VI[matter.category] ?? matter.category,
    causeText: matter.cause?.name ?? matter.causeFreeText ?? "",
    intakeDate: matter.intakeDate ? matter.intakeDate.toISOString().slice(0, 10) : "",
    claimAmount,
    ourStanding: standing ? STANDING_VI[standing] ?? standing : ""
  };
}

/** Ba bên chính: bên ủy quyền / đối ứng / người thứ ba (mặc định EMPTY_PARTY) */
export function partyTriplet(groups: {
  clientParty: PartySnapshot;
  opposingParties: PartySnapshot[];
  thirdParties: PartySnapshot[];
}): Pick<RenderContext, "client" | "opposing" | "third"> {
  return {
    client: groups.clientParty,
    opposing: groups.opposingParties[0] ?? EMPTY_PARTY,
    third: groups.thirdParties[0] ?? EMPTY_PARTY
  };
}

/** Thủ tục đầu tiên đang tham gia */
export function proceedingSnapshot(proc: MatterContextRow["procedures"][number] | undefined): RenderContext["proceeding"] {
  return {
    type: proc?.type ?? "",
    caseNo: proc?.caseNumber ?? "",
    court: proc?.handlingAgency ?? ""
  };
}

/** Ngữ cảnh đầy đủ cho 1 vụ án — ghép từ các builder thuần ở trên */
export function matterRenderContext(opts: {
  matter: MatterContextRow;
  firm: { name: string; address: string; phone: string };
  user: ContextUser;
  today: Date;
}): RenderContext {
  const { matter, firm, user, today } = opts;
  const groups = groupParties(matter);
  return {
    firm,
    today: today.toISOString().slice(0, 10),
    todayCN: toVietDate(today),
    lawyer: { name: user?.name ?? "", phone: user?.phone ?? "" },
    matter: matterSummary(matter),
    ...partyTriplet(groups),
    proceeding: proceedingSnapshot(matter.procedures[0]),
    plaintiffs: groups.plaintiffs,
    defendants: groups.defendants,
    thirds: groups.thirdParties
  };
}

/** Truy vấn vụ án kèm quan hệ cần cho ngữ cảnh */
