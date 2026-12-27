const Notification = {
  _timeout: null,

  show(message, type = 'info') {
    const el = document.getElementById('notification-toast');
    if (!el) return;

    const colors = {
      success: 'bg-pine text-white',
      error: 'bg-rouge text-white',
      warning: 'bg-turmeric text-white',
      info: 'bg-ink text-white'
    };

    el.className = 'fixed top-20 right-4 z-[100] px-[18px] py-3 rounded-md text-sm shadow-[0_6px_20px_rgba(31,43,58,0.19)] transition-opacity duration-300 ' + (colors[type] || colors.info);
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
