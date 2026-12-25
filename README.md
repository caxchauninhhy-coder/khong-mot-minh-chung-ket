# KHÔNG MỘT MÌNH – ĐI TÌM ĐẠI SỨ SỐ HỌC ĐƯỜNG – VÒNG CHUNG KẾT

**V1.1.0 OFFLINE-FIRST – MERGED RELEASE (V1.0.6 + V1.1.0)**

Bản này kết hợp giao diện/gameplay đã chốt ở V1.0.6 với kiến trúc dữ liệu OFFLINE-FIRST V1.1.0.

## Phần giao diện kế thừa V1.0.6
- Giữ nguyên `styles.css` byte-for-byte (SHA-256 trùng với V1.0.6), bao gồm HUD PC đã căn sát mép trên và đẩy khung tình huống xuống để không che tiêu đề.
- Giữ nguyên toàn bộ sprites, audio, Background 2, chuyển động nhân vật/NPC, tương tác vật lý, hiệu ứng và responsive.
- Giữ bảng xếp hạng 10 cột; chỉ hiển thị kết quả thi chính thức.
- Nhân vật chính chỉ xuất hiện trong gameplay.

## Kiến trúc OFFLINE-FIRST
1. Online xác thực mã dự thi.
2. Online cấp/resume lượt thi một lần.
3. 10 tình huống chạy offline; không gọi API từng câu.
4. Lưu tiến trình trong IndexedDB, localStorage dự phòng.
5. Hoàn thành bài: gửi duy nhất một gói `submitOfflineAttempt`.
6. Apps Script giữ ma trận chấm riêng tư và trả điểm tổng sau khi chấm.
7. Nộp thất bại do mất mạng: bài ở trạng thái pending và có thể gửi lại cùng `attemptId`.

## Điều kiện triển khai
- Cập nhật Apps Script V1.1.0 trước khi tải frontend này lên GitHub.
- Giữ nguyên hai Google Sheets, các Script Properties và URL `/exec`; không chạy lại `setupKMMFinalistDatabases()`.
- Cloudflare Worker `kmm-chungket-api` không cần thay đổi nếu Health API và 3 biến Production đang hoạt động.
- Chỉ thư mục này được đưa lên GitHub Public. Không tải Full Kit hoặc Code.gs lên GitHub.

## Bảo mật và công bằng
Ma trận điểm không có trong frontend. Khi đang offline, trò chơi chỉ hiển thị trạng thái chờ chấm; điểm tổng hiện sau khi máy chủ nhận bài. Thời gian đo trên thiết bị offline có thể bị chỉnh sửa bởi người kiểm soát thiết bị, vì vậy cần giám sát trực tiếp trong phòng thi.
