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
 * Một dòng yêu cầu xuất hóa đơn — CHUYỂN NGUYÊN KHỐI từ `invoice-management.tsx`
 * (CYCLE-AUTO-74), rồi tách tiếp 4 khối con (CYCLE-AUTO-78) để về ≤120 dòng / cx ≤10.
 * Arrow gốc: 155 dòng / cx 32.
 */

/** Huy hiệu trạng thái + icon tương ứng */
function StatusBadge({ status, color }: { status: string; color: string }) {
  const Icon =
    status === "PENDING"
      ? Clock
      : status === "ISSUED" || status === "APPROVED"
        ? CheckCircle2
        : XCircle;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium"
      style={{ borderColor: `${color}50`, color }}
    >
      <Icon className="h-3 w-3" />
      {invoiceRequestStatusLabel[status as keyof typeof invoiceRequestStatusLabel]}
    </span>
  );
}

/** Liên kết vụ án; không liên kết thì hiện lý do (nếu có) */
function MatterLink({ matter, noMatterReason }: {
  matter: { id: string; internalCode: string; title: string } | null;
  noMatterReason: string | null;
}) {
  if (matter) {
    return (
      <Link
        href={`/matters/${matter.id}`}
        className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
      >
        <span className="font-mono">{matter.internalCode}</span>
        <span>·</span>
        <span className="truncate">{matter.title}</span>
      </Link>
    );
  }
  return (
    <div className="mt-0.5 text-xs text-amber-600" title={noMatterReason ?? ""}>
      Không liên kết vụ án{noMatterReason ? ` · ${noMatterReason}` : ""}
    </div>
  );
}

/**
 * 6 yếu tố hóa đơn GTGT (v0.42) — kế toán mở trực tiếp từ danh sách.
 * Chỉ hiện khi đã nhập ít nhất loại hóa đơn hoặc đơn vị mua.
 */
/** Một cặp “nhãn: giá trị” trong khối thông tin hóa đơn */
function PairLine({ label, value, mono }: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <span>
      {label ? `${label}: ` : ""}
      {mono ? <span className="font-mono">{value}</span> : <span>{value}</span>}
    </span>
  );
}

type InfoPair = { label: string; value: string; mono?: boolean };

/** Các cặp hiển thị luôn có (loại HĐ, khoản mục, đơn vị mua, mã số thuế) */
function buildInvoiceTextPairs(r: InvoiceRequestRow): InfoPair[] {
  const pairs: InfoPair[] = [];
  if (r.invoiceType) pairs.push({ label: "", value: INVOICE_TYPE_LABEL[r.invoiceType] });
  if (r.invoiceItem) pairs.push({ label: "Khoản mục", value: INVOICE_ITEM_LABEL[r.invoiceItem] });
  if (r.buyerName) pairs.push({ label: "Đơn vị mua", value: r.buyerName });
  if (r.buyerTaxNo) pairs.push({ label: "Mã số thuế", value: r.buyerTaxNo, mono: true });
  return pairs;
}

/** Các cặp chỉ có với hóa đơn GTGT (địa chỉ/điện thoại/ngân hàng/số TK) */
function buildSpecialPairs(r: InvoiceRequestRow): InfoPair[] {
  if (r.invoiceType !== "SPECIAL") return [];
  const pairs: InfoPair[] = [];
  if (r.buyerAddress) pairs.push({ label: "Địa chỉ", value: r.buyerAddress });
  if (r.buyerPhone) pairs.push({ label: "Điện thoại", value: r.buyerPhone });
  if (r.buyerBank) pairs.push({ label: "Ngân hàng", value: r.buyerBank });
  if (r.buyerBankAccount) pairs.push({ label: "Số tài khoản", value: r.buyerBankAccount });
  return pairs;
}

