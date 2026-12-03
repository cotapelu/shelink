# Lộ trình Tiến hoá (3–6 tháng)

**Mục đích**: Quỹ đạo chiến lược và kế hoạch refactor để cải tiến liên tục.
**Cơ sở**: Chỉ số hiện tại, xu hướng vi phạm, nợ kỹ thuật.
**Cập nhật**: Sau mỗi chu kỳ lớn hoặc khi quỹ đạo đổi.

---

## Quỹ đạo hiện tại

### Xu hướng Health Score
- **Hiện tại**: ~84 (phủ câu lệnh ~78.9%, nhánh ~68.8%, hàm ~70.8%, dòng ~80.2%; ~2036 test).
- **Mục tiêu**: ≥90 điểm.
- **Cần cải thiện/tuần**: +0.5% (≈ +0.5% phủ).
- **Trạng thái**: 🔄 Phủ dòng ≥80%; nhánh ~68.8% (thiếu +11.2%); hàm ~70.8% (thiếu +9.19%). Điểm nghẽn: `utils/kinship/compute.ts` nhánh ~50%, `server/archive/actions.ts` ~69%.
- **Tiếp**: đẩy phủ module thấp; rồi giảm lint (~813 lỗi).

**Phiên 2026-08 (AUTO-37)**:
- Phủ: câu lệnh 83.30%, nhánh 71.19%, hàm 77.15%, dòng 84.64% (tăng từ 82.16/68.81/74.04/83.49).
- Lint: 808 lỗi / 182 warning.
- Test: 2.068 pass / 1 skip.
- Còn thiếu tới gate (≥80% cả 4 chỉ số): nhánh -8.81%, hàm -2.85%

**Phiên 2026-10-24 (AUTO-38)**:
- Phủ: câu lệnh 83.97%, nhánh 71.62%, hàm 79.52%, dòng 85.30% (nhảy hàm +2.37% nhờ tách hook `useIntakeFormStates` thành 2 sub-hook, cả hai đều được test bao phủ).
- Lint: 944 problems (792 lỗi / 152 warning) — giảm 29 so với đầu chu kỳ; còn lại chủ yếu `max-lines-per-function` (549), `complexity` (168), `no-unused-vars` (147).
- Test: 2.079 pass / 1 skip; Typecheck PASS; Build SUCCESS.
- Còn thiếu tới gate (≥80% cả 4 chỉ số): nhánh -8.38%, hàm -0.48% (sắp chạm ngưỡng hàm).
- Trích 3 hàm gần ngưỡng + sửa 1 lỗi `rules-of-hooks` (bug tiềm ẩn runtime) + mọi cảnh báo lint đơn lẻ còn sót trong phạm vi đã chạm..

**Phiên 2026-10-24 (AUTO-42)**:
- Type [T] — đẩy phủ nhánh điểm nghẽt `server/archive/actions.ts`: branch **~74%→95%** (60/81→77/81), dòng 100% (thêm `archive-branches.test.ts`, 12 test, không sửa production). Test 2143→2155 pass / 1 skip.
- Sau AUTO-39/40/41 (hoàn tất GĐ1: Quỹ/Thuật ngữ/Email/Tuổi nợ/Pipeline Kanban). Typecheck/Build PASS. `git commit/push` đỏ-vạch §7 — **chưa commit**, chờ chủ sở hữu duyệt.
- **Điểm nghẽt còn lại**: `utils/kinship/compute.ts` nhánh ~50% (cần dựng đồ thị máu phức tạp; lên lịch sau).

## Đang chặn chờ duyệt
- Xoá dead code `src/utils/kinship/bloodGraph.ts` (transformAMap/transformBMap/suffix) — cần duyệt theo AGENTS.md §5.7.
- Gỡ 6 import không dùng trong `server/matters/actions.ts` — cùng luật, cần kiểm import trước.
- `git commit` / `git push` — đỏ-vạch, cần duyệt rõ ràng.

## Điểm mạnh
- Stack Next.js 16 + TypeScript đầy đủ.
- Prisma ORM kèm migration.
- Test Vitest đầy đủ.
- Cài lint + typecheck.
- Component shadcn/ui.

## Điểm yếu
- ✅ Căn cứ phủ đã có.
- ⚠️ Chưa đo complexity (cần tool).
- ⚠️ Cứng hóa bảo mật đang chờ.
- ⚠️ Chưa có mốc hiệu năng.

