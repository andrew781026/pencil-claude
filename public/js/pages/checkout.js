const { createApp, ref, computed, onMounted } = Vue;

// 未登入時 requireAuth() 會導向登入頁；此時不掛載 Vue，避免模板讀到未定義的綁定值而拋錯
const app = createApp({
  setup() {
    const loading = ref(true);
    const submitting = ref(false);
    const cartItems = ref([]);
    const form = ref({ recipientName: '', recipientEmail: '', recipientAddress: '' });
    const errors = ref({});

    // 金額以後端 GET /api/cart 的計算為準（與建立訂單時的運費規則相同）
    const summary = ref({ total: 0, shipping_fee: 0, grand_total: 0 });
    const cartTotal = computed(function () { return summary.value.total; });
    const shippingFee = computed(function () { return summary.value.shipping_fee; });
    const grandTotal = computed(function () { return summary.value.grand_total; });

    function validate() {
      errors.value = {};
      if (!form.value.recipientName.trim()) errors.value.recipientName = '請輸入收件人姓名';
      if (!form.value.recipientEmail.trim()) {
        errors.value.recipientEmail = '請輸入 Email';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.recipientEmail)) {
        errors.value.recipientEmail = 'Email 格式不正確';
      }
      if (!form.value.recipientAddress.trim()) errors.value.recipientAddress = '請輸入收件地址';
      return Object.keys(errors.value).length === 0;
    }

    async function submitOrder() {
      if (!validate() || submitting.value) return;
      submitting.value = true;
      try {
        const res = await apiFetch('/api/orders', {
          method: 'POST',
          body: JSON.stringify(form.value)
        });
        Notification.show('訂單已建立，正在前往付款...', 'success');
        window.location.href = '/ecpay/payment/' + res.data.id;
      } catch (err) {
        Notification.show(err?.data?.message || '訂單建立失敗', 'error');
      } finally {
        submitting.value = false;
      }
    }

    onMounted(async function () {
      try {
        const res = await apiFetch('/api/cart');
        cartItems.value = res.data.items;
        summary.value = { total: res.data.total, shipping_fee: res.data.shipping_fee, grand_total: res.data.grand_total };
        if (cartItems.value.length === 0) {
          window.location.href = '/cart';
          return;
        }
      } catch (e) {
        window.location.href = '/cart';
        return;
      }
      loading.value = false;
    });

    return { loading, submitting, cartItems, form, errors, cartTotal, shippingFee, grandTotal, submitOrder };
  }
});

if (Auth.requireAuth()) app.mount('#app');
