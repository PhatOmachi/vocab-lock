# Nhập, xuất và chuyển máy

[← Về README](../README.md)

Mọi thứ ở trang này nằm trong **Quản lý → Nhập & đồng bộ**.

![Trang Nhập & đồng bộ với ô dán nhiều từ](images/nhap-hang-loat.webp)

## Dán nhiều từ một lúc

Mỗi dòng một từ, rồi bấm **Thêm vào danh sách**.

**Dạng ngắn**, dùng `-`, `=` hoặc `:`

```
cutover - quá trình cắt chuyển
resilient = kiên cường, dẻo dai
```

**Dạng đầy đủ**, cột cách nhau bằng `|` hoặc Tab, nên dán thẳng từ Excel, Google Sheets được. Cột nào không có thì để trống.

```
Từ | Nghĩa | Loại từ | Phiên âm | Cách đọc | Câu ví dụ | Dịch câu ví dụ | Ghi chú
cutover | quá trình cắt chuyển | n | /ˈkʌtˌoʊvər/ | CẮT-âu-vơ | The final cutover is at midnight. | Chuyển đổi cuối lúc nửa đêm. | thuật ngữ IT
impacts | ảnh hưởng, tác động | v
```

- Dòng đầu có thể là tiêu đề cột như trên. Khi đó các cột xếp thứ tự nào cũng được, tiêu đề tiếng Việt hay tiếng Anh đều nhận.
- Ghi chú muốn xuống dòng thì gõ `\n`.

**Có AI:** đánh dấu **Dùng AI điền các cột còn trống**. AI chỉ điền ô bạn bỏ trống. Dòng chỉ có từ tiếng Anh cũng được.

## Dùng file CSV

1. Bấm **Tải file mẫu (.csv)**.
2. Điền bằng Excel hoặc Google Sheets, lưu lại dạng CSV.
3. Nhập ở mục **Nhập từ file**.

Muốn sửa hàng loạt từ đã có: bấm **Xuất file CSV**, sửa bằng Excel rồi nhập lại.

## Bổ sung thông tin bằng AI

Nút **Bổ sung bằng AI** điền loại từ, cách đọc, câu ví dụ cho các từ đã lưu còn thiếu. Phần bạn đã nhập được giữ nguyên.

## Sao lưu và chuyển máy

1. Máy cũ: bấm **Xuất file JSON**.
2. Chép file sang máy mới.
3. Máy mới: ở **Nhập từ file**, chọn cách nhập rồi chọn file.

| Cách nhập | Kết quả |
|---|---|
| **Gộp** | Thêm từ mới. Từ trùng thì giữ bản được sửa gần nhất (file CSV: cập nhật theo file) |
| **Thay thế toàn bộ** | Xóa danh sách hiện tại, dùng y nguyên dữ liệu trong file. File JSON kèm cả cài đặt |

File JSON có đủ từ, tiến độ học và cài đặt, **không có API key**. Sang máy mới bạn nhập lại key.

> [!WARNING]
> Dữ liệu chỉ nằm trong trình duyệt của bạn. **Gỡ extension là mất hết**, nên xuất file JSON định kỳ.
