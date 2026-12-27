const express = require('express');
const db = require('../database');
const { verifyCheckMacValue, ECPAY_CONFIG } = require('../utils/ecpay');

const router = express.Router();

// 綠界要求回應純文字 1|OK、HTTP 200；格式不對會隔 5～15 分鐘重送，當天共 4 次
function ack(res) {
  return res.status(200).type('text/plain').send('1|OK');
}

/**
 * @openapi
 * /ecpay/notify:
 *   post:
 *     summary: 綠界 AIO 付款結果通知（ReturnURL，Server to Server）
 *     description: |
 *       綠界在付款完成後以 application/x-www-form-urlencoded POST 通知。
 *       驗證 CheckMacValue 與 MerchantID 後，RtnCode=1、非模擬付款且金額相符時，把待付款訂單改為已付款。
 *       規格：https://developers.ecpay.com.tw/2878.md
 *     tags: [ECPay]
 *     requestBody:
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               MerchantID: { type: string }
 *               MerchantTradeNo: { type: string }
 *               RtnCode: { type: string, description: "1 為付款成功，其餘不可出貨" }
 *               RtnMsg: { type: string }
 *               TradeNo: { type: string, description: 綠界交易編號 }
 *               TradeAmt: { type: string }
 *               PaymentDate: { type: string }
 *               SimulatePaid: { type: string, description: "1 為後台模擬付款，非真實付款" }
 *               CheckMacValue: { type: string }
 *     responses:
 *       200:
 *         description: 已收到（純文字 1|OK）
 *         content:
 *           text/plain:
 *             example: 1|OK
 *       400:
 *         description: CheckMacValue 或 MerchantID 不符（非綠界送出，不回 1|OK）
 */
router.post('/notify', (req, res) => {
  const p = req.body || {};

  // 1. 檢查碼與特店編號：不符代表不是綠界送的，不回 1|OK
  if (!verifyCheckMacValue(p, ECPAY_CONFIG.hashKey, ECPAY_CONFIG.hashIV)) {
    console.warn('[ECPay notify] CheckMacValue 不符', p.MerchantTradeNo);
    return res.status(400).type('text/plain').send('0|CheckMacValue Error');
  }
  if (p.MerchantID !== ECPAY_CONFIG.merchantId) {
    console.warn('[ECPay notify] MerchantID 不符', p.MerchantID);
    return res.status(400).type('text/plain').send('0|MerchantID Error');
  }

  const order = db.prepare('SELECT * FROM orders WHERE merchant_trade_no = ?').get(p.MerchantTradeNo);
  if (!order) {
    // 通知確實來自綠界，但不是本系統的訂單：記錄後回 1|OK，避免無意義的重送
    console.warn('[ECPay notify] 找不到訂單', p.MerchantTradeNo);
    return ack(res);
  }

  // 2. 模擬付款：RtnCode 也是 1，但沒有實際收款，不可視為已付款
  if (String(p.SimulatePaid) === '1') {
    console.info('[ECPay notify] 模擬付款，不更新訂單', order.order_no);
    return ack(res);
  }

  // 3. RtnCode 非 1：可能是失敗，也可能是「待確認」（如 10300066），維持待付款，由使用者重新付款或查詢
  if (String(p.RtnCode) !== '1') {
    console.info('[ECPay notify] 未付款成功', order.order_no, p.RtnCode, p.RtnMsg);
    return ack(res);
  }

  // 4. 金額必須與訂單相符
  if (Number(p.TradeAmt) !== order.total_amount) {
    console.error('[ECPay notify] 金額不符', order.order_no, p.TradeAmt, order.total_amount);
    return ack(res);
  }

  // 5. 冪等：只更新仍為 pending 的訂單；重送的通知不會重複處理
  const result = db.prepare(
    `UPDATE orders SET status = 'paid', ecpay_trade_no = ?, paid_at = ?
     WHERE id = ? AND status = 'pending'`
  ).run(p.TradeNo || null, p.PaymentDate || null, order.id);

  if (result.changes === 0) {
    console.info('[ECPay notify] 訂單已處理過', order.order_no, order.status);
  }
  return ack(res);
});

module.exports = router;
