# KMM VÒNG CHUNG KẾT – FRONTEND OFFLINE-FIRST 1.1.0

- Xác thực mã online bằng Worker.
- Khi chọn Thi chính thức/Thi thử, gọi startAttempt một lần để đặt lượt và áp dụng giới hạn.
- Sau đó cả 10 tình huống chạy offline; không API call khi chọn/bỏ chọn/chốt câu.
- IndexedDB lưu bản chính; localStorage là dự phòng; Ctrl+F5/reload khôi phục cùng attempt.
- Khi hoàn thành 10 tình huống, game lưu trạng thái pending và gửi một POST `submitOfflineAttempt`. Nếu mất mạng, giữ bài và gửi lại khi online.
- Backend chấm điểm; ma trận không có trong public frontend. Không hiển thị điểm từng tình huống; tổng điểm chỉ xuất hiện sau khi máy chủ chấm.
- DEV chọn nút Thi chính thức vẫn ghi vào Results của spreadsheet DEV; DEV chọn Thi thử ghi TrialResults DEV. Không có DEV result trong leaderboard Official.
- GitHub Public chỉ chứa tài nguyên/gameplay và nội dung câu hỏi. Không tải `02_APPS_SCRIPT/Code.gs` lên repository công khai.
