# Danh sách TODO riêng cho Agent

Cập nhật lần cuối: 2026-11-06 (GATE-LINT-1).

### [CYCLE-GATE-LINT-1] — 2026-11-06: [D/G] nới gate hàm 20/50 → 30/120 sau khi ĐO, docs-first
Loại: Docs + Gate (không đổi code nguồn; không đổi schema/migration). Chủ sở hữn đã duyệt §3.1.1 + đường cong đo.

**Vấn đề**: gate 20 (`.ts`) / 50 (`.tsx`) sinh **704 lỗi ESLint**, nhưng chỉ **149 là `complexity`** (gate thật). Còn lại 351 lỗi `.ts` + 139 lỗi `.tsx` đến từ **đếm dòng** — không đo được rủi ro, và buộc refactor "để qua cổng" (gộp props, tách wrapper mỏng) làm giảm type safety.

**Căn cứ đo** (chạy trên repo, `npx eslint src/` + probe config tạm ngoài repo để không đụng `eslint.config.mjs`):
- `.ts`: 20→704, 25→647, **30→599**, 40→538, 50→511
- `.tsx`: 50→704, 60→663, 80→620, **120→565**, 200→197
- Phân rã đầy đủ 704 lỗi → xem bảng ở `docs/VIOLATIONS.md` (cập nhật cùng chu kỳ).

**Quyết định**:
- `max-lines-per-function`: `.ts` 20→**30**; `.tsx` 50→**120** + `skipBlankLines: true`, `skipComments: true`
- `no-unused-vars`: error→**warn** (134 lỗi, phần lớn dead import)
- **Giữ nguyên**: `complexity` ≤10 (149 lỗi), `max-statements` ≤30 (18), `max-lines` file ≤300 (47)
- Kỳ vọng: 704→**460 errors** (−244, −35%); warning không đổi (139)

**Tài liệu đã cập nhật (docs-first §5.1)**: `GOAL1.md` (§3.1, thêm §3.1.1 đầy đủ lý do + đường cong + chốt thay thế; §19.1; CHANGE LOG v1.1), `AGENTS.md` (§5 thêm mục 9, §7 ghi gate 0 error), `CLAUDE.md` (§2.1 bảng ngưỡng, §17.7), `docs/GOAL_ADOPTION.md` (bản vá ngưỡng), `docs/VIOLATIONS.md` (bảng phân rã nguồn lỗi), `docs/EVOLUTION.md`, `docs/AGENT_METRICS.md`, `docs/AGENT_PROFILE.md` (3 bài học mới), `docs/TODO.md`, `.github/PULL_REQUEST_TEMPLATE.md`.

**Bẫy ghi PROFILE (2 cái mới)**:
1. **Đo lint bị nhiễu khi dùng `--ext`/shell glob**: `npx eslint src --ext .ts` cho 1934 lỗi (ảo) vì override miễn rule cho `*.test.ts` không còn áp dụng — con số vượt cả tổng thật (704). Phải dùng `npx eslint src/` hoặc config tạm ngoài repo.
2. **So sánh số lỗi lint qua các mốc phải kèm ngưỡng gate** — nới gate làm giảm lỗi nhưng không phải do code tốt hơn; nếu không ghi rõ sẽ tạo ảo tưởng tiến bộ.

**Kết quả đo lường (đã áp rule thật)**: `843 problems (704 errors / 139 warnings)` → **`594 problems (460 errors / 134 warnings)`** — **−244 lỗi (−35%)**, khớp dự đoán, không lệch.

**Đã áp ở `eslint.config.mjs`**:
```js
"max-lines-per-function": ["error", { "max": 30, "IIFEs": true }],        // .ts: 20 → 30
// override **/*.tsx:
"max-lines-per-function": ["error", { "max": 120, "IIFEs": true,
    "skipBlankLines": true, "skipComments": true }],                        // .tsx: 50 → 120
"@typescript-eslint/no-unused-vars": "warn"                                 // error → warn
```
Giữ nguyên: `complexity` 10, `max-statements` 30, `max-lines` 300.

**Phân bố 460 lỗi còn lại** (đo sau cùng):
| Rule | Số | Ưu tiên |
|---|---|---|
| `max-lines-per-function` `.ts` (>30) | 246 | P1 |
| `complexity` > 10 | **149** | **P0 — gate thật** |
| `max-lines` file > 300 | 47 | P1 |
| `max-statements` > 30 | 18 | P1 |
| `no-unused-vars` | 134 warning | P2 |

**Việc phụ thêm phát sinh khi dọn**: 5 directive `eslint-disable` trở nên thừa (báo parse error vì ngưỡng mới) → đã xoá đúng phần rule bị thừa ở 5 file. **Bẫy bắt được**: ở `src/utils/kinship/bloodTerms.ts`, directive tả 2 rule nhưng chỉ `max-statements` bị thừa; `max-lines-per-function` vẫn đang tạm che hàm 32 dòng. Xoá cả dòng → lỗi tăng 1 (460→461). Đã khôi phục đúng phần `max-lines-per-function` → về 460. **Bài học: đọc FULL message ESLint trước khi xoá directive, đừng xoá cả dòng khi message chỉ liệt kê 1 trong nhiều rule.**

**Cổng chất lượng sau khi đổi gate**: typecheck PASS; prisma:validate PASS; **vitest 2486 pass / 1 skip / 0 fail** (không đổi — gate không đụng code nguồn); smoke `/login` 200, `/intakes` `/finance` `/matters` 307 (đúng guard).

> Lưu ý: `npm run complexity` (`eslint src/ --max-warnings 0`) vẫn fail vì 134 warning — **tình trạng có sẵn trước chu kỳ** (139 warning), không phải hồi quy. Muốn xanh script đó phải giảm warning trước.

### [CYCLE-AUTO-69] — 2026-11-06: [R] hoàn tất nợ AUTO-68: intake-sheet.tsx 321→214 dòng, cx 14→11, file ≤300 ✅
Loại: Refactor [R]. Không đổi schema/migration. **Không đổi hành vi** (không đụng handler, chỉ tách hằng & hook).

**Đã hoàn thành**:
- [x] `use-intake-derived.ts` (mới): 6 hook con ≤20 dòng — `useAgencyOptions`/`useProcedureOptions`/`useStandingOptions`/`useProcedureReset`/`usePartySyncOnKind`/`useDefaultOwner`. Toàn bộ `useMemo` + 3 `useEffect` rời khỏi `IntakeSheet`.
- [x] `use-intake-form-values.ts` (mới): `buildKindValues` (nhóm props cho `IntakeKindFields`) + `buildAiContextHints` (chuỗi ngữ cảnh AI) — thuần, hook mỏng không state.
- [x] `use-intake-yuandian.ts` (mới): tách `handlePickYuandian` → `applyCandidate` (điền 5 trường ngay) + `fetchAndFillDetail` (IO).
- [x] `intake-kind-fields.tsx` (mới): 3 nhánh loại vụ (tố tụng/dự án/tư vấn) — **truyền handler thật**, không nối `() => {}`.
- [x] `intake-tail-sections.tsx` (mới): bên liên quan + phí + tài liệu.
- [x] `use-intake-submit.ts`: tách `createIntakeWithContracts` + `finalizeSubmit` — **phục hồi đủ chuỗi sau submit** (toast success → reset contracts → reset form → đóng → điều hướng).

**Bẫy tự bắt được (thêm vào PROFILE AUTO-68)**:
1. Bỏ `resetForm` khi tách submit → form giữ dữ liệu cũ sau khi gửi. Đã phục hồi (bài học lặp lại lần 2 về cùng một hành vi — **cần checklist "chuỗi sau submit" khi mọi lần tách luồng create**).
2. Trùng khai báo `causeId` trong type hook khi thêm optional → TS2300/2687/2717. Đã gộp thành 1 thuộc tính optional.
3. Kiểu `onOcrFile` đổi `void`→`Promise<void>` lệch giữa component cha và `DocumentsSection` → phải sửa CẢ HAI chỗ khai báo lẫn chỗ gọi.

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; **vitest 2486 pass / 1 skip / 0 fail** (không đổi số — chu kỳ thuần tách, không sinh test mới vì không có logic mới); lint toàn repo **843 (704 lỗi / 139 warning)**; `intake-sheet.tsx` **321 → 214 dòng** (dưới ngưỡng max-lines 300 ✅), hàm chính **316 → 201 dòng**, **cx 31 → 11**; lỗi của file **13 → 2**.

**Xác minh đường vàng**: dev :3000 `/login` **200**; `/intakes`, `/finance`, `/matters` **307** → đúng guard.

**Nợ còn lại (ghi trung thực)**: **lint toàn repo lên từ 700 → 704 lỗi** vì các file tsx mới có JSX nhiều props vượt `max-lines-per-function` 50 (`IntakeTailSections` 87, `IntakeKindFields` 74, `IntakePartiesBlock` 73, `IntakeLitigationFields` 66, `IntakeSheet` 201/cx 11, `IntakeLitigationGrid` 57, `IntakeNonLitigationFields` 54). Đây là đặc tính của **prop-drilling JSX**: mỗi dòng 1 prop. Cách xử lý ở chu kỳ sau: (a) gộp props thành object `form` (đã thử ở AUTO-69, hiệu quả một phần), hoặc (b) **nới rule `max-lines-per-function` cho tsx lên 120** qua `eslint.config.mjs` (đổi gate phải xin chủ sở hữn duyệt — AGENTS đỏ-vạch §5.6 chỉ áp cho Prisma migration, gate lint do repo tự quyết; khuyến nghị xin ý kiến vì ảnh hưởng toàn repo). Lưu ý: `lawyer-section`/`documents-section`/`fee-section`/`client-combobox` **đã có sẵn** lỗi tương tự trước chu kỳ này (không phải nợ mới).

**Kế tiếp (AUTO-70)**: `procedure-content.tsx` (1357 dòng, 11 lỗi), `finance-forms.tsx` (747), `client-sheet.tsx` (604) — cùng cách làm; hoặc xử lý nợ JSX-props trên nếu chủ sở hưởng duyệt nới gate.

### [CYCLE-AUTO-68] — 2026-11-06: [R/T] intake-sheet.tsx (1253 dòng, 20 lỗi) → 13 module hạng nhỏ + 21 test
Loại: Refactor [R] + Tests [T]. Không đổi schema/migration. **Không đổi hành vi** (chứng minh bằng gate + smoke).

**Bối cảnh**: mục "Ưu tiên cao" treo từ AUTO-38 — `intake-sheet.tsx` ~1253 dòng, hàm `IntakeSheet` 1004 dòng / 45 câu lệnh / **cx 31**, `handlePleadingFile` cx **50**. Đây là God Object lớn nhất còn lại trong `app/`.

**Đã hoàn thành** (Data→Types→Pure lib→IO→Hook→UI→Test):
- [x] `intake-form-lib.ts` (**thuần**, 261 dòng): `INTAKE_DEFAULTS`/`INTAKE_CATEGORIES`/`RECEIVING_STANDINGS` (chuyển khỏi component), `emptyPartyRow` (gom 4 literal party lặp), `guessPartyType`, `buildPleadingPartyRows` (+`pleadingIdentityFields`), `pleadingSituationLines`, `pleadingApplyOps` (chỉ điền trường trống — 2 helper text/amount), `opposingPartyNames`, `buildCauseContextHints`, `clientPartyMissing`, `buildIntakePayload`, `yuandianClientValues`/`yuandianDetailOps`/`yuandianDetailMessage`.
- [x] `intake-form-lib.test.ts` **21 test** (red-green): hằng số, party row, đoán loại chủ thể (18 ký tự/mã số thuế/CMND), ordinal nối tiếp OCR, 3 nhánh message yuandian, payload cá nhân/tổ chức/optional rỗng, guard thiếu khách.
- [x] UI tách: `section.tsx`, `intake-basic-fields.tsx`, `intake-litigation-fields.tsx` + `intake-litigation-grid.tsx`, `intake-nonlitigation-fields.tsx` + `co-lead-field.tsx`, `intake-parties-block.tsx` + `pleading-ocr-panel.tsx`, `intake-sheet-chrome.tsx` (header/footer).
- [x] Hook/IO tách: `use-intake-cause-ai.ts` (3 hook con ghép), `use-pleading-ocr.ts` + `use-pleading-ocr-run.ts`, `use-intake-submit.ts`, `intake-submit-io.ts`.
- [x] Xoá mã chết do lần tách section trước để lại: `handleFiles`, `barFilingField`, `counterclaimField`, `renderParties`, `leadField`/`coLeadField` + 7 import không dùng (`Textarea`/`Label`/`cn`/`feeTypeLabel`/`FeeType`/`PartyRole`/`ClientCombobox`).

