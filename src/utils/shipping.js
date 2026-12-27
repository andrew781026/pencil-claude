// 運費規則（前後端的唯一來源；前端透過 GET /api/cart 取得計算結果）
const FREE_SHIPPING_THRESHOLD = 500;
const SHIPPING_FEE = 150;

/** 依商品小計計算運費：滿 FREE_SHIPPING_THRESHOLD 免運，否則收 SHIPPING_FEE（空購物車不收） */
function calcShippingFee(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
}

module.exports = { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE, calcShippingFee };
