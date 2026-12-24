# Cài đặt và cập nhật

[← Về README](../README.md)

Trang này hướng dẫn cài Vocab Lock trên Edge hoặc Chrome, cập nhật mà không mất từ đã lưu, và xử lý lỗi hay gặp.

## Cài lần đầu

### 1. Tải mã nguồn

Chọn một trong hai cách, đặt vào thư mục cố định, ví dụ `D:\Tools\vocab-lock`:

- **Tải ZIP:** trên GitHub bấm **Code → Download ZIP**, rồi giải nén.
- **Dùng git:** `git clone https://github.com/PhatOmachi/vocab-lock.git`

> [!IMPORTANT]
> Đừng xóa hay di chuyển thư mục này sau khi cài. Extension chạy thẳng từ đó.

### 2. Bật Chế độ nhà phát triển

| Trình duyệt | Mở trang | Công tắc nằm ở |
|---|---|---|
| Microsoft Edge | `edge://extensions` | **Chế độ nhà phát triển**, góc dưới bên trái |
| Chrome | `chrome://extensions` | **Chế độ dành cho nhà phát triển**, góc trên bên phải |

### 3. Nạp thư mục

Bấm **Tải phần mở rộng đã giải nén** (Chrome: **Tải tiện ích đã giải nén**, tiếng Anh: Load unpacked), chọn thư mục có file `manifest.json` bên trong. Thẻ Vocab Lock hiện ra là xong.

![Trang tiện ích của Edge sau khi cài Vocab Lock](images/edge-extensions.webp)

> [!TIP]
> Giải nén ZIP xong hay có hai lớp thư mục lồng nhau (`vocab-lock-main\vocab-lock-main`). Chọn lớp trong, nơi có `manifest.json`.

### 4. Ghim lên thanh công cụ

Bấm biểu tượng mảnh ghép cạnh thanh địa chỉ, ghim **Vocab Lock**. Bấm biểu tượng này để mở popup: thêm từ, xem số từ đang học, hỏi thử, vào trang Quản lý.

<img src="images/popup.webp" width="360" alt="Popup của Vocab Lock: số từ, ô thêm từ, nút Hỏi thử ngay và Quản lý">

## Cập nhật

1. Lấy bản mới **vào đúng thư mục cũ**: chạy `git pull`, hoặc tải ZIP rồi giải nén **đè** lên.
2. Mở lại trang tiện ích, bấm **Tải lại** (nút ↻) ở thẻ Vocab Lock.
3. Tải lại các tab đang mở.

Từ đã lưu, cài đặt và API key giữ nguyên, miễn là cùng đường dẫn thư mục và bạn không bấm **Xóa** extension.

## Lỗi hay gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Báo thiếu file manifest | Bạn chọn nhầm lớp thư mục ngoài. Chọn thư mục có `manifest.json` |
| Cài xong nhưng tab đang mở không phản ứng | Tải lại tab đó |
| Cập nhật xong mất hết từ | Thư mục đã đổi chỗ nên trình duyệt coi là extension khác. Nạp lại từ đường dẫn cũ, hoặc [nhập file sao lưu](du-lieu.md#sao-lưu-và-chuyển-máy) |
| Phím tắt không ăn | Vào **Quản lý → Phím tắt**, gán lại phím nào ghi **Chưa đặt** |

> [!WARNING]
> Gỡ extension là mất toàn bộ từ. Xuất file sao lưu trước khi gỡ.

Tiếp theo: [Lưu từ và ôn từ](hoc-tu.md)