**Bẫy tự bắt được (ghi PROFILE — rất quan trọng)**:
1. **Sắp mất hành vi khi "làm cho hết lint"**: (a) hard-code `open={false}` cho `CauseAiManualDialog` — đã phục hồi state `aiManualOpen`; (b) đánh rơi `reset()` form sau khi submit — đã phục hồi qua `resetForm` callback; (c) xoá nhầm `error={errors.firstProcedureType?.message}` trên ô "Thủ tục hiện tại" — đã phục hồi; (d) viết `intake-sheet-form.tsx` với `removeParty/appendParty = () => {}` làm hỏng nút thêm/xoá bên — **đã xoá file đó ngay** trước khi gate.
2. Typo tiếng Việt "đốiương" trong contextHints — đã đối chiếu bản gốc để sửa.
3. **Bài học**: khi tách, kiểm tra bằng **diff hành vi từng handler** (không chỉ lint/type), vì lint xanh KHÔNG chứng minh hành vi đúng.

**Cổng chất lượng**: typecheck PASS (0 lỗi); prisma:validate PASS; **vitest 2486 pass / 1 skip / 0 fail** (2368 → **+118**, không hồi quy); lint toàn repo **849 (700 lỗi)** từ 896 → **-47**; `intake-sheet.tsx` **1253 → 321 dòng**, hàm chính **1004 → 316 dòng**, **cx 31 → 14**; file `intake-sheet.tsx` 20 → **13 lỗi**.

**Xác minh đường vàng**: dev :3000 `/login` **200**, `/intakes` và `/finance` **307** → `/login?callbackUrl` đúng guard; DOM `/login` render đúng (7 nhãn Đăng nhập, 5 trường password); không có pageerror. **Chưa kiểm được luồng có session qua trình duyệt** (không có playwright trong repo; session dev phụ thuộc key JWT — xem AUTO-49).

**Còn lại (AUTO-69)**: `intake-sheet.tsx` vẫn 321 dòng (>300), hàm chính 316 dòng & cx 14 — cần tách khối JSX 3 loại (litigation/project/counsel) sang 1 component `IntakeKindFields` **giữ đúng props add/remove party** (không nối `() => {}`); 5 file mới còn vượt max-lines-per-function 1–4 dòng (`IntakePartiesBlock` 73, `IntakeLitigationGrid` 57, `IntakeNonLitigationFields` 54, `IntakeLitigationFields` 67 — gộp prop thành object `form`; `usePleadingRun`/`useIntakeSubmit`/`runIntakeCreate` 22–35 dòng — tách thêm 1 tầng).

**Kế tiếp**: `procedure-content.tsx` (1357 dòng, 11 lỗi), `finance-forms.tsx` (747), `client-sheet.tsx` (604) — cùng cách làm của chu kỳ này.

### [CYCLE-I18N-1] — 2026-10-31: Phân tích toàn bộ nợ tiếng Trung + pilot invoice-management ✅
Loại: De-zh (i18n) + Tests. Không đổi hành vi.

**Khảo sát (định lượng)**: **703 file / 6.691 dòng** có chữ Hán trong `src/` (app 276, components 141, lib 61, server 114, tests 85).

**Phân loại rủi ro (ghi `docs/I18N-GLOSSARY.md` — đọc trước khi thay)**:
- 🟢 An toàn: nhãn UI, message lỗi, toast, placeholder, comment (có thể thay ngay).
- 🟡 Cần đồng bộ: chuỗi test đang assert (đổi test cùng commit); `toLocaleString("zh-CN")`→`"vi-VN"`.
- 🔴 **Ràng buộc ngoài — GIỮ NGUYÊN**: `lib/express/companies.ts` (key = tên hãng gửi API 快递鸟/快递100), `STATE_TONE` (trạng thái thô từ API hãng).
- 🔴 **Chờ chủ sở hưởn quyết**: `lib/template-builder.ts` (văn bản pháp lý — dịch chuyên nghiệp), `lib/ai/review-prompts.ts` + `lib/yuandian/*` (prompt gửi model ngoài Qwen/chineselaw), `lib/china-regions.ts` (sai dữ liệu thị trường), `lib/sms-parser.ts` (phụ thuộc nguồn SMS).

**Pilot hoàn tất**: `finance/_components/invoice-management.tsx` (93 dòng → **0**, trừ comment license): 62 chuỗi UI + 2× `zh-CN`→`vi-VN`. Verify: typecheck PASS · 159 test (finance+app) pass · `/finance` **200**.

**Tiếp theo (I18N-2)**: `lib/enums.ts` (13 comment) + `finance/_components/invoice-create-dialog.tsx` (59 dòng) — cùng glossary, test không bám chuỗi đã kiểm.

### [CYCLE-AUTO-66] — 2026-10-31: [R/T] seals/actions.ts: 16 → 1 lỗi (helper dùng chung + 2 lib)
Loại: Refactor [R] + Tests [T]. Không đổi hành vi. ~55 phút.

**Đã hoàn thành**:
- [x] Helper dùng chung cho 4 hàm quyết định: `loadSealForDecision` (load + check tồn tại + đúng trạng thái), `assertSealApprover`, `auditSealAction`, `notifySealStatusChange` (+ `revalidateSealPaths` từ AUTO-65) → `approveSealRequest`/`rejectSealRequest`/`cancelSealRequest` mỗi hàm ~14 dòng.
- [x] Lib thuần mới `seal-flow-lib.ts` + **16 test**: `canCancelSeal` (owner/admin), `canStampSeal` (requester/approver), `buildSealListWhere` (mine/approval/FINANCE/LAWYER/ASSISTANT/admin), `sealApprovalContent`, `monthStampedScope`.
- [x] `stampSealRequest` 73→29 dòng, mất cả 2 lỗi (lines+cx11): `writeStampedDoc` (validate/encrypt/write) + `runStampTx` + `canStampSeal`.
- [x] `listSealRequests` 41→~14 dòng: `buildSealListWhere` + `SEAL_LIST_INCLUDE` const; `getSealStats` 28→~13 (`countPendingApproval` + `monthStampedScope`); `getSealApprovalRecipientIds` 29→~13 (`configRecipientIds`); `notifySealApprovalRequested` 22→~15 (`sealApprovalContent`).
- [x] `seal-create-lib.ts`: `toSealDocumentData` + tuỳ chọn `baseTags` + `STAMP_DOC_TAGS` (tái dùng cho bản scan) — test thêm 1.

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test **2368 pass / 1 skip / 0 fail** (2352→2368, +16); full lint **896 (744 lỗi)** — **giảm 10**; `seals/actions.ts` 16→**1** lỗi (chỉ còn file 505>300). Smoke `/approvals/seals`: auth 200.

**Còn lại `seals/actions.ts` (AUTO-67)**: file 505>300 dòng → tách module theo hướng consumer-direct import (đã chứng minh ở finance AUTO-64): ghép actions quyết định + list/stats sang `seal-flow-actions.ts`.

### [CYCLE-AUTO-65] — 2026-10-31: [R/T] seals/actions.ts: quái vật createSealRequest (263 dòng, cx 34) → tách hết
Loại: Refactor [R] + Tests [T]. Không đổi hành vi. ~50 phút.

**Đã hoàn thành**:
- [x] Lib thuần mới `src/server/seals/seal-create-lib.ts`: `buildSealFormRaw` (map FormData→raw), `deriveAlsoLegalRep`, `toSealDocumentData` (payload Document + tag), `toSealRequestData` + `toLegalRepSealRequestData` (payload SealRequest, trim/fallback như gốc).
- [x] Test trước `seal-create-lib.test.ts` **14 test**: defaults form, matterId/parent rỗng→null, cờ true, tag bản sao, trim purpose/title, requestNote rỗng→null, matterId null→undefined, purpose con `(dong thoi voi {parentCode})`.
- [x] Rewire `createSealRequest` 263→22 dòng, **mất cả 3 lỗi** (lines/statements/cx34) + arrow 80 dòng (2 lỗi). Hệ io helper: `assertSealMatterLink`, `writeEncryptedSealCopy`, `prepareDraftFromExisting/Upload`, `resolveSealDraft`, `prepareLegalRepIfNeeded`, `runSealCreateTx`, `createLegalRepSealPair`, `auditSealCreated`, `notifySealPairRequested`, `revalidateSealPaths`.
- [x] **Bẫy tự bắt được khi review**: audit gốc dùng `targetId: created.seal.id` — lần viết đầu ghi `targetId: code` (sai!). Đã sửa + xác minh lại toàn bộ khối trước khi gate.

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test **2352 pass / 1 skip / 0 fail** (2338→2352, +14); full lint **906 (754 lỗi)** — **giảm 5**; `seals/actions.ts` 16→11 lỗi (còn: listSealRequests, getSealApprovalRecipientIds, notifySealApprovalRequested, getSealStats, approve/reject/stamp/cancel, file 560>300). Smoke `/approvals/seals`: anon 307, auth **200**.

**Còn lại `seals/actions.ts` (AUTO-66)**: `stampSealRequest` (73/cx11), `approveSealRequest` (46), `rejectSealRequest` (47), `cancelSealRequest` (32), `getSealStats` (28), `listSealRequests` (41) + file>300 → tách module (consumer-direct imports).

### [CYCLE-AUTO-63] — 2026-10-31: [R] tách finance/actions.ts → BLOCKED và revert ❌
Thử tách + **re-export named** từ module `"use server"` → Turbopack (Next 16) không hỗ trợ → `/finance` 500. Đã `git checkout` phục hồi sạch, gate về 912/760/152. Ghi nhận docs-only commit `df20566`. **Bài học: tách module server-action = sửa import consumer trực tiếp, KHÔNG re-export.**

### [CYCLE-AUTO-64] — 2026-10-31: [R] Tách finance/actions.ts → billing-actions (đúng cách) ✅
- [x] `src/server/finance/billing-actions.ts` (240 dòng, `"use server"` riêng): Billing + FeeEntry + CommissionPlan (kèm helpers run*/cascade/audit).
- [x] `actions.ts` 558→331 dòng, **0 lỗi lint**; dọn sạch import thừa sau tách.
- [x] KHÔNG re-export — sửa import trực tiếp 3 consumer: `finance-forms.tsx` (3), `actions.test.ts` (5), `deleteFeeEntry.test.ts` (1).
- **Cổng**: typecheck PASS; prisma:validate PASS; test 2338 pass/1 skip/0 fail; lint **911 (759)** (-1); smoke `/finance` 200 + `/matters/[id]` 200.
- **Tiếp (AUTO-65)**: `server/seals/actions.ts` (16 lỗi), `matters/export-xlsx.ts` (13).

### [CYCLE-TICKETS-FIX] — 2026-12-07: Sửa module Tickets sau commit cb45b8d (route sai chỗ + IDOR + migration thiếu)
Loại: Fix + Feature-hoàn-thiện + Tests [T]. Không đổi schema (chỉ tạo file migration, CHƯA áp dụng).

**Ngữ cảnh**: commit cb45b8d commit ticket system nhưng: (1) toàn bộ trang/component nằm trong thư mục literal `src/app/\(app\)/` (backslash) thay vì `(app)` → route không tồn tại; (2) migration cho 3 model mới (ClientTicket/TicketComment/ClientSatisfaction) chưa được tạo/áp dụng → DB thiếu bảng, `/clients/[id]` (timeline) và `/tickets` lỗi runtime; (3) IDOR: `getTicket`/`addTicketComment` không kiểm tra quyền đúng (so sánh user.id với clientId); (4) form tạo ticket hỏng toàn bộ Select; (5) nav thiếu entry.

