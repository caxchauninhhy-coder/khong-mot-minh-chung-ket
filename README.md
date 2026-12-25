# KHÔNG MỘT MÌNH – ĐI TÌM ĐẠI SỨ SỐ HỌC ĐƯỜNG – VÒNG CHUNG KẾT

## Frontend V1.1.2 – Universal Mobile Display

Kế thừa gameplay và kiến trúc OFFLINE-FIRST từ V1.1.1. Bản này tập trung xử lý hiển thị trên điện thoại iOS/Android và thêm cúp pixel vào cột Hạng của bảng xếp hạng.

### Thay đổi
- Phone được nhận diện theo thiết bị, không chỉ dựa vào viewport width; iPad và PC giữ nguyên giao diện.
- Ẩn brandbar/helpbar trên phone, kéo sân chơi tràn vùng nhìn thấy, chuyển nút âm thanh xuống giữa mép dưới.
- Tối ưu safe-area, dynamic viewport, VisualViewport và PWA display mode.
- Cúp hạng 1 kim cương; 2 vàng; 3 bạc; 4–5 đồng; 6–20 sắt.

### Không thay đổi
- Cloudflare Worker, Apps Script API, API Secret, Google Sheets.
- Cơ chế thi OFFLINE-FIRST, IndexedDB và công thức chấm điểm.
- Bộ 10 tình huống và 50 cụm hành động.

Xem `CHANGELOG_V1.1.2.txt` và `GITHUB_UPLOAD_HUONG_DAN_V1.1.2.txt`.


### Lưu ý hiển thị toàn màn hình
Trong tab trình duyệt, website chỉ có thể lấp đầy vùng nội dung mà trình duyệt cấp. Muốn ẩn thanh địa chỉ trên Android, hãy cài PWA và mở từ biểu tượng ứng dụng; trên iPhone hãy thêm vào Màn hình chính và mở từ biểu tượng để dùng chế độ standalone.


## V1.1.3 – PC question controls fix
- Sửa xung đột giữa `app.js` inline `display:block` và CSS `display:flex` của khung tình huống. Đây là nguyên nhân các nút `BỎ CHỌN TẤT CẢ` / `CHỐT THỨ TỰ` bị đẩy ra ngoài khung ở các tình huống có nội dung dài, đặc biệt tình huống 5.
- Loại bỏ inline display toggles; điều khiển ẩn/hiện bằng thuộc tính `hidden`.
- Ép flex-column cho PC/iPad; giữ nguyên grid riêng của điện thoại.
- Không thay đổi bộ đề, đáp án, chấm điểm, OFFLINE-FIRST hoặc backend.