## Việc đã hoàn thành (tóm tắt)

### Sprint 1 (Tuần 1–2): Cải thiện phủ test
- `server/preservations/actions.ts`: ~9% → 97.88% câu lệnh; nhánh ~5%→75.4%; +30 test. Phủ tổng 90.24→98.18%.

### Sprint 2 (Tuần 3): Test telemetry metrics
- `lib/telemetry/metrics.ts`: ~61%→100%; +30 test. Phủ 98.18→98.85%.

### Sprint 3 (Tuần 4): Vệ sinh code & kiểu
- Giảm warning lint 120→87; sửa lỗi kiểu; tắt `instrumentationHook`; `<img>`→`next/image`.

### Sprint 4 (Tuần 5): Giảm lint & React Compiler
- Warning 87→57; chỉnh Table/DataTable; dọn import biến không dùng.

### Sprint 5 (Tuần 6): Dọn lint toàn diện
- Warning 57→0; sửa test date comparison; bọc `autoTitle` bằng `useCallback`; message server action rõ ràng; giữ 98.85% phủ.

### P0: Bỏ miễn trừ giới hạn tốc độ
- `src/proxy.ts`: áp giới hạn đều cho mọi `/api/*` ngoại trừ health/auth. +4 test token-bucket. Đóng vector DoS.

### JWT RS256 (CYCLE-N-16)
- Cài encode/decode RSA (`src/lib/auth/jwt.ts`), session 4h; fail-fast nếu thiếu env; +7 test. Triển khai cần duyệt (vô hiệu session cũ).

## Công việc đã hoàn thành — chu kỳ nhiều đợt (tóm tắt)

- **Refactor lộ trình**:
  - `intake-sheet.tsx`: 1593→1337→~1248 dòng (trích DocumentsSection, PartiesSection, FeeSection, Section…).
  - `seal-request-sheet`: 327→~317 dòng; trích PurposeSection.
  - `contacts-view`, `event-card`: dưới gate.
  - `gedcom/parser`: giảm phức tạp; `dateHelpers.getZodiacSign`: 51→1.
  - `server/matters/actions.ts`: trích `buildClientLinks/buildParties/buildProcedure`.
  - `createIntake`: phức tạp 79→5, dòng 179→12.
- **Đẩy phủ** (nhiều vòng):
  - causes, yuandian/enterprise, auth/options, archive, archive/guard, intakes, matters, docs, preservation, express, express-settings, finance (deleteFeeEntry, monthly, personal, searchMatterForInvoice, listAllFeeEntries), permissions, sms-parser, telemetry, family/genes, settings, user.
  - Tổng đẩy test từ ~933 lên >2.068; phủ hàm ~70→77%.
- **Lint**: từ 2.070 → ~808 lỗi (trừ `@ts-nocheck`/`eslint-disable` trong test được cải tiến).

## Không có đề xuất (Tuần tới → 3 tháng)

- **Tháng 1**: Đo mốc chỉ số, sửa vi phạm then chốt, đẩy phủ ≥70% → ≥85%.
- **Tháng 2**: **Cứng hóa bảo mật/quan sát/chịu lỗi**:
  - **Bảo mật**: RBAC; JWT RS256; per-user rate-limit; mã hoá PII at-rest; ghi audit mọi thay đổi kèm scrub PII; kiểm tra file (magic bytes, virus scan).
  - **Tuân thủ**: endpoint export GDPR (`/api/me/data-export`), right-to-erasure, SOX audit trail, chính sách lưu trữ.
  - **Quan sát**: log JSON kèm correlation id; `/health/live` `/health/ready` kèm kiểm tra lệ thuộc; Prometheus `/metrics`; OpenTelemetry tracing.
  - **Chịu lỗi**: Retry (backoff+jitter), Timeout, Circuit Breaker (ngưỡng 5/60s), Bulkhead, Fallback, Health Checks, Graceful Shutdown.
  - **Hiệu năng**: dò N+1; cache cho lookup nóng; tối ưu index; giảm bundle; mốc p50<100ms, p99<200ms.
- **Tháng 3**: Phủ ≥80% cả 4 chỉ số; test tích hợp, fuzz; test E2E; JSDoc ≥95% API public; ADR.

## Tiến hoá Infrastructure

- CI/CD: GitHub Actions quality (lint, typecheck, test, phủ ≥80%), scan bảo mật, kiểm PR, pre-commit hooks.
- DB: review schema toàn vẹn; thêm constraint; soft delete; lên kế hoạch đọc bản sao khi tải cao.