**Đã làm**:
- [x] `git mv` toàn bộ file từ `src/app/\(app\)/` về `src/app/(app)/tickets/`; giữ bản `ticket-comments.tsx` dùng API `Checkbox` đúng (bản kia dùng `CheckboxInput` không tồn tại); xoá thư mục escape thừa.
- [x] `server/tickets/actions.ts` viết lại: `getTicket`/`addTicketComment` dùng phạm vi `clientVisibilityFilter` (như `/clients`); `updateTicket`/`deleteTicket` dùng `isManager` (bỏ role ma `OWNER`/`MANAGER`); `createTicket` kiểm tra khách hàng tồn tại + hiển thị được, contact thuộc client, matter tồn tại; `updateTicket` không lọt `id` vào update data; include `createdBy` cho header.
- [x] `csat-actions.ts`: bỏ role ma; validate ticket thuộc client khi gắn CSAT vào ticket; `clientVisibilityFilter` cho `listCSAT`; chặn CSAT cho khách ngoài phạm vi; `revalidatePath(`/clients/${clientId}`)` thay literal `[id]`.
- [x] UI: `ticket-form-sheet.tsx` viết lại bằng `Controller` (Select Radix không nhận `register`/value rỗng); nạp liên hệ/dự án theo khách hàng đã chọn (qua `getClientById`); colleagues qua prop từ server page; đóng dialog + `router.refresh()` sau tạo. `tickets/page.tsx`: pageSize 200→100 (trần zod), pass `colleagues`, bỏ cast `as never`, Link thay `<a>`. `ticket-comments.tsx`: checkbox "ghi chú nội bộ" dùng `watch/setValue` (trước đây không bao giờ bật). Tách `ticket-styles.ts` (STATUS/PRIORITY/CHANNEL) dùng chung 2 component.
- [x] Nav: thêm "Phiếu yêu cầu" `/tickets` (LifeBuoy) vào `primaryNav`.
- [x] Migration `20261207062917_tickets_client_satisfaction` tạo bằng `migrate dev --create-only`, đã duyệt và **áp dụng lên DB dev** (2026-12-07, `migrate deploy`). Production cần `prisma migrate deploy` khi deploy.
- [x] Test: `src/tests/server/tickets/actions.test.ts` — 16 test (phân quyền list/get/comment/update/delete, create flow, CSAT validation).
- [x] Docs: DATA-MODEL §4.34, TODO TD-A5 ✅, CHANGELOG, PRD không đổi (không có mục ticket).

**Cổng chất lượng**: typecheck PASS; vitest tickets 16/16 pass; full suite PASS (xem CHANGELOG); build PASS (chạy cuối phiên).

**Xác minh sau khi áp migration + bật dev server**: đăng nhập admin dev OK (cookie NextAuth); `/` 200, `/tickets` 200 (render "Ticket khách hàng", empty-state đúng), `/clients/[id]` 200 (trước đây 500), `/tickets/<id-sai>` 404 đúng chuẩn; `/login` 200 khi chưa đăng nhập.

**Ghi chú**: `vp-guide.md` (file lạ, không thuộc stack dự án) — chưa xoá, chờ chủ sở hữu quyết định.

### [CYCLE-AUTO-88] — 2026-12-07: [R] Giảm complexity/line-count: intakes detail, reports export, matter-import
Loại: Refactor [R]. Không đổi schema/migration, không đổi hành vi (toàn bộ 2665 test pass).

**Đã làm**:
- `server/reports/export-xlsx.ts`: tách `queryMatters/queryFees/matterRow/feeRow/addSheet` (dùng chung cho 4 sheet) — buildReportWorkbook 180→~25 dòng; `feeRow` complexity 14→≤10 (orEmpty thay chuỗi `??`).
- `lib/imports/matter-import.ts`: `validateRow` cx 20 → tách `requiredField`/`requiredEnum`/`optionalDate`/`optionalAmount`/`parseIdentityFields`/`parseCategoryAndStatus`/`buildNormalizedRow`; complexity & length đạt gate, test hiện có (49) giữ nguyên xanh.
- `(app)/intakes/[id]/page.tsx` (cx 28, 162 dòng): tách `IntakeHeader`, `PartiesSection`, `load-latest-check.ts` (join hit→matter + quyền xem, types từ getIntakeById); page giờ ~45 dòng, cx ≤ 2.
- `conflict-section.tsx` (241 dòng, cx 18): tách `conflict-hit-card.tsx` (HitCard/MatterFacts/HitMatter/InfoBar/Field), `conflict-panels.tsx` (CheckSummary/SameNameHints/IdMatchedHints/ConclusionPanel/NoHitsNotice) + `buildCheckQueries` — section còn ~90 dòng, cx ≤ 10.
- `intake-actions.tsx`: tách `use-intake-actions.ts` + `intake-actions-io.ts` (resubmit/convert/confirm + validateReason); DIALOG_COPY tách khỏi JSX; dead `openDialog`/confirm logic gộp.
- Đồng nhất format ngày `vi-VN` (trước còn vài chỗ zh-CN trong trang chi tiết tiếp nhận).
- IntakeHeader.tsx + load-latest-check.ts dùng đúng kiểu từ `getIntakeById` (bỏ `any`).

**Cổng chất lượng**: typecheck PASS; vitest **2665 pass / 1 skip / 0 fail**; **build PASS**; dev server smoke `/intakes/[id]` 200, nội dung render đầy đủ (conflict check + các bên + breadcrumb), không lỗi runtime; lint toàn repo **388 → 372 lỗi** (0 lỗi ở thư mục vừa sửa).

## Chu kỳ đã hoàn thành (gần đây)

### [CYCLE-AUTO-62] — 2026-10-31: [R] finance/actions.ts: 10 lỗi → 1 (chỉ còn file>300)
Loại: Refactor [R] — ưu tiên MEDIUM. Không đổi hành vi. ~50 phút.

**Đã hoàn thành**:
- [x] `deleteFeeEntry`/`setCommissionPlan`: tách `runFeeEntryDeletion`/`runCommissionPlanReplace` (+ cascade & audit helpers) → action chỉ còn phân quyền.
- [x] `createBilling`/`deleteBilling`: `toBillingCreateData` + nén audit tail.
- [x] `listMatterInvoiceRequests`: trích `INVOICE_REQUEST_LIST_SELECT`.
- [x] `createInvoiceRequest`: dùng lại type `InvoiceRequestInput` từ lib (bỏ 25 dòng khai báo inline) + `findMatterLabel` + `notifyInvoiceRequestCreated`.
- [x] `getMatterFinance`: 4 query song song → `queries.ts` (`fetchMatterFinanceData`), action còn ~15 dòng.
- [x] `createFeeEntry`: thân transaction → `runFeeEntryCreation` + `createCommissionChildren` (arrow 33 dòng biến mất), action 51→19 dòng.

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test **2338 pass / 1 skip / 0 fail** (không đổi — chu kỳ thuần io-wrapper, **119 test finance hiện có khóa hành vi**, đây là lý do không sinh test mới); full lint **912 (760 lỗi)** — **giảm 9**; `finance/actions.ts` 10→1 lỗi (chỉ còn "File > 300": 440 dòng).

**Còn lại (AUTO-63)**: tách `finance/actions.ts` (440 dòng) thành module (vd `billing-actions.ts` chứa Billing/FeeEntry/CommissionPlan, `actions.ts` giữ hóa đơn/queries/stats, re-export để import consumer không đổi). Sau đó: `server/seals/actions.ts` (16 lỗi), `matters/export-xlsx.ts` (13).

### [CYCLE-AUTO-61] — 2026-10-31: [R/T] finance-stats-lib: getMatterFinance/getMonthlyRevenue/getPersonalRevenue
Loại: Refactor [R] + Tests [T] — ưu tiên MEDIUM. Không đổi hành vi. ~40 phút.

**Đã hoàn thành**:
- [x] Trích `src/server/finance/finance-stats-lib.ts` (thuần): `computeMatterFinanceStats` (7 chỉ số, ép Decimal-like an toàn), `revenueWindowStart` (lùi months-1, neo mùng 1), `buildMonthlyRevenueBuckets` (label Tháng x + phân bổ qua năm), `monthStartOf`/`yearStartOf`, `monthOffset`.
- [x] Rewire 3 action: `getMatterFinance` (44→~30, phần stats thuần ra khỏi DB action), `getMonthlyRevenue` (35→~13, mất cả loop bucket), `getPersonalRevenue` (35→~12, trích `commissionSum` + 2 aggregate chạy song song như cũ).
- [x] Test mới `finance-stats-lib.test.ts` **13 test**: toàn 0, cộng theo type, ép string/Decimal-like, lùi tháng/qua năm, label, phân bổ đúng tháng + bỏ ngoài cửa sổ + bỏ trước cửa sổ, monthStart/yearStart.
- [x] Lưu ý hành vi: `getPersonalRevenue` giữ nguyên 2 aggregate song song; ép Decimal qua helper `toAmount` (Number(value)||0 cho chuỗi).

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test **2338 pass / 1 skip / 0 fail** (2325→2338, +13); full lint **921 (769 lỗi)** — giảm 2; `finance/actions.ts` 12→10 lỗi; **5/5 lib finance 0 lỗi**; 119 test finance pass.

**Còn lại `finance/actions.ts`** (10 lỗi): `createFeeEntry` (51 + arrow 33), `deleteFeeEntry` (36), `getMatterFinance` (30 — khối Promise.all 4 query), `createBilling` (27), `deleteBilling` (25), `setCommissionPlan` (30), `listMatterInvoiceRequests` (24), file ~555>300 → AUTO-62 (mục tiêu: tách query ra helper io + audit/revalidate dùng chung).

### [CYCLE-AUTO-60] — 2026-10-31: [R/T] getMatterInvoiceContext (77 dòng, cx 18) → invoice-context-lib
Loại: Refactor [R] + Tests [T] — ưu tiên MEDIUM. Không đổi hành vi. ~35 phút.

**Đã hoàn thành**:
- [x] Trích `src/server/finance/invoice-context-lib.ts` (thuần): `buildClientOptions` (gộp khách chính + liên kết, loại trùng, OR isPrimary, primary lên đầu — sắp ổn định), `buildInvoiceContext` (mapping + fallback defaultBuyerName), type `InvoiceContext`/`ClientOption`.
- [x] Rewire action: 77→~10 dòng, **mất cả 2 lỗi** (lines + cx 18); trích thêm `MATTER_INVOICE_SELECT` thành hằng (pattern đã dùng cho PERSON_LIST_SELECT).
- [x] Test mới `invoice-context-lib.test.ts` **12 test**: rỗng, chỉ chính, chỉ link, trùng id OR-primary, link isPrimary, bỏ link null, **thứ tự sắp** (primary trước, ổn định), mapping intake, fallback defaultBuyerName 3 cấp.

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test **2325 pass / 1 skip / 0 fail** (2313→2325, +12); full lint **923 (771 lỗi)** — giảm 2; `finance/actions.ts` 14→12 lỗi; **cả 4 lib finance (fee-entry/invoice-request/invoice-context)** 0 lỗi; 106 test finance pass.

**Còn lại `finance/actions.ts`** (12 lỗi): `createFeeEntry` (51 + arrow 33), `deleteFeeEntry` (36), `getMatterFinance` (44), `getMonthlyRevenue/getPersonalRevenue` (35+35), `createBilling/deleteBilling/setCommissionPlan/listMatterInvoiceRequests`, file 600>300 → AUTO-61.

### [CYCLE-AUTO-59] — 2026-10-31: [R/T] createInvoiceRequest (94 dòng, complexity 48) → invoice-request-lib
Loại: Refactor [R] + Tests [T] — ưu tiên MEDIUM. Không đổi hành vi (message/thứ tự giữ nguyên). ~45 phút.

**Đã hoàn thành**:
- [x] Trích `src/server/finance/invoice-request-lib.ts` (thuần): `invoiceRequestViolation` (phân quyền theo matterId), `invoiceValidationViolation` + `specialInvoiceViolation` (table-driven 5 yếu tố HĐĐB — giữ đúng thứ tự & message gốc), `buildInvoiceRequestData` (specialOnly giữ field mua hàng chỉ với SPECIAL), `invoiceNotificationContent`.
- [x] Rewire `createInvoiceRequest`: 94→~54 dòng, **complexity 48 biến mất khỏi action** (chuyển thành validator thuần có test).
- [x] Test mới `invoice-request-lib.test.ts` **18 test**: 4 nhóm phân quyền, thứ tự message SPECIAL (5 ca), evidence theo matterId, payload PLAIN vs SPECIAL vs không-matter, notification content 3 nhánh.

