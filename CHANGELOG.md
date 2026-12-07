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

### Đã thêm (phiên 2026-12-07)
- **Phiếu yêu cầu khách hàng (ticket)**: `/tickets` (danh sách + lọc trạng thái) và `/tickets/[id]`
  (chi tiết + bình luận nội bộ/khách), điều hướng sidebar "Phiếu yêu cầu". Model
  `ClientTicket` / `TicketComment` / `ClientSatisfaction` + mã `TKT-{NĂM}-{4 số}`.
  CSAT/NPS: ghi nhận/xóa/liệt kê theo khách hàng (`server/tickets/csat-actions.ts`).
- `docs/DATA-MODEL.md` §4.34 (ticket + CSAT); PRD/TODO cập nhật TD-A5 ✅.

### Đã sửa (phiên 2026-12-07)
- **Route tickets bị hỏng hoàn toàn ở commit cb45b8d**: toàn bộ file trang/component nằm trong
  thư mục tên `\(app\)` (literal backslash) thay vì `(app)` → route không tồn tại. Đã di chuyển
  đúng chỗ; bỏ bản `ticket-comments.tsx` dùng API `CheckboxInput` không tồn tại (giữ bản đã sửa
  ở đường dẫn thật).
- **IDOR `getTicket`/`addTicketComment`**: `assertCanAccessTicket` so sánh `actor.id` với
  `clientId` (luôn false với người ngoài) và `getTicket` không kiểm tra quyền → bất kỳ ai đăng
  nhập đều đọc được mọi ticket; người hợp lệ lại không comment được. Đã thay bằng kiểm tra
  phạm vi qua `clientVisibilityFilter` (cùng quy tắc `/clients`).
- **Quyền chết do sai tên vai trò** (`OWNER`/`MANAGER` không tồn tại trong `UserRole`): thao tác
  quản lý ticket/CSAT giờ dùng `isManager` (ADMIN / PRINCIPAL_LAWYER).
- **CSAT**: kiểm tra ticket thuộc đúng khách hàng khi gắn vào ticket; `clientVisibilityFilter`
  cho `listCSAT`; chặn CSAT cho khách ngoài phạm vi; `revalidatePath("/clients/[id]")` (literal,
  không có tác dụng) → revalidate đúng trang khách hàng.
- **Form tạo ticket**: các Select trước đây không chọn được (value hard-code `""`, Radix Select
  cấm item rỗng; `register()` spread lên Radix Select không hoạt động) — viết lại bằng
  `Controller`; nạp liên hệ/dự án theo khách hàng đã chọn; bước chọn người phụ trách dùng
  `listActiveColleagues`; dialog đóng + `router.refresh()` sau khi tạo.
- `tickets/page.tsx`: `listClients({pageSize: 200})` vượt trần 100 của zod schema → 500 khi mở
  trang; đổi thành 100; truyền `colleagues` xuống form.
- `ticket-form-sheet`/`ticket-comments`: checkbox "ghi chú nội bộ" không hoạt động
  (`register` trên Radix Checkbox) — chuyển sang `watch/setValue`.
- Comment khởi tạo ticket + `createdBy` hiển thị ở header chi tiết (trước đây thiếu include).
- Tách `ticket-styles.ts` dùng chung (STATUS/PRIORITY/CHANNEL) — gỡ trùng lặp 2 file.

### Refactor (2026-12-07, AUTO-88)
- Tách `intakes/[id]` thành `intake-header`, `parties-section`, `load-latest-check`,
  `conflict-hit-card`, `conflict-panels`, `use-intake-actions` — giảm từ cx 18–28 xuống ≤10.
- `export-xlsx` + `matter-import`: tách hàm nhỏ, bỏ chuỗi `??` rối; giữ nguyên test hiện có.
- Lint toàn repo 388 → 372 lỗi; không đổi hành vi (2665 test pass).

### Migration
- `20261207062917_tickets_client_satisfaction` (3 bảng + 3 enum, thuần cộng thêm):
  **đã áp dụng trên DB dev** (2026-12-07). Production cần chạy `npx prisma migrate deploy` khi deploy.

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