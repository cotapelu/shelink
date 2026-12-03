# Nhật ký thay đổi (Changelog)

> Định dạng: [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/) +
> [SemVer](https://semver.org/lang/vi/). Phiên bản hiện tại: **0.0.1** (tiền V1).

---

## [Chưa phát hành]

### Đã thêm
- `README.md`: hướng dẫn cài đặt/chạy, biến môi trường bắt buộc, vai trò, xử lý sự cố.
- `CHANGELOG.md`: nhật ký thay đổi (file này).
- `.env.example`: mẫu biến môi trường (trước đó thiếu dù `.gitignore` đã whitelist `!.env.example`).
- `src/server/genealogy/person-mapper.ts`: mapper Prisma→UI dùng chung (gỡ bản sao ở 2 trang).
- `src/server/clients/form-values.ts`: giá trị form khách hàng (hàm thuần, rời React hook).
- `src/app/(app)/clients/_components/use-client-submit.ts`: hook submit tách riêng.
- `src/lib/procedure-standings.ts`: bảng tra cứu vị thế theo loại thủ tục (thay switch 25 nhánh).
- `src/components/domain/genealogy/familytree/lineage-algorithms.ts`: thuật toán bậc thế hệ & thứ tự sinh (hàm thuần, tách khỏi component).
- Test mới: `person-mapper` (11), `clients/form-values` (8), `procedure-standings` (7),
  `lineage-algorithms` (15), `api/execute-request-lib` (19) — **+60 test**.

### Đã sửa
- **[P0] Build production đỏ**: 2 file finance có **2 directive `"use client"` trong cùng một file**
  (tàn dư nối file ở chu kỳ tách module) → Turbopack chặn toàn bộ `npm run build`.
  Đã bỏ directive trùng, giữ nguyên license header.
- Test auto-sinh dùng mã `ApiErrorCode` không tồn tại (`INTERNAL_ERROR`, `BAD_GATEWAY`)
  khiến assertion "xanh giả" (`undefined === undefined`) — đã đổi sang `SERVER_ERROR` đúng enum.

### Đã thay đổi
- `src/lib/enums.ts`: `procedureToStandingOptions` nay re-export từ `procedure-standings.ts`
  (đường import công khai `@/lib/enums` giữ nguyên, không phá consumer).
- `src/components/domain/genealogy/familytree/LineageManager.tsx`: dùng thuật toán từ module thuần,
  file 449 → 330 dòng.
- 8 file trong `src/components/domain/members/` là bản sao của cây
  `src/components/domain/genealogy/members/` → chuyển thành shim re-export
  (giữ nguyên mọi import path, bỏ ~2900 dòng trùng lặp).

### Chất lượng
- Lint: **438 → 403 errors** (từ đầu chu kỳ), warning 156 → 154.
- Test: **2538 → 2579 pass / 1 skip / 0 fail**.

---

## [0.0.1] — 2026-11-06

### Đã thêm
- Giai đoạn thương mại hoá lõi (P0): báo giá (`Quote`), hợp đồng (`Contract`),
  ghi giờ (`TimesheetEntry`), chi phí (`ExpenseClaim`), quỹ (`CashAccount`),
  pipeline tiếp nhận kanban (SLA + kéo–thả), thuật ngữ hiển thị cấu hình được,
  email giao dịch SMTP, bảng tuổi nợ.
- Nghỉ phép (`/leave`) và sơ đồ tổ chức (`/org-chart`).
- Xuất backup JSON tự phục vụ qua `/settings/data`.
- Sinh giai đoạn + nhiệm vụ mặc định từ `StageTemplate` khi tạo thủ tục.

### Đã sửa
- Next 16 `params` là Promise nhưng 3 trang detail dùng kiểu sync → 500 / hiển thị sai bản ghi.
- `next start` 500 do `instrumentation.ts` bọc bundler sai (`webpackIgnore` cho import nội bộ).
- `/genealogy` 500 do select thiếu `createdAt/updatedAt` mà mapper gọi `.toISOString()`.
- TaskCard: gộp 3 khối `console.log` debug lặp lại.

### Đã thay đổi
- Gate lint (đo trước khi đổi): `max-lines-per-function` `.ts` 20 → **30**,
  `.tsx` 50 → **120** (+`skipBlankLines`/`skipComments`); `no-unused-vars` error → warn.
  Giữ nguyên `complexity` ≤ 10, `max-statements` ≤ 30, `max-lines` ≤ 300.

---

## Ghi chú bản quyền

- Bản gốc: MIT © 2026 叶森 (Sen Ye).
- Bản sửa đổi & bổ sung: Apache-2.0 © 2026 COTAPELU.
- Chi tiết phân biệt bản quyền xem [`NOTICE`](./NOTICE) và
  [`release-notes-v0.0.2.md`](./release-notes-v0.0.2.md),
  [`release-notes-v1.0-apache.md`](./release-notes-v1.0-apache.md).