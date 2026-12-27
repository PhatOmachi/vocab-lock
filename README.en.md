<p align="center">
  <img src="icons/icon128.png" width="96" alt="Vocab Lock icon">
</p>

<h1 align="center">Vocab Lock</h1>

<p align="center">
  A browser extension that helps Vietnamese speakers learn English while browsing: save unfamiliar words, then get <b>locked out of the browser</b> now and then until you answer one correctly.
</p>

<p align="center"><a href="README.md">Tiếng Việt (full documentation)</a></p>

![The lock screen asking for the Vietnamese meaning of "resilient" on top of an article](docs/images/khoa-hoi-nghia.webp)

> [!NOTE]
> The interface and the detailed guides are in Vietnamese, and all translation goes from English to Vietnamese. This page is a short overview.

## What it does

- **Save words as you read.** Select a word and press **Alt + Shift + S**. The sentence around it is saved too.
- **Quiz lock.** Every 10 to 30 minutes (adjustable) all tabs lock until you answer. There are five question types, and playing media pauses and resumes by itself.
- **Quick translation.** **Alt + W** shows a short meaning and works without any setup. **Alt + Q** gives a full AI explanation based on the sentence you are reading.
- **Translate text in images.** **Alt + A**, then drag a box. The Vietnamese text replaces the original in place.
- **Translate the main content of a page**, either replacing the English or side by side, with a grammar breakdown for each sentence.
- **YouTube voice-over and bilingual captions.** The **VI** button on the player (or in the right-hand column on Shorts) adds a Vietnamese voice and captions. Hover over a caption word to pause and look it up.

![A YouTube video with English and Vietnamese captions](docs/images/youtube-song-ngu.webp)

## Requirements

| Feature | Needs |
|---|---|
| Saving words, quizzes, pronunciation, **Alt + W**, import and export | Nothing, free |
| AI translation, page and image translation, Vietnamese captions | An API key for Gemini, OpenAI, Claude, OpenRouter, Groq, DeepSeek or any OpenAI-compatible server, or a local Ollama / LM Studio |
| Vietnamese voice-over | The above, plus Microsoft Edge (built-in Vietnamese voices) or your own TTS server |
| Speaking practice, videos without captions | A Deepgram key (videos can use your own speech-to-text server instead) |

## Install

1. Download the ZIP from **Code → Download ZIP** and extract it to a permanent folder, or run `git clone https://github.com/PhatOmachi/vocab-lock.git`.
2. Open `edge://extensions` or `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder that contains `manifest.json`.

Keep the folder where it is. The extension runs from it, and your word list is tied to its path.

To add an AI key, open the extension popup, click **Quản lý** (Manage), then **AI & giọng nói** (AI & voice). Pick a provider, paste the key and click **Lưu & kiểm tra** (Save & test).

## Privacy

There is no Vocab Lock server and no tracking. Your word list and keys stay on your machine. Text, images or audio are sent only when you use a feature that needs them, and only to the service behind it: your AI provider, Google or Microsoft for quick translation, dictionaryapi.dev for pronunciation, Microsoft or your own server for the voice-over, and Deepgram (or your own server, for videos) for speech recognition.

<sub>Screenshots are from version 2.19 with sample words and sample AI results. Video still: “An Ocean in Motion”, NASA Goddard.</sub>
