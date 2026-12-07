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
 * v0.20: Xuất báo cáo xlsx cho văn phòng
 *
 * 3 sheet: Danh sách vụ án (Nhận mới kỳ này) / Chi tiết thu (RECEIVED kỳ này) / Sản lượng luật sư (Tập hợp kỳ này)
 */
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { matterCategoryLabel, matterStatusLabel } from "@/lib/enums";
import type { ReportPeriod } from "./queries";
import { getReportData } from "./queries";

const isoDate = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");
const orEmpty = (v?: string | null) => v ?? "";

const MATTERS_COLUMNS = [
  { header: "Mã vụ án", key: "code", width: 14 },
  { header: "Tiêu đề", key: "title", width: 36 },
  { header: "Loại", key: "category", width: 8 },
  { header: "Nguyên cáo", key: "cause", width: 18 },
  { header: "Khách hàng", key: "client", width: 18 },
  { header: "Luật sư phụ trách", key: "owner", width: 10 },
  { header: "Trạng thái", key: "status", width: 10 },
  { header: "Ngày nhận", key: "createdAt", width: 12 },
  { header: "Ngày kết thúc", key: "closedAt", width: 12 },
  { header: "Ngày lưu trữ", key: "archivedAt", width: 12 }
];

const FEES_COLUMNS = [
  { header: "Ngày thu", key: "occurredAt", width: 12 },
  { header: "Số tiền", key: "amount", width: 14 },
  { header: "Khách hàng", key: "client", width: 18 },
  { header: "Mã vụ án", key: "matterCode", width: 14 },
  { header: "Tiêu đề vụ án", key: "matterTitle", width: 36 },
  { header: "Luật sư phụ trách", key: "owner", width: 10 },
  { header: "Bên trả", key: "payer", width: 18 },
  { header: "Số hóa đơn", key: "invoiceNo", width: 18 },
  { header: "Hình thức thu", key: "method", width: 12 }
];

const LAWYER_COLUMNS = [
  { header: "Luật sư", key: "name", width: 12 },
  { header: "Nhận mới kỳ này", key: "owned", width: 12 },
  { header: "Đã kết thúc kỳ này", key: "closed", width: 12 },
  { header: "Số thu kỳ này", key: "received", width: 18 }
];

const DEBT_COLUMNS = [
  { header: "Khách hàng", key: "name", width: 24 },
  { header: "Có thu", key: "receivable", width: 14 },
  { header: "Đã thu", key: "received", width: 14 },
  { header: "Còn thiếu", key: "balance", width: 14 }
];

type Row = Record<string, string | number>;

/** Tạo sheet chuẩn: cột + rows + bold header + format số cho các cột tiền. */
function addSheet(
  wb: ExcelJS.Workbook,
  name: string,
  columns: { header: string; key: string; width: number }[],
  rows: Row[],
  numericCols: string[] = []
) {
  const sheet = wb.addWorksheet(name);
  sheet.columns = columns;
  for (const row of rows) sheet.addRow(row);
  sheet.getRow(1).font = { bold: true };
  for (const key of numericCols) sheet.getColumn(key).numFmt = "#,##0.00";
}

const MATTER_SELECT = {
  internalCode: true,
  title: true,
  category: true,
  status: true,
  createdAt: true,
  closedAt: true,
  archivedAt: true,
  owner: { select: { name: true } },
  primaryClient: { select: { name: true } },
  cause: { select: { name: true } }
} as const;

async function queryMatters(period: ReportPeriod) {
  return prisma.matter.findMany({
    where: { createdAt: { gte: period.start, lt: period.end }, deletedAt: null },
    select: MATTER_SELECT,
    orderBy: { createdAt: "asc" }
  });
}

function matterRow(m: Awaited<ReturnType<typeof queryMatters>>[number]): Row {
  return {
    code: m.internalCode,
    title: m.title,
    category: matterCategoryLabel[m.category],
    cause: orEmpty(m.cause?.name),
    client: orEmpty(m.primaryClient?.name),
    owner: orEmpty(m.owner?.name),
    status: matterStatusLabel[m.status],
    createdAt: isoDate(m.createdAt),
    closedAt: isoDate(m.closedAt),
    archivedAt: isoDate(m.archivedAt)
  };
}

const FEE_SELECT = {
  occurredAt: true,
  amount: true,
  payerOrPayee: true,
  invoiceNo: true,
  method: true,
  matter: {
    select: {
      internalCode: true,
      title: true,
      primaryClient: { select: { name: true } },
      owner: { select: { name: true } }
    }
  }
} as const;

async function queryFees(period: ReportPeriod) {
  return prisma.feeEntry.findMany({
    where: { type: "RECEIVED", occurredAt: { gte: period.start, lt: period.end } },
    select: FEE_SELECT,
    orderBy: { occurredAt: "asc" }
  });
}

function feeRow(f: Awaited<ReturnType<typeof queryFees>>[number]): Row {
  return {
    occurredAt: isoDate(f.occurredAt),
    amount: Number(f.amount),
    client: orEmpty(f.matter?.primaryClient?.name),
    matterCode: orEmpty(f.matter?.internalCode),
    matterTitle: orEmpty(f.matter?.title),
    owner: orEmpty(f.matter?.owner?.name),
    payer: orEmpty(f.payerOrPayee),
    invoiceNo: orEmpty(f.invoiceNo),
    method: f.method ?? ""
  };
}

export async function buildReportWorkbook(period: ReportPeriod): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "LawLink";
  wb.created = new Date();

  const matters = await queryMatters(period);
  addSheet(wb, "Danh sách vụ án", MATTERS_COLUMNS, matters.map(matterRow));

  const fees = await queryFees(period);
  addSheet(wb, "Chi tiết thu", FEES_COLUMNS, fees.map(feeRow), ["amount"]);

  const data = await getReportData(period);
  const lawyerRows = data.byLawyer.map((r) => ({
    name: r.name,
    owned: r.ownedCount,
    closed: r.closedCount,
    received: r.receivedAmount
  }));
  addSheet(wb, "Sản lượng luật sư", LAWYER_COLUMNS, lawyerRows, ["received"]);

  addSheet(wb, "Công nợ khách hàng", DEBT_COLUMNS, data.byClientReceivable, ["receivable", "received", "balance"]);

  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}
