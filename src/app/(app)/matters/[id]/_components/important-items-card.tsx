"use client";

/**
 * Thẻ hiển thị các mục quan trọng (xét xử, thời hạn, chuyển phát, ghi chú).
 * Tách khỏi procedure-content.tsx để giảm complexity.
 */

import { useState, useTransition } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  toggleDeadlineCompleted,
  deleteDeadline,
  deleteHearing,
  deleteProcedureMemo
} from "@/server/procedures/actions";
import { deleteExpress as deleteExpressAction } from "@/server/express/actions";
import type { Deadline, Hearing, ProcedureMemo } from "@prisma/client";
import type { ExpressItem } from "./info-extras";
import { procedureTypeLabel } from "@/lib/enums";
import { ImportantItemDialog } from "./important-item-dialog";
import { DeadlineRow, HearingRow, ExpressRow, MemoRow } from "./procedure-rows";

type ProcedureWithChildren = import("@prisma/client").MatterProcedure & {
  deadlines: Deadline[];
  hearings: Hearing[];
  stages: import("@prisma/client").MatterStage[];
  memos: ProcedureMemo[];
};

type HearingRowItem = Hearing & { procLabel: string };
type DeadlineRowItem = Deadline & { procLabel: string };
type MemoRowItem = ProcedureMemo & { procLabel: string };
type ImportantFilter = "hearing" | "deadline" | "express" | "memo";

const procLabelOf = (p: import("@prisma/client").MatterProcedure) =>
  p.customLabel ?? procedureTypeLabel[p.type];

function buildFilters(
  hearings: HearingRowItem[],
  deadlines: DeadlineRowItem[],
  expresses: ExpressItem[],
  memos: MemoRowItem[]
) {
  return [
    { value: "hearing" as ImportantFilter, label: "Xét xử", count: hearings.length },
    { value: "deadline" as ImportantFilter, label: "Thời hạn", count: deadlines.length },
    { value: "express" as ImportantFilter, label: "Chuyển phát", count: expresses.length },
    { value: "memo" as ImportantFilter, label: "Ghi chú", count: memos.length }
  ];
}

function renderList(
  filter: ImportantFilter,
  hearings: HearingRowItem[],
  deadlines: DeadlineRowItem[],
  expresses: ExpressItem[],
  memos: MemoRowItem[],
  multiProc: boolean,
  canManage: boolean,
  isPending: boolean,
  handleToggle: (id: string) => void,
  handleDeleteDeadline: (id: string) => void,
  handleDeleteHearing: (id: string) => void,
  handleDeleteExpress: (id: string) => void,
  handleDeleteMemo: (id: string) => void
) {
  switch (filter) {
    case "hearing":
      return hearings.map((h) => (
        <HearingRow
          key={h.id}
          h={h}
          multiProc={multiProc}
          onDelete={() => handleDeleteHearing(h.id)}
          canManage={canManage}
        />
      ));
    case "deadline":
      return deadlines.map((d) => (
        <DeadlineRow
          key={d.id}
          d={d}
          multiProc={multiProc}
          onToggle={() => handleToggle(d.id)}
          onDelete={() => handleDeleteDeadline(d.id)}
          pending={isPending}
          canManage={canManage}
        />
      ));
    case "express":
      return expresses.map((e) => (
        <ExpressRow
          key={e.id}
          item={e}
          onDelete={() => handleDeleteExpress(e.id)}
          canManage={canManage}
        />
      ));
    case "memo":
      return memos.map((m) => (
        <MemoRow
          key={m.id}
          memo={m}
          multiProc={multiProc}
          onDelete={() => handleDeleteMemo(m.id)}
          canManage={canManage}
        />
      ));
  }
}

