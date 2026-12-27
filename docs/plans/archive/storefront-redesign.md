# 花漾生活前台全面改版（frontend-design）

## Context
前台現為玫瑰粉＋奶油底＋大圓角白卡＋emoji 標題，屬泛用模板之風，無辨識度。用戶令以 frontend-design skill 重設計所有前台頁面。設問未獲答，故取所薦預設：**「直排花曆」方向，範圍為前台 8 頁＋共用片段，後台與綠界導向頁不動**。

- 主題：台灣線上花店「花漾生活」
- 受眾：買花送禮、或為居家添花之人
- 主要任務：選定一束花，順利結帳

## 設計 token（skill 第一輪＋自審）
**色**（加入 `public/css/input.css` 之 `@theme`；舊 rose/cream 等 token 保留，供後台使用）
| token | hex | 用途 |
|---|---|---|
| `paper` | #F4F5F0 | 頁底，偏冷之宣紙灰白（刻意避開暖奶油 #F4F1EA） |
| `ink` | #1F2B3A | 靛墨，主文字、主按鈕（不用 #111 之類近黑） |
| `ink-soft` / `ink-muted` | #4A5563 / #7C8590 | 次要文字、輔助文字 |
| `rouge` | #B23A55 | 胭脂，唯一強調色：價格、當季標記、CTA hover |
| `pine` | #3F6B5A | 松綠：成功、有庫存、已付款 |
| `turmeric` | #B7791F | 薑黃：待付款、警示 |
| `line` | #D8DBD2 | 分隔線、輸入框邊 |

**字**
- 標題、直排大字用 `LXGW WenKai TC`（霞鶩文楷，Google Fonts），帶書寫筆意，與內文明顯有別。設為 `--font-display`，以 `font-display` class 使用。
- 內文用 Noto Sans TC，價格加 `tabular-nums`。
- 字級：14 / 16 / 20 / 28 / 40 / 64。內文行高 1.75，每行不超過約 36 個全形字。
- 全站移除 `style="font-family: 'Noto Serif TC'"` 之 inline style。

**版式**
- 一律靠左對齊。圓角依層級而定：圖片 2px，按鈕與輸入框 6px，彈窗 10px。
- 卡片不加陰影，以 `line` 細邊框或留白分組。

```
首頁 hero（桌機）
┌────┬──────────────────────────────┐
│ 冬 │                              │
│ 日 │    大幅花束攝影（4:3）        │
│ 花 │                              │
│ 束 │  一句說明         [選購花束]  │
└────┴──────────────────────────────┘
手機：直排標題移至圖片上方，改為橫排大字
```

**原則**
- 大膽只用於一處：**中文直排標題**（`writing-mode: vertical-rl`），僅用於首頁 hero 與各頁 h1 旁之側欄，其餘克制。
- 動效只有一處：首頁 hero 直排字由上而下逐字淡入，並遵守 `prefers-reduced-motion`。其餘只保留回應操作之動效（彈窗、toast、數量變更）。卡片不做 hover 放大，也不加陰影。
- 移除所有 emoji 圖示與「精選推薦 🌹」式標題，文案改以使用者語言直述。
- 序號只用於真正之流程：購物車 → 結帳 → 付款三步。

**自審修正**（相對於第一版構想）
- 原擬奶油底，改為冷宣紙灰，以避開 AI 預設之暖奶油加陶土色。
- 原擬每區上方放 all-caps 英文小標，全部刪除。
- 原擬 hero 用「大數字＋漸層」，改為直排字。
- 原擬全站細線報紙欄，改為圖片主導之錯落網格，以避開 broadsheet 套路。

## 第一階段：於 Pencil 畫設計稿（先畫稿，待用戶審過再寫程式）
1. 以 `mcp__pencil__open_document` 新建 `file://…/pencil-claude/design/storefront.pen`。
2. 動手前先讀 pen-dev skill 之 `pen-schema.md`、`execute.md`、`new-design.md`、`generate.md`、`guide/components.md`、`guide/tailwind.md`。若有合用之 style archetype，以 `get_style` 載入，但取捨仍依下列 token。
3. 將上述色與字建為文件 variables。共用元件做成 component：Header（登入／登出兩態）、Footer、商品卡、按鈕（主、描邊、停用）、輸入框（正常、錯誤）、狀態標籤（待付款、已付款、失敗）、Toast 四色。
4. 畫面：桌機 1440 寬，每頁一個頂層 frame，`clip: true`，依流程由左至右排列。
   - 首頁、商品詳情、購物車（有品項與空購物車兩態）、結帳、登入／註冊、我的訂單、訂單詳情（付款成功與失敗兩態）、404
   - 另畫首頁與商品詳情之 375 寬手機版
