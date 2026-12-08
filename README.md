# Soạn đề Tin học trẻ Bảng A1

Ứng dụng web tự soạn đề thi **Hội thi Tin học trẻ** cấp Tiểu học, bảng A1.

Nguồn đề mẫu năm học 2025–2026: Hòa Khánh, Ngũ Hành Sơn, Thanh Khê, TP Đà Nẵng, Đắk Lắk.

## Làm được gì

- Soạn một đề đủ 4 bài (đề gốc hoặc biến thể số liệu).
- Chấm theo subtest **40%** và **60%** (đúng cả nhóm mới nhận điểm nhóm đó), kèm kiểm tra full test.
- Xem đáp án **code Python chuẩn** cho full test, ý tưởng và độ phức tạp.
- Code thí sinh chạy ngay trên trình duyệt.

## Mã nguồn chính

| Phần | File |
| --- | --- |
| Giao diện phòng thi | `src/components/studio.tsx` |
| Ngân hàng bài + lời giải | `src/lib/tht/bank.ts` |
| Sinh đề, chấm subtest | `src/lib/tht/core.ts` |
| Thông dịch Python | `src/lib/tht/py.ts` |
| Bộ tự kiểm | `src/lib/tht/check.ts` |

## Chạy local

```bash
npm install
npm run dev
```

Mở ứng dụng ở cổng 8080.

Repo này là bản nguồn chuẩn của ứng dụng.
