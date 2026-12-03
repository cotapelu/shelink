# shelink — Hệ điều hành quản trị cho công ty nhỏ / văn phòng độc lập

> Ứng dụng đơn thể (monolith) + PostgreSQL đơn. Mỗi công ty tự triển khai một
> phiên bản trên server của mình — **không phải SaaS đa thuê bao**.
> Giấy phép: Apache-2.0 (bản gốc MIT © 2026 叶森 / Sen Ye — xem `NOTICE`).

`shelink` bám theo luồng công việc thật của một văn phòng dịch vụ nhỏ:

```
Đăng ký / Điều phối → Tạo dự án hoặc hợp đồng → Theo dõi tiến độ
→ Ghi chép tài chính → Lưu trữ hoàn tất → Xuất dữ liệu
```

---

## 1. Yêu cầu môi trường

| Thành phần | Phiên bản / ghi chú |
|---|---|
| Node.js | ≥ 20.9.0 (khai báo `engines` trong `package.json`) |
| PostgreSQL | 16 (dùng `docker-compose.yml` nếu chưa có) |
| Docker + Docker Compose | tuỳ chọn, để chạy DB cục bộ |
| npm | đi kèm Node |

## 2. Cài đặt & chạy (5 bước)

```bash
# 1. Cài phụ thuộc
npm install

# 2. Khởi động PostgreSQL cục bộ (container tên `shelink-db`, cổng 5432)
docker compose up -d

# 3. Tạo `.env` từ mẫu và điền giá trị thật (xem mục 3)
cp .env.example .env

# 4. Sinh schema + dữ liệu mẫu
npm run prisma:generate
npm run prisma:migrate      # dev; production dùng: npx prisma migrate deploy
npm run seed                # tạo admin + danh mục loại việc + mẫu giai đoạn

# 5. Chạy
npm run dev                 # http://localhost:3000  (trang đăng nhập: /login)
```

Build/chạy production:

```bash
npm run build               # kiểm tra nghiêm ngặt nhất
npm run start               # NEXT_DIST_DIR=.next-build next start
```

## 3. Biến môi trường bắt buộc

Mẫu đầy đủ ở [`.env.example`](./.env.example). Hai biến **bắt buộc**:

| Biến | Vai trò | Cách sinh |
|---|---|---|
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL | khớp với `docker-compose.yml` |
| `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` | Session JWT RS256 — app **throw ngay** nếu thiếu | `ssh-keygen -t rsa -b 4096 -f jwt -m PEM` |

> **Bẫy đã ghi nhận (AUTO-49)**: khoá phải ở định dạng **PEM** (`-----BEGIN PRIVATE KEY-----`),
> *không* dùng định dạng SSH mặc định (`OPENSSH PRIVATE KEY` / `ssh-rsa`) —
> `src/lib/auth/jwt.ts` chỉ nhận PEM, sai định dạng sẽ gây lỗi 500 khi đăng nhập.

Các biến tuỳ chọn: `STORAGE_PROVIDER` (local/s3), `APP_STORAGE_DIR`,
`STORAGE_ENCRYPTION_KEY` (AES-256-GCM cho tệp đính kèm),
`SMTP_*` (email giao dịch), `DISABLE_CRON`, `AUDIT_RETENTION_DAYS`,
`SEED_ADMIN_*` (chỉ dùng khi seed).

## 4. Vai trò & phân quyền

Vai trò trong schema (`UserRole`): `ADMIN` · `PRINCIPAL_LAWYER` · `LAWYER` ·
`ASSISTANT` · `FINANCE`.

- `ADMIN`: toàn quyền, quản lý user, audit log, xuất dữ liệu.
- `PRINCIPAL_LAWYER`: chủ trì văn phòng — xem mọi dự án, phân công, phê duyệt.
- `LAWYER`: nhân viên/nhân sự chuyên môn — dự án được gán.
- `ASSISTANT`: trợ lý — theo quyền thành viên dự án.
- `FINANCE`: mọi trường tài chính, **chỉ đọc** nội dung dự án.

> Lưu ý: `AGENTS.md` §6 đang ghi tên vai trò khác (`OWNER/MANAGER/STAFF`) —
> lệch tài liệu so với schema, đã ghi trong `docs/AGENT_PROFILE.md` để sửa.

## 5. Chức năng chính

