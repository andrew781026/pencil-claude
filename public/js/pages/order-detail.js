const { createApp, ref, computed, onMounted } = Vue;

// 未登入時 requireAuth() 會導向登入頁；此時不掛載 Vue，避免模板讀到未定義的綁定值而拋錯
const app = createApp({
  setup() {
    const el = document.getElementById('app');
    const orderId = el.dataset.orderId;
    const paymentResult = ref(el.dataset.paymentResult || null);

    const order = ref(null);
    const loading = ref(true);
    const paying = ref(false);

    // 舊訂單可能沒有 subtotal，以 total_amount − shipping_fee 推回
    const orderSubtotal = computed(function () {
      if (!order.value) return 0;
      return order.value.subtotal ?? (order.value.total_amount - (order.value.shipping_fee || 0));
    });

    const statusMap = {
      pending: { label: '待付款', cls: 'border-turmeric text-turmeric' },
      paid: { label: '已付款', cls: 'border-pine text-pine' },
      failed: { label: '付款失敗', cls: 'border-rouge text-rouge' },
    };

    const paymentMessages = {
      success: { text: '付款成功，我們會盡快為你包紮出貨。', cls: 'bg-pine/8 text-pine border-pine' },
      failed: { text: '付款沒有成功，請確認付款資訊後再試。', cls: 'bg-rouge/8 text-rouge border-rouge' },
      cancel: { text: '付款已取消，這筆訂單尚未付款。', cls: 'bg-turmeric/8 text-turmeric border-turmeric' },
      pending: { text: '付款結果還沒回傳。若已在綠界完成付款，請按「重新確認付款狀態」。', cls: 'bg-turmeric/8 text-turmeric border-turmeric' },
    };

    function formatDate(value) {
      if (!value) return '';
      var d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : value.replace(' ', 'T') + 'Z');
      if (isNaN(d)) return value;
      return d.toLocaleString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
    }

    async function checkPayment() {
      if (!order.value || paying.value) return;
      paying.value = true;
      try {
        const res = await apiFetch('/api/orders/' + order.value.id + '/check-payment', {
          method: 'POST'
        });
        order.value = res.data;
        if (res.data.status === 'paid') {
          paymentResult.value = 'success';
        } else {
          Notification.show(res.message || '尚未完成付款，請稍後再查詢', 'info');
        }
      } catch (e) {
        Notification.show(e?.data?.message || '查詢付款狀態失敗', 'error');
      } finally {
        paying.value = false;
      }
    }

    onMounted(async function () {
      try {
        const res = await apiFetch('/api/orders/' + orderId);
        order.value = res.data;

        if (paymentResult.value === 'pending' && order.value.status === 'pending') {
          await checkPayment();
        }
      } catch (e) {
        Notification.show('載入訂單失敗', 'error');
      } finally {
        loading.value = false;
      }
    });

    return { order, loading, paying, paymentResult, statusMap, paymentMessages, checkPayment, formatDate, orderSubtotal };
  }
});

if (Auth.requireAuth()) app.mount('#app');
