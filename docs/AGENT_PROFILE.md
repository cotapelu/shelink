# Hồ sơ Điểm yếu Agent

**Mục đích**: Theo dõi module dễ vỡ, stack dễ sai, vùng sửa tốn chi phí cao.
**Cập nhật**: Sau mỗi chu kỳ, dựa trên lỗi và hồi quy.
**Dùng cho**: Agent tự chủ tránh lặp lại lỗi cũ.

---

## Module dễ vỡ

| Module | Nguyên nhân | Tỉ lệ lỗi | Sự cố gần nhất | Cách khắc phục |
|---|---|---|---|---|
| `intakes/_components/claim-section.tsx` | Dùng `@ts-nocheck` tạm; props chưa đủ kiểu | N/A | 2025-07-03 | Thay `@ts-nocheck` bằng interface kiểu chặt |
| `.../lawyer-section.tsx` | tương tự | N/A | 2025-07-03 | Tương tự |
| `.../procedure-core-section.tsx` | tương tự | N/A | 2025-07-03 | Tương tự |
| `server/matters/actions.ts` | Hàm >200 dòng, kiểm tra quyền chưa đồng nhất | TBD | 2025-07-03 | Rà mọi action, bọc assert, tách hàm lớn |
| `server/intakes/actions.ts` | Hàm ~300 dòng, convert thiếu transaction | TBD | 2025-07-03 | Bọc `$transaction`, thêm assert |
| `server/archive/actions.ts` / `pending-archive-table.tsx` | Tệp 825 dòng, check quyền mờ | TBD | 2025-07-03 | Refactor, xác nhận gate quyền, thêm test |
| `clients/_components/client-sheet.tsx` | 615 dòng, render điều kiện nhiều | TBD | 2025-07-03 | Trích section, tăng phủ |
| `matters/[id]/_components/procedure-content.tsx` | 1357 dòng (God Object) | TBD | 2025-07-03 | Tách nhỏ |
| `lib/auth/options.ts` | JWT HS256 (nên RS256) | Cao | 2025-07-03 | RS256, giảm maxAge |
| `proxy.ts` | Miễn trừ rate-limit tạo vector DoS | Nghiêm trọng | 2025-07-03 | Bỏ miễn trừ, giới hạn mọi `/api/*` |
| `api/documents/[id]/download` | Token tải file? | TBD | 2025-07-03 | Token ký ngắn hạn |
| `lib/storage/file-validator.ts` | Rủi ro lách MIME | Trung bình | 2025-07-03 | Kiểm magic bytes, whitelist, quét virus |

**Hành động khắc phục** (từ audit 2025-07-03):
- [x] Rà kiểm tra quyền (mẫu 10 module) — nhất quán.
- [x] Giới hạn theo-user đã cài.
- [~] RS256 (code xong, chờ deploy).
- [x] Sửa miễn trừ rate-limit (P0).
- [ ] Refactor hàm >200 dòng (P1).
- [ ] Ranh giới transaction cho thao tác nhiều bước (P1).
- [ ] Bỏ qua/hoàn thiện `approveInvoiceRequest` transaction.
- [ ] Log JSON có cấu trúc (P2), circuit breaker (P2), chỉ mục DB (P2), timeout (P2), health check đầy đủ (P3), retry (P3).

## Dead Code (2026-08, AUTO-37)
- `transformAMap/transformBMap/suffix` trong `utils/kinship/bloodGraph.ts`: không import → cảnh báo lint. **Chưa xoá** vì AGENTS.md §5.7 cấm xoá code khi chưa duyệt.
- `emptyToNull/normalizeLitigationStanding/buildClientLinks/buildParties/buildProcedure/NewProcedurePartyInput` import không dùng trong `server/matters/actions.ts` — chưa xoá, dọn ở chu kỳ riêng.

