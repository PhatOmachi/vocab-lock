<p align="center">
  <img src="icons/icon128.png" width="96" alt="Biểu tượng Vocab Lock">
</p>

<h1 align="center">Vocab Lock</h1>

<p align="center">
  Học từ vựng tiếng Anh trong lúc lướt web: gặp từ lạ thì lưu, lâu lâu trình duyệt <b>khóa lại hỏi bài</b>, trả lời đúng mới dùng tiếp được.
</p>

<p align="center">
  <a href="#cài-đặt">Cài đặt</a> ·
  <a href="#5-phút-đầu-tiên">Bắt đầu</a> ·
  <a href="#tính-năng">Tính năng</a> ·
  <a href="#hướng-dẫn-chi-tiết">Hướng dẫn chi tiết</a> ·
  <a href="README.en.md">English</a>
</p>

![Màn hình khóa hỏi nghĩa của từ "resilient", che lên bài báo đang đọc](docs/images/khoa-hoi-nghia.webp)

Extension chạy trên **Microsoft Edge** và **Chrome**, dùng được ngay, miễn phí, không cần tài khoản. Có thêm key AI của bạn (Gemini, ChatGPT, Claude, Ollama…) thì dịch được cả câu, cả trang, chữ trong ảnh và thuyết minh video YouTube bằng tiếng Việt.

## Tính năng nào cần gì

| Bạn muốn | Miễn phí, dùng ngay | Cần key AI | Cần thêm |
|---|:---:|:---:|---|
| Lưu từ, khóa hỏi bài, nghe phát âm | ✓ | | |
| Dịch nhanh một từ hay một câu (**Alt + W**) | ✓ | | |
| Nhập hàng loạt từ Excel / CSV, sao lưu, chuyển máy | ✓ | | |
| Tự điền nghĩa, ví dụ khi lưu từ; chấm câu trả lời đúng ý | | ✓ | |
| Dịch kỹ có giải thích (**Alt + Q**), dịch cả bài báo | | ✓ | |
| Dịch chữ trong ảnh, trên màn hình (**Alt + A**) | | ✓ | Model đọc được ảnh |
| Phụ đề tiếng Việt cho YouTube | | ✓ | |
| Giọng Việt thuyết minh YouTube | | ✓ | Microsoft Edge, hoặc máy chủ TTS riêng |
| Luyện phát âm, trả lời bằng giọng nói | | | Key Deepgram và micro |
| Thuyết minh video YouTube không có phụ đề, hoặc phụ đề sai nhiều | | ✓ | Key Deepgram, hoặc máy chủ nghe của bạn |

Cách lấy key và nhập key: [Cấu hình AI](docs/cau-hinh-ai.md).

## Cài đặt

Vocab Lock chưa có trên cửa hàng tiện ích nên cài bằng thư mục mã nguồn, mất khoảng 2 phút.

1. Tải về: bấm **Code → Download ZIP** ở đầu trang này rồi giải nén vào một thư mục cố định, ví dụ `D:\Tools\vocab-lock`. Dùng git thì chạy:

   ```bash
   git clone https://github.com/PhatOmachi/vocab-lock.git
   ```

2. Mở `edge://extensions` (Chrome: `chrome://extensions`), bật **Chế độ nhà phát triển**.
3. Bấm **Tải phần mở rộng đã giải nén** (Load unpacked) rồi chọn thư mục có file `manifest.json`.
4. Bấm biểu tượng mảnh ghép trên thanh công cụ, ghim **Vocab Lock** ra ngoài.

![Trang tiện ích của Edge sau khi cài: Chế độ nhà phát triển ở góc dưới trái, nút Tải phần mở rộng đã giải nén ở phía trên](docs/images/edge-extensions.webp)

> [!IMPORTANT]
> Đừng xóa hay đổi chỗ thư mục sau khi cài. Extension chạy thẳng từ thư mục đó, và danh sách từ của bạn gắn với đường dẫn này.

Tab nào mở sẵn từ trước mà chưa thấy hoạt động thì tải lại tab đó. Cách cập nhật và gỡ lỗi khi cài: [Cài đặt và cập nhật](docs/cai-dat.md).

## 5 phút đầu tiên

