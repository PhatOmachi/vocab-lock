# Cấu hình AI

[← Về README](../README.md)

Không bắt buộc. Chưa cấu hình thì lưu từ, hỏi bài và **Alt + W** vẫn chạy miễn phí. Mọi mục dưới đây nằm ở **Quản lý → AI & giọng nói**.

| Bạn cần | Cấu hình |
|---|---|
| Dịch kỹ, dịch trang, dịch ảnh, YouTube, tự điền khi lưu từ | [Mô hình AI](#mô-hình-ai) |
| Alt + W cho nhiều nghĩa hơn, không tốn token | [Microsoft Translator](#microsoft-translator) |
| Luyện phát âm, trả lời bằng giọng nói, nghe tiếng video YouTube | [Deepgram](#deepgram). Riêng video YouTube thì dùng được [máy chủ của bạn](may-chu-nghe.md) |

> [!NOTE]
> Key chỉ lưu trên máy này, chỉ gửi thẳng tới địa chỉ bạn cấu hình, và không nằm trong file xuất. Sang máy khác thì nhập lại.

## Mô hình AI

![Khung cấu hình mô hình AI đã kết nối Google Gemini](images/cau-hinh-ai.webp)

1. Chọn **Nhà cung cấp**. Base URL và định dạng API được điền sẵn.
2. Bấm liên kết **Lấy key tại…** ngay dưới ô key, tạo key rồi dán vào ô **API key**.
3. Bấm **Tải danh sách** để chọn **Model**, hoặc gõ tên model.
4. Bấm **Lưu & kiểm tra**. Vocab Lock gọi thử model, chạy được mới lưu.

| Nhà cung cấp | Lấy key ở đâu |
|---|---|
| Google Gemini | <https://aistudio.google.com/apikey> |
| OpenAI | <https://platform.openai.com/api-keys> |
| Anthropic Claude | <https://console.anthropic.com/settings/keys> |
| OpenRouter | <https://openrouter.ai/keys> |
| Groq | <https://console.groq.com/keys> |
| DeepSeek | <https://platform.deepseek.com/api_keys> |
| OpenCode Go | <https://opencode.ai/console> |
| Ollama, LM Studio | Chạy trên máy, không cần key |
| Tuỳ chỉnh | Tự nhập Base URL |

**Chọn model nào?** Nên chọn model nhỏ, nhanh (bản flash, mini, haiku…) vì việc dịch này đơn giản. Muốn dùng [dịch vùng màn hình](dich.md#dịch-chữ-trong-ảnh-alt--a) thì model phải đọc được ảnh.

**Proxy riêng, máy chủ nội bộ:** sửa **Base URL** tự do, rồi chọn **Định dạng API**: OpenAI-compatible (đa số nhà cung cấp, vLLM, Ollama, LM Studio), Google Gemini, hoặc Anthropic.

### Có AI thì bật thêm gì

| Công tắc | Mặc định | Tác dụng |
|---|---|---|
| Tự điền khi lưu từ | Bật | Điền sẵn nghĩa đúng ngữ cảnh, loại từ, ví dụ, cách đọc kiểu Việt |
| Chấm mềm câu trả lời | Bật | Khác chữ nhưng đúng ý vẫn được tính đúng |
| Tắt suy nghĩ để trả lời nhanh hơn | Bật | Yêu cầu model bỏ qua bước suy nghĩ. Nhà cung cấp không hỗ trợ thì tự bỏ qua |

Hết lượt, mất mạng hay AI lỗi thì màn hình hỏi bài tự quay về cách chấm miễn phí.

### Chạy AI trên máy (Ollama, LM Studio)

Chọn **Ollama** hoặc **LM Studio** ở ô Nhà cung cấp, để trống key, bấm **Tải danh sách** để chọn model đã tải.

Riêng Ollama phải cho phép extension gọi vào: đặt biến môi trường

```
OLLAMA_ORIGINS=chrome-extension://*
```

rồi khởi động lại Ollama.

## Microsoft Translator

Dùng cho **Alt + W**: nhanh, từ ngắn hiện 2–3 nghĩa xếp theo độ phổ biến, không tốn token AI. Không có key này thì Alt + W dùng Google Dịch miễn phí.

1. Vào <https://portal.azure.com>, tạo resource **Translator**, chọn gói **F0** (miễn phí 2 triệu ký tự mỗi tháng).
2. Mở mục **Keys and Endpoint**, chép key và **Location/Region**.
3. Dán vào **Quản lý → AI & giọng nói → Microsoft Translator**. Region để trống nếu là Global.
4. Bấm **Lưu & kiểm tra**.

## Deepgram

1. Tạo key tại <https://console.deepgram.com>, dán vào, bấm **Lưu & kiểm tra**.
2. Bấm **Cấp quyền micro** (một lần) nếu muốn luyện nói.

Có Deepgram thì dùng được:

- **Luyện phát âm:** đọc to từ để mở khóa. Bật kiểu này ở **Cài đặt chung**.
- **Trả lời bằng giọng nói:** nút micro trong ô trả lời, nói nghĩa tiếng Việt hoặc từ tiếng Anh thay vì gõ.
- **Đọc cả câu** bằng giọng Aura khi [soi câu](dich.md#soi-câu). Chọn giọng rồi bấm **Nghe thử**. Không có key thì dùng giọng của trình duyệt.
- **Thuyết minh YouTube khi không có phụ đề hoặc phụ đề sai nhiều:** xem [hướng dẫn YouTube](youtube.md#nghe-tiếng-video-thay-phụ-đề).