## Cải thiện gần đây
- Refactor ContactsView/EventCard khỏi gate dòng-hàm.
- `gedcom/parser`: phức tạp `parsePersonRecord` 38→13.
- `dateHelpers.getZodiacSign`: 51→1.
- Đẩy phủ nhánh ~64.7%→~68%+.
- Giảm lint ~2070→~1300+.
- **AUTO-38 (2026-10-24)**: sửa lỗi `rules-of-hooks` — hook `useWatch` bị gọi trong helper thường `watchField` (root cause: tên helper không bắt đầu `use`, tránh bằng cách đặt tên custom hook `use…`); trích `useIntakeFormStates` thành 2 sub-hook (+2.37% phủ hàm); `DocCard`/`NewFolderDialog` xuống ngưỡng 50 dòng; giảm 16 `no-unused-vars`.

## Lỗi dễ lặp (ghi nhận từ AUTO-38)
- **Tên helper chứa hook**: hàm gọi `useXxx` phải bắt đầu bằng `use` — rename thay vì `eslint-disable`.
- **`argsIgnorePattern` chưa cấu hình**: tham số không dùng trong callback phải bỏ hẳn (TS cho phép ít tham số hơn), không đặt tên `_g` (vẫn warning).
- **refreshPrep trong useCallback**: bọc callback theo `[matterId]` rồi thêm vào deps — ổn định ref, không gây vòng lặp effect.

## Stack dễ lỗi

| Stack | Lỗi thường gặp | Cách giảm |
|---|---|---|
| NextAuth | Mặc định HS256, session quá dài | RS256, maxAge 1–4h, quay secret |
| Prisma | Thiếu transaction, N+1 | `$transaction`, `include` rõ ràng, thêm chỉ mục |
| RSC | Component quá lớn, rò rỗ server/client | Trích component, tôn trọng `'use client'`, tách logic |
| Rate limiting | In-memory chỉ dùng 1 instance, endpoint miễn trừ | Redis khi cluster, bỏ miễn trừ, tách IP/user |
| File storage | Chỉ dựa phần mở rộng | magic bytes, whitelist, ClamAV |
| API route | Không timeout DB/HTTP | Đặt timeout, circuit breaker |

## Anti-patterns theo dõi (GOAL.md v1.0 — 12 mẫu)

| # | Mẫu | Mô tả | Cách sửa |
|---|---|---|---|
| 1 | God Object | Class >300 dòng hoặc >10 hàm | Tách trách nhiệm |
| 2 | Arrow Code | Lồng >3 tầng | Guard clause, return sớm |
| 3 | Magic Constant | Số/chuỗi không tên | Hằng số tên, enum |
| 4 | Shotgun Surgery | >2 chỗ lặp logic | Trích hàm, DRY |
| 5 | Circular Dependency | Vòng phụ thuộc module | Inversion of control |
| 6 | Deep Inheritance | >2 tầng kế thừa | Composition over inheritance |
| 7 | Feature Envy | Lấy dữ liệu object khác >3 lần | Chuyển hàm sang object đó |
| 8 | N+1 Queries | Vòng lặp gọi DB | Batch/join |
| 9 | Blocking I/O trong async | I/O đồng bộ trong ngữ cảnh async | API async, worker |
| 10 | Thuật toán O(n²) | Lặp lồng cùng dữ liệu | HashMap, index |
| 11 | Unbounded Cache | Không TTL/eviction | TTL/LRU/giới hạn size |
| 12 | Sync Rate Limiting | Giới hạn chặn luồng | Token/leaky bucket bất đồng bộ |

**Ngưỡng** (GATE-LINT-1, 2026-11-06): hàm ≤30 dòng (`.ts`) / ≤120 dòng (`.tsx`, bỏ dòng trống/comment); markup > ~30 dòng tách JSX con; cyclomatic ≤10; lồng ≤3; không clone >5 dòng. *Trước đây: ≤20 / ≤50 — đổi sau khi đo, xem GOAL1 §3.1.1.*

## Vùng sửa tốn chi phí cao

| Vùng | Nguyên nhân | Giờ TB | Thời gian rollback | Khuyến nghị |
|---|---|---|---|---|
| Server action lớn | Hàm >200 dòng | 4–8h | 1h | Tách trước |
| Cấu hình Auth | Đổi JWT bắt buộc đăng nhập lại | 2–4h | 1h | Làm ngoài giờ cao điểm |
| Migration DB | Add index trên bảng lớn khoá bảng | 2–6h | Nhanh (rollback SQL) | `CONCURRENTLY`, hẹn khung bảo trì |
| Di chuyển rate-limit memory→Redis | — | 4h | 30 phút | Feature flag, test staging |

