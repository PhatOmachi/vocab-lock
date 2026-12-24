# Vocab Lock 🔒

Extension cho Microsoft Edge (chạy được cả Chrome) giúp học từ vựng tiếng Anh trong lúc lướt web:
lưu từ kèm nghĩa tiếng Việt, rồi thỉnh thoảng **khóa trình duyệt** hỏi lại — trả lời đúng mới dùng tiếp được.

Mặc định chạy **miễn phí, không cần tài khoản**. Cấu hình thêm mô hình AI (Gemini, ChatGPT, Claude, Ollama… hoặc URL bất kỳ) / Deepgram thì bật thêm tính năng AI và giọng nói.

## Cài đặt / cập nhật trên Edge

1. Tải mã nguồn về một thư mục cố định (vd `D:\Tools\vocab-lock`). **Đừng xóa thư mục này.**
   - Dùng git: `git clone https://github.com/PhatOmachi/vocab-lock.git` — cập nhật bằng `git pull`.
   - Hoặc trên GitHub bấm **Code → Download ZIP** rồi giải nén. Cập nhật: giải nén **đè** lên thư mục cũ.

   Cập nhật bằng cách nào thì dữ liệu cũng giữ nguyên, miễn là **cùng đường dẫn thư mục** và không bấm Remove extension.
2. Mở `edge://extensions`, bật **Chế độ dành cho nhà phát triển** (Developer mode).
3. Lần đầu: bấm **Tải tiện ích đã giải nén** (Load unpacked) → chọn thư mục.
   Cập nhật: bấm nút ↻ **Reload** ở thẻ Vocab Lock.
4. Ghim icon Vocab Lock lên thanh công cụ.

## Lưu từ

- Bôi đen từ trên trang → chuột phải → **Lưu "…" vào Vocab Lock**, hoặc nhấn **Alt + Shift + S**, hoặc bấm icon extension.
- Nhiều nghĩa cách nhau bằng dấu phẩy — trả lời **một** nghĩa bất kỳ là đúng. Phần trong ngoặc là tuỳ chọn.
- Ghi chú viết được nhiều dòng (Enter xuống dòng, Ctrl + Enter để lưu nhanh).
- Câu chứa từ đó trên trang được lưu kèm (dùng cho kiểu câu hỏi “Điền vào chỗ trống” và để AI dịch đúng ngữ cảnh).

## Khóa hỏi bài

- Ngẫu nhiên mỗi 10–30 phút (chỉnh được) — **tất cả các tab** bị khóa tới khi trả lời đúng.
- Video/nhạc đang phát (kể cả YouTube ở tab khác) tạm dừng, trả lời xong **tự phát tiếp**. Tắt được ở Cài đặt chung.
- Thứ tự hỏi kiểu **xáo bài theo vòng**: mỗi vòng hỏi đủ mọi từ đang học, mỗi từ 1 lần, không hỏi 1 từ 2 lần liền. Từ hay sai thường được hỏi sớm hơn trong vòng.
- Sai 1 lần → gợi ý chữ cái đầu của **tất cả** các nghĩa đã lưu. Sai 3 lần → hiện đủ các nghĩa, bạn gõ lại 1 trong số đó để mở khóa. Quên hẳn thì gõ `.` rồi Enter để hiện đáp án ngay (tính như sai 3 lần).
- Trả lời đúng → **Tiếp tục** hoặc **Đã thuộc, không hỏi lại**.

### 5 kiểu câu hỏi (bật/tắt + bấm “Thử” ở Cài đặt chung)

| Kiểu | Cần gì |
|---|---|
| Nghĩa của từ (EN → VI) | Miễn phí |
| Đoán từ (VI → EN) | Miễn phí |
| Trắc nghiệm 4 đáp án (phím tắt A B C D) | Miễn phí, cần ≥ 4 từ |
| Điền vào chỗ trống | Miễn phí (dùng câu ví dụ/câu gốc). Có mô hình AI thì tạo câu mới mỗi lần |
| Luyện phát âm (đọc to từ) | Deepgram + quyền micro |

## Phát âm 🔊

