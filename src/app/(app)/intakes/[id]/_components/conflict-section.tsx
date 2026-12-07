/*
 * Khối tra cứu xung đột (conflict check) cho trang tiếp nhận.
 * Logic đối chiếu nằm ở server/conflicts; component chỉ hiển thị + kích hoạt.
 */
"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ShieldCheck, Loader2, Search } from "lucide-react";
import type { ConflictSeverity, ConflictConclusion, MatterCategory, MatterStatus, PartyRole, LitigationStanding } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { runCheckAndSave, setConflictConclusion } from "@/server/conflicts/actions";
import { HitCard } from "./conflict-hit-card";
import {
  CheckSummary,
  SameNameHints,
  IdMatchedHints,
  ConclusionPanel,
  NoHitsNotice
} from "./conflict-panels";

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

export type LatestCheck = {
  id: string;
  conclusion: ConflictConclusion;
  hits: Hit[];
  decidedBy: { id: string; name: string } | null;
  decidedAt: Date | null;
  note: string | null;
  checkedAt: Date;
  sameNameClients: { clientId: string; name: string }[];
  idMatchedClients: { clientId: string; name: string; idNumber: string }[];
};

type Props = {
  intakeId: string;
  intakeClientName?: string;
  intakeClientIdNumber?: string;
  opposingParties: { name: string; idNumber?: string }[];
  thirdParties: { name: string; idNumber?: string }[];
  latestCheck: LatestCheck | null;
  canEditConclusion: boolean;
};

type CheckQuery = {
  role: "CLIENT_PARTY" | "OPPOSING_PARTY" | "THIRD_PARTY";
  name: string;
  idNumber?: string;
};

function buildCheckQueries(
  intakeClientName: string | undefined,
  intakeClientIdNumber: string | undefined,
  opposingParties: Props["opposingParties"],
  thirdParties: Props["thirdParties"]
): CheckQuery[] {
  const queries: CheckQuery[] = [];
  if (intakeClientName) {
    queries.push({ role: "CLIENT_PARTY", name: intakeClientName, idNumber: intakeClientIdNumber });
  }
  for (const p of opposingParties) queries.push({ role: "OPPOSING_PARTY", name: p.name, idNumber: p.idNumber });
  for (const p of thirdParties) queries.push({ role: "THIRD_PARTY", name: p.name, idNumber: p.idNumber });
  return queries;
}

export function ConflictSection({
  intakeId,
  intakeClientName,
  intakeClientIdNumber,
  opposingParties,
  thirdParties,
  latestCheck,
  canEditConclusion
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [conclusionNote, setConclusionNote] = useState(latestCheck?.note ?? "");
  const hasHighRisk = latestCheck?.hits.some((h) => h.severity === "HIGH" || h.severity === "BLOCKING") ?? false;

  function handleRunCheck() {
    const queries = buildCheckQueries(intakeClientName, intakeClientIdNumber, opposingParties, thirdParties);
    if (queries.length === 0) {
      toast.warning("Không có bên tham gia nào để tra cứu", {
        description: "Vui lòng thêm bên ủy quyền hoặc bên đối phương trong tiếp nhận trước"
      });
      return;
    }
    startTransition(async () => {
      try {
        const res = await runCheckAndSave({ intakeId, queries });
        toast.success("Tra cứu xung đột xong", {
          description: `Khớp ${res.hits.length} dòng · cùng tên trong kho khách ${res.sameNameClients.length}`
        });
      } catch (err) {
        toast.error("Tra cứu thất bại", {
          description: err instanceof Error ? err.message : ""
        });
      }
    });
  }

  function handleSetConclusion(conclusion: ConflictConclusion) {
    if (!latestCheck) return;
    if (conclusion === "DIFFERENT" && hasHighRisk && !conclusionNote.trim()) {
      toast.warning("Vui lòng bổ sung lý do tiếp nhận trước", {
        description:
          "Khi có rủi ro cao hoặc khớp chặn, cần ghi rõ lý do loại trừ hoặc để lại dấu vết đồng ý bằng văn bản"
      });
      return;
    }
    startTransition(async () => {
      try {
        await setConflictConclusion({ checkId: latestCheck.id, conclusion, note: conclusionNote });
        toast.success("Đã lưu kết luận");
      } catch (err) {
        toast.error("Lưu thất bại", {
          description: err instanceof Error ? err.message : ""
        });
      }
    });
  }

  return (
    <section className="ll-surface rounded-lg border border-border p-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Tra cứu xung đột lợi ích
          </h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Khớp các bên của vụ án lịch sử; cùng tên trong kho khách chỉ là gợi ý, không tính là xung đột
          </p>
        </div>

        <Button onClick={handleRunCheck} disabled={isPending} size="sm" className="gap-1.5" variant={latestCheck ? "outline" : "default"}>
          {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
          {latestCheck ? "Tra cứu lại" : "Chạy tra cứu xung đột"}
        </Button>
      </header>

      {!latestCheck ? (
        <EmptyState />
      ) : (
        <CheckResults
          latestCheck={latestCheck}
          canEditConclusion={canEditConclusion}
          conclusionNote={conclusionNote}
          onNoteChange={setConclusionNote}
          onSetConclusion={handleSetConclusion}
          isPending={isPending}
        />
      )}
    </section>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
      Chưa chạy tra cứu xung đột
    </div>
  );
}

function CheckResults({
  latestCheck,
  canEditConclusion,
  conclusionNote,
  onNoteChange,
  onSetConclusion,
  isPending
}: {
  latestCheck: LatestCheck;
  canEditConclusion: boolean;
  conclusionNote: string;
  onNoteChange: (value: string) => void;
  onSetConclusion: (conclusion: ConflictConclusion) => void;
  isPending: boolean;
}) {
  return (
    <div className="space-y-3">
      <CheckSummary latestCheck={latestCheck} />
      <SameNameHints items={latestCheck.sameNameClients} />
      <IdMatchedHints items={latestCheck.idMatchedClients} />
      {latestCheck.hits.length === 0 ? (
        <NoHitsNotice />
      ) : (
        <ul className="space-y-2">
          {latestCheck.hits.map((h) => (
            <HitCard key={h.id} hit={h} />
          ))}
        </ul>
      )}
      {canEditConclusion && (
        <ConclusionPanel
          conclusionNote={conclusionNote}
          onNoteChange={onNoteChange}
          onSetConclusion={onSetConclusion}
          isPending={isPending}
        />
      )}
    </div>
  );
}