function FilterTabs({ filters, filter, setFilter }: { filters: ReturnType<typeof buildFilters>; filter: ImportantFilter; setFilter: (f: ImportantFilter) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-0.5 rounded-md border border-border bg-background p-0.5">
      {filters.map((f) => (
        <button
          key={f.value}
          type="button"
          onClick={() => setFilter(f.value)}
          className={cn(
            "rounded px-2 py-0.5 text-[11px] transition-colors",
            filter === f.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {f.label}
          <span className="ml-1 font-mono text-[10px] tabular opacity-75">
            {f.count}
          </span>
        </button>
      ))}
    </div>
  );
}

function EmptyState({ currentLabel }: { currentLabel: string }) {
  return (
    <p className="flex flex-1 items-center justify-center px-4 py-6 text-center text-xs text-muted-foreground">
      Chưa có {currentLabel}
    </p>
  );
}

function DeleteHandlers({ isPending, startTransition, toast }: {
  isPending: boolean;
  startTransition: (cb: () => void) => void;
  toast: typeof import("sonner").toast;
}) {
  const handleDeleteDeadline = (id: string) => {
    if (!confirm("Xóa thời hạn này?")) return;
    startTransition(async () => {
      try {
        await deleteDeadline(id);
        toast.success("Đã xóa");
      } catch {
        toast.error("Xóa thất bại");
      }
    });
  };

  const handleDeleteHearing = (id: string) => {
    if (!confirm("Xóa biên bản xét xử này?")) return;
    startTransition(async () => {
      try {
        await deleteHearing(id);
        toast.success("Đã xóa");
      } catch {
        toast.error("Xóa thất bại");
      }
    });
  };

  const handleDeleteExpress = (id: string) => {
    if (!confirm("Xóa biên bản chuyển phát này?")) return;
    startTransition(async () => {
      try {
        await deleteExpressAction({ id });
        toast.success("Đã xóa");
      } catch {
        toast.error("Xóa thất bại");
      }
    });
  };

  const handleDeleteMemo = (id: string) => {
    startTransition(async () => {
      try {
        await deleteProcedureMemo(id);
      } catch {
        toast.error("Xóa thất bại");
      }
    });
  };

  return { handleDeleteDeadline, handleDeleteHearing, handleDeleteExpress, handleDeleteMemo };
}

export function ImportantItemsCard({
  matterId,
  procedures,
  currentProcedureId,
  expresses,
  canManage
}: {
  matterId: string;
  procedures: ProcedureWithChildren[];
  currentProcedureId: string;
  expresses: ExpressItem[];
  canManage: boolean;
}) {
  const multiProc = procedures.length > 1;
  const procOptions = procedures.map((p) => ({ id: p.id, label: procLabelOf(p) }));

  const hearings: HearingRowItem[] = procedures.flatMap((p) =>
    p.hearings.map((h) => ({ ...h, procLabel: procLabelOf(p) }))
  );
  const deadlines: DeadlineRowItem[] = procedures.flatMap((p) =>
    p.deadlines.map((d) => ({ ...d, procLabel: procLabelOf(p) }))
  );
  const memos: MemoRowItem[] = procedures
    .flatMap((p) => p.memos.map((m) => ({ ...m, procLabel: procLabelOf(p) })))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const [isPending, startTransition] = useTransition();
  const [filter, setFilter] = useState<ImportantFilter>("hearing");
  const [addOpen, setAddOpen] = useState(false);
  const [addType, setAddType] = useState<ImportantFilter>("hearing");

  function handleToggle(id: string) {
    startTransition(async () => {
      try {
        await toggleDeadlineCompleted(id);
      } catch {
        toast.error("Thao tác thất bại");
      }
    });
  }

  const { handleDeleteDeadline, handleDeleteHearing, handleDeleteExpress, handleDeleteMemo } =
    DeleteHandlers({ isPending, startTransition, toast });

  const filters = buildFilters(hearings, deadlines, expresses, memos);
  const total = hearings.length + deadlines.length + expresses.length + memos.length;
  const currentCount = filters.find((f) => f.value === filter)?.count ?? 0;
  const currentLabel = filters.find((f) => f.value === filter)?.label ?? "Quan trọng";

  function openAddDialog() {
    setAddType(filter);
    setAddOpen(true);
  }

  return (
    <section className="flex h-full flex-col rounded-lg border border-border bg-card">
      <header className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-[13px] font-medium">
            <AlertTriangle className="h-3.5 w-3.5 text-[#FBBF24]" />
            Quan trọng
            <span className="ml-1 font-mono text-[11px] text-muted-foreground tabular">
              {total}
            </span>
          </span>
          <FilterTabs filters={filters} filter={filter} setFilter={setFilter} />
        </div>
        {canManage && (
          <Button
            size="sm"
            onClick={openAddDialog}
            className="h-6 gap-0.5 px-2 text-[11px]"
          >
            <Plus className="h-2.5 w-2.5" />
            Thêm
          </Button>
        )}
      </header>

      {currentCount === 0 ? (
        <EmptyState currentLabel={currentLabel} />
      ) : (
        <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto px-4 py-2">
          {renderList(
            filter,
            hearings,
            deadlines,
            expresses,
            memos,
            multiProc,
            canManage,
            isPending,
            handleToggle,
            handleDeleteDeadline,
            handleDeleteHearing,
            handleDeleteExpress,
            handleDeleteMemo
          )}
        </ul>
      )}

      {canManage && (
        <ImportantItemDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          matterId={matterId}
          defaultType={addType}
          procedures={procOptions}
          defaultProcedureId={currentProcedureId}
          hearingCounts={Object.fromEntries(procedures.map((p) => [p.id, p.hearings.length]))}
          proceduresDetail={Object.fromEntries(
            procedures.map((p) => [
              p.id,
              { handlingAgency: p.handlingAgency, panel: p.panel, jurisdiction: p.jurisdiction }
            ])
          )}
        />
      )}
    </section>
  );
}