5. 花束照片以 `Generate("ai", …)` 成套生成，同一光線與背景。所有畫面使用網站真實文案、價格（NT$）與運費規則（滿 NT$500 免運）。
6. 每頁完成後截圖自評（skill 之 Verifying 流程），並以 `mcp__pencil__save` 存檔。
7. 交用戶審稿，依意見修改。**用戶確認後**方進入第二階段。

## 第二階段：實作
### 共用
1. **`public/css/input.css`**
   - 加入新色 token 與 `--font-display`、`--font-sans`。
   - 加入 `@utility vertical`（`writing-mode: vertical-rl; text-orientation: upright`）。
   - 加入全域 `:focus-visible` 樣式（rouge 色 2px outline）、hero 逐字淡入之 keyframes、reduced-motion 覆寫。
   - body 規則維持不動，以免影響後台。
2. **`views/partials/head.ejs`**：Google Fonts 加載 `LXGW+WenKai+TC:wght@400;700`。
3. **`views/layouts/front.ejs`**
   - body 加 `bg-paper text-ink font-sans`，`main` 之寬與間距重調。
   - footer 不改共用之 `footer.ejs`，改由 front 專用 `partials/front-footer.ejs` 提供（含配送說明、聯絡資訊）。
4. **`views/partials/header.ejs`**
   - 重排為：左側品牌字（font-display）、中間導覽、右側帳號。
   - 保留 `#cart-badge`、`#orders-link`、`#auth-nav`。`#cart-badge` 仍由 JS 設 `display:flex`。
5. **JS 內之 class 字串**（須為完整字面字串，Tailwind 才會產生對應 CSS）
   - `public/js/header-init.js`：登入與登出兩種導覽 HTML。
   - `public/js/notification.js`：底色字串及 colors map（success 用 pine、error 用 rouge、warning 用 turmeric、info 用 ink）。
   - `public/js/pages/orders.js`、`order-detail.js`：`statusMap` 與 `paymentMessages`。
   - 只改 class，不改邏輯。

### 各頁（`views/pages/*.ejs`）
所有頁面皆須保留 `#app`、`data-*` 屬性、Vue 指令與表達式，只改 markup 與 class。
- **index**：依序為直排 hero、本季精選（1 大 2 小之錯落網格）、品牌一段（圖文左右）、全部商品網格（無陰影，圖片之下列名稱與 rouge 價格，按鈕為描邊樣式）、文字式分頁、三則顧客評語（純引文）、三項服務改為一行文字。
- **product-detail**：左圖右文，商品名旁加直排短句，數量步進器重做，購買須知改為文字段落。
- **cart**：免運進度改為細條與一句文字，品項列不用卡片，摘要欄 sticky，刪除確認 modal 重做。
- **checkout**：頂部加三步驟指示（流程序號在此合理），表單 3/5、摘要 2/5。
- **login**：左側為直排品牌字與圖片，右側為表單，登入/註冊 tab 改為底線式。
- **orders / order-detail**：訂單列表、狀態標籤、付款結果橫幅、品項表、付款按鈕，皆依新 token 重做。
- **404**：直排「此頁已謝」，附回首頁按鈕。
- 載入 spinner 統一為 ink 色細環，空狀態改為一句說明加一個行動按鈕。

### 文件
- 依 CLAUDE.md，先於 `docs/plans/` 建立本計畫，完成後移至 `docs/plans/archive/`。
- 更新 `docs/CHANGELOG.md`；`docs/FEATURES.md` 如有 UI 描述亦一併更新。

## 驗證
1. 執行 `npm run css:build`，確認編譯無誤，新 class 已產出（grep `output.css`）。
2. 執行 `npm test`，確認 API 測試全過（無測試檢查 markup，主要防止誤改 JS 邏輯）。
3. 執行 `npm run start`，以瀏覽器（claude-in-chrome 或內建瀏覽器）逐頁截圖自評，含桌機與 375px 手機寬：`/`、`/products/:id`、`/cart`、`/login`、`/checkout`、`/orders`、`/orders/:id?payment=success|failed`、`/不存在`。
4. 走一遍功能流程：
   - 加入購物車後 badge 更新
   - 註冊與登入後 header 切換
   - 結帳導向 `/ecpay/payment/:id`
   - 刪除確認 modal 與 toast 四色
5. 鍵盤 Tab 可見 focus。開啟 reduced-motion 時 hero 不動。
6. 檢查 `/admin/products`，確認後台外觀未變。
