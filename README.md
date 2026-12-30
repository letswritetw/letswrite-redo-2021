# 2021 重來計畫

2027 的月曆和 2021 一模一樣（兩年都是平年、1 月 1 日都是星期五）。寫下 2021 沒能做的事，自動對到 2027 同一天，變成你的「新機會」。

- 寫下新機會，即時顯示 2021 → 2027 的日期與星期
- 2021 台灣大事時間軸（每則附來源）
- 匯出 `.ics`，可匯入 Google 日曆、iPhone 行事曆、Outlook
- 產生 1080×1350 分享卡圖片
- 資料只存在瀏覽器 localStorage，不送伺服器

## 開發

```bash
npm install
npm run dev
npm test
npm run build
```

部署：推到 `main` 後由 GitHub Actions 建置並發布到 GitHub Pages（repo 公開、Pages 來源設為 GitHub Actions 時才會執行）。Vite `base` 設為 `/redo-2021/`。
