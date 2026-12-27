const { createApp, ref, computed, onMounted } = Vue;

createApp({
  setup() {
    const products = ref([]);
    const pagination = ref({ total: 0, page: 1, limit: 9, totalPages: 0 });
    const loading = ref(true);
    const fallbackImage = '/images/lily-box.jpg';

    const featured = computed(function () {
      return products.value.slice(0, 3);
    });

    const seasonal = computed(function () {
      return products.value.find(function (p) { return p.name.indexOf('季節鮮花訂閱') !== -1; }) || null;
    });

    async function loadProducts(page) {
      page = page || 1;
      loading.value = true;
      try {
        const res = await apiFetch('/api/products?page=' + page + '&limit=9');
        products.value = res.data.products.map(function (p) {
          p._adding = false;
          return p;
        });
        pagination.value = res.data.pagination;
      } catch (e) {
        products.value = [];
      } finally {
        loading.value = false;
      }
    }

    function goToPage(page) {
      loadProducts(page).then(function () {
        var el = document.getElementById('products');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    function productUrl(product) {
      return '/products/' + product.id;
    }

    function shortNote(product) {
      var text = (product.description || '').split(/[，。]/)[0];
      return text.length > 22 ? text.slice(0, 22) + '…' : text;
    }

    async function addToCart(product) {
      if (product._adding) return;
      product._adding = true;
      try {
        await apiFetch('/api/cart', {
          method: 'POST',
          body: JSON.stringify({ productId: product.id, quantity: 1 })
        });
        Notification.show('已加入購物車：' + product.name, 'success');
        CartBadge.refresh();
      } catch (e) {
        Notification.show('加入購物車失敗，請再試一次', 'error');
      } finally {
        product._adding = false;
      }
    }

    onMounted(function () {
      loadProducts(1);
    });

    return {
      products, pagination, loading, featured, seasonal, fallbackImage,
      loadProducts, goToPage, productUrl, shortNote, addToCart
    };
  }
}).mount('#app');
