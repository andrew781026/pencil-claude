// 首次進站開場：按「進入花店」或「略過」（或 Esc）後記錄已看過，月頁向上翻起離場。
(function () {
  var intro = document.getElementById('intro');
  if (!intro || intro.classList.contains('hidden')) return;

  var primary = intro.querySelector('[data-intro-primary]');
  var lastFocus = document.activeElement;
  if (primary) primary.focus();

  function close() {
    if (intro.classList.contains('intro-leave')) return;
    try { localStorage.setItem('flower_intro_seen', '1'); } catch (e) { /* 無痕模式等情況：只是下次還會看到 */ }
    intro.classList.add('intro-leave');
    document.documentElement.classList.remove('intro-open');
    // 首頁 hero 直排字的逐字淡入在開場底下已播完：翻頁時重播，讓動態接續
    document.querySelectorAll('.ink-in').forEach(function (el) {
      el.classList.remove('ink-in');
      void el.offsetWidth;
      el.classList.add('ink-in');
    });
    var done = function () {
      intro.remove();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(done, reduce ? 250 : 750);
  }

  intro.querySelectorAll('[data-intro-close]').forEach(function (btn) {
    btn.addEventListener('click', close);
  });

  intro.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { close(); return; }
    // 焦點留在開場內
    if (e.key !== 'Tab') return;
    var focusables = intro.querySelectorAll('button');
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
})();
