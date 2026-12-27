const db = require('../database');

/**
 * 把訪客購物車（session_id）併入會員購物車（user_id），在登入或註冊成功時呼叫。
 * - 會員已有同一商品：數量相加，但不超過庫存
 * - 會員沒有的商品：直接改歸屬到會員
 * - 合併後清空該 session 的訪客購物車
 * @returns {number} 併入的訪客品項數
 */
function mergeGuestCart(sessionId, userId) {
  if (!sessionId || !userId) return 0;

  const merge = db.transaction(() => {
    const guestItems = db.prepare(
      `SELECT ci.id, ci.product_id, ci.quantity, p.stock
       FROM cart_items ci JOIN products p ON ci.product_id = p.id
       WHERE ci.session_id = ? AND ci.user_id IS NULL`
    ).all(sessionId);

    const findOwned = db.prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?');
    const setQty = db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?');
    const adopt = db.prepare('UPDATE cart_items SET user_id = ?, session_id = NULL, quantity = ? WHERE id = ?');
    const remove = db.prepare('DELETE FROM cart_items WHERE id = ?');

    let merged = 0;
    for (const item of guestItems) {
      const owned = findOwned.get(userId, item.product_id);
      if (owned) {
        setQty.run(Math.max(owned.quantity, Math.min(owned.quantity + item.quantity, item.stock)), owned.id);
        remove.run(item.id);
        merged += 1;
      } else if (item.stock > 0) {
        adopt.run(userId, Math.min(item.quantity, item.stock), item.id);
        merged += 1;
      } else {
        remove.run(item.id); // 已售完：不併入
      }
    }
    return merged;
  });

  return merge();
}

module.exports = { mergeGuestCart };
