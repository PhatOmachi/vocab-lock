# Lưu từ và ôn từ

[← Về README](../README.md)

Phần này chạy miễn phí, không cần key nào. Chỗ nào cần AI hoặc Deepgram đều có ghi rõ.

- [Lưu một từ](#lưu-một-từ)
- [Khi màn hình khóa hiện ra](#khi-màn-hình-khóa-hiện-ra)
- [5 kiểu câu hỏi](#5-kiểu-câu-hỏi)
- [Chỉnh lịch hỏi và cách chấm](#chỉnh-lịch-hỏi-và-cách-chấm)
- [Nghe phát âm](#nghe-phát-âm)
- [Quản lý danh sách từ](#quản-lý-danh-sách-từ)

## Lưu một từ

Bôi đen từ trên trang, rồi chọn một cách:

- nhấn **Alt + Shift + S**;
- chuột phải → **Lưu "…" vào Vocab Lock**;
- bấm biểu tượng extension và gõ từ vào popup.

![Hộp lưu từ với nghĩa, cách đọc và câu ví dụ do AI điền sẵn](images/luu-tu.webp)

- **Nhiều nghĩa** thì cách nhau bằng dấu phẩy. Lúc hỏi, trả lời **một** nghĩa bất kỳ là đúng. Phần trong ngoặc đơn là tuỳ chọn, không bắt buộc gõ.
- **Ghi chú** viết được nhiều dòng: **Enter** để xuống dòng, **Ctrl + Enter** để lưu nhanh.
- **Câu chứa từ đó** được lưu kèm, dùng cho kiểu “Điền vào chỗ trống” và để AI dịch đúng ngữ cảnh.
- **Lưu lại từ đã có** thì nghĩa được cập nhật, và từ đó quay về trạng thái đang học.

Có [mô hình AI](cau-hinh-ai.md) thì hộp này tự điền nghĩa đúng theo câu đang đọc, loại từ, ví dụ và cách đọc kiểu Việt (ví dụ `diu-BÍCH-quơ-tợt`). Bạn xem lại rồi bấm **Lưu**.

## Khi màn hình khóa hiện ra

Mặc định cứ ngẫu nhiên 10 đến 30 phút, **tất cả các tab** bị khóa tới khi bạn trả lời đúng. Video và nhạc đang phát tự dừng, kể cả ở tab khác, trả lời xong tự phát tiếp.

![Trả lời sai một lần: hiện gợi ý chữ cái đầu của các nghĩa đã lưu](images/khoa-goi-y.webp)

| Bạn | Vocab Lock |
|---|---|
| Sai 1 lần | Gợi ý chữ cái đầu của **tất cả** các nghĩa đã lưu |
| Sai 3 lần | Hiện đủ các nghĩa, gõ lại một trong số đó để mở khóa |
| Quên hẳn, gõ `.` rồi **Enter** | Hiện đáp án ngay, tính như sai 3 lần |
| Trả lời đúng | Chọn **Tiếp tục** hoặc **Đã thuộc, không hỏi lại**. Để yên 10 giây thì tự mở khóa |

Màn hình khóa rê chuột vào thì ngừng đếm giây, để bạn đọc cho xong.

**Thứ tự hỏi** kiểu xáo bài theo vòng: mỗi vòng hỏi đủ mọi từ đang học, mỗi từ một lần, không hỏi một từ hai lần liền. Từ hay sai thường được hỏi sớm hơn trong vòng.

**Chấm mềm bằng AI:** trả lời khác chữ nhưng đúng ý vẫn được tính, kèm nút thêm cách hiểu đó vào nghĩa của từ.

![AI chấp nhận câu trả lời "vững vàng" và cho thêm vào nghĩa](images/khoa-cham-mem.webp)

> [!NOTE]
> Khóa không hiện ở trang nội bộ của trình duyệt (`edge://…`, tab mới, cửa hàng tiện ích, trình xem PDF). Mở một trang web bất kỳ là thấy.

## 5 kiểu câu hỏi

Bật tắt từng kiểu ở **Quản lý → Cài đặt chung**, bấm **Thử** để xem trước. Mỗi lần hỏi chọn ngẫu nhiên một kiểu đang bật. Lúc mới cài chỉ bật “Nghĩa của từ”.

| Kiểu | Bạn làm gì | Cần gì |
|---|---|---|
| Nghĩa của từ | Thấy từ tiếng Anh, gõ nghĩa tiếng Việt | Miễn phí |
| Đoán từ | Thấy nghĩa tiếng Việt, gõ từ tiếng Anh | Miễn phí |
| Trắc nghiệm | Chọn 1 trong 4 nghĩa, bấm phím **A B C D** hoặc **1 2 3 4** | Miễn phí, cần ít nhất 4 từ có nghĩa khác nhau |
| Điền vào chỗ trống | Gõ từ còn thiếu trong câu | Miễn phí, dùng câu ví dụ hoặc câu gốc đã lưu. Có AI thì mỗi lần một câu mới |
| Luyện phát âm | Đọc to từ đó | Key Deepgram và quyền micro |

<table>
<tr>
<td><img src="images/khoa-trac-nghiem.webp" alt="Câu hỏi trắc nghiệm bốn đáp án cho từ canopy"></td>
<td><img src="images/khoa-dien-tu.webp" alt="Câu hỏi điền từ còn thiếu vào câu tiếng Anh"></td>
</tr>
<tr><td align="center">Trắc nghiệm</td><td align="center">Điền vào chỗ trống</td></tr>
</table>

Luyện phát âm chỉ kiểm tra Deepgram có nghe ra đúng từ hay không, không chấm chi tiết từng âm.

## Chỉnh lịch hỏi và cách chấm

Vào **Quản lý → Cài đặt chung**. Thay đổi được lưu tự động.

![Trang Cài đặt chung: lịch hỏi, kiểu câu hỏi, chấm bài](images/cai-dat-chung.webp)

| Mục | Mặc định | Ý nghĩa |
|---|---|---|
| Tự hỏi ngẫu nhiên | Bật | Tắt thì chỉ hỏi khi bạn bấm **Hỏi thử ngay** |
| Tạm dừng video & nhạc khi hỏi | Bật | Tắt thì nhạc vẫn chạy trong lúc bạn trả lời |
| Hỏi sau ít nhất / Tối đa | 10 / 30 phút | Khoảng thời gian ngẫu nhiên giữa hai lần hỏi |
| Chấp nhận gõ không dấu | Bật | `pho bien` được tính là `phổ biến` |
| Tự đánh dấu “đã thuộc” khi đúng liên tiếp | 0 (tắt) | Ví dụ đặt 5 thì đúng 5 lần liền là thôi hỏi từ đó |
| Tự đọc từ khi màn hình hỏi hiện lên | Tắt | Không áp dụng cho “Đoán từ” và “Điền vào chỗ trống” để khỏi lộ đáp án |

## Nghe phát âm

Chỗ nào có từ là có nút loa. Nhấn để nghe, **nhấn lần nữa trong 3 giây để nghe chậm**. Bên cạnh có phiên âm IPA.

Giọng lấy từ từ điển miễn phí dictionaryapi.dev. Từ nào từ điển không có thì dùng giọng đọc sẵn của trình duyệt. Chọn giọng Anh – Mỹ hoặc Anh – Anh ở **Cài đặt chung → Phát âm**.

## Quản lý danh sách từ

**Quản lý → Từ vựng** liệt kê mọi từ, số lần đúng / sai và trạng thái. Lọc theo **Đang học**, **Đã thuộc**, hoặc gõ vào ô tìm kiếm.

![Trang Từ vựng](images/quan-ly-tu.webp)

Cuối mỗi dòng có ba nút: ✎ sửa đủ các trường, ✓ đánh dấu đã thuộc (bấm lại để học tiếp), và thùng rác để xóa. Khi sửa, để trống ô **Phiên âm** thì dùng phiên âm từ điển, tự nhập thì ưu tiên bản của bạn.

Muốn thêm nhiều từ một lúc: [Nhập, xuất và chuyển máy](du-lieu.md)