## Nợ còn lặp lại

| Loại nợ | Số lượng (2026-07-19) | Xu hướng | Mục tiêu giảm |
|---|---|---|---|
| Vi phạm cỡ hàm (UI >50, server >20) | ~57 hàm | ↘️ | -5/tuần |
| Phủ hàm test | 79.52% (<80%) | ↗️ | chạm 80% chu kỳ tới |
| Phủ nhánh | 71.62% (<80%) | ↗️ | +3%/tuần |
| Lint | 944 problems (792 lỗi, 152 warning) | ↘️ (từ 2070) | Giữ 0 |
| TODO/FIXME | ~20 | ↔️ | -2/tuần |
| Chỉ mục thiếu | 5–8 trường then chốt | ↔️ | -2/tuần |
| Lỗ kiểm tra quyền | Đã rà (nhất quán) | ✅ | Cảnh giác |
| Component >500 dòng | 5 module | ↘️ | -1/tuần |
| Bypass kiểu trong test (`@ts-nocheck`) | 3 tệp | → | -3/tuần |
| Bypass cỡ hàm (`eslint-disable`) | 6 hàm | → | -2/tuần |

**Kế hoạch giảm nợ**:
- Tuần P0–P1: sửa vi phạm then chốt (rate-limit, JWT, kiểm tra quyền, phủ).
- Tuần P2: log JSON, circuit breaker, chỉ mục, health check.
- Tuần P3: tuân thủ (export GDPR, audit trail SOX).

## Sự cố / Phát hiện gần đây

| Ngày | Vùng | Vấn đề | Mức | Trạng thái |
|---|---|---|---|---|
| 2025-07-07 | Bảo mật | JWT HS256→RS256 | Cao | ✅ Code xong, chờ deploy |
| 2025-07-03 | Chịu lỗi | Miễn trừ rate-limit (DoS) | Nghiêm trọng | ✅ Đã sửa (P0) |
| 2025-07-07 | Toàn vẹn dữ liệu | `approveInvoiceRequest` thiếu `$transaction` | Cao | Đã ghi, hoàn thiện P1 |
| 2025-07-07 | Phân quyền | Kiểm tra quyền chưa nhất quán | Cao | ✅ Đã rà mẫu 10 module |
| 2025-07-07 | Test | Phủ hàm ~65% <80% | Cao | Đang đẩy (nhiều module) |
| 2025-07-03 | Duyy trì | 61 hàm >30 dòng | Cao | Chờ refactor |

## Bài học (từ audit GOAL)

1. Audit 10 chiều lộ ra lỗ hổng không thấy từ test local (per-user rate-limit, circuit breaker, health check).
2. **Bảo mật trước**: JWT và rate-limit là nền; trì hoãn tạo rủi ro hệ thống.
3. **Mô hình quyền**: nhiều hàm assert là tốt, nhưng phải dùng nhất quán → cần static analysis hoặc middleware bọc.
4. **Quan sát không thể "về sau"**: log JSON nên có từ đầu qua logger dùng chung.
5. **Ranh giới transaction**: thao tác nhiều bước phải nguyên tử; `$transaction` dễ viết mà dễ quên.
6. **Giới hạn cỡ hàm**: 30 dòng dài nhưng khả thi khi trích hàm; hàm lớn tương quan phủ thấp + lỗi nhiều.
7. **Tuân thủ xuyên suốt**: GDPR export, SOX audit trail, mã hoá nên thiết kế sớm.
8. **Nhận biết đỏ-vạch**: sửa auth, schema, sản xuất phải xin duyệt; agent tự chủ phải tôn trọng.

**Hành động cụ thể**:
- Chạy audit GOAL **2 tuần/lần**.
- Ưu tiên **P0** ngay.
- Refactor kiểu **trích component/hàm**.
- Giữ **Health Score** là KPI; +0.5%/tuần tối thiểu.
- Theo dõi **vi phạm cỡ hàm**, -5/tuần tới ≤10.