1. **Lưu vài từ.** Mở một trang tiếng Anh, bôi đen một từ rồi nhấn **Alt + Shift + S**. Gõ nghĩa, bấm **Lưu**.
2. **Hỏi thử.** Bấm biểu tượng Vocab Lock trên thanh công cụ, chọn **Hỏi thử ngay**. Màn hình khóa hiện ra, gõ nghĩa để mở.
3. **Cứ lướt web như thường.** Mỗi 10 đến 30 phút Vocab Lock tự hỏi một từ. Muốn thưa hơn thì vào **Quản lý → Cài đặt chung**.
4. **Gặp từ lạ** mà chỉ cần biết nghĩa: bôi đen rồi nhấn **Alt + W**.
5. **Muốn dùng AI:** vào **Quản lý → AI & giọng nói**, dán key, bấm **Lưu & kiểm tra**.

## Tính năng

### Lưu từ và khóa hỏi bài

Lưu từ bằng phím tắt, chuột phải hoặc popup. Câu chứa từ đó được lưu kèm để sau này hỏi lại đúng ngữ cảnh. Có 5 kiểu câu hỏi, từ hay sai được hỏi sớm hơn, video đang phát tự dừng rồi tự chạy tiếp khi bạn trả lời xong.

![Danh sách từ vựng với phiên âm, cách đọc, ví dụ và số lần đúng sai](docs/images/quan-ly-tu.webp)

Xem thêm: [Lưu từ và ôn từ](docs/hoc-tu.md)

### Dịch ngay trên trang

**Alt + W** cho nghĩa ngắn gọn trong chớp mắt. **Alt + Q** cho bản dịch đầy đủ theo đúng câu bạn đang đọc, kèm cách dùng, từ gần nghĩa, ví dụ.

![Bong bóng dịch của Alt + Q cho từ "resilient"](docs/images/dich-tu.webp)

### Dịch chữ trong ảnh

Nhấn **Alt + A** rồi kéo khung quanh vùng cần dịch. Bản tiếng Việt nằm đúng vị trí chữ gốc.

![Hình minh họa trong bài báo sau khi dịch, chữ tiếng Việt thay đúng chỗ chữ tiếng Anh](docs/images/dich-vung.webp)

### Dịch cả bài báo

Chỉ dịch phần nội dung chính, bỏ qua menu và quảng cáo. Xem toàn tiếng Việt hoặc song ngữ, bấm vào một câu để xem câu gốc, cấu trúc và ngữ pháp.

![Bài báo ở chế độ song ngữ, bản dịch nằm dưới từng đoạn](docs/images/dich-trang-song-ngu.webp)

Xem thêm: [Dịch từ, câu, ảnh và trang web](docs/dich.md)

### Thuyết minh và phụ đề tiếng Việt cho YouTube

Bấm nút **VI** cạnh nút CC: giọng Việt đọc đè lên tiếng gốc, phụ đề song ngữ có gạch chân từ đang nói. Rê chuột vào một từ thì video dừng và hiện nghĩa. Shorts cũng dùng được, nút **VI** nằm ở cột bên phải.

![Video YouTube với phụ đề tiếng Anh và tiếng Việt](docs/images/youtube-song-ngu.webp)

Xem thêm: [Thuyết minh và phụ đề YouTube](docs/youtube.md)

## Phím tắt

| Phím | Việc |
|---|---|
| **Alt + Shift + S** | Lưu từ đang bôi đen |
| **Alt + W** | Dịch nghĩa nhanh. Trên YouTube: dịch cả dòng phụ đề đang hiện |
| **Alt + Q** | Dịch đầy đủ bằng AI |
| **Alt + A** | Dịch một vùng trên màn hình bằng AI |
| **Giữ Alt + nhấp đúp** vào từ | Dịch đầy đủ bằng AI |
| Bạn tự gán | Dịch nội dung chính của trang |

Xem và đổi phím ở **Quản lý → Phím tắt**. Phím nào ghi **Chưa đặt** là đang trùng với extension khác hoặc chưa gán.

## Hướng dẫn chi tiết