function InvoiceInfo({ r }: { r: InvoiceRequestRow }) {
  if (!r.buyerName && !r.invoiceType) return null;
  const textPairs = buildInvoiceTextPairs(r);
  const specialPairs = buildSpecialPairs(r);

  return (
    <div className="mt-1 rounded-md border border-border bg-muted/30 px-2.5 py-1.5 text-[11px] text-muted-foreground">
      <div>
        {textPairs.map((pair, i) => (
          <span key={i}>
            {i > 0 ? " · " : null}
            <PairLine {...pair} />
          </span>
        ))}
      </div>
      {specialPairs.length > 0 && (
        <div className="mt-0.5">
          {specialPairs.map((pair, i) => (
            <span key={i}>
              {i > 0 ? "　" : null}
              <PairLine {...pair} />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Chứng từ đính kèm của yêu cầu */
function EvidenceDocs({ docs }: { docs: InvoiceRequestRow["evidenceDocs"] }) {
  if (docs.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {docs.map((doc) => (
        <a
          key={doc.id}
          href={`/api/documents/${doc.id}/download`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex max-w-64 items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
        >
          <FileText className="h-3 w-3 shrink-0" />
          <span className="truncate">{doc.name}</span>
        </a>
      ))}
    </div>
  );
}

/** Cột nút bên phải: tệp đính kèm + hành động theo trạng thái */
function RowActions({ r, canApprove, onReject, onProcess }: {
  r: InvoiceRequestRow;
  canApprove: boolean;
  onReject: (r: InvoiceRequestRow) => void;
  onProcess: (r: InvoiceRequestRow) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      {r.contractScan && (
        <a
          href={`/api/documents/${r.contractScan.id}/download`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
        >
          <FileCheck2 className="h-3 w-3" />
          Hợp đồng cũ
        </a>
      )}
      {r.invoiceFile && (
        <a
          href={`/api/documents/${r.invoiceFile.id}/download`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded border border-primary/40 bg-primary/15 px-2 py-1 text-[11px] text-primary"
        >
          <Download className="h-3 w-3" />
          Hóa đơn điện tử
        </a>
      )}
      {canApprove && r.status === "PENDING" && (
        <>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onReject(r)}
            className="h-7 border-destructive/40 text-destructive hover:bg-destructive/10"
          >
            Từ chối
          </Button>
          <Button size="sm" onClick={() => onProcess(r)} className="h-7">
            Xử lý
          </Button>
        </>
      )}
      {canApprove && r.status === "APPROVED" && (
        <Button size="sm" onClick={() => onProcess(r)} className="h-7">
          Bù hóa đơn
        </Button>
      )}
    </div>
  );
}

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
"use client";

import Link from "next/link";
import { Clock, CheckCircle2, XCircle, Download, FileCheck2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  invoiceRequestStatusLabel,
  invoiceRequestStatusColor
} from "@/lib/enums";
import { formatCurrency } from "@/lib/utils";
import type { InvoiceRequestRow } from "./finance-view";

const INVOICE_TYPE_LABEL = {
  PLAIN: "Hóa đơn thường",
  SPECIAL: "Hóa đơn GTGT"
} as const;

const INVOICE_ITEM_LABEL = {
  LAWYER_FEE: "Phí luật sư",
  CONSULTING_FEE: "Phí tư vấn",
  AGENCY_FEE: "Phí đại diện",
  OTHER: "Dịch vụ pháp lý khác"
} as const;

export function InvoiceRequestRowItem({ r, canApprove, onReject, onProcess }: {
  r: InvoiceRequestRow;
  canApprove: boolean;
  onReject: (r: InvoiceRequestRow) => void;
  onProcess: (r: InvoiceRequestRow) => void;
}) {
  const color = invoiceRequestStatusColor[r.status];
  return (
    <li className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-popover/30">
      <StatusBadge status={r.status} color={color} />
      <div className="flex-1 overflow-hidden">
        <div className="flex items-center gap-2">
          <span className="font-mono text-base tabular font-semibold text-foreground">
            {formatCurrency(Number(r.amount))}
          </span>
          {r.title && <span className="text-sm text-muted-foreground">· {r.title}</span>}
        </div>

        <MatterLink matter={r.matter} noMatterReason={r.noMatterReason} />

        <div className="mt-1 text-[11px] text-muted-foreground">
          Người yêu cầu: {r.requestedBy.name} ·{" "}
          {new Date(r.requestedAt).toLocaleString("vi-VN", {
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
          })}
          {r.requestNote && <> · Ghi chú: {r.requestNote}</>}
        </div>

        <InvoiceInfo r={r} />
        <EvidenceDocs docs={r.evidenceDocs} />

        {r.processNote && (
          <div className="mt-1 text-[11px] text-destructive/80">
            Ghi chú kế toán: {r.processNote}
          </div>
        )}
      </div>
      <RowActions r={r} canApprove={canApprove} onReject={onReject} onProcess={onProcess} />
    </li>
  );
}
