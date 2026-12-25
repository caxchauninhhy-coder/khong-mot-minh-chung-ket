# KHÔNG MỘT MÌNH – ĐI TÌM ĐẠI SỨ SỐ HỌC ĐƯỜNG – VÒNG CHUNG KẾT

**Phiên bản frontend: 1.0.2**

Bản GitHub Pages riêng cho Vòng chung kết. Kế thừa bộ khung canvas 16:9, hệ chữ, sprite, chuyển động nền, nhân vật, NPC, tương tác vật lý, hiệu ứng âm thanh và bố cục thanh điều khiển từ Vòng 1. Sử dụng Background 2. Gameplay Vòng 2 gồm 10 tình huống, 50 cụm hành động và tổng điểm 1.000.

## Cài đặt GitHub Pages
Tải toàn bộ nội dung thư mục này lên thư mục gốc repository `khong-mot-minh-chung-ket`, sau đó chọn Settings → Pages → Deploy from a branch → `main` → `/(root)`.

## Trạng thái triển khai
Frontend đã sẵn sàng để kiểm thử giao diện trên GitHub Pages. Bản 1.0.2 giữ cố định thanh thao tác của câu hỏi, bỏ nút/cơ chế tạm dừng và bỏ làm mờ nhân vật khi đi qua khung tình huống. Backend Cloudflare Worker / Google Apps Script chưa được kết nối ở bản này. Dữ liệu thử nghiệm hiện được lưu trên trình duyệt; không sử dụng để tổ chức thi chính thức hoặc làm căn cứ trao giải cho đến khi hoàn tất xác thực máy chủ, chấm điểm máy chủ và kiểm thử nghiệm thu.

## Lưu ý bảo toàn Vòng 1
Service Worker của Vòng chung kết chỉ quản lý cache có tiền tố `kmm-chung-ket-release-`, không xóa cache của trò chơi Vòng 1 trên cùng tên miền GitHub Pages.