---

**Cập nhật lần cuối**: 2025-07-07 (JWT code xong)
**Lần rà kế**: 2025-07-10
**Trạng thái**: ✅ P0 xong; P1 đang làm (JWT chờ deploy, kiểm tra quyền, phủ, transaction)

## Sau AUTO-55 (2026-10-31)

| Vấn đề | Chi tiết | Cách khắc phục |
|---|---|---|
| Bẫy hook-splitting | Tách hook có `useEffect` nạp dữ liệu: nếu factory nạp (vd `refreshPrep`) được gọi 2 lần ở 2 vị trí → 2 identity → effect chạy lại vô tận | Tạo callback 1 lần qua `useCallback`, truyền cùng 1 tham chiếu cho effect + return |
| Code chết | `matters/[id]/_components/folders-panel.tsx` 452 dòng không ai import (thay thế bởi documents-panel) | Chờ chủ sở hữn: xóa hoặc khôi phục — KHÔNG tự ý xóa (§5.7.3) |
| Lệch docs vs schema | AGENTS §6 vai trò (ADMIN/OWNER/MANAGER/STAFF/FINANCE) ≠ UserRole thật (ADMIN/PRINCIPAL_LAWYER/LAWYER/ASSISTANT/FINANCE) | Sửa AGENTS §6 theo schema trước, rồi mới code liên quan vai trò |

## Sau AUTO-56 (2026-10-31)

| Vấn đề | Chi tiết | Cách khắc phục |
|---|---|---|
| Select-vs-mapper drift | `getPersons` thiếu cột mà `mapPrismaPerson` (.toISOString) cần → /genealogy 500 toàn trang | Hằng số select + comment cảnh báo + regression test khóa field; nguyên tắc: mapper dùng `.toISOString()` thì select phải có Date |
| God Object còn lại | `RelationshipManager.tsx` còn 3 arrow JSX 99/70/65 dòng + main 891 dòng/complexity 35; `procedure-content.tsx` 1357 dòng; `intake-sheet.tsx` ~1570 dòng | Chu kỳ AUTO-57: tách section JSX thành sub-component có props tường minh |

## Sau AUTO-68/69 + GATE-LINT-1 (2026-11-06)

| Vấn đề | Chi tiết | Cách khắc phục |
|---|---|---|
| **"Làm cho hết lint" làm mất hành vi** | Tách God Object rồi hard-code `open={false}` cho dialog AI, đánh rơi `reset()` form sau submit (lặp lại 2 lần), xoá nhầm `error=` trên field, và viết `removeParty/appendParty = () => {}` làm hỏng nút thêm/xoá bên | **Lint xanh KHÔNG chứng minh hành vi đúng.** Mỗi lần tách phải diff hành vi từng handler (guard/chuỗi sau submit/hiển thị lỗi/tương tác), rồi mới chạy gate |
| **Metric đếm dòng sai mục tiêu** | Ngưỡng 20/50 sinh 704 lỗi nhưng chỉ 149 là `complexity` (gate thật); 139 lỗi `.tsx` gần như toàn bộ false positive do prop-drilling (1 dòng = 1 prop) | Đo đường cong trước khi nới gate; chọn 30/120 + `skipBlankLines/skipComments` → 460 lỗi; giữ nguyên `complexity` ≤10 (GOAL1 §3.1.1) |
| **Tách để qua cổng gây tác hại** | Gộp props thành object `values`, cắt `IntakeTailSections` 87 dòng chỉ để đạt ngưỡng → giảm type safety, khó trace prop | Ưu tiên đọc/trace prop hơn đạt số; một component 90 dòng tường minh tốt hơn 3 wrapper mỏng 40 dòng |
| **Đo lint bị nhiễu khi dùng `--ext` / shell glob** | `npx eslint src --ext .ts` cho 1934 lỗi (ảo) vì override miễn rule cho `*.test.ts` không còn áp dụng → con số vượt quá tổng thật (704) | Đo bằng `npx eslint src/` (không `--ext`) hoặc config tạm ngoài repo để giữ nguyên thứ tự override; luôn kiểm chứng chéo với `npm run lint` |

