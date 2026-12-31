# Dành cho người sửa code

[← Về README](../README.md)

Vocab Lock là extension Manifest V3 viết bằng JavaScript thuần, không dùng thư viện nào lúc chạy. Code nằm trong `src/`, được đóng gói thành `dist/` bằng esbuild. `dist/` có sẵn trong repo nên người dùng không cần Node.

## Bắt đầu

Cần Node 22 trở lên.

```bash
npm install
npm run dev      # tự đóng gói lại mỗi khi sửa file trong src/
npm run check    # trước khi commit: kiểm tra code, đóng gói, chạy test
```

Sửa xong, bấm **Tải lại** ở trang tiện ích rồi tải lại tab đang thử. Commit cả `dist/`: có test báo hỏng nếu `dist/` không khớp `src/`.

## Các lớp

| Thư mục | Vai trò | Được dùng |
|---|---|---|
| `src/core` | Toàn bộ nghiệp vụ: từ, chấm bài, lịch hỏi, AI, dịch, phát âm, chia đoạn phụ đề. Không biết trình duyệt là gì, chạy được bằng Node | Chỉ `core` |
| `src/platform` | Nối lõi với nơi đang chạy: `chrome` (extension), `web` (trình duyệt bất kỳ), `memory` (test) | `core` |
| `src/ui` | Mảnh giao diện dùng chung: nút, icon, dropdown, hộp nổi, màu | `core` |
| `src/features` | Từng tính năng trên màn hình. Nhận cổng `client`, không gọi `chrome.*` | `core`, `ui` |
| `src/entries` | Mỗi file là một file chạy trong `dist/`. Chỉ ghép các lớp trên lại | Tất cả |

`npm run lint` báo lỗi khi một lớp dùng thứ không được phép, ví dụ gọi `chrome.*` hoặc `document` trong lõi. Luật nằm ở `eslint.config.js`.

`manifest.json`, các file `.html`, `ui.css` và `icons/` nằm ở thư mục gốc. Đừng chuyển chúng sang thư mục khác: trình duyệt nhận ra extension theo đường dẫn, đổi đường dẫn là mất từ đã lưu và API key.

### Trong `src/core`

| Thư mục | Nội dung |
|---|---|
| `app.js`, `client.js` | `createApp` ghép mọi thứ của lõi; `createLocalClient` cho giao diện chạy cùng chỗ với lõi |
| `commands/` | Mọi việc giao diện nhờ được: tên lệnh và hàm xử lý |
| `words/`, `quiz/`, `settings/` | Kho từ, chấm đáp án, đọc bảng / CSV, sao lưu; chọn từ và kiểu câu hỏi; cài đặt mặc định |
| `ai/` | Gọi mô hình AI. Mỗi định dạng API một file trong `formats/`, danh sách nhà cung cấp ở `presets.js` |
| `translate/` | Dịch nhanh, dịch đầy đủ, dịch trang, dịch ảnh. Mỗi máy dịch một file trong `machine/` |
| `speech/` | Phiên âm, cách đọc kiểu Việt, Deepgram, máy chủ TTS và máy chủ nghe (`stt-words.js` đọc kết quả của từng loại máy chủ) |
| `page/`, `dub/` | Tách câu và luật cho từng trang web; đọc phụ đề, chia đoạn, tính tốc độ đọc, tách tiếng WebM / MP4 |

### Trong `src/features`

| Thư mục | Nội dung |
|---|---|
| `lock/` | Màn hình khóa |
| `save-word/`, `translate/`, `ocr/` | Hộp lưu từ, bong bóng dịch, dịch vùng màn hình |
| `page-translate/` | Dịch trang. Chỉ nạp vào tab khi người dùng gọi |
| `youtube/` | Nút VI, thuyết minh, phụ đề. `hook.js` chạy trong chính trang YouTube để lấy phụ đề và tiếng |
| `popup/`, `options/` | Popup và trang quản lý, mỗi mục cài đặt một file |

## Muốn thêm thì sửa ở đâu