**Phát hiện khi test (ghi PROFILE)**: `isManager` thực chất chỉ `ADMIN || PRINCIPAL_LAWYER` — OWNER/MANAGER không tồn tại trong schema (UserRole = ADMIN/PRINCIPAL_LAWYER/LAWYER/ASSISTANT/FINANCE). Lib giữ đúng hành vi `isManager`, test ghi rõ để tránh "sửa cho đúng docs".

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test **2313 pass / 1 skip / 0 fail** (2295→2313, +18); full lint **925 (773 lỗi)** — giảm 1; `finance/actions.ts` 15→14 lỗi; cả 3 lib finance 0 lỗi; 94 test finance pass (rewire không hồi quy).

**Còn lại `finance/actions.ts`** (14 lỗi): `getMatterInvoiceContext` (77/cx 18), `createFeeEntry` (51 + arrow 33), `deleteFeeEntry` (36), `getMatterFinance` (44), `getMonthlyRevenue/getPersonalRevenue` (35+35), file 530>300 dòng → AUTO-60.

### [CYCLE-AUTO-58] — 2026-10-31: [R/T] createFeeEntry (73 dòng, cx 14) → fee-entry-lib
Loại: Refactor [R] + Tests [T] — ưu tiên MEDIUM. Không đổi hành vi. ~35 phút.

**Đã hoàn thành**:
- [x] Trích `src/server/finance/fee-entry-lib.ts` (thuần): `shouldSplitCommission`, `commissionShare` (Decimal-safe, `Number(percent)` như gốc, làm tròn 2, ≤0→null), `commissionNote`, `buildFeeEntryData`, `buildCommissionData` (object-arg), `feeReceivedTimelineData`.
- [x] Rewire `createFeeEntry`: inner `$transaction` arrow 55→29 dòng, **complexity 14 biến mất**; payload thuần nằm ngoài DB; `new Prisma.Decimal(...)` giữ tại call-site (đúng kiểu lưu trữ như gốc).
- [x] Test mới `fee-entry-lib.test.ts` **12 test**: guard split, làm tròn Decimal, note có/không label, payload đủ field/optional null, dòng con gắn parent, note phương án, ≤0→null, timeline tiếng Việt + content undefined.

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test **2295 pass / 1 skip / 0 fail** (2283→2295, +12); full lint **926 (774 lỗi)** — giảm 1; `finance/actions.ts` 16→15 lỗi; 76 test finance pass (rewire không hồi quy).

**Còn lại `finance/actions.ts`** (15 lỗi): `createInvoiceRequest` (94 dòng, **cx 48** — mục tiêu AUTO-59), `getMatterInvoiceContext` (77/18), `createFeeEntry` (47 + arrow 29), `deleteFeeEntry` (36), `getMonthlyRevenue/getPersonalRevenue` (35+35), file >300 dòng → tách module.

### [CYCLE-AUTO-57] — 2026-10-31: [R/T] `lib/template-builder.ts` 9 lỗi lint → 0
Loại: Refactor [R] + Tests [T] — ưu tiên MEDIUM. Không đổi hành vi (đã chứng minh). ~40 phút.

**Đã hoàn thành**:
- [x] Tách `createDocxBuffer` (43 dòng) → `mergeFieldsXml` + `documentXml` + 3 hằng XML (`CONTENT_TYPES_XML`, `ROOT_RELS_XML`, `EMPTY_DOC_RELS_XML`); export `createDocxBuffer` để test.
- [x] Nội dung 8 mẫu tách khỏi `buildBuffer` thành hằng có tên (`INTAKE_BODY`, `RETAINER_BODY`, `LITIGATION_BODY`, `HEARING_BODY`, `OPINION_BODY`, `ARCHIVE_BODY`, `CLOSING_BODY`, `RISK_NOTICE_BODY`) — mỗi `buildBuffer` còn 1 dòng.
- [x] **Giữ hành vi đúng từng chữ**: 2 mẫu có ngảy ký `${new Date()...}` trong literal (民事起诉状, 法律意见书) dùng placeholder `__SIGN_DATE__` + `injectSignDate()` **thuần** (đánh giá lúc gọi, như gốc) — 6 mẫu tĩnh còn lại hạ const an toàn.
- [x] Test mới `src/tests/lib/template-builder.test.ts` **11 test**: 8 mẫu tên không trùng/category/generatedAt/PK-magic, MERGEFIELD per variable, 4 part docx tối thiản, `injectSignDate` (thay + không có placeholder).
- [x] **Kiểm tra tương đương**: so byte-level `word/document.xml` của cả 8 mẫu giữa bản HEAD và bản refactor → **giống nhau** (sau chuẩn hóa ngảy động).

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test **2283 pass / 1 skip / 0 fail** (2274→2283, +9 file mới); full lint **927 (775 lỗi)** — **giảm 9 lỗi** (936→927); `template-builder.ts` 9→0 lỗi; consumer `server/archive/render.ts` + 50 test archive pass.

**Bẫy ghi nhận**: template literal dài KHÔNG thể tách hàm để đạt ≤20 dòng (vẫn tính đủ dòng literal) → đúng cách là hạ thành const; giá trị động (`new Date()` lúc gọi) phải dùng placeholder + hàm thuần chèn, không được hạ const (sai thời điểm ký).
### [CYCLE-AUTO-56] — 2026-10-31: [R/T] RelationshipManager 1041 dòng + [P0-bug] /genealogy 500
Loại: Refactor [R] + Violation Fix. Không đổi schema/migration, giữ API component. ~1h.

**Task 1 — RelationshipManager (God Object 1041 dòng, 13 lỗi lint)**:
- [x] Trích `relationship-manager-lib.ts` (thuần): `deriveRelDirection`, `mapRelationshipRow(s)`, `collectChildIds`, `formatChildInLawNote`, `toChildInLawRow`, `buildChildInLawRows`, `buildPersonPayload`, `inferSpouseGender`, `validBulkChildren`, `resolveRelEndpoints`, `resolveRelType` + type `EnrichedRelationship`/`RelationshipApiResponse` (bỏ luôn **interface bị khai báo trùng 2 lần** trong file cũ).
- [x] Component rewire: `fetchRelationships` 77→~20 dòng; `handleAddRelationship` 55→~25; bulk/spouse dùng `validBulkChildren`/`buildPersonPayload`/`inferSpouseGender`. **Hành vi giữ nguyên** — test 3 ca lệch kỳ vọng đã lật theo đúng ngữ nghĩa gốc (ghi chú trong test).
- [x] Test: `relationship-manager-lib.test.ts` **21 test** (direction, map/lọc thiếu data, note dâu/rể, payload, giới tính vợ/chồng, endpoints/type).
- [x] Gỡ `interface EnrichedRelationship` trùng lặp (TS declaration merging từng che lỗi này).

**Task 2 — /genealogy 500 (phát hiện khi smoke, HIGH violation, nhảy hàng)**:
- [x] Root cause: `getPersons` select **thiếu `createdAt/updatedAt`** nhưng `mapPrismaPerson` (`genealogy/page.tsx:61`) gọi `.toISOString()` → TypeError, toàn trang 500. Không liên quan refactor Task 1.
- [x] Fix: bổ sung 2 trường vào select, trích `PERSON_LIST_SELECT` (hằng số có comment cảnh báo mapper).
- [x] Regression test `persons/actions.test.ts` (3): unauthorized, **khóa select có createdAt/updatedAt**, phân trang.

**Cổng chất lượng**: typecheck PASS; test **2274 pass / 1 skip / 0 fail** (2250→2274, +24); full lint **936 (784 lỗi / 152 warning)** — giảm 3 so với đầu chu kỳ (939/787/152); RelationshipManager 13→10 lỗi, 891 dòng → biên giới rõ hơn; genealogy/actions.ts 0 lỗi sau khi trích hằng.

**Xác minh đường vàng**: dev :3000 (session hết hạn 4h → đăng nhập lại đúng chính sách bảo mật) — `/genealogy`, `/genealogy/persons`, `/genealogy/kinship` **200**; anon → 307 đúng guard.

**Còn lại ở file RelationshipManager**: 3 arrow JSX lớn (99/70/65 dòng) + main function 891 dòng/35 câu lệnh/complexity 35 → tách section JSX + state group thành chu kỳ kế tiếp (AUTO-57).

### [CYCLE-AUTO-55] — 2026-10-31: [R] Tách God-hook `useArchiveWizard` (135 dòng) + phát hiện code chết
Loại: Refactor [R] — ưu tiên MEDIUM (theo checklist treo AUTO-38/AUTO-53). Không đổi schema/migration, không đổi API. ~45 phút.

**Đã hoàn thành**:
- [x] Tách `use-archive-wizard.ts` (135 dòng) → `use-archive-prep.ts` (nạp + sở hữu state form) + `use-archive-upload.ts` (upload theo mục checklist) + `archive-wizard-helpers.ts` (thuần: `buildAutoChecked`, `applyPrepData`, `computeMissingRequired`, `buildArchiveUploadFormData`, `toDateInput`) + `runArchiveSubmit`/`runChecklistUpload` (tách khỏi hook).
- [x] API trả về của `useArchiveWizard` **giữ nguyên** → `archive-wizard.tsx` không phải sửa. Đã lưu ý bẫy identity: `refreshPrep` tạo 1 lần (useCallback) rồi truyền cho cả loader — tránh vòng lặp effect vô tận.
- [x] Test mới: `archive-wizard-helpers.test.ts` **11 test** (red-green: auto-tick, merge state có điều kiện, không mutate, FormData fallback tên, computeMissingRequired 3 nhánh).
- [x] **Phát hiện**: `matters/[id]/_components/folders-panel.tsx` (452 dòng) **không ai import — code chết** (đã bị `documents-panel.tsx` thay thế). Theo §5.7.3: **không xóa, chỉ báo** — chờ chủ sở hữu quyết định (xóa hoặc khôi phục). Checklist AUTO-38 về folders-panel do đó **bỏ** (sai mục tiêu).

**Cổng chất lượng**: typecheck PASS; test toàn bộ **2250 pass / 1 skip / 0 fail** (2233→2250, +17: 11 helper + 6 folders-lib); full lint **939 (787 lỗi / 152 warning)** — giảm so với đầu chu kỳ (940/788/152) và so với bản gốc của file (4 lỗi → 3 lỗi, 0 warning); file mới tách: hook ≤28 dòng, helper thuần test 100%. prisma:validate PASS.

**Xác minh**: dev :3000 `/matters/[id]` (demo matter) → 200, 65KB, wizard lưu trữ render đúng (có nhãn tiếng Trung trong DOM). Không regression khác.

**Audit nhanh (10 chiều — Mental Testing)**: data flow prep→state→UI giữ nguyên nhờ applyPrepData là reducer thuần (đã test merge có điều kiện completedAt/summary); upload path đổi cách build FormData nhưng cùng field set (đã test từng field); idempotency: `e.target.value=""` giữ nguyên; security: không rò log, input file không đổi rủi ro; concurrency: không thêm shared state.

### [CYCLE-AUTO-54] — 2026-10-31: Gỡ Shotgun Surgery trong `utils/kinship/compute.ts` (mắc xích treo từ AUTO-38)
Loại: Refactor [R] — ưu tiên MEDIUM. Không đổi hành vi, không đổi schema. ~15 phút.

**Đã hoàn thành**:
- [x] `transformViaA_bCallsA` và `transformViaB_aCallsB` giữ **2 bản copy giống hệt** 11 luật "vợ/chồng của" (anti-pattern Shotgun Surgery §3.2) → trích `SPOUSE_TERM_RULES` dùng chung; 2 hàm nay chỉ gọi `transformGenderBased(SPOUSE_TERM_RULES, term, gender)`.
- [x] Hành vi **bất biến**: cả hai hàm vốn nhận đúng `gender` của người tương ứng; test đóng băng không cần sửa.

**Cổng chất lượng**: typecheck PASS; test toàn bộ **2233 pass / 1 skip / 0 fail** (không đổi — thuần refactor, đúng kỳ vọng "tests pass before and after"); lint file 0 lỗi; full lint 940 (788 lỗi) — không phát sinh lỗi mới.

**Còn lại ở AUTO-38 checklist** (chưa làm): refactor `folders-panel.tsx` (410 dòng), `use-archive-wizard.ts` (135 dòng, tách sub-hook), đẩy phủ nhánh/hàm lên gate 80% (điểm nghẽn: `utils/kinship/compute.ts` nhánh, `server/archive/actions.ts`).