## Sau AUTO-57 (2026-10-31)

| Vấn đề | Chi tiết | Cách khắc phục |
|---|---|---|
| Template literal vs max-lines | Hàm chứa template literal 27 dòng vẫn vi phạm ≤20 dòng — không tách chuỗi được | Hạ thành `const`; giá trị động (new Date() lúc gọi) dùng placeholder + hàm thuần chèn lúc build |
| Nợ server lớn | `server/finance/actions.ts` (16 lỗi), `server/seals/actions.ts` (16), `server/matters/export-xlsx.ts` (13) | Chu kỳ AUTO-58: trích validation/mapping thuần + test, theo mẫu đã dùng cho archive/leave |
## Sau phiên 2026-11-06 (AUTO-70→80, P0 complexity)

| Vấn đề | Chi tiết | Cách khắc phục |
|---|---|---|
| **Script string-manip phá cấu trúc code** | Python/sed sửa chuỗi JSX/TS làm hỏng cấu trúc **5 lần** trong một phiên (`PersonSelector`, `procedure-documents-section`, `invoke-details`, `info-panel`, `manifestRelated`). Mỗi lần phải `git checkout` khôi phục. | **Chỉ dùng edit tool từng khối.** KHÔNG dùng script cho code có kiểu phức tạp hoặc JSX lồng. |
| **Viết lại thân hàm khi tách** | Tự viết lại `ProcessDialog` / `InvoiceRequestRow` từ đầu → phát sinh 15 lỗi type vì tự đặt API không tồn tại (`approveInvoiceRequest`, `FileSlot` props, `RecognizedInvoice` fields). | Khi tách: **chuyển nguyên khối** (lay từ `git show` n cảần), không viết lại. |
| **Tách mà không giảm — chỉ DỜI** | AUTO-74: tách `InvoiceRequestRowItem` khỏi `invoice-management` nhưng giữ nguyên cả thân arrow → cx **vẫn 32**, chỉ đổi chủ. Phát hiện nhờ đo LẠI danh sách offender. | Sau mỗi lần tách: **đo lại eslint** để xác nhận cx thực sự giảm, không tin trạng thái cũ. |
| **Xoá nhầm file đang dùng** | Xoá `invoice-request-row.tsx` lúc dọn dẹp → complexity quay lại 32 mà không hay. | Kiểm tra `git status` + đo lại TRƯỚC khi commit; không `rm` file vừa tạo khi chưa gate xong. |
| **Cố tách quá mức** | Thử tách `manifestRelated` (8 `.map()` × ~11 dòng) thành nhóm nhỏ hơn → lỗi `max-lines` **tăng 2→3**. Mỗi mapper ~11 dòng là hợp lý về nhận thức; ngưỡng 30 cho `.ts` không đạt được. | Nhận ra **ngưỡng sai** thì dừng tách và báo cáo, đừng chen thêm wrapper vô nghĩa. Đề xuất nới gate (đã ghi `EVOLUTION.md`). |
| **Debug log trong production** | `TaskCard` có 3 khối `console.log` debug lặp lại y hệt (duplication >2 chỗ, anti-pattern §3.2). Gộp còn 1 được, nhưng chưa chuyển thành structured logging. | Cần test khoá hành vi TRƯỚC rồi mới thay (GOAL §4.3). Chu kỳ riêng. |

### Ràng buộc kỹ thuật đã học (ghi để không lặp lại)

- Prisma `GetPayload` với `include` khai báo `as const` bị từ chối (readonly ≠ mutable) → dùng `satisfies Prisma.XInclude`.
- `String.match(/regex/g)` **không trả capture group** → `m[1]` luôn `undefined`. Các `PAT_JUDGE`/`PAT_CLERK` gốc cố tình không dùng cờ `g`; đừng "sửa cho đúng".
- Không import type/hằng riêng của module này sang module khác rồi `export` lại — dễ trùng tên với biến đang có (`InvoiceRequestRow` type vs component).
- `"use client"` có thể bị `no-unused-expressions` cảnh báo vô cực — giữ nguyên vì đúng quy ước Next.js App Router.

