const CartBadge = {
  _els() {
    return document.querySelectorAll('[data-cart-badge]');
  },
  set(count) {
    this._els().forEach(function (el) {
      el.textContent = count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  },
  refresh() {
    var self = this;
    return apiFetch('/api/cart').then(function (res) {
      if (res && res.data && res.data.items) self.set(res.data.items.length);
    }).catch(function () {});
  }
};

document.addEventListener('DOMContentLoaded', function () {
  const authNav = document.getElementById('auth-nav');
  const ordersLink = document.getElementById('orders-link');
  const menu = document.getElementById('site-menu');
  const menuToggle = document.getElementById('menu-toggle');

  if (menu && menuToggle) {
    menuToggle.addEventListener('click', function () {
      const open = menu.classList.toggle('hidden') === false;
      menu.classList.toggle('flex', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
    });
  }

  if (authNav) {
    if (Auth.isLoggedIn()) {
      const user = Auth.getUser();
      authNav.innerHTML = '';
      if (Auth.isAdmin()) {
        const admin = document.createElement('a');
        admin.href = '/admin/products';
        admin.className = 'text-rouge hover:text-rouge-dark transition-colors';
        admin.textContent = '後台管理';
        authNav.appendChild(admin);
      }
      const name = document.createElement('span');
      name.className = 'text-ink-soft';
      name.textContent = (user && user.name) || '';
      authNav.appendChild(name);
      const logout = document.createElement('button');
      logout.type = 'button';
      logout.className = 'text-ink-muted underline underline-offset-4 hover:text-rouge transition-colors';
      logout.textContent = '登出';
      logout.addEventListener('click', function () { Auth.logout(); });
      authNav.appendChild(logout);
    } else {
      authNav.innerHTML = '<a href="/login" class="bg-ink text-white px-[18px] py-2 rounded-md font-medium hover:bg-rouge transition-colors">登入</a>';
    }
  }

  if (ordersLink) {
    ordersLink.style.display = Auth.isLoggedIn() ? '' : 'none';
  }

  CartBadge.refresh();
});