## Kế hoạch giảm nợ

| Loại nợ | Hiện | Mục tiêu (3 tháng) | Chiến lược |
|---|---|---|---|
| TODO/FIXME | TBD | -20 | Sửa lúc refactor |
| Vi phạm complexity | TBD | -30 | Trích hàm, guard clause |
| Trùng lặp | TBD | -50 dòng | Hằng số chung, util |
| Test thiếu | TBD | +50 | TDD khi sửa lỗi |
| Khe bảo mật | TBD | 0 critical | Audit STRIDE + vá |

## Đánh giá rủi ro

| Rủi ro | Xác suất | Ảnh hưởng | Giảm |
|---|---|---|---|
| Breaking khi refactor | Trung bình | Cao | Test đầy đủ, feature flag |
| Lộ lỗi bảo mật | Thấp | Nghiêm trọng | Vá ngay, giám sát (Snyk) |
| Hồi quy hiệu năng | Trung bình | Trung bình | Mốc trước/sau |
| Test flaky | Thấp | Trung bình | Test khả định, cô lập |
| Xung đột phụ thuộc | Trung bình | Trung bình | Pin phiên bản, ma trận test |

## Mục tiêu chỉ số tiến hoá

| Chỉ số | Hiện | 1 tháng | 3 tháng | 6 tháng |
|---|---|---|---|---|
| Health Score | 0 | 50 | 80 | 90+ |
| Phủ test | 0% | 70% | 85% | 90% |
| Complexity TB | ∞ | 15 | 10 | ≤8 |
| Trùng lặp | TBD | <10% | <5% | <3% |
| Lỗ hổng bảo mật | TBD | 0 critical | 0 high | 0 |
| p99 hiệu năng | TBD | <500ms | <200ms | <100ms |

## Ký duyệt

- [ ] TL: _________________ Ngày: _________
- [ ] Bảo mật: _________________ Ngày: _________
- [ ] SRE: _________________ Ngày: _________

**Cập nhật lần cuối**: 2025-06-30 (tạo lần đầu)
**Rà kế tiếp**: Sau chu kỳ đầu hoặc khi quỹ đạo đổi.

---