## Sau phiên 2026-11-07 (AUTO-82/83 — mapper dedup + P0 build fix)

| Vấn đề | Chi tiết | Cách khắc phục |
|---|---|---|
| **Test "xanh" giả vì mã enum không tồn tại** | File test auto-sinh (`execute-request-lib.test.ts`) dùng `ApiErrorCode.INTERNAL_ERROR` / `BAD_GATEWAY` — **không có** trong enum thật (chỉ có `SERVER_ERROR`). Vitest vẫn PASS vì cả hai vế đều là `undefined` (hàm test nhận `toCode` giả trả `undefined`). `tsc` mới bắt được. | **Chạy `tsc --noEmit` trên cả file test mới** — vitest không kiểm kiểu. Một assertion so sánh `undefined === undefined` là xanh giả, không khoá được gì. |
| **Tách hàm nhưng KHÔNG giảm complexity** | `toClientFormValues` sau khi tách khỏi `useEffect` vẫn **cx 14** — 13 toán tử `??` + ternary đi theo cả khối. Đây là lặp lại bài học `manifestRelated` (AUTO-80) lần thứ 2. | Khi hàm có nhiều `??` cùng kiểu → rút thành helper thuần (`orEmpty`, `orNull`) rồi map qua helper. Đo lại eslint sau mỗi lần tách, không tin cảm giác. |
| **Build production đỏ mà chu kỳ trước không phát hiện** | `invoice-request-row.tsx` + `invoice-request-process-dialog.tsx` có **2 directive `"use client"`** trong cùng 1 file (dòng 1 và dòng ~237/47 — tàn dư nối file từ AUTO-74/78) → Turbopack chặn toàn bộ `npm run build`. Lần tách module kiểu "copy nguyên header + directive" là nguyên nhân gốc. | Gate phải chạy `npm run build` sau MỖI lần tách module, không chỉ typecheck/test. Khi tách module: chỉ giữ header ở file ĐÍCH, không mang directive/license lặp. |
| **Môi trường dev lệch tài liệu** | `docs/HANDOFF.md` ghi đăng nhập `admin@lawlink.local` nhưng DB dev chỉ có `admin@shelink.local`; `server-postgres-1` (project zigitios) chiếm cổng 5432 khiến app không kết nối được DB của repo (`shelink-db`). | Trước khi smoke: kiểm tra `docker ps` cổng 5432 thuộc project nào (`com.docker.compose.project`), khởi động đúng container `shelink-db`. |

## Sau phiên 2026-11-07 (AUTO-86 — docs + tự phát hiện lỗi bảo mật của chính mình)

| Vấn đề | Chi tiết | Cách khắc phục |
|---|---|---|
| **In giá trị `.env` ra log (tự mắc)** | Khi đối chiếu "biến nào có trong `.env` nhưng thiếu ở mẫu", script đọc và **in cả giá trị** khoá PEM (private key) ra stdout/log phiên. Vi phạm AGENTS §5.5 + §8 ("key/password không vào log"). Không copy giá trị đó đi đâu; nhưng dấu vết đã nằm trong log phiên. | Khi đối chiếu biến môi trường: **chỉ xử lý TÊN biến** (cắt ở dấu `=`, không `console.log` nguyên dòng), và không bao giờ `cat`/`print` file chứa secret. Nếu lỡ in → xoay/vô hiệu khoá đó. |
| File mẫu môi trường thiếu dù đã được whitelist | `.gitignore` có `!.env.example` (ngụ ý file phải tồn tại) nhưng repo **không có** `.env.example` → người cài mới không biết cần biến gì; app lại fail-fast khi thiếu `JWT_*`. | Tạo `.env.example` chỉ với tên biến + placeholder; đối chiếu tên biến thật dùng trong code (`grep -rhoE "process\.env\.[A-Z_]+"`). |

**Bài học quy trình**: "Missing Code = Write More" áp dụng cả cho **tài liệu và file cấu hình mẫu** — `AGENTS.md` §9 liệt kê `README.md` + `CHANGELOG.md` nhưng cả hai đều không tồn tại; `.gitignore` whitelist `.env.example` cũng là bằng chứng file bị thiếu.
