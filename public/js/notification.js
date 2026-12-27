const Notification = {
  _timeout: null,

  show(message, type = 'info') {
    const el = document.getElementById('notification-toast');
    if (!el) return;

    // 顏色由 CSS 主題決定（input.css 的 --toast-*，依 <body data-theme>）
    const types = ['success', 'error', 'warning', 'info'];
    el.dataset.type = types.includes(type) ? type : 'info';
    el.textContent = message;
    el.style.display = 'block';
    el.style.opacity = '1';

    if (this._timeout) clearTimeout(this._timeout);
    this._timeout = setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => { el.style.display = 'none'; }, 300);
    }, 3000);
  }
};