| Việc | Chỗ sửa |
|---|---|
| Nhà cung cấp AI mới | Thêm một mục vào `core/ai/presets.js`. API kiểu mới thì thêm một file vào `core/ai/formats/` và khai báo ở `formats/index.js` |
| Máy dịch mới | Thêm một file vào `core/translate/machine/` rồi đưa vào `machines` trong `core/app.js` |
| Kiểu câu hỏi mới | `core/quiz/modes.js` (dữ liệu câu hỏi) và `features/lock/questions.js` (cách hiện) |
| Lệnh mới cho giao diện | `core/commands/` |
| Dòng mới trong bảng VI | `rows` trong `features/youtube/dub.js` |
| Vùng nội dung của một trang web | `core/page/site-rules.js` |

Giao diện không ghi thẳng `words` và `settings` vào kho mà gửi lệnh (`addWord`, `editWord`, `patchSettings`…). Lõi ghi lần lượt nên hai tab sửa cùng lúc không đè mất của nhau.

## Mang sang nền tảng khác

Viết các cổng dưới đây rồi đưa vào `createApp`. Mẫu ghép đủ để chạy trong một trang web thường: [`tests/helpers/web-app.mjs`](../tests/helpers/web-app.mjs), có màn hình khóa, chấm bài, lưu từ và phát âm.

| Cổng | Việc phải làm | Có sẵn |
|---|---|---|
| `storage` | `get`, `set`, `remove`, `watch`: lưu lâu dài | `chrome/storage.js`, `memory/storage.js` |
| `session` | `get`, `set`, `remove`: lưu tới khi đóng ứng dụng | `chrome/storage.js`, `memory/storage.js` |
| `fetch` | Gọi mạng | Của trình duyệt hoặc Node |
| `player` | `play(url, rate)` | `web/player.js` |
| `voice` | `speak(text, { lang, rate })`: giọng đọc của máy | `chrome/voice.js` |
| `recorder` | `start`, `stop`, `cancel`: thu âm micro | `web/recorder.js` |
| `audioStore` (không bắt buộc) | `get`, `put`, `clear`: giữ câu thuyết minh đã tạo | `web/audio-store.js` |

Ngoài ra cần gọi `app.install()` lúc khởi động và `app.quiz.tick()` khoảng 30 giây một lần để hỏi theo lịch.

| Nơi muốn chạy | Dùng lại được | Phải viết |
|---|---|---|
| Web, app máy tính (Electron, Tauri) | `core`, `ui`, phần lớn `features` | `storage`, `voice`, file ghép. Trang web gọi AI trực tiếp có thể bị CORS chặn, khi đó `fetch` phải đi qua máy chủ của bạn |
| Firefox, Safari | Tất cả trừ vài file trong `platform/chrome` | Firefox không có `chrome.offscreen` và `chrome.tts`: thay `offscreen-host.js`, `voice.js` và sửa `manifest.json` |
| App điện thoại | `core` | Các cổng và giao diện. Nếu app dùng WebView thì dùng lại được cả `ui` và `features` |

Mới chỉ chạy thử thật với extension trên Edge / Chromium và trang web thường. Các dòng còn lại là dự kiến.

Kho lưu mới thì thêm vào `STORES` trong `tests/storage.test.mjs` để kiểm tra nó cư xử giống các kho đang có.

## Test

`npm test` chạy mọi file trong `tests/`; `npm test -- dub` chỉ chạy file có chữ "dub" trong tên. Test không cần trình duyệt và không gọi mạng.

Vài test dùng phụ đề và tiếng của video thật. Các file đó không có trên GitHub, thiếu thì test tự bỏ qua.

## Xem mỗi lần gọi AI mất bao lâu

Ở trang tiện ích, bấm liên kết **service worker** trong thẻ Vocab Lock để mở DevTools, rồi xem các dòng `[VL ai]`: `ms` là tổng thời gian, `ttftMs` là thời gian tới chữ đầu tiên.

Bản dịch hiện dần theo từng chữ khi model đang viết. Nhà cung cấp không hỗ trợ stream thì tự quay về cách chờ xong mới hiện.
