# KHÔNG MỘT MÌNH – ĐI TÌM ĐẠI SỨ SỐ HỌC ĐƯỜNG – VÒNG CHUNG KẾT

**Frontend API-connected: V1.0.5**

Bản này giữ nguyên gameplay và tài nguyên V1.0.2, giữ kết nối API qua Cloudflare Worker, đồng thời tinh chỉnh màn hình nhập mã và bảng xếp hạng theo yêu cầu.

## Thay đổi V1.0.5
- Ẩn sprite nhân vật chính trên riêng màn hình nhập mã; nhân vật vẫn xuất hiện ở màn hình chào mừng và gameplay.
- Nút “XEM BẢNG XẾP HẠNG” trên màn hình nhập mã có kích thước ngang nút “XÁC NHẬN MÃ DỰ THI”.
- Bảng xếp hạng có 10 cột theo đúng thứ tự: Hạng, Họ và tên, Lớp, Trường, Điểm vòng loại, Thời gian vòng loại, Điểm vòng chung kết, Thời gian vòng chung kết, Điểm chung cuộc, Thời gian chung cuộc.
- Dữ liệu bảng xếp hạng lấy từ API `leaderboard`, phía Apps Script chỉ đọc cơ sở dữ liệu OFFICIAL và chỉ các kết quả chính thức đã hoàn thành. Thi thử và DEV không xuất hiện.

## Ảnh hưởng dữ liệu hiện có
Thay đổi thứ tự cột và cách trình bày trên giao diện không sửa cấu trúc Google Sheets. Các tab, cột và dữ liệu đã tạo được giữ nguyên. Apps Script hiện tại tính điểm chung cuộc = 60% điểm vòng loại + 40% điểm vòng chung kết; thời gian chung cuộc = 60% thời gian vòng loại + 40% thời gian vòng chung kết. Việc mở bảng xếp hạng có thể làm mới tab `Leaderboard` từ `Results` chính thức để tái tạo bảng tổng hợp, nhưng không xóa dữ liệu ở các tab nguồn.

## Điều kiện backend
- Apps Script API v1.0.1 phải được triển khai lên Web App `/exec`.
- Cloudflare Worker `kmm-chungket-api` cần giữ nguyên `GAS_URL`, `KMM_API_SECRET`, `GAME_ORIGIN` trong Production.
- Frontend không chứa API secret hoặc ma trận chấm điểm.

## Cập nhật GitHub Pages
Giải nén ZIP và tải toàn bộ nội dung bên trong vào root repository `khong-mot-minh-chung-ket`, giữ nguyên cấu trúc. Commit vào nhánh `main`; sau khi Pages triển khai xong, mở trang và nhấn Ctrl+F5.

## Trạng thái
Đây là bản tích hợp để kiểm thử đầu-cuối. Trước khi tổ chức thi và trao giải, cần nghiệm thu trên DEV: xác thực, giới hạn lượt, gửi từng câu, khôi phục sau reload, nộp bài, bảng xếp hạng, đồng thời xác nhận dữ liệu DEV và chính thức tách biệt.