Nút loa ở mọi nơi có từ: nhấn để nghe, **nhấn lần nữa trong 3 giây để nghe chậm**. Có phiên âm IPA.
Nguồn: từ điển miễn phí dictionaryapi.dev, từ nào không có thì dùng giọng đọc có sẵn của Edge. Chọn giọng Mỹ/Anh trong Cài đặt.

## AI & giọng nói (tuỳ chọn)

Vào **Quản lý → AI & giọng nói**.

**Mô hình AI** — dùng nhà cung cấp nào cũng được:
1. Chọn **Nhà cung cấp** để điền sẵn: Google Gemini, OpenAI, Anthropic Claude, OpenRouter, Groq, DeepSeek,
   OpenCode Go, Ollama / LM Studio (chạy trên máy), hoặc **Tuỳ chỉnh** để tự nhập URL.
2. **Base URL** sửa tự do — dùng được proxy riêng, máy chủ nội bộ, localhost…
3. **Định dạng API**: `OpenAI-compatible` (đa số nhà cung cấp, vLLM, Ollama, LM Studio…), `Google Gemini`, hoặc `Anthropic`.
4. Dán **API key** (máy chủ chạy trên máy thì để trống được), gõ tên **Model** hoặc bấm **Tải danh sách** để chọn.
5. Bấm **Lưu & kiểm tra** — extension gọi thử model, chỉ lưu khi chạy được.

Có mô hình AI thì bật thêm:
- **Tự điền khi lưu từ:** nghĩa đúng ngữ cảnh câu bạn đang đọc, loại từ, câu ví dụ, cách đọc kiểu Việt (vd `diu-BÍCH-quơ-tợt`).
- **Chấm mềm:** trả lời khác chữ nhưng đúng ý vẫn được tính đúng; có nút thêm cách hiểu đó vào nghĩa.
- **Điền vào chỗ trống:** tạo câu mới mỗi lần hỏi.

