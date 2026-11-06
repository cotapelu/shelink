# Biên bản Áp dụng khung GOAL v1.0

**Ngày**: 2025-07-09
**Agent**: JF Autonomous Agent (chạy bằng tay)
**Trạng thái**: ✅ Đã áp dụng khung (framework)

---

## ⚠️ Bản vá ngưỡng hàm — 2026-11-06 (GATE-LINT-1)

Áp dụng sau khi chủ sở hữu duyệt, dựa trên **đo thực tế** thay vì cảm tính. Chi tiết đầy đủ: `GOAL1.md` §3.1.1.

| Rule | Trước | Sau | Giải thích |
|---|---|---|---|
| `max-lines-per-function` `.ts` | 20 | **30** | 351 lỗi, hỗn hợp oan/đúng; >30 dòng thường là hàm ôm nhiều việc thật |
| `max-lines-per-function` `.tsx` | 50 | **120** (+`skipBlankLines`, `skipComments`) | 139 lỗi, gần như toàn bộ false positive do prop-drilling JSX |
| `no-unused-vars` | error | **warn** | 134 lỗi, phần lớn dead import |
| `complexity` | 10 | **10 (giữ)** | 149 lỗi — gate thật, không nới |
| `max-statements` | 30 | **30 (giữ)** | 18 lỗi, rẻ |
| `max-lines` (file) | 300 | **300 (giữ)** | 47 lỗi — bắt God File tốt |

**Kết quả đo lường (đã áp rule thật)**: `843 problems (704 errors)` → **`594 problems (460 errors)`** (−244 lỗi, −35%). Warning 139 → **134** (5 directive `eslint-disable` thừa đã được dọn).

**Vì sao hoãn 20/50 → chọn 30/120**: đường cong đo cho thấy mỗi bước nới chỉ bỏ ~50 lỗi, nhưng ngưỡng 30 vẫn đủ chặt ép tách code TypeScript có destructuring + object literal; ngưỡng 120 cho `.tsx` chỉ bắt God component thật (file cũ: `IntakeSheet` hàm 1004 dòng, `ClientCombobox` 221 dòng/cx 20).

**Chốt thay thế (kỷ luật con người)**: component ≤120 dòng; markup > ~30 dòng thì tách JSX con; ưu tiên đọc/trace prop hơn đạt số. Cấm "nối `() => {}` cho handler" để đạt số dòng (bài học AUTO-68).

---

## Thay đổi đã áp dụng

### 1. Siết luật ESLint
- `max-lines-per-function`: 30 → 20
- `max-statements`: 20 (không đổi)
- Thêm `complexity: ["error", 10]` (phức tạp cyclomatic)
- Giới hạn cỡ tệp `max-lines`: 300 (không đổi)

**Ảnh hưởng**: phát hiện 2.062 vi phạm lint; theo dõi thành tác vụ P1/P2.

### 2. AGENT_PROFILE.md cập nhật
- Thêm mục **Anti-pattern theo dõi** (12 mẫu GOAL + cách sửa).
- Cập nhật ngưỡng: hàm ≤20 dòng, cyclomatic ≤10. *(đã được thay bằng bản vá 2026-11-06 ở đầu file: ≤30 `.ts` / ≤120 `.tsx`)*

### 3. AGENT_METRICS.md cập nhật
- Thống kê nhanh thêm chỉ số GOAL (vi phạm phức tạp ~1010, hàm >20 dòng TBD, Health ~86).
- Căn cứ mới dưới GOAL v1.0.

### 4. EVOLUTION.md cập nhật
- Tháng 2 thêm điểm cuối tuân thủ (GDPR export/xoá dữ liệu/audit trail/lưu trữ), khả năng quan sát (log JSON, health check, Prometheus, OpenTelemetry), và các mẫu chịu lỗi (Retry, Timeout, Circuit Breaker, Bulkhead, Fallback, Health check, Graceful Shutdown).

### 5. Sửa lỗi build/test chặn
- Sửa `src/tests/server/finance/actions.test.ts` (khớp API hiện tại).
- Sửa lỗi build trong genealogy hooks (thiếu `async`, `useState`).
- Mọi cổng chất lượng xanh: Typecheck PASS, Build SUCCESS, Test PASS.

## Căn cứ sau khi áp dụng

- **Test**: 1.756 pass, 1 skip.
- **Typecheck**: PASS.
- **Build**: SUCCESS.
- **Vi phạm lint**: 2.062 lỗi (dưới luật siết hơn).
- **Phủ**: ~86% câu lệnh, ~71% hàm.
- **Health Score**: ~86/100 (mục tiêu ≥90).

## Bước tiếp theo

1. Chạy chu kỳ phát hiện tự động (2 giờ) để thu hẹp vi phạm lint: P1 hàm >20 dòng/độ phức tạp >10, P2 nhập thiếu/thêm import.
2. Đẩy phủ hàm lên ≥80%.
3. Bắt tay cứng hóa tháng 2: observability, resilience, điểm cuối tuân thủ.
4. Kiểm toán GOAL toàn diện 10 chiều sau sprint refactor đầu.

## Duyệt

- ✅ Tương thích khung đã xác nhận
- ✅ Test và build xanh
- ✅ Chỉ số đã khởi tạo
- 🚀 Agent sẵn sàng cải tiến tự chủ