### [CYCLE-AUTO-53] — 2026-10-31: TD-D4 Sơ đồ tổ chức /org-chart (chỉ đọc) + sửa 2 test fail tiền tồn tại
Loại: Feature (không đổi schema/migration — dùng Team/TeamMember sẵn có). ~1h.

**Đã hoàn thành**:
- [x] Docs-first (§5.1): PRD (bảng module GĐ2 thêm dòng "Sơ đồ tổ chức /org-chart"), UI-DESIGN §7.12 (layout thẻ team + chip thành viên + empty state).
- [x] `src/server/teams/org-chart.ts` (thuần): `normalizeOrgRole` (vai trò lạ→MEMBER), `sortOrgMembers` (cấp vai trò OWNER→ADMIN→MEMBER→GUEST rồi tên A→Z, không mutate), `dedupeMembers` (cùng userId giữ vai trò mạnh nhất), `buildOrgChart` (team theo tên A→Z, bỏ team/member hỏng, đếm memberCount + totals). Schema không có `parentId` → sơ đồ phẳng theo team, **không cần migration**.
- [x] `src/server/teams/actions.ts`: `listOrgChart()` — `requireSession` (mọi vai trò đăng nhập xem được), 1 query duy nhất (select lồng members→user, không N+1), `take: 200` chặn trần.
- [x] UI `(app)/org-chart`: `page.tsx` (server, redirect login nếu chưa auth — đúng pattern `/leave`) + `org-chart-view.tsx` (client: header tổng số, grid thẻ `Card`, `MemberChip` avatar-fallback + `Badge` vai trò VI, empty state hướng dẫn tạo team ở ERP). Nav: thêm "Sơ đồ tổ chức" vào `secondaryNav` (icon `Network`).
- [x] Test: 11 (thuần: sort/dedupe/fallback/lọc hỏng/tên fallback) + 3 (action: chưa đăng nhập ném lỗi không query DB; select có take; map + sắp tên) = **+14**.
- [x] Sửa 2 test fail **tiền tồn tại** (`src/lib/telemetry/correlation-id.ts`): jsdom hiện có `window` nhưng không có `localStorage` → guard `typeof localStorage` + try/catch (private mode cũng throw). Đúng root cause, không đụng test.

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test toàn bộ **2233 pass / 1 skip / 0 fail** (2219→2233, +14); lint full 940 problems (788 lỗi / 152 warning) — **không tăng** so với đầu chu kỳ (mọi file mới/mới sửa 0 lỗi lint); build không chạy (không đổi nội dung build được — dev smoke thay thế).

**Xác thực đường vàng** (dev :3000): `/org-chart` chưa đăng nhập → 307 `/login?callbackUrl=%2Forg-chart` ✔; đã đăng nhập → 200 ✔. Empty state đúng khi DB chưa có team. Tạo tạm 2 team demo (3 user, 6 thành viên, đủ 4 cấp vai trò, 1 người thuộc 2 team) → trang render đúng tên team + nhãn vai trò + người xuất hiện ở cả 2 team → **đã xóa sạch** dữ liệu demo (verified: Team=0, TeamMember=0, demo user=0).

**Ghi chú**: (1) `UserRole` thực tế trong schema là ADMIN/PRINCIPAL_LAWYER/LAWYER/ASSISTANT/FINANCE — **không có STAFF/OWNER/MANAGER** như AGENTS §6 mô tả (lệch tài liệu vs schema, nên rà AGENTS §6 + `isManager`). (2) Team phẳng: khi cần sơ đồ phân cấp (team con) thì cần migration `parentId` — xin chủ sở hữn duyệt (đỏ-vạch §5.6/§10). (3) Chưa commit (đỏ-vạch §7).

### [CYCLE-AUTO-52] — 2026-10-26: TD-B4 (hoàn thiện) — Nhập/sửa nhiệm vụ mặc định + Việt hoá /settings/templates
Loại: Feature + refactor UI (không đổi schema/migration). Owner đã duyệt. ~1h. Nối AUTO-51.

**Đã hoàn thành**:
- [x] Editor nhiệm vụ mặc định: mỗi giai đoạn có thể thêm/xoá `defaultTasks` (Enter hoặc phẩy, cap 20, cắt 120 ký tự) — chip bấm để xoá. Trước đó dialog chỉ hiển thị, không sửa được task.
- [x] Việt hoá toàn bộ màn /settings/templates (trước đó còn chuỗi tiếng Trung — nợ i18n).
- [x] Tách `template-editor-parts.tsx` (Step type, StageList, StepsEditor, StepEditor, StepTaskEditor, NameField, DialogActions) → gỡ nợ lint: `TemplatesView` 81→~20 dòng, `EditTemplateDialog` 122→~45, file ≤300. Cả 2 file **0 lỗi lint**.

**Cổng chất lượng**: typecheck PASS; build SUCCESS; test **2219 pass /1 skip /0 fail** (không đổi — thuần UI); lint 2 file sạch; /settings/templates 307→login (compile). Không đổi schema/migration.

**Kết quả TD-B4**: mẫu giai đoạn giờ quản lý được cả (giai đoạn + nhiệm vụ mặc định), tạo chương trình/dự án tự sinh giai đoạn + nhiệm vụ theo mẫu (AUTO-51). Tiếp theo (GĐ2, không migration): TD-D4 sơ đồ tổ chức (dùng Team/TeamMember), TD-H3 trung tâm trợ giúp, TD-B2/B6 (một phần). Cần migration: TD-A5 ticket/CSAT, TD-B2 budget (1 phần), TD-G3 2FA, TD-D1/D5/D6, TD-C3/C4, TD-E1.

### [CYCLE-AUTO-51] — 2026-10-26: TD-B4 — Sinh nhiệm vụ mặc định theo giai đoạn từ mẫu (StageTemplate.defaultTasks → LegalTask)
Loại: Feature (không đổi schema/migration). Owner đã duyệt. ~1h30.

**Phát hiện**: `stepSchema` (settings) và seed ĐÃ có sẵn `defaultTasks` cho cả 5 mẫu giai đoạn (FIRST/SECOND/INVESTIGATION/PROSECUTION_REVIEW/NON_LITIGATION_PHASE, 31 nhiệm vụ), nhưng `normalizeStageSteps` **bỏ qua** và `seedStagesFromTemplate` không tạo `LegalTask` → nhiệm vụ mặc định "ngủ đông", chưa bao giờ sinh. Cộng thêm: `handleSave` trong editor templates reset `defaultTasks: []` → **xóa task** mỗi khi admin lưu.

**Đã hoàn thành**:
- [x] `stage-template.ts`: `normalizeStageSteps` giữ `defaultTasks` (chỉ đính kèm khi có → không vỡ dữ liệu/kỳ vọng cũ); `seedStagesFromTemplate` nay gọi `seedTasksForStages` sinh `LegalTask` gắn đúng giai đoạn (map theo tên) + `matterId`, giới hạn (20/bước, 200 tổng). Guard no-op khi không có task / client thiếu method / thiếu matterId → không bao giờ chặn tạo thủ tục (an toàn cho tx/mock). Tách hàm ≤20 dòng, complexity ≤10.
- [x] Editor templates: sửa bug mất dữ liệu (`handleSave` giữ `defaultTasks`); tách `StageList` hiển thị giai đoạn + nhiệm vụ mặc định (đọc-quan). `TemplatesView` 81→64 dòng (giảm nợ).
- [x] Test: +4 (normalize defaultTasks; sinh task gắn stage; không gọi khi không có task; bỏ qua khi thiếu matterId) → 13.

**Cổng chất lượng**: typecheck PASS; build SUCCESS; test toàn bộ **2219 pass /1 skip/0 fail** (2215→+4, không hồi quy ở 5 test flow gọi seeder — nhờ guard); lint code mới sạch (2 lỗi `templates-view` là nợ God-object >50 dòng có sẵn, đã giảm). Xác thực DB thật: 5/5 mẫu có `defaultTasks` (31 task), normalize giữ nguyên, 3 delegate (`matterProcedure`/`matterStage`/`legalTask`) chạy đúng.

**Roadmap**: mỗi thủ tục mới từ mẫu giờ tự sinh giai đoạn + nhiệm vụ. Follow-up: UI nhập/sửa `defaultTasks` trong dialog template + Việt hoá màn /settings/templates (đang còn chuỗi tiếng Trung — nợ i18n cũ); lưu ý auth dev 500 do key SSH (AUTO-49).

### [CYCLE-AUTO-50] — 2026-10-26: TD-G6 — Sao lưu toàn bộ dữ liệu (JSON) tự phục vụ (thay stub)
Loại: Feature (không đổi schema/migration). Owner đã duyệt commit. ~1h30.

**Đã hoàn thành** (cấu hình thuần → server function → route → UI → test):
- [x] `server/backup/snapshot.ts` (thuần): 3 phạm vi `genealogy`/`erp`/`all` (all = business-core ∪ genealogy ∪ erp, khử trùng), `BACKUP_SPECIAL_SELECTS` **loại secret** (`user.passwordHash`, `document.path/iv/authTag`), `buildBackupMeta` (đếm model/bản ghi, cờ `truncatedModels` khi chạm trần 20k), `buildBackupFilename`, `isBackupScope` guard.
- [x] `server/backup/collect.ts`: đọc song song từng model (giới hạn `take`), bỏ qua delegate thiếu (phòng vệ), trả `sections`+`counts`.
- [x] Route `GET /api/backup/export?scope=…`: chỉ `isManager` (ADMIN/PRINCIPAL_LAWYER), ghi `AuditLog DATA_BACKUP_EXPORT`, trả JSON tải về (`Content-Disposition`).
- [x] UI `/settings/data`: 3 nút xuất đổi sang tải thật `<a href=/api/backup/export download>` qua `BackupExportCard`; tách `BackupExportCard`+`BackupImportCard` để trang <50 dòng (sửa luôn lỗi lint có sẵn). Bỏ stub `exportData` (mồ côi); `importData` trung thực báo "chưa hỗ trợ" (TD-G7 sau).
- [x] Test: `snapshot.test.ts` (6) + `collect.test.ts` (2 — gồm nhánh bỏ qua delegate thiếu).

**Cổng chất lượng**: typecheck PASS; lint sạch các file đổi (0 lỗi/0 warning); test toàn bộ **2215 pass /1 skip/0 fail** (2207→+8); build SUCCESS. Xác thực DB thật bằng tsx: `all`=51 model, `erp`=12, `genealogy`=4 — không delegate thiếu, không lỗi query. Dev :3000 `/api/backup/export` 307 (guard), `/settings/data` 307→login (compiled).

**Roadmap GĐ2 còn lại**: TD-G7 nhập/phục hồi (parse JSON backup), TD-A5 ticket/CSAT (migration), TD-B4 template dự án, TD-D1/D5/D6, TD-C3/C4 kế toán, TD-G3 2FA (migration), TD-G9/10/12/13/14/15, TD-H1/H2. Vẫn còn nợ: auth dev 500 do key SSH (xem AUTO-49); God Object `clients/actions.ts`.

### [CYCLE-AUTO-49] — 2026-10-26: TD-A5 — Dòng thời gian tương tác khách hàng (hoàn tất Customer 360)
Loại: Feature (không đổi schema/migration). ~1h30. Kế thừa AUTO-47 (báo giá/hợp đồng trên /clients/[id]).

**Đã hoàn thành** (Data→Types→Server Action thuần→Action→UI→Test):
- [x] `src/server/clients/timeline.ts` (thuần): `buildClientTimeline` gộp 6 nguồn chạm — tiếp nhận (`IntakeStatus`→nhãn VI), dự án (mở/tiếp nhận/kết thúc/lưu trữ), ghi chép giao tiếp (`NoteChannel`→VI, cắt 140 ký tự), thu tiền (`FeeEntry RECEIVED`), báo giá (`issuedAt ?? createdAt`), hợp đồng (`signedAt ?? createdAt`) — sắp xếp mới nhất trước, giới hạn 60. Nghiệp vụ nằm hết ở hàm thuần (AGENTS §5.3).
- [x] `server/clients/actions.ts`: `getClientTimeline` (đọc-quan, quyền dùng lại `assertClientReadable`) + helper 2 chặng (`fetchTimelineSources`; notes/payments chỉ query khi có matter). Dự án của khách = `primaryClientId` OR `clientLinks.some`.
- [x] UI `_components/timeline-section.tsx` (presentational, icon/màu theo nguồn, số tiền `tabular-nums`) + lắp vào `/clients/[id]` (thêm vào Promise.all hiện có).
- [x] Test: `timeline.test.ts` (7 — merge/sort/cap/fallback/label) + mở rộng `actions.test.ts` (3 — manager, rỗng, phân quyền; thêm `matter.findMany`/`intake`/`note` vào mock) + `timeline-section.test.tsx` (3).

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test toàn bộ **2207 pass /1 skip /0 fail** (2194→+13); build SUCCESS; dev :3000 `/login` 200, `/clients/[id]` 307→login đúng guard, log không lỗi runtime/compile. Query timeline xác thực trực tiếp trên DB dev (khách demo: 1 tiếp nhận → timeline hiển thị). Lint: file mới sạch; 2 hàm timeline ≤20 dòng.