Mẹo: nên chọn model nhỏ, nhanh (bản flash / mini / haiku…) vì việc này đơn giản. Model “suy nghĩ” (reasoning) vẫn chạy được nhưng chậm hơn — bật **Tắt suy nghĩ để trả lời nhanh hơn** để yêu cầu model bỏ qua bước suy nghĩ (nhà cung cấp không hỗ trợ thì tự bỏ qua).
Tốc độ: bản dịch hiện **dần theo từng chữ** khi model đang viết (dịch bôi đen hiện câu dịch trước, phần chi tiết điền sau; dịch trang hiện từng câu ngay khi xong, lô đầu nhỏ để đoạn đầu trang hiện sớm). Nhà cung cấp không hỗ trợ stream thì tự quay về cách cũ. Muốn xem mỗi lần gọi AI mất bao lâu: mở DevTools của service worker (chrome://extensions → Vocab Lock → *service worker*), xem các dòng `[VL ai]` (`ms` = tổng thời gian, `ttftMs` = thời gian tới chữ đầu tiên).
Ollama: cần đặt biến môi trường `OLLAMA_ORIGINS=chrome-extension://*` rồi khởi động lại Ollama thì extension mới gọi được.

**Deepgram** — tạo key tại https://console.deepgram.com
- Bấm **Cấp quyền micro** (một lần).
- **Luyện phát âm:** đọc to từ, Deepgram nghe ra đúng từ thì mở khóa (kiểm tra “nghe có ra từ không”, không chấm chi tiết từng âm).
- **Trả lời bằng giọng nói:** nút micro trong ô trả lời — nói nghĩa tiếng Việt hoặc từ tiếng Anh thay vì gõ.

Key chỉ lưu trên máy này, chỉ gửi thẳng tới địa chỉ bạn cấu hình, **không nằm trong file xuất đồng bộ**.
Lỗi AI (hết lượt, mất mạng…) thì extension tự quay về cách chấm miễn phí.

## Dịch nhanh & học cùng AI

Cần cấu hình **Mô hình AI** ở trên. Bôi đen một từ, cụm từ hoặc cả câu trên trang rồi:

- Bấm nút **Dịch** nhỏ hiện cạnh chữ vừa bôi đen (bật/tắt ở Quản lý → AI & giọng nói), hoặc
- Chuột phải → **Dịch "…" bằng AI (Vocab Lock)**, hoặc
- Nhấn **Alt + Q** (dịch đầy đủ; câu nào thấy chưa ổn thì bấm **Dịch kỹ hơn** để AI suy nghĩ rồi dịch lại), hoặc
- Nhấn **Alt + W** — chỉ dịch nghĩa, rất nhanh, không tốn token AI: dùng **Microsoft Translator** nếu đã nhập key (từ/cụm ngắn hiện 2–3 nghĩa xếp theo độ phổ biến), chưa có key hoặc Microsoft lỗi thì dùng **Google Dịch miễn phí**, cả hai lỗi mới dùng AI. Kèm nút loa nghe phát âm (từ/cụm ngắn có phiên âm và cách đọc kiểu Việt tự đổi từ phiên âm, vd `/ˈaɪsəleɪtɪd/` → `AI-xơ-lây-tịt` — gần đúng, không tốn token). Muốn đúng nghĩa theo câu đang đọc thì bật **Dịch nhanh (Alt + W) bằng AI** ở **Quản lý → AI & giọng nói** (có tốn token, chi tiết ở dưới). Bấm **Chi tiết** để AI dịch kỹ; bấm **Lưu** thì hộp lưu tự gọi AI điền nghĩa chính xác, cách đọc, ví dụ. Nhập key ở **Quản lý → AI & giọng nói → Microsoft Translator** (tạo resource Translator gói F0 miễn phí 2 triệu ký tự/tháng trên portal.azure.com). Hoặc
- **Giữ Alt và nhấp đúp** vào một từ (mặc định) — hoặc **nhấn Ctrl 2 lần** khi đang bôi đen chữ.

Nếu từ/cụm từ **đã có trong danh sách**, bong bóng hiện ngay nghĩa đã lưu (không gọi AI, không tốn lượt); muốn AI dịch lại thì bấm **Dịch bằng AI**.

Chọn cách gọi dịch nhanh (Alt + nhấp đúp, Ctrl 2 lần, hoặc tắt) ở **Quản lý → AI & giọng nói → Dịch & học cùng AI → Cách gọi dịch nhanh**.

Kết quả hiện trong một bong bóng nhỏ: nghĩa đúng ngữ cảnh (từ/cụm từ) hoặc bản dịch (câu), phần chi tiết theo **mẫu dịch**, câu ví dụ, cùng vài từ đáng học trong câu. Trong bong bóng có:

- **Lưu vào danh sách** — mở hộp lưu từ với nghĩa, ngữ cảnh và thông tin AI đã điền sẵn (bạn kiểm tra rồi lưu).
- **Giải thích thêm** — nghĩa/sắc thái, cụm từ hay đi kèm, từ đồng nghĩa, lỗi thường gặp và ví dụ. Nút này cũng có ở màn hình trả lời đúng.
- **Sao chép** — copy kết quả.

**Chỉ dịch nghĩa (Alt + W):** chỉ dịch nghĩa của chữ đang bôi đen — nhanh hơn hẳn vì bỏ qua phong cách, mẫu dịch, phiên âm và câu ví dụ. Từ/cụm từ ra 1–3 nghĩa ngắn; câu thì ra bản dịch tự nhiên. Bong bóng gọn có **Lưu**, **Sao chép** và **Chi tiết** — bấm **Chi tiết** để mở bản dịch đầy đủ (nghĩa, phát âm, ví dụ…).

Muốn AI dịch luôn ở đây thì bật **AI & giọng nói → Dịch & học cùng AI → Dịch nhanh (Alt + W) bằng AI**. AI đọc cả câu xung quanh nên chọn nghĩa đúng ngữ cảnh hơn. AI chưa xong sau 1 giây thì bong bóng hiện tạm bản Microsoft / Google rồi tự thay bằng bản của AI; AI lỗi thì ghi rõ lý do. Model không tắt được suy nghĩ (ví dụ dòng Gemini 4) sẽ trả lời chậm hơn. Hộp tra từ trên phụ đề YouTube cũng dùng công tắc này.

### Dịch vùng màn hình bằng AI (Alt + A)

Dịch chữ nằm trong **ảnh hoặc bất kỳ vùng nào trên trang** — không cần bôi đen được, kiểu Google Lens:

1. Nhấn **Alt + A**, hoặc chuột phải → **Dịch vùng trên màn hình bằng AI**.
2. Màn hình mờ đi, **kéo chuột** vẽ khung quanh vùng cần dịch (Esc hoặc chuột phải để huỷ).
3. AI đọc (OCR) rồi dịch EN → VI, và đặt **ảnh đã dịch chồng khít lên vùng gốc, giữ nguyên bố cục** — chữ tiếng Việt nằm đúng vị trí chữ tiếng Anh.

Thanh công cụ nhỏ dưới vùng cho chuyển **Bản dịch / Gốc / Danh sách**, cùng **Sao chép ảnh**, **Tải ảnh**, **Sao chép chữ** (toàn bộ bản dịch). Chế độ **Danh sách** liệt kê từng cặp Anh → Việt và gợi ý “Từ nên học” kèm nút **+ Lưu** để thêm nhanh vào Vocab Lock.

**Cần model có thị giác (vision)**, ví dụ Gemini Flash, GPT-4o-mini, Claude. Chọn model không đọc được ảnh thì extension báo và mời mở cài đặt AI.

Không chụp được ở trang nội bộ của trình duyệt (`chrome://…`, `edge://…`), trang Cửa hàng tiện ích, trình xem PDF gốc của trình duyệt và video có bảo vệ DRM.

**Quyền riêng tư:** ảnh vùng bạn chọn chỉ được gửi tới nhà cung cấp AI bạn đã cấu hình (cùng chỗ với các tính năng AI khác), không gửi đi đâu khác.

### Dịch nội dung chính của trang

Dịch riêng phần nội dung chính (bài báo, post + comment), bỏ qua menu, sidebar, footer, quảng cáo. Cách bật:

- Chuột phải trên trang → **Dịch nội dung chính trang này (AI)**, hoặc
- Gán phím riêng cho lệnh **Dịch nội dung chính của trang (AI)** tại `chrome://extensions/shortcuts` (extension không đặt phím sẵn) rồi nhấn phím đó.

Bản dịch hiện dần theo phần đang cuộn tới. Thanh công cụ góc dưới phải cho:

- **A · Việt** — thay chữ tiếng Anh bằng tiếng Việt (mặc định). **Giữ Shift** khi rê chuột lên một khối để xem lại câu gốc; nhả Shift trở lại tiếng Việt.
- **B · Song ngữ** — giữ nguyên tiếng Anh và chèn bản dịch ngay bên dưới.
- **Dừng / Tiếp** — tạm dừng hoặc tiếp tục dịch. **Gỡ** — xoá bản dịch, trả trang về nguyên trạng (bấm lại lệnh bật cũng gỡ).
- **Chọn vùng khác** — chọn tay vùng nội dung cần dịch khi extension đoán chưa đúng.

- **Nhớ cho trang này** — sau khi chọn vùng bằng tay, lưu lại để lần sau trên cùng trang web tự dịch đúng vùng đó.

**Soi câu:** bấm vào một câu tiếng Việt đã dịch để mở khung soi câu: câu gốc + nút 🔊 đọc câu (bấm lần hai để đọc chậm), các cặp từ đáng học (rê chuột để tô sáng, bấm **+** để lưu vào danh sách từ), cấu trúc câu và điểm ngữ pháp. Dùng **← / →** để chuyển câu, **Esc** hoặc bấm ra ngoài để đóng. Câu nằm trong link (tiêu đề bài, tiêu đề post) vẫn bấm mở link như thường — rê chuột lên câu rồi bấm nút **🔍** để soi.

Đọc câu dùng **Deepgram Aura** nếu bạn đã nhập key Deepgram (chọn giọng và bấm **Nghe thử** trong trang Quản lý); không có key hoặc Deepgram lỗi thì dùng giọng đọc của trình duyệt.

Bôi đen chữ tiếng Việt đã dịch rồi bấm **Alt + Q** (hoặc nút **Dịch** cạnh vùng chọn) để xem chi tiết câu **tiếng Anh gốc** trong bong bóng dịch quen thuộc.

Giới hạn: không dịch trong iframe; mỗi lần bật dịch tối đa **300 khối** (phần vượt quá hiện trên thanh công cụ).

**Quyền riêng tư:** chỉ khi bạn bật tính năng, chữ của phần nội dung chính mới được gửi tới **nhà cung cấp AI bạn đã cấu hình** (cùng nơi với các tính năng AI khác), không gửi đi đâu khác.

### Thuyết minh và phụ đề tiếng Việt cho YouTube

Xem video tiếng Anh mà nghe giọng Việt đọc đè lên, tiếng gốc nhỏ lại phía sau, hoặc chỉ đọc phụ đề Việt. Cần cấu hình **Mô hình AI**. Giọng đọc cần **Microsoft Edge**; Chrome không có sẵn giọng Việt nên phải có máy chủ TTS riêng (xem bên dưới). Chỉ xem phụ đề thì trình duyệt nào cũng được.

Mở video trên `youtube.com`, bấm nút **VI** (bong bóng thoại) cạnh nút CC trên thanh điều khiển. Bảng hiện ra giống bảng cài đặt của YouTube, có ba công tắc bật tắt độc lập và mục chỉnh tốc độ đọc:

- **Thuyết minh tiếng Việt:** AI của bạn dịch lời thoại thành văn nói, giọng Việt đọc khớp theo hình. Tắt thì âm lượng và tốc độ trở về như cũ.
- **Phụ đề tiếng Anh** (mặc định bật): từ đang được nói có gạch chân. Lúc chưa bật thuyết minh hay phụ đề Việt, công tắc này chính là nút CC của YouTube.
- **Phụ đề tiếng Việt** (mặc định tắt): nằm dưới dòng tiếng Anh, hoặc đứng một mình nếu tắt tiếng Anh. Bật được cả khi không thuyết minh: tiếng gốc giữ nguyên, video không bao giờ dừng để chờ dịch. Vẫn dùng AI của bạn nên tốn token như thuyết minh; đang thuyết minh thì dùng lại bản dịch sẵn có.
- **Tốc độ đọc tối đa** (mặc định 1,4×): thấy giọng Việt bị trễ so với hình thì tăng lên, tới 2×. Câu đang đọc đổi theo ngay và video sau vẫn nhớ. Giọng chỉ tăng tốc khi không kịp, câu nào đủ thời gian thì vẫn đọc bình thường.

Nút **VI** nhấp nháy khi đang chuẩn bị, tô trắng khi đang chạy; dòng trạng thái hiện ngay phía trên. Chuyển sang video khác thì tự tắt, để video tự phát không tốn token; lựa chọn phụ đề được nhớ cho lần bật thuyết minh sau.

**Tra từ ngay trên phụ đề:** đưa chuột vào một từ thì video dừng và hộp dịch nhanh (giống **Alt + W**) hiện nghĩa của từ đó. Rê sang từ khác thì đổi theo; rời chuột khỏi cả từ lẫn hộp dịch thì video chạy tiếp, giọng Việt đọc nốt câu đang dở. Đang xem **Chi tiết** hoặc đang **Lưu** từ thì video chờ tới khi bạn đóng hộp. Dùng được cả khi xem toàn màn hình.

**Dịch cả cụm từ:** nhấn giữ chuột ở một từ rồi kéo tới từ khác, thả ra là có nghĩa của cả cụm, dịch theo ngữ cảnh của câu. Nhấn **Alt + W** (khi không bôi đen chữ nào) thì dịch cả dòng phụ đề đang hiện. Với cụm từ, hộp dịch ở lại dù bạn rời chuột; bấm lên hình hoặc **Esc** để đóng, video tự chạy tiếp. Cần đang bật thuyết minh hoặc phụ đề Việt.

Nên biết:

- Người nói nhanh thì giọng Việt tự đọc nhanh hơn, tới mức **Tốc độ đọc tối đa**, vẫn không kịp thì video chậm lại một chút.
- AI dịch cuốn chiếu, mỗi lượt khoảng 1 phút lời thoại, và xin lượt kế khi phần đã dịch còn 40 giây phía trước. Dừng video thì phần này vẫn dịch tiếp cho đủ. Lúc mới bật hoặc vừa tua có thể phải chờ vài giây; quá 8 giây thì video phát tiếng gốc trước, có bản dịch thì đọc tiếp.
- AI hoặc giọng Edge trục trặc giữa chừng thì phần đã dịch vẫn đọc tiếp, Vocab Lock tự thử lại và ghi rõ lý do trên màn hình. AI lỗi liên tục khoảng 1 phút thì thuyết minh mới tắt, kèm nút **Bật lại**.
- Lời đã nghe và bản dịch của 10 video gần nhất được lưu trên máy, xem lại không tốn token hay tiền nghe.
- Chỉ dùng cho video nói tiếng Anh. Chưa hỗ trợ livestream, Shorts, video nhúng ở trang khác.

**Video không có phụ đề** (hay gặp ở video mới đăng): cần thêm key **Deepgram**. Bật thuyết minh hoặc phụ đề Việt, Vocab Lock hỏi trước, chọn **Nghe video** thì Deepgram mới nghe tiếng của video. Phụ đề tiếng Anh từ lời nghe được cũng hiện lên màn hình.

- Tốn khoảng 0,3 USD cho mỗi giờ video, trừ vào tài khoản Deepgram của bạn. Chỉ nghe trước chỗ đang xem 1–2 phút, dừng video thì ngưng nghe; tắt tiếng cũng vậy, trừ khi đang bật phụ đề Việt.
- Phần tiếng dùng để nghe là phần trình phát YouTube đã tải sẵn, không lưu thành file.

Cài đặt nằm ở tab **Quản lý → Thuyết minh YouTube**:

- **AI dịch lời thoại:** đặt nhà cung cấp, key và model riêng cho thuyết minh để không tranh lượt với dịch từ, dịch trang. Chưa đặt thì dùng chung AI chính. Cùng địa chỉ với AI chính thì để trống key cũng được. Nên chọn model nhỏ, trả lời nhanh.
- **Giọng đọc & âm lượng:** giọng Hoài My / Nam Minh, âm lượng tiếng gốc, tốc độ đọc tối đa, có nút **Nghe thử**. Chọn **Máy chủ TTS của bạn** để dùng giọng khác giọng Edge.
- **Phụ đề trên video:** bật tắt dòng tiếng Anh, dòng tiếng Việt, phông chữ (chọn trong các phông có trên máy), cỡ chữ, vị trí trái / giữa / phải, có khung xem trước. Mặc định theo đúng phông và cỡ phụ đề bạn đặt trong YouTube. Tắt nút CC của YouTube thì phụ đề này cũng ẩn.

**Dùng máy chủ TTS của bạn:** dành cho ai tự chạy 9router hoặc máy chủ có `/v1/audio/speech` theo kiểu OpenAI.

1. Mục **Giọng đọc**, chọn **Máy chủ TTS của bạn**.
2. Điền **Base URL** (dán nguyên endpoint cũng được) và **API key**. Cùng địa chỉ với AI đã lưu thì để trống key.
3. Chọn **Model** và **Tên giọng**, ví dụ `gemini/gemini-3.1-flash-tts-preview` và `Sadachbia`. Tên giọng đã nằm trong tên model thì để trống ô giọng.
4. Bấm **Lưu & nghe thử**. Nghe được câu thử thì giọng mới được lưu và dùng ngay.

- Mỗi câu thoại là một lượt gọi, video 10 phút khoảng 80 lượt. Vocab Lock tạo trước 90 giây, mỗi lúc 2 câu.
- Máy chủ tạo giọng chậm hơn người nói thì video dừng một lần lúc bắt đầu (và sau khi tua), tối đa khoảng 25 giây, để tạo sẵn giọng rồi đọc liền mạch. Máy chủ càng nhanh thì càng ít phải chờ.
- Hết lượt, máy chủ lỗi hoặc chờ quá 7 giây thì giọng Edge đọc thay, lát sau tự thử lại máy chủ.
- 240 câu gần nhất (khoảng 3 video 10 phút) được giữ trên máy, tua lại hay xem lại không tốn thêm lượt.

**Quyền riêng tư:** chỉ khi bạn bật thuyết minh hoặc phụ đề Việt, lời thoại và tên video, tên kênh mới được gửi tới nhà cung cấp AI bạn đã cấu hình (AI riêng của thuyết minh nếu có). Khi bật thuyết minh, bản dịch được gửi tới Microsoft để tạo giọng đọc, hoặc tới máy chủ TTS của bạn nếu đã đặt. Với video không có phụ đề, tiếng của video chỉ được gửi tới Deepgram sau khi bạn chọn **Nghe video**.

### Phím tắt

- **Alt + Q** — dịch đầy đủ chữ đang bôi đen bằng AI.
- **Alt + W** — chỉ dịch nghĩa, nhanh nhất. Trên YouTube, đang bật thuyết minh hoặc phụ đề Việt mà không bôi đen gì thì dịch cả dòng phụ đề.
- **Alt + A** — dịch một vùng trên màn hình bằng AI (OCR).
- **Alt + Shift + S** — lưu từ đang bôi đen vào Vocab Lock.

Toàn bộ phím tắt hiện tại, chuột & cử chỉ có trong tab **Quản lý → Phím tắt**. Bấm **Đổi phím tắt** (ở tab đó hoặc trong **AI & giọng nói → Dịch & học cùng AI → Phím tắt bàn phím**) để mở trang `chrome://extensions/shortcuts` hoặc `edge://extensions/shortcuts`. Nếu phím hiện “Chưa đặt”, nghĩa là phím bị trùng với phím khác hoặc chưa được gán — đổi lại ở trang đó. Phím tắt có hiệu lực trên mọi trang web.

### Phong cách dịch

Chọn trong **Quản lý → AI & giọng nói → Dịch & học cùng AI**. Các kiểu có sẵn: Tự nhiên, dễ hiểu (mặc định), Ngắn gọn, Chi tiết kiểu từ điển, Đời thường thân mật, Chuyên ngành IT / kỹ thuật, Học thuật trang trọng, hoặc Tuỳ chỉnh. Ô **Hướng dẫn thêm** cho phép dặn riêng (vd “Tôi làm kế toán, ưu tiên nghĩa trong tài chính”). Bật **Áp dụng phong cách khi tự điền lưu từ** để “Tự điền khi lưu từ” cũng dịch theo phong cách này.

### Mẫu dịch

Phần chi tiết trong bong bóng đi theo **mẫu dịch** — mỗi dòng một nhãn, AI điền vào phần `<…>`. Để trống thì dùng mẫu mặc định:

```
Nghĩa trong ngữ cảnh: <nghĩa đúng với câu đang đọc>
Giải thích: <1–2 câu giải thích dễ hiểu>
Cách dùng: <cụm từ hay đi kèm hoặc lưu ý khi dùng>
Từ gần nghĩa: <2–3 từ tiếng Anh, kèm nghĩa ngắn>
```

Bấm **Dùng mẫu mặc định để sửa** để chép mẫu này vào ô rồi chỉnh, hoặc **Khôi phục mặc định** để xóa về mẫu mặc định. Nút **Thử dịch** cho xem trước kết quả với phong cách / hướng dẫn / mẫu dịch đang nhập (chưa cần lưu).

## Nhập từ hàng loạt (Quản lý → Nhập & đồng bộ)

**Thêm nhiều từ** — mỗi dòng một từ, cột nào không có thì để trống:

- Dạng ngắn: `cutover - quá trình cắt chuyển` (dùng `-`, `=` hoặc `:`).
- Dạng đầy đủ, cột cách nhau bằng `|` (hoặc Tab — dán thẳng từ Excel / Google Sheets):

  `Từ | Nghĩa | Loại từ | Phiên âm | Cách đọc | Câu ví dụ | Dịch câu ví dụ | Ghi chú`

  ```
  cutover | quá trình cắt chuyển | n | /ˈkʌtˌoʊvər/ | CẮT-âu-vơ | The final cutover is at midnight. | Chuyển đổi cuối lúc nửa đêm. | thuật ngữ IT
  impacts | ảnh hưởng, tác động | v
  ```
- Dòng đầu có thể là tiêu đề cột (vd `Từ | Nghĩa | Câu ví dụ`) — khi đó các cột xếp thứ tự nào cũng được, tiêu đề tiếng Việt hay tiếng Anh đều nhận.
- Ghi chú muốn xuống dòng thì gõ `\n`.
- Có cấu hình mô hình AI: tick **Dùng AI điền các cột còn trống** — AI chỉ điền ô bạn bỏ trống, dòng chỉ có từ tiếng Anh cũng được.

**File CSV:** bấm **Tải file mẫu (.csv)**, điền bằng Excel / Google Sheets rồi nhập ở **Nhập từ file**. **Xuất file CSV** để sửa hàng loạt bằng Excel rồi nhập lại.

**Bổ sung bằng AI:** điền loại từ, cách đọc, câu ví dụ cho các từ đã lưu còn thiếu (không sửa phần bạn đã nhập).

**Sửa từng từ:** bấm ✎ trong bảng Từ vựng để sửa đủ các trường; ô **Phiên âm** để trống thì dùng phiên âm từ điển, nhập vào thì ưu tiên phiên âm của bạn.

## Đồng bộ thủ công giữa các máy

**Quản lý → Nhập & đồng bộ** → **Xuất file JSON**, chép sang máy kia → **Nhập từ file**:
**Gộp** (từ trùng giữ bản sửa mới hơn) hoặc **Thay thế toàn bộ**.

## Lưu ý

- Dữ liệu nằm trong bộ nhớ local của extension. **Gỡ extension là mất dữ liệu** → nhớ xuất file định kỳ.
- Khóa không hiện ở trang hệ thống (`edge://…`, tab mới, cửa hàng tiện ích, trình xem PDF) — mở trang web bất kỳ là thấy.
- Đây là “khóa mềm”: tắt extension là thoát được. Đừng ăn gian nha 😅

## Cấu trúc

| File | Vai trò |
|---|---|
| `manifest.json` | Khai báo extension (Manifest V3) |
| `background.js` | Lịch hỏi, chọn kiểu câu hỏi, lưu từ, thống kê, phát âm, gọi mô hình AI (3 định dạng API) / Deepgram |
| `content.js` | Màn hình khóa + hộp lưu từ trên trang (giao diện kiểu Atlassian, shadow DOM) |
| `dub.js` | Thuyết minh YouTube: nút trên trình phát, lịch đọc, âm lượng, gọi dịch trước |
| `dub-core.js` | Thuyết minh YouTube: hàm thuần (đọc phụ đề, chia đoạn, chia dòng, cắt bản dịch theo dòng, tính tốc độ đọc) |
| `dub-menu.js` | Thuyết minh YouTube: bảng công tắc mở từ nút VI. Thêm chức năng mới = thêm một dòng vào `rows` trong `dub.js` |
| `dub-caption.js` | Thuyết minh YouTube: vẽ phụ đề Anh, Việt, gạch chân từ đang nói, nhận chuột vào từng từ |
| `dub-tts.js` | Thuyết minh YouTube: tạo trước giọng đọc từ máy chủ TTS của bạn, nghỉ và thử lại khi lỗi |
| `dub-listen.js` | Thuyết minh video không có phụ đề: nghe trước từng khúc tiếng bằng Deepgram |
| `dub-audio.js` | Hàm thuần xử lý tiếng: tách khúc WebM/MP4, tìm chỗ lặng để cắt, đóng gói WAV |
| `yt-hook.js` | Chạy trong trang YouTube: lấy phụ đề và phần tiếng mà trình phát tự tải, bật/trả CC |
| `offscreen.*` | Trang ẩn: phát audio + thu âm micro (tránh bị CSP/quyền của Facebook chặn) |
| `common.js` | Hàm dùng chung: chấm đáp án, chuẩn hoá, bộ icon… |
| `popup.*` | Popup khi bấm icon |
| `options.*` | Trang quản lý: Từ vựng · Cài đặt chung · AI & giọng nói · Thuyết minh YouTube · Phím tắt · Nhập & đồng bộ |
| `ui-select.js` | Dropdown & ô chọn model kiểu Atlassian (thay select/datalist mặc định của trình duyệt) |
| `ui.css` | Token màu & component theo Atlassian Design System (sáng/tối) |
