# Factory Checking Recap (Cloudflare Pages + D1)

Trang web tĩnh `index.html` + API trong thư mục `functions/` (Cloudflare Pages Functions).
- Dữ liệu chữ **và ảnh** đều lưu ở **D1** (không cần R2, không cần thẻ thanh toán). Ảnh được nén ở trình duyệt (cạnh dài tối đa 1024 px, JPEG) nên mỗi ảnh khoảng 100-250 KB.
- Tự xóa, chạy một lần mỗi ngày (vào lần lưu đầu tiên của ngày):
  - **Ảnh cũ hơn 1 tháng** bị xóa (dòng dữ liệu chữ vẫn còn, ô ảnh hiện "Photo expired").
  - **Dữ liệu chữ cũ hơn 3 tháng** bị xóa.
  - Đổi thời gian ở đầu file `functions/api/data.js`: `RETENTION_MONTHS`, `PHOTO_RETENTION_MONTHS`.

## Cấu trúc repo
```
index.html
schema.sql
functions/api/data.js          -> /api/data   (lấy / lưu dữ liệu, dọn dẹp hằng ngày)
functions/api/photo/index.js   -> /api/photo  (upload ảnh vào D1)
functions/api/photo/[id].js    -> /api/photo/<id> (xem / xóa ảnh)
```

## Cài đặt (làm một lần)
1. **Tạo bảng trong D1:** mở database > tab **Console**, chạy từng câu lệnh trong `schema.sql` (mỗi lần dán một lệnh rồi Execute). Nếu đã tạo `days` và `meta` rồi thì chỉ cần chạy 2 lệnh cuối (bảng `photos` và index).
2. **Gắn D1 vào Pages:** Workers & Pages > project `factory-checking-recap` > Settings > Bindings > Add > **D1 database** > Variable name: `DB` > chọn database. Không cần binding `PHOTOS`.
3. **Đẩy code lên GitHub:** thay `index.html`, `schema.sql`, `README.md` và thư mục `functions/` rồi commit. Pages tự deploy.
4. **Kiểm tra:** mở trang, Add Team, nhập một dòng, thêm ảnh, chờ **Synced**, tải lại trang xem dữ liệu và ảnh còn không.

Nếu thêm binding xong mà trang báo lỗi, vào Deployments > Retry deployment.

## Lưu ý
- D1 miễn phí: 5 GB. Với ảnh ~200 KB, giữ 1 tháng thì còn rất thoải mái.
- Ai biết link đều dùng được. Nếu cần giới hạn, bật **Cloudflare Access** (Zero Trust).
- Apps Script cũ không còn được dùng.