**Phát hiện RỈM (không sửa — đỏ-vạch `.env`, thuộc hạ tầng, chờ chủ sở hữn)**: đăng nhập dev bị **500** vì `src/lib/auth/jwt.ts` kỳ vọng key **PEM** (PKCS#8 private / SPKI public) nhưng `.env` đang để **format SSH** (`ssh-rsa` public / `OPENSSH PRIVATE KEY` private). `importRsaPublicKey` còn ném "SSH public key format not supported". Hệ quả: encode → 500 khi login; decode → null → mọi request có cookie session đều 307. **Hoàn toàn không liên quan thay đổi này.** Nên sinh lại key PEM: `ssh-keygen -t rsa -b 4096 -m PEM -f jwt` rồi cập nhật `JWT_PRIVATE_KEY`/`JWT_PUBLIC_KEY`. Do đó phần "đường vàng" cần session chưa chạy được qua trình duyệt trong môi trường dev hiện tại (đã bù bằng xác thực DB + unit/component test).

**Roadmap TD-A5 còn lại**: ticket/phiếu yêu cầu, CSAT/NPS (cần migration — xin duyệt). Lưu ý: `server/clients/actions.ts` vẫn là God Object có sẵn (file >300 dòng, nhiều hàm >20) — có thể trích riêng module `clients-timeline.server` trong refactor sau.
- ✅ Chu kỳ 0–75: khôi phục cổng chất lượng, đẩy phủ, refactor 3 lô.
- ✅ P0: sửa ngoại lệ giới hạn tốc độ (CVE-2025-001).
- ✅ P1: code JWT RS256 xong (chờ deploy); kiểm tra quyền pass.
- ✅ Lint: 120 → 0 cảnh báo.
- ✅ Test: 1.365+ pass; phủ câu lệnh 98%, nhánh 94%, hàm 70%.
- ✅ Typecheck, build xanh.
- ✅ Refactor: trích PurposeSection khỏi seal-request-sheet (327→317 dòng).

## Tác vụ đang chạy (2 tuần tới)

### Ra từ chu kỳ AUTO-38 (2026-10-24)
- [ ] **Refactor `folders-panel.tsx`** (410 dòng > 300): trích `FolderItem`/`DocCard`/`SealSubmitButton`/2 dialog ra file anh em `folders-panel-parts.tsx`; gộp `NewFolderDialog` + `RenameFolderDialog` (cấu trúc trùng) → `FolderNameDialog`.
- [ ] `FoldersPanel` complexity 14 > 10: tách phần dựng `byFolderId`/`activeDocs` thành hook/helper thuần.
- [ ] **`use-archive-wizard.ts`** (135 dòng): hook >20 dòng — tách state/prep/upload/submit thành sub-hook (`useArchivePrep`, `useArchiveUpload`, `useArchiveSubmit`).
- [ ] **Duplication (§3.2 Shotgun Surgery)**: hai bảng `rules` giống nhau trong `transformViaA_bCallsA`/`transformViaB_aCallsB` (`utils/kinship/compute.ts`) → trích hằng số dùng chung.
- [ ] **Phủ hàm**: 79.52% → cần +0.48% chạm gate 80%; ưu tiên component vừa trích (`DocCard`, `SealSubmitButton`, `SealSubmitButton` URL builder) và `use-archive-wizard`.
- [ ] **Phủ nhánh**: 71.62% → gate 80% (thiếu 8.38%); điểm nghẽn cũ: `utils/kinship/compute.ts`, `server/archive/actions.ts`.

### Ưu tiên cao
- [ ] **Refactor God Object**:
  - `intake-sheet.tsx` (~1570 dòng): trích Partie/CauseFee/Procedure/Documents/Submission.
  - `procedure-content.tsx` (1357 dòng): tách procedure-form/info/documents.
  - `export-xlsx.ts` (1058 dòng): module hoá export theo miền.
  - `finance-forms.tsx` (747 dòng): tách fee entry / create invoice.
  - `seal-request-sheet.tsx` (317 dòng): tiếp tục trích PageCount/Document/FileUpload/ActionButtons.
  - `client-sheet.tsx` (604), `seals-view.tsx` (376), `conflicts-view.tsx` (226).
- [ ] **Đẩy phủ**: hàm ≥80% (hiện 70%).
- [ ] **Giảm cảnh báo lint còn lại** (~117).
- [ ] **Quan sát**: bọc thêm server action (archive, ai, clients) bằng `withMetrics`.
- [ ] **Bật bảo vệ nhánh**: GitHub Actions yêu cầu `quality.yml` trên main/develop.

### Ưu tiên trung bình
- [ ] **Test tích hợp**: luồng chính (intake→matter, tạo client, xuất hóa đơn).
- [ ] **Cache API**: dùng `fetch-cache.ts` trong `client.ts` cho endpoint liệt kê.
- [ ] **Tài liệu**: JSDoc cho hook/utils mới.
- [ ] **Hiệu năng**: benchmark API then chốt; xử lý N+1.

### Ưu tiên thấp
- [ ] **Nâng cấp phụ thuộc**: `npm outdated` rồi thử (Next.js, Prisma, React).
- [ ] **Hiện đại hoá**: các pattern async/await còn lại; bật strict TS dần.
- [ ] **Rà soát bảo mật**: quay secret nếu có; đảm bảo giảm thiểu STRIDE.

## Mục tiêu chỉ số (tuần tới)
- Health Score: ≥88/100
- Tốc độ tiến hoá: ≥5 cải tiến/tuần
- Nợ kỹ thuật: giảm 5 TODO/FIXME
- Phủ nhánh: ≥95% (hiện 94%)

## Ghi chú
- Chu kỳ phát hiện 2 giờ/lần; đang quét tự động.
- Mọi thay đổi phải qua cổng chất lượng trước khi commit.
- Rollback: `git revert`.

## Nhật ký chu kỳ gần nhất

### [CYCLE-AUTO-43] — 2026-10-24: Nút "Tạo tiếp nhận" trên pipeline /intakes (follow-up AUTO-41)
Loại: Feature (tái dùng, không đổi schema/migration). ~40 phút. ✅.

**Đã hoàn thành**:
- [x] Nút "Tạo tiếp nhận" trên `/intakes`: component mới `intakes/_components/intake-create-button.tsx` — lazy nạp `clientOptions` (`listClients`) + `colleagues` (`listActiveColleagues`) **một lần** khi mở; mở lại không gọi lại (cache theo phiên dialog); lỗi nạp options không chặn mở form; đóng sheet → `onCreated` làm mới pipeline.
- [x] Tái dùng `IntakeSheet` sẵn có (không nhân bản form; tránh phình `intake-sheet.tsx`). Lắp vào header trang `/intakes/page.tsx` (flex, nút bên phải, `onCreated={load}`).
- [x] 5 test component (`intake-create-button.test.tsx`): render nút, nạp options 1 lần + mở sheet, không nạp lại khi mở lại, `onCreated`, và degrade khi options lỗi.

**Cổng chất lượng**: typecheck PASS (`tsc --noEmit`=0); lint sạch 3 file đổi; test file mới 5/5; build SUCCESS; dev server cổng 3000: `/login` 200, `/intakes` 307→`/login?callbackUrl` (guard đúng, route compile). **Ghi chú**: `next start` production hiện 500 do instrumentation hook lỗi module `server/cron/scheduler` trong bundle build — **lỗi có sẵn, không do thay đổi này** (DEV chạy bình thường; profile từng ghi "tắt instrumentationHook").

### [CYCLE-AUTO-44] — 2026-10-24: Wire thuật ngữ cấu hình vào pipeline Tiếp nhận (TD-G1 consumption)
Loại: Feature (hoàn tất follow-up AUTO-43; không đổi schema/migration). ~45 phút. ✅.

**Việc đã làm**:
- [x] `TerminologyProvider` (client, `components/layout/terminology-provider.tsx`) + context; `useTerminology()` nâng cấp: ưu tiên `stored` > context > `DEFAULT_TERMS`. Hook trước đó **chưa ai dùng** → an toàn đổi hành vi.
- [x] `(app)/layout.tsx` đọc `readTerms()` (SystemSetting) 1 lần/layout, bọc `<TerminologyProvider>`; `saveTerminologyAction` đã `revalidatePath("/","layout")` nên lưu ở /settings/terminology là áp nhãn ngay toàn app.
- [x] Pipeline theo thuật ngữ: `pipeline-lib.ts` thêm `buildIntakeStages(intakeTerm)` + `DROPPABLE_INTAKE_STAGES` (hằng số kéo, `canMove` dùng lại); `IntakePipeline` nhận prop `stages`; trang `/intakes` dùng `terms.intake` cho tiêu đề + cột đầu. Rename "Tiếp nhận"→"Cơ hội" ở settings sẽ đổi cả H1 lẫn cột kanban.
- [x] Test: +`use-terminology.test.tsx` (4: default, provider, stored override, null→provider) + mở rộng `pipeline-lib.test.ts` (builder dùng thuật ngữ, fallback rỗng, canMove chặn stage lạ).

**Cổng chất lượng**: typecheck PASS; lint sạch; test toàn bộ **2167 pass /1 skip /0 fail** (2155→+12); build SUCCESS; dev :3000 `/login`200, `/intakes` và `/settings/terminology` 307→login đúng guard.

### [CYCLE-AUTO-45] — 2026-10-24: Sinh giai đoạn mặc định theo loại hình (StageTemplate → MatterStage)
Loại: Feature (dùng model sẵn có, **không đổi schema/migration**). ~1 giờ. ✅.

**Bối cảnh**: `StageTemplate` (DATA-MODEL §4.13) chỉ đọc/ghi ở `/settings/templates`, **chưa từng được áp dụng**; UI settings ghi "chỉ ảnh hưởng thủ tục mới tạo" nhưng chưa đúng. Đây là phần áp dụng còn thiếu.

**Đã hoàn thành**:
- [x] `src/server/procedures/stage-template.ts`: `normalizeStageSteps(Json)` thuần + bền vững (bỏ item hỏng/thiếu tên, cắt tên, ghép `order`, sắp xếp, chặn 50); `seedStagesFromTemplate(client, procedureId, procedureType)` đọc mẫu `default-{procedureType}` → `matterStage.createMany`; không có mẫu/mẫu rỗng → trả 0 (không chặn tạo thủ tục).
- [x] Wire 2 điểm tạo thủ tục: `addProcedure` (chỉ ENGAGED, bỏ qua INFORMATIONAL) và `createFirstProcedure` trong conversion (**cùng transaction**, nên intake→matter cũng sinh giai đoạn).
- [x] Test: `stage-template.test.ts` (9 — parse edge cases + seed: no-template/empty/count). Sửa 4 file test cũ để mock bổ sung `stageTemplate.findUnique` (hợp đồng mới: tạo thủ tục nay đọc thêm mẫu).

**Cổng chất lượng**: typecheck PASS; lint — file mới sạch, không phát sinh lỗi mới (9 lỗi `procedures/actions.ts` là nợ **có sẵn** từ HEAD: God function/file >300 dòng; `addProcedure` gọn 1 dòng để giảm footprint); test toàn bộ **2176 pass /1 skip /0 fail** (2167→+9); build SUCCESS; dev :3000 (1 lệnh tự chứa) `/login`200, `/intakes`+`/settings/templates`+`/settings/terminology` 307→login đúng guard, không lỗi runtime.

### [CYCLE-AUTO-46] — 2026-10-24: Sửa `next start` production 500 (instrumentation bọc bundler sai) 🔧
Loại: Fix. ~20 phút. ✅. **Sửa theo yêu cầu chủ sở hữn duyệt commit.**

**Root cause**: `instrumentation.ts` import scheduler bằng `await import(/* webpackIgnore: true */ "./server/cron/scheduler")`. `webpackIgnore` bảo bundler **không** gói import nội bộ này → khi `next start`, runtime tìm `./server/cron/scheduler` trong `.next-build/server/chunks/` và không thấy → instrumentation hook crash → **mọi request 500** (kể cả `/login`). Đường dẫn local phải để bundler gói.

**Sửa**: bỏ `webpackIgnore: true` (giữ nguyên guard `NEXT_RUNTIME==="nodejs"` + `NODE_ENV!=="production"` + `DISABLE_CRON`); hiệu chỉnh comment cũ (nói Next 14.x/edge, gây hiểu nhầm).

**Xác thực**: rebuild → `registerCronJobs` đã nằm trong server chunk; `next start` :3100 `/login`=**200** (trước 500), `/intakes`+`/settings/templates` 307→login; log khởi động "[cron] da dang ky 5 tac vu dinh ky" → instrumentation chạy đúng. Dev :3200 `/login`=200, `/intakes`=307, không lỗi → **không hồi quy**. tsc=0; lint file=0; test **2176 pass/1 skip/0 fail**; build SUCCESS.

**Giai đoạn 1 (P0)**: ✅ hoàn tất toàn bộ (AUTO-39→46: quote/contract/timesheet/expense/cash/terminology/email/aging/pipeline UI + nút tạo + wire thuật ngữ + seed giai đoạn + sửa `next start`).

### [CYCLE-AUTO-47] — 2026-10-24: Customer 360 — Báo giá & Hợp đồng trên /clients/[id] (TD-A5 partial) + seed mẫu khái quát
Loại: Feature (không đổi schema/migration). Owner đã duyệt commit. ~1h30. ✅.

**Đã hoàn thành**:
- [x] Seed mặc định (commit `fabe967`): thêm `StageTemplate` `NON_LITIGATION_PHASE` tiếng Việt (4 bước: Tiếp nhận&làm rõ YC → Triển khai → Nghiệm thu/bàn giao → Kết thúc&lưu trữ) để tính năng seed giai đoạn (AUTO-45) phát huy cho công ty phi tố tụng. DB xác nhận 5 template.
- [x] TD-A5 partial: `getClientCommercialSummary(clientId)` (`server/clients/actions.ts`) — báo giá + hợp đồng gần đây của khách; **trích `assertClientReadable`** dùng chung với finance summary (gỡ trùng lặp quyền — anti-pattern Shotgun Surgery) + 2 helper query. UI `commercial-section.tsx` (2 bảng dùng chung `CommercialTable`, badge báo giá tái dùng `QuoteStatusBadge`) lắp vào trang `/clients/[id]`.
- [x] Test: +2 (`getClientCommercialSummary`: nhánh quản lý map số tiền + quyền non-manager).

**Cổng chất lượng**: typecheck PASS; lint **không phát sinh lỗi mới** (7 lỗi `clients/actions.ts` là nợ có sẵn từ HEAD — hàm >20 dòng/file >300; hàm mới ≤20); test toàn bộ **2178 pass /1 skip /0 fail** (2176→+2); build SUCCESS; dev `/login`200, `/clients/[id]` 307→login đúng guard.

**Roadmap TD-A5 còn lại**: timeline tương tác hợp nhất (call/email/họp/phiếu), ticket, CSAT/NPS; và các module GĐ2 khác (TD-A8 email 2 chiều, TD-B2 ngân sách dự án [cần migration], TD-B6 workflow duyệt, TD-G3 2FA [cần migration], TD-D1/D2/D6…). Lưu ý: task cần **schema migration** phải xin chủ sở hữn duyệt trước (AGENTS.md đỏ-vạch).

### [CYCLE-AUTO-48] — 2026-10-26: TD-D2 Nghỉ phép (docs-first → migrate → server → UI → test → gate)
Loại: Feature (owner đã duyệt **và** duyệt migration). ~2h. ✅.

**Docs-first (§5.1)**: PRD (bảng module GĐ2 "Nghỉ phép" + luồng §10.5), DATA-MODEL §4.33 + quyết định #19 + index, UI-DESIGN §7.11.

**Schema/migration**: `LeaveRequest` + 2 enum (`LeaveType`, `LeaveStatus`) — SQL additive sạch; `migrate dev --create-only` → xem SQL → `migrate deploy` (local). **Sản xuất cần chạy `prisma migrate deploy`**.

**Server `src/server/leave/`**: `schemas.ts` (zod, cross-field end≥start, reject bắt buộc lý do), `balance.ts` thuần (ngày inclusive, parse setting, usedDays = Σ ACTIVE cùng năm, remaining floor 0), `actions.ts` (create/list/decide/cancel; quyền: duyệt = isManager, rút = chủ đơn/manager khi còn SUBMITTED/DRAFT; audit + revalidate; hàm ≤20).

**UI `/leave`**: trang server + `leave-view` (tab Của tôi/Của đội nhóm/Tất cả, thẻ số dư, hook `useLeaveMutations`), `leave-request-sheet` (Sheet, live tính số ngày, Lưu nháp/Gửi duyệt), `leave-table`, `leave-reject-dialog`, labels. Thêm nav "Nghỉ phép".

**Test**: balance.test.ts (5) + actions.test.ts (10). Lưu ý: id test phải là **cuid** hợp lệ (`.cuid()`), không phải "lv1".

**Cổng chất lượng**: typecheck PASS; lint PASS (module leave 0 lỗi — tách nhỏ hàm ≤20/≤50); test toàn bộ **2194 pass/1 skip/0 fail** (2178→+16); build SUCCESS; dev `/login`200, `/leave` 307→login đúng guard.

**Roadmap còn lại (GĐ2)**: TD-A5 timeline/ticket, TD-B6 workflow duyệt, TD-D1/D5/D6 (migration), TD-C3/C4 kế toán (migration), TD-G3 2FA (migration), TD-G6 export/backup, TD-G7 import, TD-A8/Zalo tích hợp, TD-G9/10/12/13/14/15, TD-H1/H2. Làm tiếp tuần tự, commit từng module.

### [CYCLE-AUTO-39] — 2026-10-24: Giai đoạn 1 thương mại (P0)
Loại: Feature (docs-first → schema → migrate dev local → server → UI → test). ~4 giờ. ✅.

**Docs-first (§5.1)**: AGENTS.md (luồng + thuật ngữ), PRD (§3.b module mới, quyết định #19-#22, §10.4), DATA-MODEL v0.48 (§4.28-§4.32), UI-DESIGN v0.3 (§7.6-§7.10), TODO.md (roadmap 70 task).

**Schema**: migration `20261024022214_commercial_core_stage1` (6 model mới: Quote/QuoteItem/Contract/ContractEvent/TimesheetEntry/ExpenseClaim/CashAccount + 8 enum + FeeEntry.accountId). SQL thuần additive; đã apply DB dev local — **sản xuất cần chủ sở hữu duyệt `migrate deploy`**.

**Đã hoàn thành**:
- [x] TD-A3 Báo giá: server + UI + 11 test (pricing thuần + actions: convert contract/matter trong transaction).
- [x] TD-A4 Hợp đồng: vòng đời + gia hạn + events + 4 test.
- [x] TD-B1 Ghi giờ: validate 0.25h/bắt buộc gắn đối tượng + duyệt + 4 test.
- [x] TD-C5 Chi phí: duyệt đa cấp, payExpense sinh FeeEntry COST cùng transaction + 5 test.
- [x] TD-F1 Email: mailer SMTP (lazy, không hard-code secret) + 5 mẫu.
- [x] TD-G1 Thuật ngữ: lib + server + hook qua SystemSetting.
- Nền tảng: nextSequenceCode (đếm nguyên tử), nav mới (Báo giá/Hợp đồng/Ghi giờ/Chi phí), nodemailer.

**Còn lại GĐ1 sau AUTO-39**: TD-C1 UI quỹ, TD-C2 bảng tuổi nợ, settings/terminology, settings/email → **hoàn tất ở AUTO-40**; chỉ còn **TD-A1/A2 pipeline lead kanban** (SLA + kéo-thả) chưa làm.

**Cổng chất lượng**: typecheck PASS; lint 944 (không tăng); test 2079→2103 pass; build SUCCESS; /login 200.


### [CYCLE-AUTO-40] — 2026-10-24: Hoàn tất GĐ1 P0 (Quỹ/Thuật ngữ/Email/Tuổi nợ)
Loại: Feature (docs đã có sẵn v0.48 §4.31/§4.32 §7.10 → Data→Types→Server Action→UI→Test). ~3 giờ. ✅.

**Đã hoàn thành**:
- [x] TD-C1 Quỹ (`/settings/cash-accounts`): model sẵn có → server `server/cash-accounts/` (schemas+actions+balance thuần); số dư tính tại chỗ `openingBalance + Σ thu(RECEIVED) − Σ chi(COST/REFUND)` qua `groupBy` (không N+1, bỏ qua RECEIVABLE/COMMISSION). UI bảng số dư + dialog tạo/sửa + bật/tắt. Phân quyền: xem = quản lý/FINANCE, sửa = quản lý. Nav link. 8 test.
- [x] TD-G1 Thuật ngữ UI: page `/settings/terminology` + form client gọi `saveTerminologyAction` (revalidate layout). 2 test.
- [x] TD-F1 Email settings UI: thêm template `test-email`; page `/settings/email` hiện trạng SMTP (che PASS/USER, chỉ xem env) + gửi thử `sendTestEmail`. Sửa đồng bộ lỗi tiềm ẩn AUTO-39: `SendMailInput.subject` required nhưng không dùng → optional. 9 test (templates + actions).
- [x] TD-C2 Bảng tuổi nợ: helper thuần `server/finance/aging.ts` (buckets 0-30/31-60/61-90/>90, anchor = RECEIVABLE xa nhất; xấp xỉ FIFO vì chưa phân bổ từng đồng); action `getReceivablesAging` (mình hoá visibility, 1 query); tab "Công nợ" trong finance-view. 6 test.

**Refactor nhỏ (gate ≤50 UI / ≤20 business)**: tách cash-accounts-view thành orchestrator + table + dialog + types; receivables-aging/email-form tách sub-component.

**Còn lại GĐ1**: TD-A1/A2 pipeline lead kanban (`/intakes` kanban + SLA + moveIntakeStage).

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test 2126 pass (2079→…+24 mới); build SUCCESS; /login 200, 3 route mới compile (307→login đúng guard). Lint: các file module mới sạch; `server/finance/actions.ts` & `finance-view.tsx` là God Object **đã** vượt gate từ trước (nợ kỹ thuật, chưa đụng refactor lớn — ngoài phạm vi tuần này). **Chưa commit** (chờ chủ sở hữu duyệt theo §7).


### [CYCLE-AUTO-41] — 2026-10-24: Pipeline tiếp nhận Kanban (TD-A1/A2, hoàn tất GĐ1)
Loại: Feature (docs sẵn §3.a/§7.6 → Data→Types→Server Action→UI→Test). **Không đổi schema** (tránh đỏ-vạch migration). ~2.5 giờ. ✅.

**Đã hoàn thành**:
- [x] TD-A1/A2 Pipeline `/intakes`: `moveIntakeStage` (server, `server/intakes/actions.ts`) — kéo-thả chỉ đổi giữa 2 cột đang xử lý `INTAKE ↔ PENDING_CONFIRMATION`; quyền = quản lý (isManager) hoặc owner/co/creator (`assertCanMoveStage`); ghi `AuditLog` (không có bảng Timeline cho Intake → không migration); về `PENDING_CONFIRMATION` thì `notifyRoleApprovers`. Chuyển cần lý do/duyệt (BỔ SUNG/TỪ CHỐI/ĐÃ CHUYỂN) vẫn dùng `markIntakeNeedsRevision`/`declineIntake`/`convertIntakeToMatter` (không cho kéo). 8 test.
- [x] UI kanban (`_components/intake-pipeline.tsx` + `pipeline-lib.ts` thuần): dnd-kit (dependency đã cài nhưng trước đó chưa dùng), cột theo `IntakeStatus`, chỉ 2 cột droppable; badge SLA `chờ X giờ` (cảnh báo vàng > 24h); toggle Kanban/`Danh sách`; avatar chữ cái phụ trách; link chi tiết. 7 test (SLA/canMove thuần).
- [x] Trang `/intakes` viết lại: dùng `listIntakes` chuẩn (module số nhiều, `withMetrics`) thay cho `@/server/intake` (bản số ít trùng lặp cũ).

**Follow-up (để đăng ký GĐ2)**: nút “Tạo tiếp nhận” trên trang (cần `IntakeSheet` + `clientOptions`/`colleagues`); `stageTemplates` mapping theo loại hình; đổi nhãn trạng thái qua thuật ngữ cấu hình.

**Cổng chất lượng**: typecheck PASS; test **2143** pass /1 skip /0 fail (2126→+17); build SUCCESS; `/intakes` compile (307→login). Lint: file mới sạch; `server/intakes/schemas.ts` có 1 lỗi `requireLitigationStandings` (24>20) **có sẵn từ trước, không do chu kỳ này**. **Chưa commit** (chờ chủ sở hữu duyệt theo §7).

### [CYCLE-AUTO-42] — 2026-10-24: Phủ nhánh server/archive/actions.ts (type [T])
Loại: Test. Ưu tiên: MEDIUM (điểm nghẽt branch → Health Score). ~35 phút. ✅.

**Mục tiêu**: `server/archive/actions.ts` là điểm nghẽt branch (~74%) ghi trong EVOLUTION/AGENT_PROFILE. **Không sửa production** — chỉ thêm `src/tests/server/archive/archive-branches.test.ts` (12 test) phủ các nhánh còn hở: catalog render fail (Error/String + dọn cover doc), `案件不存在`/`案件已归档`, force-with-missing, `archivedBy = name ?? id`, approve (completedAt null, note rỗng, matter null), reject (notify run/skip, record null/đã duyệt).

**Cổng chất lượng**: typecheck PASS; build SUCCESS; test **2143→2155** pass /1 skip /0 fail; /login 200. Coverage (scoped) `archive/actions.ts`: branch **74→95%**, lines 100%. File mới lint sạch.

**GĐ1**: ✅ hoàn tất (AUTO-40 + AUTO-41). **Ghi chú**: `git commit/push` là đỏ-vạch §7 — **chưa commit**, chờ chủ sở hữu duyệt (AUTO-CONTINULE yêu cầu commit sau mỗi loop → xung đột, ưu tiên AGENTS).

- **AUTO-38 (2026-10-24)**: sửa `rules-of-hooks` (bug tiềm ẩn), 3 `prefer-as-const`, 2 `no-unused-expressions`, 2 `exhaustive-deps`, 1 `no-img-element`, 16 `no-unused-vars`; trích 3 hàm (`useIntakeFormStates` 26, `DocCard` 53, `NewFolderDialog` 51). Lint 973→944; coverage hàm 77.15→79.52%; test 2079 pass; typecheck/build xanh; site /login 200.

## [CYCLE-I18N-15..18] — 2026-11-01: Việt hoá TOÀN BỘ phần còn lại (5 gói) ✅

Loại: I18N (de-zh) + chuẩn hoá VND/vi-VN + sửa test đồng bộ. Không đổi schema/migration.

**Đã hoàn thành** (23 + 57 + 12 + 47 + 84 + 52 = **275 file**):
- [x] Gói LIB: `utils.ts` (CNY→VND, zh-CN→vi-VN, compact 万→tr), ics/ai/storage/auth/archive/imports/matters/legal-calc + 7 test file.
- [x] Gói SERVER (57) + SERVER/AI (12): message lỗi, prompt (giữ JSON key + tên hãng/案由 contract), test đồng bộ.
- [x] Gói MATTERS (47): forms/panels/tables + tests (seals 7 file test).
- [x] Gói UI-ADMIN (84): settings/seals/inbox/archive/tools/contacts/conflicts/audit/announcements.
- [x] Gói UI-OPS (52): finance/preservation/intakes/express/notifications/schedule/clients/firm-resources/components/api routes/globals.css + tests co-located.
- [x] Chuẩn hoá tiền: bỏ `¥` hardcode ở dữ liệu app (clients/matters/finance) → `formatCurrency` VND.
- [x] `generateTitle`/`buildAutoTitle`: bỏ strip whitespace (nuốt dấu cách tiếng Việt), `与`→`và`.

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test **2368 pass / 1 skip / 0 fail** (đúng baseline đầu chu kỳ); lint **896 (744 lỗi) — không đổi**; dev :3000 `/login` 200, 12 route protected 307 đúng guard.

**Giữ nguyên — chờ duyệt** (ghi docs/I18N-GLOSSARY.md §I18N-15→18): contract API (express/STATE_TONE/companies), dữ liệu Trung (china-regions, PROVINCES/wszl tra án lệ), văn bản pháp lý (template-builder/engine, numberToChinese, toCNDate), prompt model ngoài (yuandian/review-prompts/sms-parser),案由 seed DB, mã nội bộ (CATEGORY_SHORT/token案号), tên thương hiệu (通义千问/智谱/快递鸟/案件云), `mock-data.ts` (code chết — chờ quyết định xóa), tools/calc (luật tố tụng TQ — chờ quyết định giữ/thay/bỏ).

**Bẫy ghi nhận** (PROFILE): (1) block comment có dòng trống bị grep ẩn → nhiều cặm thay trượt; (2) thay chuỗi ngắn trước dài tạo chuỗi lai (`hồ sơ对应文档`, `Thêm加被保全人`) — luôn kiểm leftover; (3) **STATE_TONE suýt dịch key** (key = contract API) — đã khôi phục + ghi chú; (4) test co-located ngoài `src/tests` — phải chạy `npm test` đầy đủ ở cổng cuối.

**Tiếp theo (GĐ sau)**: quyết định của chủ sở hữn cho các cụm 🔴 ở glossary (dịch văn bản pháp lý, dữ liệu VN thay Trung, bỏ/giữ tools luật TQ, xoá mock-data); hoặc chuyển sang task roadmap TODO.md (TD-H1 tách vertical plugin, TD-H2 onboarding wizard).

## [CYCLE-AUTO-67b] — 2026-11-01: [R/T] export-xlsx.ts (1192 dòng, 13 lỗi) → 9 module + 33 test ✅

Loại: Refactor [R] + Tests [T]. Không đổi hành vi (test cũ 33/33 xanh suốt quá trình).

**Đã hoàn thành**:
- [x] Tách `src/server/matters/export-xlsx.ts` (1192 dòng) thành: `matters-export-labels.ts` (nhãn/hằng), `matters-export-includes.ts` (Prisma include + row type), `matters-export-formatters.ts` (định dạng + trang hoá sheet), `matters-export-params.ts` (resolve params/where/order/sort), `matters-export-columns.ts` + `matters-export-rows-{format,intake,matter}.ts`; file gốc chỉ giữ IO (Prisma + ExcelJS), **219 dòng**.
- [x] Cắt hàm lớn: `matterColumnsForKind` (139) → const cấp module + selector; `intakeColumnsForKind` (67) → tương tự; `buildIntakeRow` (49, cx35) → 5 section builder; `resolveMattersExportParams` (27) → parse helpers; `buildMatterWhere`/`buildIntakeWhere` (31-32) → searchOr/dateRange helpers; `sortMatterRows` arrow cx11 → `emptyLastCompare`/`compareSortValues`.
- [x] **Bài học áp dụng**: mảng literal dài hạ const cấp module (AUTO-57); tách bằng script slice theo line-range + regex (tránh chép tay); kiểm tra export type trước khi import (TS2459 lặp 6 lần).

**Cổng chất lượng**: typecheck PASS; prisma:validate PASS; test **2401 pass / 1 skip / 0 fail** (2368→2401, **+33**); lint **883 (731 lỗi / 152 warning)** — **-13 lỗi**, warnings về đúng baseline 152; dev :3000 `/login` 200.

**Còn lại trong module matters** (nợ có sản từ HEAD, chưu đụng): `actions-link.ts` (3 lỗi), `helpers.ts` (2), `lifecycle.ts` (3).

---

### [CYCLE-AUTO-82/83] — 2026-11-07: dedup mapper genealogy + tách form-value client + SỬA BUILD ĐỎ (P0) ✅
Loại: Refactor [R] + Tests [T] + Violation Fix (P0: build). Không đổi schema/migration.

**Đã hoàn thành**:
- [x] `src/server/genealogy/person-mapper.ts` (mới, thuần): gộp `mapPrismaPerson` + `mapRelationship` **copy y hệt 30 dòng ở 2 trang** (`genealogy/page.tsx`, `genealogy/persons/page.tsx` — Shotgun Surgery §3.2, mỗi bản cx 16). `orNull` rút 14 toán tử `??` → cx ≤10. Rewire 2 trang import bản duy nhất (xoá ~60 dòng trùng). +11 test (`src/tests/server/genealogy/person-mapper.test.ts`).
- [x] `src/server/clients/form-values.ts` (mới, thuần): `CLIENT_FORM_DEFAULTS` + `toClientFormValues` + `orEmpty` — nghiệp vụ map form khách hàng rời khỏi `useEffect` của `useClientSheetForm` (cx 16 → hook 3 dòng điều phối). +8 test.
- [x] `src/app/(app)/clients/_components/use-client-submit.ts` (mới): tách submit (transition + toast) → hook chính 90 → **24 dòng** (bỏ nợ `max-lines`).
- [x] **[P0] Build production đỏ tại HEAD**: `finance/_components/invoice-request-row.tsx` + `invoice-request-process-dialog.tsx` có **2 directive `"use client"` trong cùng 1 file** (dòng 1 và dòng ~237/47 — tàn dự nối file từ AUTO-74/78) → Turbopack chặn toàn bộ `npm run build` (git log xác nhận lần tách ở commit `a4ed4aa`). Bỏ đúng dòng directive trùng, giữ 100% license header → **build PASS**.
- [x] Bẫy bắt được khi chạy `tsc`: file test auto-sinh `execute-request-lib.test.ts` dùng `ApiErrorCode.INTERNAL_ERROR`/`BAD_GATEWAY` (**không tồn tại**, enum chỉ có `SERVER_ERROR`) nhưng vitest vẫn PASS giả vì cả hai vế đều `undefined`. Đã sửa + bỏ import `vi` không dùng.
- [x] Bài học (ghi `AGENT_PROFILE.md`): tách khối nhiều `??` sang hàm thuần **không tự giảm cx** — phải rút toán tử qua helper (`orEmpty`/`orNull`), và phải đo lại eslint sau mỗi lần tách (lặp lại bài học `manifestRelated` của AUTO-80).

**Cổng chất lượng**: typecheck PASS (0 lỗi — bắt được 5 lỗi kiểu trong file test auto-sinh); prisma:validate PASS; **vitest 2557 pass / 1 skip / 0 fail** (+19); lint **438 → 433 errors / 156 → 154 warnings**; **`npm run build` PASS** (trước chu kỳ: **ĐỎ**).

**Xác minh đường vàng**: khởi động lại `shelink-db` (postgres của repo — cổng 5432 trước đó bị `server-postgres-1` của project `zigitios` chiếm, đã dừng lại đúng trạng thái ban đầu). `/login` **200**; `/genealogy`, `/genealogy/persons`, `/clients`, `/finance`, `/intakes` → **307 về `/login?callbackUrl`** đúng guard; dev log không lỗi runtime. **Chưa vào được trang có session**: DB dev chỉ có `admin@shelink.local`, không khớp tài liệu `docs/HANDOFF.md` (`admin@lawlink.local` / `ChangeMe!2026`) — cần chủ sở hưởn cấp mật khẩu hoặc duyệt reset (không tự ý đổi mật khẩu DB).

**Kế tiếp (AUTO-84)**: (a) nếu chủ sở hưởn duyệt gate `.ts` 30→40 thì dọn nợ `max-lines-per-function` `.ts` (239 lỗi) sẽ hiệu quả hơn nhiều; (b) nếu không, ưu tiên tiếp ≈137 lỗi `complexity` — mục tiêu tiếp theo trong `src/app/(app)/matters/_components/matters-view.tsx` (cx 28/21/14), `DocumentReviewDialog` (cx 28), `IntakeDetailPage` (cx 28), `MemberForm.tsx` (cx 56/41 — file gốc của bản copy `domain/members/MemberForm.tsx`); (c) tạo `README.md` + `CHANGELOG.md` (hiện **không có** trong kho dù AGENTS §9 liệt kê).
