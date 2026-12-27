# 2026-12-27 Splash 首屏載入與首次進站開場

## User Story
作為顧客，我希望網站載入時看到品牌畫面而不是空白，第一次來時能先認識這家店，以便對花店有第一印象。

## Spec
- 設計稿：`design/storefront.pen` 新增「Splash 載入 Desktop／Mobile」「首次進站 開場 Desktop／Mobile」
- Splash：前台每頁；伺服器直出；延遲 300ms 淡入；花莖線 scaleY 循環；Vue 掛載（`#app[data-v-app]`）後淡出移除，8 秒保底；減少動態效果時靜止
- 開場：僅首頁（`showIntro`）；`localStorage.flower_intro_seen` 未設定才顯示，inline script 在繪製前決定；「進入花店」「略過」Esc 關閉；鎖捲動、焦點困在開場內、關閉後還原焦點；月頁 `perspective translateY(-100%) rotateX` 翻起離場並重播 hero 逐字淡入；減少動態效果時淡出

## Tasks
- [x] 設計稿 4 幅
- [x] `splash.ejs`／`intro.ejs`、`splash.js`／`intro.js`、`input.css` 動畫
- [x] E2E `splash-intro.spec.js`，Playwright 預設 storageState
- [x] 文件
