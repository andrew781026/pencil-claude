# 2026-12-27 運費計入訂單金額（並單獨列出）

## User Story
作為顧客，我希望購物車、結帳頁顯示的總計就是實際付款金額，且運費單獨列出，以便清楚知道付了多少運費。

## 問題
購物車與結帳頁顯示「小計 + 運費 NT$150（未滿 NT$500）」，但後端建立訂單時 `total_amount` 只加總商品，送往綠界的金額也不含運費，實付比畫面少。運費規則只寫在前端模板裡。

## Spec
### 運費規則（單一來源：`src/utils/shipping.js`）
- 商品小計 ≥ NT$500：免運（0）
- 未滿 NT$500：NT$150

### 資料庫
- `orders` 新增 `subtotal INTEGER`、`shipping_fee INTEGER NOT NULL DEFAULT 0`（ALTER TABLE migration）
- 舊訂單回填：`subtotal = total_amount`、`shipping_fee = 0`（舊訂單實際未收運費）
- `total_amount = subtotal + shipping_fee`

### API
- `GET /api/cart`：回傳新增 `shipping_fee`、`grand_total`、`free_shipping_threshold`（`total` 維持為商品小計）
- `POST /api/orders`：依小計計算運費，回傳新增 `subtotal`、`shipping_fee`
- `GET /api/orders`、`GET /api/orders/:id`、後台訂單 API：回傳 `subtotal`、`shipping_fee`

### 綠界
- `TotalAmount` = 含運費的 `total_amount`
- `ItemName` 在有運費時多列一項「運費 x1」

### 前端（運費單獨一行）
- 購物車、結帳：改用 API 回傳的 `shipping_fee`／`grand_total`／`free_shipping_threshold`，不再寫死 500／150
- 訂單詳情：商品小計、運費（免運或金額）、總計三行
- 後台訂單詳情 modal：同上

## Tasks
- [x] API 測試：運費計算（未滿／剛好 500／超過）、購物車回傳運費、綠界 ItemName 與 TotalAmount
- [x] `src/utils/shipping.js` 與 migration
- [x] orderRoutes、cartRoutes、adminOrderRoutes、ecpay.js
- [x] 前端：cart、checkout、order-detail、admin orders
- [x] E2E：未滿免運門檻的結帳流程，驗證訂單金額含運費且單獨列出
- [x] 文件：FEATURES（移除已知問題）、ARCHITECTURE schema、CHANGELOG