**Phiên 2026-10-31 (AUTO-53)**:
- Phục hồi môi trường chạy: `npm ci` + approve 7 install scripts (Prisma engines/esbuild), tạo `.env` đủ biến (DATABASE_URL, NEXTAUTH_SECRET=public key PEM cho RS256, JWT PKCS#8/SPKI, STORAGE_ENCRYPTION_KEY), `prisma generate`, migrate status 45/45 khớp DB `shelink`. Dev :3000 chạy.
- Sửa 3 lỗi chặn chạy: key PEM sai format (PKCS#1/ssh-rsa → PKCS#8/SPKI), `NO_SECRET` của next-auth v4 `withAuth` không decode được RS256-JWS (viết lại `src/proxy.ts` kiểm session bằng `getServerSession`, giữ RS256 theo GOAL), `/matters` 500 do `useFormContext` null ngoài `FormProvider` (root-cause: hook nhận props control/setValue).
- TD-D4 `/org-chart` (chỉ đọc, Team/TeamMember, không migration) + xác thực DB thật bằng data demo rồi dọn sạch.
- Test: 2233 pass / 1 skip / 0 fail. Lint: 940 (788 lỗi) — giảm 2. Typecheck PASS.
- Còn lại GĐ2 (không migration): TD-H3 trung tâm trợ giúp, TD-B2/B6 (một phần), God-object refactor (`intake-sheet.tsx` ~1570 dòng, `procedure-content.tsx`). Cần migration (xin duyệt): TD-B2 budget, TD-D1/D5/D6, TD-G3 2FA.

**Phiên 2026-10-31 (AUTO-55)**:
- [R] Tách God-hook `useArchiveWizard` (135 dòng) → prep/upload/helpers + submit tách khỏi hook; API giữ nguyên; +17 test. Lint 940→939.
- Phát hiện `folders-panel.tsx` là **code chết** (không ai import, đã bị documents-panel thay thế) — chờ chủ sở hữn quyết định xóa/khôi phục.
- Bẫy ghi nhận: khi tách hook có effect, callback nạp dữ liệu phải tạo MỘT lần (useCallback) rồi truyền cho cả effect — tạo 2 identity → effect loop vô tạn.

**Phiên 2026-10-31 (AUTO-56)**:
- [R/T] `RelationshipManager.tsx` (1041 dòng God Object): trích lib thuần `relationship-manager-lib.ts` + rewire component (fetch 77→20 dòng); gỡ 2 interface trùng lặp; +21 test.
- [HIGH] `/genealogy` 500: `getPersons` thiếu `createdAt/updatedAt` trong select (mapper `.toISOString()`) → trích `PERSON_LIST_SELECT` + 3 regression test. 3 trang genealogy 200.
- Test: 2274 pass / 1 skip / 0 fail. Lint: 939→936 (787→784 lỗi).

**Phiên 2026-10-31 (AUTO-57)**:
- [R/T] `lib/template-builder.ts`: 9 lỗi lint → 0 (tách XML parts + 8 body thành hằng; 2 mẫu có ngày dùng `injectSignDate` thuần giữ đúng thời điểm ký); +9 test; byte-equivalence 8/8 mẫu.
- Test: 2283 pass. Lint: 936→927 (784→775 lỗi). Nợ Quality còn: server (finance/actions 16, seals 16, matters/export-xlsx 13, preservations/actions-v2 12, documents/actions 11) + UI god objects (intake-sheet ~1570, procedure-content 1357, RelationshipManager 3 arrow JSX).

**Phiên 2026-10-31 (AUTO-58)**:
- [R/T] `createFeeEntry`: tách payload thuần sang `fee-entry-lib.ts` (+12 test); arrow transaction 55→29 dòng, mất lỗi complexity 14.
- Test: 2295 pass / 1 skip / 0 fail. Lint: 927→926 (775→774 lỗi).
- Tiếp theo (AUTO-59): `createInvoiceRequest` cx 48 → tách validate/allocation; `getMatterInvoiceContext` cx 18; rồi tách `finance/actions.ts` (>300 dòng) thành module.

**Phiên 2026-10-31 (AUTO-59)**:
- [R/T] `createInvoiceRequest` (cx 48 → 0 trong action): tách `invoice-request-lib.ts` (violation table-driven, payload, notification content); +18 test; message/thứ tự giữ y nguyên.
- Test: 2313 pass / 1 skip / 0 fail. Lint: 926→925 (774→773 lỗi).

**Phiên 2026-10-31 (AUTO-60)**:
- [R/T] `getMatterInvoiceContext` (cx 18, 77 dòng): tách `invoice-context-lib.ts` (buildClientOptions/buildInvoiceContext) + `MATTER_INVOICE_SELECT`; action 77→10 dòng; +12 test.
- Test: 2325 pass / 1 skip / 0 fail. Lint: 925→923 (773→771 lỗi). `finance/actions.ts`: 16→12 lỗi, 4 lib finance 0 lỗi.

**Phiên 2026-10-31 (AUTO-61)**:
- [R/T] `finance-stats-lib.ts` mới: computeMatterFinanceStats/buckets/revenue windows; rewire 3 action thống kê; +13 test.
- Test: 2338 pass / 1 skip / 0 fail. Lint: 923→921 (771→769 lỗi). `finance/actions.ts`: 16→10 lỗi; 5/5 lib finance 0 lỗi.

**Phiên 2026-10-31 (AUTO-62)**:
- [R] `finance/actions.ts`: 10 lỗi → 1 (còn file>300). Tách 7 hàm: run*/createCommissionChildren/toBillingCreateData/INVOICE_REQUEST_LIST_SELECT/findMatterLabel/queries.ts (fetchMatterFinanceData).
- Test: 2338 pass / 1 skip / 0 fail. Lint: 921→912 (769→760 lỗi).
- Chu kỳ minh họa rõ đạo lý: **edit atomic** — verify file sau mỗi edit báo lỗi trước khi làm tiếp.

**Phiên 2026-10-31 (AUTO-63) — BLOCKED**:
- [R] Tách finance/actions.ts (440 dòng) → bị chặn bởi ràng buộc Next.js: `"use server"` không cho re-export named → /finance 500 tại runtime. Đã revert sạch, gate giữ nguyên (912/760/152).
- Kế hoạch AUTO-64 (đúng cách): consumer import trực tiếp từ module mới (5 component + 9 test file), KHÔNG re-export.

**Phiên 2026-10-31 (AUTO-64)**:
- [R] Tách `finance/actions.ts` (558 dòng) → `billing-actions.ts` (240 dòng) + `actions.ts` (331 dòng, 0 lỗi lint). Consumer import trực tiếp (3 file).
- Test: 2338 pass / 1 skip / 0 fail. Lint: 912→911 (760→759 lỗi).

**Phiên 2026-10-31 (AUTO-65)**:
- [R/T] `seals/actions.ts`: createSealRequest 263 dòng/cx 34 → 22 dòng + `seal-create-lib.ts` (thuần, 14 test); mất 5 lỗi lint.
- Test: 2352 pass / 1 skip / 0 fail. Lint: 911→906 (759→754 lỗi).
- Rút bài học: sau khi tách hàm lớn, **đối chiếu từng field với bản gốc** (audit targetId suýt sai).

**Phiên 2026-10-31 (AUTO-66)**:
- [R/T] `seals/actions.ts`: helper dùng chung (load/assert/audit/notify/revalidate) + `seal-flow-lib.ts` (16 test) + tách stamp/list/stats/recipients → 16→1 lỗi.
- Test: 2368 pass / 1 skip / 0 fail. Lint: 906→896 (754→744 lỗi).

**Phiên 2026-10-31 (I18N-2)**:
- De-zh: `invoice-create-dialog.tsx` (54 dòng) + comment `lib/enums.ts`. Vùng finance đã sạch chuỗi Hán (trừ license + ràng buộc ngoài).
- Tiếp (I18N-3): server messages `invoices/actions.ts` + `finance/actions.ts` còn sót; rồi UI lớn (procedure-content 97, reports-view 74).

**Phiên 2026-10-31 (I18N-3)**:
- De-zh: `server/invoices/actions.ts` (17 chuỗi + locale). **Vùng finance (server + UI + enums) sạch chuỗi Hán.**
- Tiếp (I18N-4): `server/matters/*` messages + `server/clients/*` (message lỗi), rồi UI lớn (procedure-content 97, reports-view 74, procedure-info-panel 89).

**Phiên 2026-10-31 (I18N-4)**:
- De-zh: server matters/clients + export-xlsx (coupled 13 assertion). Lỗi "grep head" đã ghi glossary.
- Test: 2368 pass / 1 skip / 0 fail. Lint 896/744. Vùng finance + server matters/clients sạch chuỗi Hán (trừ license).

**Phiên 2026-10-31 (I18N-11)**:
- De-zh: conflict-section.tsx (52 dòng). 
- **P0 fix**: 3 trang detail (matters/intakes/clients) dùng params sync trong Next 16 → id undefined → 500 hoặc hiển thị sai bản ghi. Đã await params.
- Test: 2368 pass / 1 skip / 0 fail. Lint 896/744.

**Phiên 2026-11-06 (GATE-LINT-1 — nới gate + AUTO-68/69)**:
- **Quyết định gate** (chủ sở hữn duyệt): `max-lines-per-function` `.ts` 20→**30**, `.tsx` 50→**120** (+`skipBlankLines`/`skipComments`); `no-unused-vars` error→**warn**. Giữ nguyên `complexity` ≤10, `max-statements` ≤30, `max-lines` ≤300.
- **Căn cứ**: đo trên repo — 704 lỗi ESLint chỉ có 149 là `complexity` (gate thật); 351 lỗi `.ts` + 139 lỗi `.tsx` từ đếm dòng. Đường cong: `.ts` 20→704, 30→599, 50→511; `.tsx` 50→704, 120→565, 200→197.
- **Kết quả**: 843 problems (704 errors) → **594 problems (460 errors)**, −244 lỗi (−35%). Warning 139 → **134** (5 directive `eslint-disable` thừa đã dọn; 1 lần suýt xoá nhầm phần directive đang có tác dụng ở `bloodTerms.ts` — khôi phục được).
- **Refactor AUTO-68/69**: `intake-sheet.tsx` (God Object 1253 dòng, hàm 1004 dòng, cx 31) → **214 dòng**, hàm 201 dòng, **cx 11**, tách thành 24 module (lib thuần 261 dòng + 21 test, hooks, UI). Test toàn bộ **2486 pass / 1 skip / 0 fail** (2368 → +118).
- **Rủi ro đã phát hiện & khắc phục**: 4 lần suýt mất hành vi khi tách (hard-code dialog, mất `reset()` form, xoá `error=` field, `handler = () => {}`). Bài học ghi `AGENT_PROFILE.md`: *lint xanh không chứng minh hành vi đúng*.
- **Nợ còn lại**: 460 lỗi — 149 `complexity` (ưu tiên tiếp theo), ~107 lỗi đo dòng `.ts`, 47 file quá dài, 18 `max-statements`, 5 parse. God Object chưa tách: `procedure-content.tsx` (1357), `finance-forms.tsx` (747), `client-sheet.tsx` (604), `client-combobox.tsx` (221 dòng/cx 20).

**Phiên 2026-11-06 (AUTO-70→80: P0 complexity + 2 bug thật phát hiện)**:

- **Kết quả tổng**: lint **704 → 438 errors** (−38%); `complexity` **149 → ~106**; test **2486 → 2520** (+34); 14 commit. Gate xanh suốt phiên (typecheck / prisma / 2520 test / smoke).
- **7 hàm P0 đã tách** (đi từ cx cao nhất xuống): `executeRequest` (client.ts, **cx 42→10**), `buildContext` (template-engine, **cx 35→≤10**), `parseSms` (sms-parser, **cx 34→≤10**), `iconFor` (**cx 31→≤10**, chuyển 11 khối if/else thành bảng tra cứu), `InvoiceRequestRowItem` (**cx 32→≤10**), `InfoPanel` (**cx 32→≤10**), `updatePreservation` (**cx 30→≤10**), `TaskCard` (**cx 29→≤10**), `buildArchiveZip` (**cx 29→≤10**).
- **Test mới**: `intake-form-lib` (21), `api/client` (11), `template-context` (17), `sms-parser` helpers (6) — viết TRƯỚC khi tách, khoá hành vi từng chi tiết.
- **🐛 Bug thật phát hiện khi viết test (chưa sửa — cần chủ sở hữn quyết)**: `api.get()` lần 1 trả payload đã unwrap, lần 2 (cache hit) trả **envelope thô** → consumer nhận `data` bọc 2 lớp. 28 file import client này. Sửa = đổi hợp đồng phản hồi nên chỉ khoá hành vi trong test.
- **Phát hiện nảy sinh**: `TaskCard` có **3 khối `console.log` debug lặp lại y hệt** trong production (duplication >2 chỗ — anti-pattern §3.2). Đã gộp còn 1, giữ nguyên nội dung log.
- **Bài học đã ghi `AGENT_PROFILE.md`**: (1) lint xanh không chứng minh hành vi đúng — 4 lần suýt phá hành vi khi tách; (2) script string-manip cho code phức tạp không đáng tin — hỏng JSX/kiểu 5 lần, phải `git checkout` mỗi lần; (3) khi tách phải **chuyển nguyên khối**, không viết lại thân hàm; (4) đo LẠI sau mỗi thay đổi — từng xoá nhầm file khiến complexity quay lại 32.
- **Nợ còn lại**: 438 errors = 246 `max-lines-per-function` `.ts` + ~106 `complexity` + 47 file >300 + 18 `max-statements`. God Object chưa tách: `procedure-content.tsx` (1357), `finance-forms.tsx` (747), `client-sheet.tsx` (604).
- **Phát hiện về gate (cần chủ sở hữn xem xét)**: ngưỡng `.ts` = **30 dòng không khả thi cho mapper dữ liệu**. Bằng chứng: thử tách `manifestRelated` (8 `.map()` × ~11 dòng) thành nhóm nhỏ hơn → lỗi **tăng từ 2 lên 3**. Mỗi mapper ~11 dòng là hợp lý về nhận thức. Đề xuất nới `.ts` lên 40 (+`skipBlankLines`/`skipComments`) cho trường hợp này — cùng logic như quyết định `.tsx` 50→120 đã duyệt.

**Phiên 2026-11-07 (AUTO-82/83 — dedup mapper + P0 build fix)**:
- [R/T] `server/genealogy/person-mapper.ts`: gộp 2 bản copy `mapPrismaPerson`/`mapRelationship` (30 dòng, cx 16 mỗi bản) thành 1 nguồn; `orNull` rut 14 toán tử `??` → cx ≤10. +11 test.
- [R/T] `server/clients/form-values.ts`: nghiệp vụ map form khách hàng rời khỏi `useEffect` (cx 16) — hook chỉ còn điều phối (90 → 24 dòng). +8 test.
- [R] `use-client-submit.ts`: tách submit (transition/toast) khỏi hook chính.
- **[P0] Build production đỏ từ phiên trước**: 2 file finance có **2 directive `"use client"`** trong cùng 1 file (tàn dự nối file ở AUTO-74/78) → Turbopack chặn toàn bộ `npm run build`. Bỏ directive trùng → **build PASS**. *Gate build phải chạy sau mỗi lần tách module.*
- **Test**: 2557 pass / 1 skip / 0 fail (+19). **Lint**: 438 → **433 errors**; warning 156 → 154.
- **Nợ còn lại**: 433 errors = 239 `max-lines-per-function` `.ts` + ~137 `complexity` + 46 file >300 + 15 `max-statements`. Vẫn đề xuất nới `.ts` 30 → 40 (`skipBlankLines/skipComments`) cho trường hợp mapper dữ liệu — căn cứ đo ở phiên AUTO-70→80.
- **Môi trường**: `shelink-db` (postgres của repo) đã khởi động lại; cổng 5432 trước đó bị `server-postgres-1` (project `zigitios`) chiếm. Đăng nhập phiên có session chưa chạy được do thiếu mật khẩu admin dev — chờ chủ sở hữn.

**Phiên 2026-11-07 (AUTO-84→87, chế độ tự động — 4 chu kỳ liên tiếp)**:
- **[AUTO-84][R] Gỡ nhân đôi cây `domain/members`**: 8 file trong `src/components/domain/members/` là bản sao của `src/components/domain/genealogy/members/` (cây đang được app dùng; `MemberForm.tsx` trùng **md5**, chỉ 1 test dùng cây `members/`). Thay bằng **shim re-export** — không xóa file, giữ mọi import path, bỏ ~2900 dòng trùng lặp. Lint 433 → 409 (−24).
- **[AUTO-85][R/T] `procedureToStandingOptions` switch 25 nhánh → bảng tra cứu thuần** (`src/lib/procedure-standings.ts`, chỉ import TYPE từ `enums.ts` nên **không tạo import vòng**); tách `computeGenerations` (cx 22) + `computeBirthOrders` (cx 11) khỏi `LineageManager.tsx` sang `lineage-algorithms.ts`. +22 test. Lint 409 → 403. `LineageManager.tsx` 7 → 3 lỗi.
- **[AUTO-86][D] Bổ sung công cụ thiếu**: `README.md`, `CHANGELOG.md`, `.env.example` (file này được `.gitignore` whitelist `!.env.example` nhưng không tồn tại). Mọi đường dẫn/route/lệnh trong README đã đối chiếu thực tế; vai trò ghi theo **schema thật** và ghi chú lệch với `AGENTS.md` §6.
- **[AUTO-87][R/T] Tách `toParsedSummons` thuần khỏi `parseSummons`** (cx 25 → ≤10). **Bẫy hành vi bắt được khi viết test**: bản tách đầu dùng `filter(typeof==='string' && trim!=='')` khác `filter(Boolean)` gốc ở chuỗi toàn khoảng trắng → đã sửa lại đúng gốc và khoá bằng test.
- **Cổng toàn phiên**: typecheck PASS · prisma:validate PASS · test **2591 pass / 1 skip / 0 fail** (2538 → +53) · **build PASS** (phiên này sửa 1 lỗi P0 build đỏ) · lint **438 → 401 errors**, warning 156 → 154 · smoke `/login` 200, các trang bảo vệ 307 đúng guard.
- **Bài học mới**: (1) in giá trị `.env` ra log khi đối chiếu tên biến = vi phạm §5.5 — chỉ xử lý TÊN biến; (2) tách mapper nhiều `??` không tự giảm cx nếu không rút toán tử qua helper (lặp lại lần 2); (3) test "xanh" có thể là xanh giả khi dùng mã enum không tồn tại — `tsc` mới bắt được.
- **Nợ còn lại**: 401 errors = ~226 `max-lines-per-function` `.ts` + ~116 `complexity` + 43 `max-lines` + 12 `max-statements`. Mục tiêu `complexity` tiếp theo: `MemberForm.tsx` (cx 56/41, 731 dòng — God Object lớn nhất còn lại), `MemberDetailContent` (cx 50), `MattersView` (cx 28/21), `DocumentReviewDialog` (cx 28), `PartyCard` (cx 28), `DataTable` (cx 23), `LineageManager` (component 251 dòng/cx 19).
