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
 * (CYCLE-AUTO-74). Không viết lại thân arrow: chỉ tách component.
 * Arrow gốc: 155 dòng / cx 32.
 */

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
import type { InvoiceRequestStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import {
  invoiceRequestStatusLabel,
  invoiceRequestStatusColor
} from "@/lib/enums";
import { formatCurrency, cn } from "@/lib/utils";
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
        const Icon =
          r.status === "PENDING"
            ? Clock
            : r.status === "ISSUED" || r.status === "APPROVED"
              ? CheckCircle2
              : XCircle;
        return (
          <li
            key={r.id}
            className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-popover/30"
          >
            <span
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium"
              style={{ borderColor: `${color}50`, color }}
            >
              <Icon className="h-3 w-3" />
              {invoiceRequestStatusLabel[r.status]}
            </span>
            <div className="flex-1 overflow-hidden">
              <div className="flex items-center gap-2">
                <span className="font-mono text-base tabular font-semibold text-foreground">
                  {formatCurrency(Number(r.amount))}
                </span>
                {r.title && (
                  <span className="text-sm text-muted-foreground">· {r.title}</span>
                )}
              </div>
              {r.matter ? (
                <Link
                  href={`/matters/${r.matter.id}`}
                  className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
                >
                  <span className="font-mono">{r.matter.internalCode}</span>
                  <span>·</span>
                  <span className="truncate">{r.matter.title}</span>
                </Link>
              ) : (
                <div className="mt-0.5 text-xs text-amber-600" title={r.noMatterReason ?? ""}>
                  Không liên kết vụ án{r.noMatterReason ? ` · ${r.noMatterReason}` : ""}
                </div>
              )}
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
              {/* v0.42 Thông tin hóa đơn (6 yếu tố hóa đơn GTGT để kế toán mở trực tiếp) */}
              {(r.buyerName || r.invoiceType) && (
                <div className="mt-1 rounded-md border border-border bg-muted/30 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                  <div>
                    <span className="text-foreground/70">
                      {r.invoiceType ? INVOICE_TYPE_LABEL[r.invoiceType] : "Hóa đơn"}
                    </span>
                    {r.invoiceItem && <> · Khoản mục: {INVOICE_ITEM_LABEL[r.invoiceItem]}</>}
                    {r.buyerName && <> · Đơn vị mua: {r.buyerName}</>}
                    {r.buyerTaxNo && (
                      <> · Mã số thuế: <span className="font-mono">{r.buyerTaxNo}</span></>
                    )}
                  </div>
                  {r.invoiceType === "SPECIAL" &&
                    (r.buyerBank ||
                      r.buyerBankAccount ||
                      r.buyerAddress ||
                      r.buyerPhone) && (
                      <div className="mt-0.5">
                        {r.buyerAddress && <>Địa chỉ: {r.buyerAddress}　</>}
                        {r.buyerPhone && <>Điện thoại: {r.buyerPhone}　</>}
                        {r.buyerBank && <>Ngân hàng: {r.buyerBank}　</>}
                        {r.buyerBankAccount && (
                          <>Số tài khoản: <span className="font-mono">{r.buyerBankAccount}</span></>
                        )}
                      </div>
                    )}
                </div>
              )}
              {r.evidenceDocs.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {r.evidenceDocs.map((doc) => (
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
              )}
              {r.processNote && (
                <div className="mt-1 text-[11px] text-destructive/80">
                  Ghi chú kế toán: {r.processNote}
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {r.contractScan && (
                <a
                  href={`/api/documents/${r.contractScan.id}/download`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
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
                  className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/15 px-2 py-1 text-[11px] text-primary"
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
                  <Button
                    size="sm"
                    onClick={() => onProcess(r)}
                    className="h-7"
                  >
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
          </li>
          
  );
}
