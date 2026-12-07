/*
 * Nạp chi tiết conflict-check mới nhất cho trang tiếp nhận:
 * join Matter cho từng hit (mã / tên / nguyên nhân / chủ trì / vai trò các bên)
 * và quyết định quyền xem chi tiết vụ án theo session.
 */
import type { ComponentProps } from "react";
import type { LitigationStanding, MatterCategory, MatterStatus, PartyRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { getIntakeById } from "@/server/intakes/actions";
import type { ConflictSection } from "./conflict-section";

type IntakeDetail = NonNullable<Awaited<ReturnType<typeof getIntakeById>>>;
type LatestCheckRaw = IntakeDetail["conflictChecks"][number] | undefined;
export type ConflictLatestCheck = ComponentProps<typeof ConflictSection>["latestCheck"];

type Session = { user?: { id?: string } } | null;

type Hit = LatestCheckRaw extends infer T
  ? T extends { hits: infer H }
    ? H extends (infer E)[]
      ? E
      : never
    : never
  : never;

type MatterRow = {
  id: string;
  internalCode: string;
  title: string;
  category: MatterCategory;
  status: MatterStatus;
  intakeDate: Date | null;
  ownerId: string | null;
  cause: { name: string } | null;
  causeFreeText: string | null;
  owner: { name: string } | null;
  members: { userId: string }[];
  parties: { name: string; idNumber: string | null; role: PartyRole; standing: LitigationStanding | null }[];
};

async function fetchHitMatters(hits: Hit[]): Promise<Map<string, MatterRow>> {
  const matterIds = Array.from(
    new Set(hits.filter((h) => h.targetType === "Matter").map((h) => h.targetId))
  );
  if (matterIds.length === 0) return new Map();
  const matters = await prisma.matter.findMany({
    where: { id: { in: matterIds }, deletedAt: null },
    select: {
      id: true,
      internalCode: true,
      title: true,
      category: true,
      status: true,
      intakeDate: true,
      ownerId: true,
      cause: { select: { name: true } },
      causeFreeText: true,
      owner: { select: { name: true } },
      members: { select: { userId: true } },
      parties: { select: { name: true, idNumber: true, role: true, standing: true } }
    }
  });
  return new Map(matters.map((m) => [m.id, m]));
}

function canViewMatter(session: Session, m: MatterRow): boolean {
  const uid = session?.user?.id;
  if (!uid) return false;
  return m.ownerId === uid || m.members.some((member) => member.userId === uid);
}

function findMatchedParty(m: MatterRow, hit: Hit) {
  return m.parties.find(
    (p) =>
      (hit.matchedField === "name" && p.name === hit.matchedValue) ||
      (hit.matchedField === "idNumber" && p.idNumber === hit.matchedValue)
  );
}

const orNull = <T,>(v: T | null | undefined): T | null => v ?? null;

function toMatterView(m: MatterRow, canView: boolean, matchedParty: ReturnType<typeof findMatchedParty>) {
  return {
    id: canView ? m.id : "",
    code: m.internalCode,
    title: m.title,
    category: m.category,
    status: m.status,
    intakeDate: m.intakeDate,
    canViewMatter: canView,
    causeText: m.cause?.name ?? m.causeFreeText ?? null,
    ownerName: orNull(m.owner?.name),
    partyRole: orNull(matchedParty?.role),
    partyStanding: orNull(matchedParty?.standing)
  };
}

function toHitView(hit: Hit, matterById: Map<string, MatterRow>, session: Session) {
  const m = matterById.get(hit.targetId);
  const canView = m ? canViewMatter(session, m) : false;
  const matchedParty = m ? findMatchedParty(m, hit) : undefined;
  return {
    id: hit.id,
    hitType: hit.hitType,
    targetType: hit.targetType,
    targetId: canView ? hit.targetId : "",
    matchedName: hit.matchedName,
    matchedField: hit.matchedField,
    matchedValue: hit.matchedValue,
    matchedRatio: hit.matchedRatio,
    severity: hit.severity,
    reason: hit.reason,
    matter: m ? toMatterView(m, canView, matchedParty) : null
  };
}

/** Nạp conflict check mới nhất + quyền xem vụ án liên quan; null nếu chưa từng kiểm tra. */
export async function loadLatestCheck(latestCheckRaw: LatestCheckRaw, session: Session): Promise<ConflictLatestCheck> {
  if (!latestCheckRaw) return null;

  const matterById = await fetchHitMatters(latestCheckRaw.hits);
  const hits = latestCheckRaw.hits.map((h) => toHitView(h, matterById, session));

  // Tương thích dữ liệu cũ V1: queryPayload không có sameNameClients / idMatchedClients
  const payload = (latestCheckRaw.queryPayload ?? {}) as {
    sameNameClients?: { clientId: string; name: string }[];
    idMatchedClients?: { clientId: string; name: string; idNumber: string }[];
  };

  return {
    id: latestCheckRaw.id,
    conclusion: latestCheckRaw.conclusion,
    hits,
    decidedBy: latestCheckRaw.decidedBy,
    decidedAt: latestCheckRaw.decidedAt,
    note: latestCheckRaw.note,
    checkedAt: latestCheckRaw.checkedAt,
    sameNameClients: payload.sameNameClients ?? [],
    idMatchedClients: payload.idMatchedClients ?? []
  };
}
