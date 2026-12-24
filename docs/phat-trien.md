# Dành cho người sửa code

[← Về README](../README.md)

Vocab Lock là extension Manifest V3 viết bằng JavaScript thuần, không có bước build. Sửa file xong, bấm **Tải lại** ở trang tiện ích rồi tải lại tab đang thử.

## Cấu trúc

### Phần chung

| File | Vai trò |
|---|---|
| `manifest.json` | Khai báo extension: quyền, phím tắt, content script |
| `background.js` | Service worker: lịch hỏi, chọn kiểu câu hỏi, lưu từ, thống kê, phát âm, gọi mô hình AI (3 định dạng API), dịch máy, Deepgram, TTS |
| `common.js` | Hàm dùng chung: cài đặt mặc định, danh sách nhà cung cấp AI, chấm đáp án, chuẩn hoá, đọc bảng / CSV, bộ icon |
| `offscreen.html`, `offscreen.js` | Trang ẩn: phát audio và thu âm micro, tránh bị CSP hay quyền của trang web chặn |

### Giao diện

| File | Vai trò |
|---|---|
| `content.js` | Trên mọi trang: màn hình khóa, hộp lưu từ, bong bóng dịch, dịch vùng màn hình. Nằm trong shadow DOM |
| `popup.html`, `popup.js` | Popup khi bấm biểu tượng |
| `options.html`, `options.js` | Trang quản lý: Từ vựng, Cài đặt chung, AI & giọng nói, Thuyết minh YouTube, Phím tắt, Nhập & đồng bộ |
| `ui-select.js` | Dropdown và ô chọn model, thay cho select / datalist mặc định của trình duyệt |
| `ui.css` | Token màu và component theo Atlassian Design System, có giao diện sáng và tối |

### Dịch trang

Chỉ nạp vào tab khi người dùng gọi lệnh dịch trang.

| File | Vai trò |
|---|---|
| `pagetrans-core.js` | Tìm nội dung chính, tách câu, đọc dần câu trả lời của AI |
| `pagetrans.js` | Chèn bản dịch, thanh công cụ, chọn vùng, soi câu |
| `siterules.js` | Vùng nội dung chính cho từng trang web |

### Thuyết minh YouTube

| File | Vai trò |
|---|---|
| `yt-hook.js` | Chạy trong trang YouTube (world MAIN): lấy phụ đề và phần tiếng mà trình phát tự tải, bật / trả CC |
| `dub.js` | Nút trên trình phát, lịch đọc, âm lượng, gọi dịch trước |
| `dub-core.js` | Hàm thuần: đọc phụ đề, chia đoạn, chia dòng, cắt bản dịch theo dòng, tính tốc độ đọc |
| `dub-menu.js` | Bảng mở từ nút VI. Thêm chức năng mới là thêm một dòng vào `rows` trong `dub.js` |
| `dub-caption.js` | Vẽ phụ đề Anh, Việt, gạch chân từ đang nói, nhận chuột vào từng từ |
| `dub-tts.js` | Tạo trước giọng đọc từ máy chủ TTS, nghỉ và thử lại khi lỗi |
| `dub-listen.js` | Video không có phụ đề: nghe trước từng khúc tiếng bằng Deepgram |
| `dub-audio.js` | Hàm thuần xử lý tiếng: tách khúc WebM / MP4, tìm chỗ lặng để cắt, đóng gói WAV |

## Xem mỗi lần gọi AI mất bao lâu

Ở trang tiện ích, bấm liên kết **service worker** trong thẻ Vocab Lock để mở DevTools, rồi xem các dòng `[VL ai]`: `ms` là tổng thời gian, `ttftMs` là thời gian tới chữ đầu tiên.

Bản dịch hiện dần theo từng chữ khi model đang viết. Nhà cung cấp không hỗ trợ stream thì tự quay về cách chờ xong mới hiện.
