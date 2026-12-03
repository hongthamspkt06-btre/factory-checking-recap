# Factory Checking Recap (Cloudflare Pages + D1 + R2)

Trang web tĩnh `index.html` + API trong thư mục `functions/` (Cloudflare Pages Functions).
- Dữ liệu chữ lưu ở **D1** (mỗi ngày một dòng), ảnh lưu ở **R2**.
- Tự xóa dữ liệu và ảnh cũ hơn 6 tháng (chạy một lần mỗi ngày, vào lần lưu đầu tiên của ngày).

## Cấu trúc repo
```
index.html
schema.sql
functions/api/data.js          -> /api/data   (lấy / lưu dữ liệu)
functions/api/photo/index.js   -> /api/photo  (upload ảnh)
functions/api/photo/[id].js    -> /api/photo/<id> (xem / xóa ảnh)
```

## Cài đặt (làm một lần)
1. **Tạo D1:** Cloudflare Dashboard > Storage & Databases > D1 > Create database (tên tùy ý, ví dụ `factory-checking`). Mở tab **Console**, dán nội dung `schema.sql` rồi chạy.
2. **Tạo R2:** Storage & Databases > R2 > Create bucket (ví dụ `factory-checking-photos`). Để mặc định, không cần bật public.
3. **Gắn vào Pages:** Workers & Pages > project `factory-checking-recap` > Settings > Bindings (hoặc Functions > Bindings):
   - Add > **D1 database** > Variable name: `DB` > chọn database ở bước 1.
   - Add > **R2 bucket** > Variable name: `PHOTOS` > chọn bucket ở bước 2.
   - Làm cho môi trường **Production** (nên làm cả Preview).
4. **Đẩy code lên GitHub:** thay `index.html`, thêm `functions/`, `schema.sql`, `README.md` vào repo rồi commit. Pages tự deploy. Không cần build command; thư mục output để như hiện tại (gốc repo).
5. **Kiểm tra:** mở trang, Add Team, nhập một dòng và thêm ảnh, chờ hiện **Synced**, tải lại trang xem dữ liệu và ảnh còn không.

Nếu thêm binding xong mà trang báo lỗi, vào Deployments > Retry deployment để Pages nạp binding mới.

## Lưu ý
- Địa chỉ trang và API hiện ai biết link đều dùng được. Nếu cần giới hạn người dùng, bật **Cloudflare Access** (Zero Trust) cho `factory-checking-recap.pages.dev`.
- Giới hạn gói miễn phí: Workers 100.000 request/ngày, D1 ghi 100.000 dòng/ngày, R2 10 GB. App hỏi máy chủ mỗi 15 giây khi tab đang mở.
- Apps Script cũ không còn được dùng.
