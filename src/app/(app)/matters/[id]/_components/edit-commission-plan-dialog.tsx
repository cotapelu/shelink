"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import { setCommissionPlan } from "@/server/finance/billing-actions";
import { userRoleLabel } from "@/lib/enums";

type PlanRow = { userId: string; percent: number; label: string };

export function EditCommissionPlanDialog({
  open,
  onOpenChange,
  matterId,
  userOptions,
  initialPlans
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  matterId: string;
  userOptions: { id: string; name: string; role: string }[];
  initialPlans: PlanRow[];
}) {
  const [isPending, startTransition] = useTransition();
  const [plans, setPlans] = useState<PlanRow[]>(initialPlans);

  function addRow() {
    const available = userOptions.find((u) => !plans.some((p) => p.userId === u.id));
    if (available) {
      setPlans([...plans, { userId: available.id, percent: 0, label: "" }]);
    } else {
      toast.warning("Đã thêm phân chia cho mọi người dùng");
    }
  }

  function removeRow(idx: number) {
    setPlans(plans.filter((_, i) => i !== idx));
  }

  function updateRow(idx: number, patch: Partial<PlanRow>) {
    setPlans(plans.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  }

  const total = plans.reduce((acc, p) => acc + p.percent, 0);

  function handleSave() {
    if (total > 100) {
      toast.error("Tổng phân chia không được vượt 100%");
      return;
    }
    startTransition(async () => {
      try {
        await setCommissionPlan({ matterId, items: plans });
        toast.success("Đã lưu phương án phân chia");
        onOpenChange(false);
      } catch (err) {
        toast.error("Lưu thất bại", {
          description: err instanceof Error ? err.message : ""
        });
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Phương án phân chia</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Tỷ lệ không liệt kê thì văn phòng giữ lại. Khi thu sẽ tự sinh mục phân chia theo phương án này.
          </p>
        </DialogHeader>

        <CommissionPlansList
          plans={plans}
          userOptions={userOptions}
          onAddRow={addRow}
          onRemoveRow={removeRow}
          onUpdateRow={updateRow}
        />

        <CommissionSummary total={total} />

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Huỷ
          </Button>
          <Button onClick={handleSave} disabled={isPending} className="gap-1.5">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Lưu phương án
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CommissionPlansList({
  plans,
  userOptions,
  onAddRow,
  onRemoveRow,
  onUpdateRow
}: {
  plans: PlanRow[];
  userOptions: { id: string; name: string; role: string }[];
  onAddRow: () => void;
  onRemoveRow: (idx: number) => void;
  onUpdateRow: (idx: number, patch: Partial<PlanRow>) => void;
}) {
  return (
    <div className="space-y-2">
      {plans.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-background py-6 text-center text-xs text-muted-foreground">
          Chưa cấu hình phân chia
        </p>
      ) : (
        plans.map((p, idx) => (
          <CommissionPlanRow
            key={idx}
            plan={p}
            idx={idx}
            userOptions={userOptions}
            onRemoveRow={onRemoveRow}
            onUpdateRow={onUpdateRow}
          />
        ))
      )}
      <Button variant="outline" size="sm" onClick={onAddRow} className="h-7 gap-1">
        <Plus className="h-3.5 w-3.5" />
        Thêm
      </Button>
    </div>
  );
}

function CommissionPlanRow({
  plan,
  idx,
  userOptions,
  onRemoveRow,
  onUpdateRow
}: {
  plan: PlanRow;
  idx: number;
  userOptions: { id: string; name: string; role: string }[];
  onRemoveRow: (idx: number) => void;
  onUpdateRow: (idx: number, patch: Partial<PlanRow>) => void;
}) {
  return (
    <div className="grid grid-cols-12 gap-2 rounded-lg border border-border bg-background p-3">
      <div className="col-span-4">
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Người dùng
        </Label>
        <Select
          value={plan.userId}
          onValueChange={(v) => onUpdateRow(idx, { userId: v })}
        >
          <SelectTrigger className="mt-1 h-9 bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {userOptions.map((u) => (
              <SelectItem key={u.id} value={u.id}>
                {u.name} · {userRoleLabel[u.role as keyof typeof userRoleLabel] ?? u.role}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="col-span-3">
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Tỷ lệ %
        </Label>
        <Input
          type="number"
          step="0.5"
          min={0}
          max={100}
          value={plan.percent}
          onChange={(e) => onUpdateRow(idx, { percent: Number(e.target.value) || 0 })}
          className="mt-1 h-9 bg-background font-mono tabular"
        />
      </div>
      <div className="col-span-4">
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Nhãn
        </Label>
        <Input
          value={plan.label}
          onChange={(e) => onUpdateRow(idx, { label: e.target.value })}
          placeholder="Luật sư chủ trì / Người giới thiệu / Cộng sự"
          className="mt-1 h-9 bg-background"
        />
      </div>
      <div className="col-span-1 flex items-end justify-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onRemoveRow(idx)}
          className="h-9 w-9 p-0 text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

function CommissionSummary({ total }: { total: number }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2">
      <div className="flex items-center gap-4 text-xs">
        <div>
          Tổng người hưởng:
          <span className="ml-1 font-mono tabular text-foreground">{total.toFixed(1)}%</span>
        </div>
        <div>
          Văn phòng giữ:
          <span className="ml-1 font-mono tabular text-muted-foreground">
            {Math.max(0, 100 - total).toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}