| Trang | Nội dung |
|---|---|
| [Cài đặt và cập nhật](docs/cai-dat.md) | Cài trên Edge, Chrome; cập nhật không mất dữ liệu; lỗi hay gặp khi cài |
| [Lưu từ và ôn từ](docs/hoc-tu.md) | Các cách lưu, 5 kiểu câu hỏi, gợi ý, chấm bài, phát âm |
| [Cấu hình AI](docs/cau-hinh-ai.md) | Chọn nhà cung cấp, Ollama, Microsoft Translator, Deepgram |
| [Dịch từ, câu, ảnh và trang web](docs/dich.md) | Alt + W, Alt + Q, Alt + A, dịch trang, soi câu, phong cách và mẫu dịch |
| [Thuyết minh và phụ đề YouTube](docs/youtube.md) | Nút VI, tra từ trên phụ đề, giọng đọc, máy chủ TTS riêng |
| [Máy chủ nghe tiếng Anh của bạn](docs/may-chu-nghe.md) | Chạy Parakeet trên VPS thay cho Deepgram |
| [Nhập, xuất và chuyển máy](docs/du-lieu.md) | Dán từ Excel, file CSV, sao lưu JSON |
| [Dành cho người sửa code](docs/phat-trien.md) | Cấu trúc code, cách đóng gói và chạy test, mang sang nền tảng khác |

## Quyền riêng tư

Vocab Lock không có máy chủ riêng và không thu thập gì. Danh sách từ và API key nằm trên máy bạn. Dữ liệu chỉ được gửi đi khi bạn dùng tính năng cần tới nó:

| Khi bạn | Gửi gì | Tới đâu |
|---|---|---|
| Lưu từ, bấm loa | Từ tiếng Anh | dictionaryapi.dev |
| Nhấn Alt + W | Chữ đang bôi đen | Microsoft Translator (nếu có key) hoặc Google Dịch; AI của bạn nếu đã bật |
| Dùng tính năng AI | Chữ cần dịch và câu xung quanh, ảnh vùng bạn khoanh, nội dung chính của trang | Nhà cung cấp AI bạn đã cấu hình |
| Bật thuyết minh, phụ đề Việt | Lời thoại, tên video, tên kênh | AI của bạn; bản dịch gửi tới Microsoft hoặc máy chủ TTS của bạn để tạo giọng |
| Luyện nói, nghe video YouTube | Tiếng từ micro; tiếng của video khi phải nghe thay phụ đề | Deepgram; tiếng của video thì tới máy chủ của bạn nếu đã chọn |

API key không nằm trong file sao lưu.

## Lỗi thường gặp

<details>
<summary><b>Mất hết từ sau khi cập nhật</b></summary>

Dữ liệu gắn với đường dẫn thư mục. Nếu bạn giải nén ra chỗ khác, trình duyệt coi đó là extension mới. Cài lại từ đúng thư mục cũ thì từ thường hiện lại, miễn là chưa bấm **Xóa**. Nên [xuất file sao lưu](docs/du-lieu.md#sao-lưu-và-chuyển-máy) định kỳ.
</details>

<details>
<summary><b>Phím tắt không ăn</b></summary>

Vào **Quản lý → Phím tắt**. Phím ghi **Chưa đặt** thì bấm **Đổi phím tắt** để gán lại. Phím tắt không chạy ở trang nội bộ của trình duyệt (`edge://…`, tab mới, cửa hàng tiện ích, trình xem PDF).
</details>

<details>
<summary><b>Tới giờ mà không thấy khóa</b></summary>

Màn hình khóa không hiện được ở trang nội bộ của trình duyệt. Mở một trang web bất kỳ là thấy. Kiểm tra thêm công tắc **Tự hỏi** trong popup đã bật và có ít nhất một từ đang học.
</details>

<details>
<summary><b>Ollama báo lỗi kết nối</b></summary>

Đặt biến môi trường `OLLAMA_ORIGINS=chrome-extension://*` rồi khởi động lại Ollama. Chi tiết: [Chạy AI trên máy](docs/cau-hinh-ai.md#chạy-ai-trên-máy-ollama-lm-studio).
</details>

<details>
<summary><b>YouTube không có giọng Việt</b></summary>

Giọng Việt có sẵn trong Microsoft Edge, Chrome không có. Trên Chrome bạn vẫn xem được phụ đề Việt, hoặc dùng [máy chủ TTS riêng](docs/youtube.md#dùng-máy-chủ-tts-của-bạn).
</details>

<sub>Ảnh trong tài liệu chụp từ bản 2.19 với danh sách từ và kết quả AI mẫu. Hình video: “An Ocean in Motion”, NASA Goddard.</sub>
