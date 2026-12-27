# Thuyết minh và phụ đề YouTube

[← Về README](../README.md)

Xem video tiếng Anh mà nghe giọng Việt đọc đè lên, tiếng gốc nhỏ lại phía sau. Hoặc chỉ đọc phụ đề Việt, giữ nguyên tiếng gốc.

![Phụ đề song ngữ trên video, từ đang nói có gạch chân](images/youtube-song-ngu.webp)

## Cần chuẩn bị gì

| Muốn | Cần |
|---|---|
| Phụ đề tiếng Việt | [Mô hình AI](cau-hinh-ai.md#mô-hình-ai). Trình duyệt nào cũng được |
| Giọng Việt thuyết minh | Thêm **Microsoft Edge** (có sẵn giọng Việt), hoặc [máy chủ TTS của bạn](#dùng-máy-chủ-tts-của-bạn) nếu dùng Chrome |
| Video không có phụ đề, hoặc phụ đề tự tạo sai nhiều | Thêm [key Deepgram hoặc máy chủ nghe của bạn](#nghe-tiếng-video-thay-phụ-đề) |

Chỉ dùng cho video nói tiếng Anh trên `youtube.com`, cả [Shorts](#xem-shorts). Chưa hỗ trợ phát trực tiếp và video nhúng ở trang khác.

## Bật lên xem

1. Mở một video tiếng Anh trên YouTube.
2. Bấm nút **VI** (hình bong bóng thoại) cạnh nút CC trên thanh điều khiển.
3. Bật những gì bạn cần. Các công tắc độc lập với nhau.

![Bảng mở từ nút VI: thuyết minh, phụ đề Anh, phụ đề Việt, tốc độ đọc, nguồn lời thoại](images/youtube-bang-vi.webp)

| Mục | Mặc định | Tác dụng |
|---|---|---|
| **Thuyết minh tiếng Việt** | Tắt | AI dịch lời thoại thành văn nói, giọng Việt đọc khớp theo hình. Tắt thì âm lượng và tốc độ trở về như cũ |
| **Phụ đề tiếng Anh** | Bật | Từ đang được nói có gạch chân. Lúc chưa bật thuyết minh hay phụ đề Việt, công tắc này bật tắt phụ đề của chính YouTube |
| **Phụ đề tiếng Việt** | Tắt | Nằm dưới dòng tiếng Anh, hoặc đứng một mình nếu tắt tiếng Anh. Không cần bật thuyết minh; khi đó video không bao giờ dừng để chờ dịch |
| **Tốc độ đọc** | Tự động | Giọng Việt nhanh chậm theo hình. Chọn một mức từ 0,8× tới 2× thì câu nào cũng đọc đúng mức đó. Câu đang đọc đổi theo ngay, video sau vẫn nhớ |
| **Nguồn lời thoại** | Phụ đề YouTube | Lấy lời từ phụ đề, hay [nghe tiếng video](#nghe-tiếng-video-thay-phụ-đề) bằng Deepgram hoặc máy chủ của bạn. Đã cấu hình bên nào thì bên đó mới hiện để chọn. Đang xem mà đổi thì chạy tiếp từ chỗ đang xem |
| **Cài đặt thuyết minh và phụ đề** | | Mở trang cài đặt đầy đủ |

Nút **VI** nhấp nháy khi đang chuẩn bị, tô trắng khi đang chạy. Dòng trạng thái hiện ngay phía trên.

> [!TIP]
> Chuyển sang video khác thì tự tắt, để video tự phát không tốn token. Lựa chọn phụ đề được nhớ cho lần bật thuyết minh sau.

## Xem Shorts

Nút **VI** nằm ở cột bên phải, phía trên nút Thích. Cửa sổ thấp quá thì nút chuyển lên góc trên của hình.

- **Bấm cho từng clip.** Lướt sang clip khác thì thuyết minh tự tắt, clip mới giữ tiếng gốc và không tốn lượt AI.
- Bật xong thì bảng tự đóng cho khỏi che hình.
- Clip lặp lại thì đọc lại bằng bản dịch đã có. Câu cuối đọc chưa xong thì hình chờ một chút rồi mới lặp.
- Chữ vẽ sẵn trong hình không được dịch, chỉ dịch lời nói.

## Tra từ ngay trên phụ đề

Cần đang bật thuyết minh hoặc phụ đề Việt. Dùng được cả khi xem toàn màn hình.

![Rê chuột vào từ "mesmerizing", video dừng và hiện nghĩa](images/youtube-tra-tu.webp)

| Bạn làm | Kết quả |
|---|---|
| Rê chuột vào một từ | Video dừng, hiện nghĩa. Rê sang từ khác thì đổi theo |
| Rời chuột khỏi từ và hộp dịch | Video chạy tiếp, giọng Việt đọc nốt câu đang dở |
| Nhấn giữ một từ rồi kéo tới từ khác | Dịch cả cụm theo ngữ cảnh của câu |
| Nhấn **Alt + W** khi không bôi đen gì | Dịch cả dòng phụ đề đang hiện |
| Bấm **Chi tiết** hoặc **Lưu** | Video chờ tới khi bạn đóng hộp |

Với cụm từ và cả dòng, hộp dịch ở lại dù bạn rời chuột. Bấm lên hình hoặc nhấn **Esc** để đóng, video tự chạy tiếp.

## Cài đặt

Vào **Quản lý → Thuyết minh YouTube**, hoặc bấm dòng cuối trong bảng của nút **VI**.

### AI dịch lời thoại

Chưa đặt thì dùng chung AI chính. Đặt nhà cung cấp, key và model riêng nếu bạn không muốn thuyết minh tranh lượt với dịch từ, dịch trang. Cùng địa chỉ với AI chính thì để trống key cũng được. Nên chọn model nhỏ, trả lời nhanh.

### Giọng đọc và âm lượng

![Khung chọn giọng Hoài My, âm lượng tiếng gốc và tốc độ đọc](images/youtube-giong-doc.webp)

Chọn giọng **Hoài My** (nữ), **Nam Minh** (nam) hoặc **Máy chủ TTS của bạn**, rồi bấm **Nghe thử**.

- **Âm lượng tiếng gốc:** mặc định còn 15%, tắt hẳn cũng được.
- **Tốc độ đọc:** giống mục trong bảng của nút **VI**.
- **Nhanh nhất khi để tự động:** mặc định 1,4 lần. Người nói nhanh thì giọng Việt tự nhanh lên tới mức này, vẫn không kịp thì video chậm lại một chút. Mục này chỉ hiện khi tốc độ đọc để **Tự động**.

### Phụ đề trên video

![Khung xem trước phụ đề cùng các tuỳ chọn phông, vị trí, cỡ chữ](images/youtube-phu-de.webp)

Bật tắt từng dòng, chọn phông trong các phông có trên máy, cỡ chữ, vị trí trái / giữa / phải. Mặc định theo đúng phông và cỡ phụ đề bạn đặt trong YouTube. Tắt nút CC của YouTube thì phụ đề này cũng ẩn, trừ khi lời thoại đang lấy bằng cách nghe tiếng video.

## Nghe tiếng video thay phụ đề

Dùng khi video không có phụ đề, hoặc phụ đề YouTube tự tạo sai nhiều. Phụ đề tiếng Anh từ lời nghe được cũng hiện lên. Không cần bật nút CC.

1. Vào **Quản lý → Thuyết minh YouTube → Nguồn lời thoại**, chọn **Nghe bằng**:
   - **Deepgram:** dán key rồi bấm **Lưu & kiểm tra**. Tốn khoảng **0,3 USD cho mỗi giờ video**, trừ vào tài khoản Deepgram của bạn.
   - **Máy chủ của bạn:** điền Base URL, API key, model rồi bấm **Lưu & nghe thử**. Không tốn tiền theo giờ. Cách dựng: [Máy chủ nghe tiếng Anh của bạn](may-chu-nghe.md).
   Cấu hình cả hai cũng được.
2. Chọn nguồn ngay ở đó, hoặc đang xem thì chọn trong bảng của nút **VI**. Lựa chọn được nhớ cho các video sau:

| Nguồn | Video có phụ đề của kênh | Chỉ có phụ đề YouTube tự tạo | Không có phụ đề |
|---|---|---|---|
| **Phụ đề YouTube** (mặc định) | Phụ đề | Phụ đề | Nghe. Dùng Deepgram thì hỏi trước |
| **Tự chọn** | Phụ đề | Nghe | Nghe |
| **Luôn nghe tiếng video**. Trong bảng VI là **Deepgram** hoặc **Máy chủ của bạn** | Nghe | Nghe | Nghe |

**Tự chọn** nghe bằng bên bạn chọn gần nhất.

Không nghe được (hết tiền, sai key, máy chủ tắt, mất mạng) mà video có phụ đề thì Vocab Lock báo lý do rồi dùng phụ đề của YouTube, không tự chuyển từ máy chủ của bạn sang Deepgram.

- Chỉ nghe trước chỗ đang xem 1–2 phút. Dừng video thì ngưng nghe. Tắt tiếng cũng vậy, trừ khi đang bật phụ đề Việt.
- Phần tiếng dùng để nghe là phần trình phát YouTube đã tải sẵn, không lưu thành file.

## Dùng máy chủ TTS của bạn

Dành cho ai tự chạy 9router hoặc máy chủ có `/v1/audio/speech` theo kiểu OpenAI.

1. Ở mục **Giọng đọc**, chọn **Máy chủ TTS của bạn**.
2. Điền **Base URL** (dán nguyên endpoint cũng được) và **API key**. Cùng địa chỉ với AI đã lưu thì để trống key.
3. Chọn **Model** và **Tên giọng**, ví dụ `gemini/gemini-3.1-flash-tts-preview` và `Sadachbia`. Tên giọng đã nằm trong tên model thì để trống ô giọng.
4. Bấm **Lưu & nghe thử**. Nghe được câu thử thì giọng mới được lưu và dùng ngay.

Nên biết trước:

- Mỗi câu thoại là một lượt gọi, video 10 phút khoảng 80 lượt. Vocab Lock tạo trước 90 giây, mỗi lúc 2 câu.
- Máy chủ tạo giọng chậm hơn người nói thì video dừng một lần lúc bắt đầu và sau khi tua, tối đa khoảng 25 giây, để tạo sẵn giọng rồi đọc liền mạch.
- Hết lượt, máy chủ lỗi hoặc chờ quá 7 giây thì giọng Edge đọc thay, lát sau tự thử lại máy chủ.
- 240 câu gần nhất (khoảng 3 video 10 phút) được giữ trên máy, tua lại không tốn thêm lượt.

## Khi có gì đó không ổn

| Hiện tượng | Vì sao, làm gì |
|---|---|
| Mới bật hoặc vừa tua phải chờ vài giây | AI đang dịch. Quá 8 giây thì video phát tiếng gốc trước, có bản dịch thì đọc tiếp |
| Giọng Việt trễ so với hình | Chọn mức **Tốc độ đọc** nhanh hơn trong bảng của nút **VI** |
| Video lâu lâu dừng lại một chút | Bạn đang chọn mức đọc chậm nên video chờ giọng đọc xong. Chọn mức nhanh hơn, hoặc **Tự động** |
| Không có giọng Việt | Dùng Edge, hoặc đặt máy chủ TTS riêng |
| Báo **Không lấy được phụ đề** | Tải lại trang rồi bật lại |
| Thuyết minh tự tắt | AI lỗi liên tục khoảng 1 phút. Lý do hiện trên màn hình, bấm **Bật lại** để thử tiếp |

**AI dịch thế nào?** Dịch cuốn chiếu, mỗi lượt khoảng 1 phút lời thoại, xin lượt kế khi phần đã dịch còn 40 giây phía trước. Dừng video thì phần này vẫn dịch tiếp cho đủ. AI hoặc giọng Edge trục trặc giữa chừng thì phần đã dịch vẫn đọc tiếp, Vocab Lock tự thử lại.

**Xem lại có tốn token không?** Lời đã nghe và bản dịch của **10 video gần nhất** được lưu trên máy, xem lại không tốn thêm. Shorts tính riêng, chỉ giữ **3 clip gần nhất**.

## Quyền riêng tư

Chỉ khi bạn bật thuyết minh hoặc phụ đề Việt, lời thoại, tên video và tên kênh mới được gửi tới AI bạn đã cấu hình (AI riêng của thuyết minh nếu có). Khi bật thuyết minh, bản dịch được gửi tới Microsoft để tạo giọng, hoặc tới máy chủ TTS của bạn. Tiếng của video chỉ được gửi đi khi phải nghe thay cho phụ đề, và chỉ tới bên bạn chọn ở **Nghe bằng**: Deepgram hoặc máy chủ của bạn.

<sub>Hình video trong trang này: “An Ocean in Motion: NASA's Mesmerizing View of Earth's Underwater Highways”, NASA Goddard.</sub>
