// Splash：頁面腳本執行完（Vue 已掛載）後淡出並移除。
// 若 Vue 載入失敗，最多 8 秒後也會移除，避免永遠擋住頁首頁尾。
(function () {
  var splash = document.getElementById('splash');
  if (!splash) return;

  function hide() {
    if (!splash || !splash.isConnected) return;
    splash.classList.add('splash-hide');
    splash.setAttribute('aria-hidden', 'true');
    setTimeout(function () { splash.remove(); }, 400);
  }

  var app = document.getElementById('app');
  if (!app || app.hasAttribute('data-v-app')) {
    hide();
  } else {
    var timer = setInterval(function () {
      if (app.hasAttribute('data-v-app')) { clearInterval(timer); hide(); }
    }, 50);
    setTimeout(function () { clearInterval(timer); hide(); }, 8000);
  }
})();