| Nhóm | Mô tả |
|---|---|
| Bảng làm việc `/` | 4 thẻ tổng quan + lịch sắp tới + việc cần xử lý + 2 biểu đồ |
| Tiếp nhận `/intakes` | Kanban theo giai đoạn, SLA chờ xử lý, phân tích rủi ro đối tác, kéo–thả đổi giai đoạn |
| Dự án `/matters` | Đa giai đoạn, nhiệm vụ, hạn & lịch, giao tiếp, tài liệu, tài chính, dòng thời gian |
| Khách hàng `/clients` | Hồ sơ gộp: dự án liên quan, doanh thu, mốc hợp tác, timeline tương tác |
| Tài chính `/finance` | Hợp đồng, thu chi, công nợ (tuổi nợ), yêu cầu xuất hóa đơn, biểu đồ |
| Báo giá `/quotes` · Hợp đồng `/contracts` | Vòng đời báo giá → hợp đồng (ký → hiệu lực → gia hạn) → dự án |
| Ghi giờ `/time-tracking` · Chi phí `/expenses` | Duyệt theo tuần/phiếu, gắn dự án, sinh bút toán chi khi thanh toán |
| Lịch `/schedule` | Gộp hẹn + hạn + nhiệm vụ, xuất iCal |
| Nghỉ phép `/leave` · Sơ đồ tổ chức `/org-chart` | Duyệt phép, số dư tính tại chỗ; cơ cấu nội bộ (chỉ đọc) |
| Cài đặt `/settings` | User & vai trò, mẫu giai đoạn, thuật ngữ hiển thị, email, quỹ, audit log, sao lưu JSON |

## 6. Lệnh kiểm thử & chất lượng

```bash
npm run lint              # ESLint (gate: 0 error)
npm run typecheck         # tsc --noEmit
npm run prisma:validate   # kiểm tra schema Prisma
npm test                  # Vitest
npm run build             # build production
npm run complexity        # eslint --max-warnings 0
npm run duplication       # jscpd
```

## 7. Bảo mật & quyền riêng tư (mặc định)

- Tệp đính kèm nằm trong `storage/` (không commit), tải qua API có xác thực,
  **không lộ link công khai**; mã hoá tuỳ chọn AES-256-GCM, khoá từ biến môi trường.
- Mật khẩu bcrypt (cost 12); session JWT RS256, hạn 4 giờ.
- Thông tin nhạy cảm (CMND/CCCD, điện thoại, địa chỉ, mã số thuế) được che/mở rõ theo quyền.
- Log không ghi PII; `AuditLog` không bị xóa bởi code nghiệp vụ.
- **Không** commit key/token/password vào code, log hay ảnh chụp màn hình.

## 8. Docker

```bash
docker compose up -d      # postgres:16-alpine, container `shelink-db`, cổng 5432
docker compose logs -f postgres
docker compose down       # giữ volume; `down -v` để xoá sạch dữ liệu
```

Sao lưu: `scripts/backup.sh` (`pg_dump`) · Phục hồi: `scripts/restore.sh`.
Trong app: `/settings/data` → xuất backup toàn bộ dạng JSON.

## 9. Tài liệu

| Tệp | Nội dung |
|---|---|
| [`AGENTS.md`](./AGENTS.md) | Ràng buộc làm việc — **đọc trước khi code** |
| [`docs/PRD.md`](./docs/PRD.md) | Yêu cầu sản phẩm & phạm vi chức năng |
| [`docs/DATA-MODEL.md`](./docs/DATA-MODEL.md) | Mô hình dữ liệu & ER |
| [`docs/UI-DESIGN.md`](./docs/UI-DESIGN.md) | Ngôn ngữ thiết kế, bảng màu, wireframe |
| [`docs/TODO.md`](./docs/TODO.md) | Kế hoạch phát triển toàn diện (TD-*) |
| [`GOAL1.md`](./GOAL1.md) · [`CLAUDE.md`](./CLAUDE.md) | Chuẩn production-grade & quy trình agent |

## 10. Cấu trúc thư mục

```
src/
├── app/            # App Router: (auth) đăng nhập, (app) sau đăng nhập, api/
├── components/     # ui/ (shadcn), layout/, domain/ (nghiệp vụ)
├── lib/            # Quy tắc nghiệp vụ thuần: tiền, trạng thái, quyền, storage
├── server/         # Server Actions + tầng dịch vụ (mỗi domain 1 thư mục)
├── types/          # Kiểu TS dùng chung
└── styles/         # globals.css + biến màu
prisma/             # schema.prisma, migrations, seed
tests → src/tests/  # Vitest (unit + component)
```

## 11. Xử lý sự cố thường gặp

| Hiện tượng | Nguyên nhân & cách xử lý |
|---|---|
| App throw lúc khởi động: *JWT_PRIVATE_KEY and JWT_PUBLIC_KEY must be set* | Chưa điền 2 biến JWT, hoặc sai định dạng SSH → sinh lại bằng `-m PEM` |
| Đăng nhập báo lỗi 500 | Kiểm tra định dạng khoá PEM (xem mục 3) |
| *Can't reach database server at localhost:5432* | `shelink-db` chưa chạy, hoặc cổng 5432 bị container khác chiếm → `docker compose up -d` và kiểm tra `docker ps` |
| *Authentication failed ... credentials for `postgres` are not valid* | `DATABASE_URL` không khớp mật khẩu thật của volume DB → đổi lại `POSTGRES_PASSWORD` trong compose hoặc `.env` cho khớp |
| Trang bảo vệ trả về 307 về `/login` | Đúng hành vi guard khi chưa đăng nhập |
| Gửi mail lỗi | Chưa cấu hình `SMTP_HOST`/`SMTP_FROM` (mail là tính năng tuỳ chọn) |