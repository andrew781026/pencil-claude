const { createApp, ref, onMounted } = Vue;

// 未登入時 requireAuth() 會導向登入頁；此時不掛載 Vue，避免模板讀到未定義的綁定值而拋錯
const app = createApp({
  setup() {
    const orders = ref([]);
    const loading = ref(true);

    const statusMap = {
      pending: { label: '待付款', cls: 'border-turmeric text-turmeric' },
      paid: { label: '已付款', cls: 'border-pine text-pine' },
      failed: { label: '付款失敗', cls: 'border-rouge text-rouge' },
    };

    // SQLite datetime('now') 為 UTC 且無時區標記
    function formatDate(value) {
      if (!value) return '';
      var d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : value.replace(' ', 'T') + 'Z');
      if (isNaN(d)) return value;
      return d.toLocaleString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
    }

    onMounted(async function () {
      try {
        const res = await apiFetch('/api/orders');
        orders.value = res.data.orders;
      } catch (e) {
        orders.value = [];
      } finally {
        loading.value = false;
      }
    });

    return { orders, loading, statusMap, formatDate };
  }
});

if (Auth.requireAuth()) app.mount('#app');
