# 《被裝進瓶子裡的地球》互動小遊戲 — THERE IS NO PLANET B.

本專案根據期中簡報《地球只有一個.pdf》、主劇情影片《被裝進瓶子裡的地球.mp4》與《嘗試題.mp4》打造，設計為**三章節故事型互動環保小遊戲**，並整合 **Google Gemini API（`gemini-4-hydrogen` + Interactions API）**。

---

## 怎麼給組員玩＆報告當天怎麼在教室桌機開？

> **注意**：`file:///C:/Users/.../index.html` 是你電腦本機的檔案路徑，直接複製這串貼到 PPT 或傳給組員，**別人的電腦會打不開**！請用以下兩種方式之一：

### 方式 A（最推薦！10 秒拿到公開網址，直接貼進 PPT）
1. 打開免費靜態託管網站 **[Netlify Drop](https://app.netlify.com/drop)**（或上傳到 GitHub Pages）。
2. 直接把整個 `earth-only-one-game` 資料夾拖進去網頁中。
3. 幾秒後就會拿到一個正式網址（例如 `https://earth-only-one.netlify.app`）。
4. 把這個網址**傳給組員**、**放進 PPT 超連結**，報告當天在教室桌機點一下就能打開！

### 方式 B（免網路備案：隨身碟帶去教室）
把整個 `earth-only-one-game` 資料夾複製到隨身碟（或雲端硬碟下載到教室桌面），點兩下 `index.html` 就能直接玩（**證書下載也會完整保留水彩背景**）。

---

## 報告當天在教室桌機怎麼連 Gemini AI 讓 AI 出題＆跟地球對話？

教室桌機通常不能隨便安裝 Python，因此我們內建了**「免安裝直接啟用」**功能：

1. 事前先去 **[Google AI Studio](https://aistudio.google.com/apikey)** 免費建立一組 Gemini API Key（`AIza...` 開頭），先存在自己的雲端筆記或 LINE Keep。
2. 報告前在教室桌機打開遊戲網頁，點右上角的 **「單機模式」** 按鈕。
3. 在彈出的視窗中貼上你的 **Gemini API Key** → 按 **「啟用 AI」**，右上角就會亮起綠燈 **「Gemini 4 AI」**！
4. **安全設計**：金鑰只暫存在「當下那個分頁」，報告完把瀏覽器分頁關掉就會自動清除，不會留在教室桌機裡。

*(如果你想在本機用 Python 後端跑，也可以執行 `pip install -U google-genai` → `$env:GEMINI_API_KEY="你的金鑰"` → `python server.py`，再開啟 `http://localhost:8000`。)*

---

## 專題製作團隊
吳又希・劉祐慈・曾暐婷・杜旻秝・粘彩資
