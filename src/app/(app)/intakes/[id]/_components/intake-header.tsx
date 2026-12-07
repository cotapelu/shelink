/*
 * Phần đầu trang chi tiết tiếp nhận: breadcrumb, tiêu đề, badge trạng thái,
 * thông tin tóm tắt, mô tả, lý do từ chối.
 */
import Link from "next/link";
import { ArrowLeft, FileText, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { matterCategoryLabel, matterCategoryColor, intakeStatusLabel } from "@/lib/enums";
import { IntakeActions } from "./intake-actions";
import type { ReactNode } from "react";
import type { getIntakeById } from "@/server/intakes/actions";

export type IntakeDetail = NonNullable<Awaited<ReturnType<typeof getIntakeById>>>;
type IntakeClient = IntakeDetail["client"];

const orDash = (v?: string | null) => v ?? "—";

function MatterConvertedBadge({ matter }: { matter: IntakeDetail["matter"] }) {
  if (!matter) return null;
  return (
    <Link
      href={`/matters/${matter.id}`}
      className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs text-primary hover:bg-primary/15"
    >
      Đã chuyển thành vụ án {matter.internalCode} →
    </Link>
  );
}

function ClientNameCell({ client }: { client: IntakeClient }) {
  if (!client) return <>—</>;
  return (
    <Link href={`/clients/${client.id}`} className="text-primary hover:underline">
      {client.name}
    </Link>
  );
}

function SummaryGrid({ intake, createdByName }: { intake: IntakeDetail; createdByName?: string | null }) {
  return (
    <dl className="grid grid-cols-2 gap-4 text-sm md:grid-cols-5">
      <InfoItem label="Nguyên nhân">{orDash(intake.cause?.name ?? intake.causeFreeText)}</InfoItem>
      <InfoItem label="Người tạo">{orDash(createdByName)}</InfoItem>
      <InfoItem label="Luật sư chủ trì">{orDash(intake.ownerUser?.name)}</InfoItem>
      <InfoItem label="Khách hàng">
        <ClientNameCell client={intake.client} />
      </InfoItem>
      <InfoItem label="Ngày tiếp nhận">
        {new Date(intake.receivedAt).toLocaleDateString("vi-VN")}
      </InfoItem>
    </dl>
  );
}

function DeclinedNotice({ reason }: { reason: string }) {
  return (
    <>
      <Separator className="my-5" />
      <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm">
        <div className="mb-1 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-destructive">
          <AlertTriangle className="h-3.5 w-3.5" />
          Lý do không tiếp nhận
        </div>
        <p className="text-foreground/90">{reason}</p>
      </div>
    </>
  );
}

export function IntakeHeader({ intake, createdByName }: { intake: IntakeDetail; createdByName?: string | null }) {
  const isTerminal = intake.status === "CONVERTED" || intake.status === "DECLINED";
  return (
    <>
      <div>
        <Link
          href="/intakes"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về danh sách tiếp nhận
        </Link>
      </div>

      <header className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex-1">
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
              <FileText className="h-5 w-5 text-primary" />
              {intake.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs"
                style={{
                  borderColor: `${matterCategoryColor[intake.category]}40`,
                  color: matterCategoryColor[intake.category]
                }}
              >
                {matterCategoryLabel[intake.category]}
              </span>
              <Badge variant="outline" className="text-[10px]">
                {intakeStatusLabel[intake.status]}
              </Badge>
              <MatterConvertedBadge matter={intake.matter} />
            </div>
          </div>

          {!isTerminal && <IntakeActions intakeId={intake.id} status={intake.status} />}
        </div>

        <Separator className="my-5" />

        <SummaryGrid intake={intake} createdByName={createdByName} />

        {intake.description && (
          <>
            <Separator className="my-5" />
            <div>
              <div className="mb-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                Mô tả
              </div>
              <p className="whitespace-pre-wrap text-sm text-foreground/90">{intake.description}</p>
            </div>
          </>
        )}

        {intake.declinedReason && <DeclinedNotice reason={intake.declinedReason} />}
      </header>
    </>
  );
}

function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}
