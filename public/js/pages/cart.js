const { createApp, ref, computed, onMounted } = Vue;

createApp({
  setup() {
    const items = ref([]);
    const loading = ref(true);
    const confirmVisible = ref(false);
    const deleteItemId = ref('');

    // 金額一律以後端 GET /api/cart 的計算為準（運費規則在 src/utils/shipping.js）
    const summary = ref({ total: 0, shipping_fee: 0, grand_total: 0, free_shipping_threshold: 500 });
    const total = computed(function () { return summary.value.total; });
    const shippingFee = computed(function () { return summary.value.shipping_fee; });
    const grandTotal = computed(function () { return summary.value.grand_total; });
    const threshold = computed(function () { return summary.value.free_shipping_threshold; });

    const itemCount = computed(function () {
      return items.value.reduce(function (sum, item) { return sum + item.quantity; }, 0);
    });

    const deleteItemName = computed(function () {
      var item = items.value.find(function (i) { return i.id === deleteItemId.value; });
      return item ? item.product.name : '';
    });

    function applyCart(data) {
      items.value = data.items;
      summary.value = {
        total: data.total,
        shipping_fee: data.shipping_fee,
        grand_total: data.grand_total,
        free_shipping_threshold: data.free_shipping_threshold
      };
    }

    // 修改數量或移除後重新取數，確保運費與總計和後端一致
    async function syncCart() {
      const res = await apiFetch('/api/cart');
      applyCart(res.data);
    }

    async function loadCart() {
      loading.value = true;
      try {
        await syncCart();
      } catch (e) {
        Notification.show('載入購物車失敗', 'error');
      } finally {
        loading.value = false;
      }
    }

    async function updateQuantity(itemId, qty) {
      if (qty < 1) return;
      try {
        await apiFetch('/api/cart/' + itemId, {
          method: 'PATCH',
          body: JSON.stringify({ quantity: qty })
        });
        await syncCart();
      } catch (e) {
        Notification.show('更新數量失敗', 'error');
      }
    }

    function confirmDelete(itemId) {
      deleteItemId.value = itemId;
      confirmVisible.value = true;
    }

    async function handleDelete() {
      confirmVisible.value = false;
      try {
        await apiFetch('/api/cart/' + deleteItemId.value, { method: 'DELETE' });
        await syncCart();
        CartBadge.set(items.value.length);
        Notification.show('已從購物車移除', 'success');
      } catch (e) {
        Notification.show('移除失敗', 'error');
      }
    }

    function goCheckout() {
      if (!Auth.isLoggedIn()) {
        window.location.href = '/login?redirect=/checkout';
        return;
      }
      window.location.href = '/checkout';
    }

    onMounted(function () {
      loadCart();
    });

    return {
      items, loading, total, shippingFee, grandTotal, threshold, itemCount, deleteItemName, confirmVisible,
      updateQuantity, confirmDelete, handleDelete, goCheckout
    };
  }
}).mount('#app');
