/* bellvo · Android (Material 3) — JS-надстройка */
(function () {
  'use strict';

  // --- Капсула «bellvo» полностью статична: отключаем всё, что её меняет ---
  window.checkTitleScroll = function () {};
  window.setCapsuleTitle = function () {};
  // Уведомления и таймер показываются обычным всплывающим окном (#toast), без анимации «острова».
  window.animateBrandState = function (notifying) {
    var c = document.getElementById('toast');
    var n = document.getElementById('brandNotice');
    var d = document.getElementById('brandDefault');
    if (!c) return;
    c.classList.toggle('is-notifying', !!notifying);
    if (d) d.setAttribute('aria-hidden', 'true');
    if (n) n.setAttribute('aria-hidden', String(!notifying));
    var u = document.getElementById('toastUndo');
    if (!notifying && u && !window.__m3KeepUndo) u.hidden = true;
  };

  // --- M3 ripple ---
  var RIPPLE_SEL = '.btn-main, .btn-act, .chip, .seg-btn, .nav-btn, .icon-btn, .dock-add-btn, .dock-settings-btn, .day-pill';
  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest && e.target.closest(RIPPLE_SEL);
    if (!el || el.disabled) return;
    var r = el.getBoundingClientRect();
    var size = Math.max(r.width, r.height) * 2;
    var s = document.createElement('span');
    s.className = 'm3-ripple';
    s.style.width = s.style.height = size + 'px';
    s.style.left = (e.clientX - r.left - size / 2) + 'px';
    s.style.top = (e.clientY - r.top - size / 2) + 'px';
    el.appendChild(s);
    setTimeout(function () { s.remove(); }, 600);
  }, { passive: true });

  // --- theme-color ---
  var THEME_COLORS = { dark: '#0e1514', light: '#f4fbf9', purple: '#121318', emerald: '#11140d', sunset: '#181210' };
  function syncThemeColor() {
    var t = document.documentElement.getAttribute('data-theme') || 'dark';
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', THEME_COLORS[t] || THEME_COLORS.dark);
  }
  new MutationObserver(syncThemeColor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  document.addEventListener('DOMContentLoaded', function () {
    syncThemeColor();

    var liquid = document.getElementById('setLiquid');
    if (liquid && liquid.closest('.settings-row')) liquid.closest('.settings-row').style.display = 'none';
    var themeLabel = document.querySelector('label[for="setTheme"]');
    if (themeLabel) themeLabel.textContent = 'тема оформления:';
    var names = { dark: 'тёмная бирюза', light: 'светлая', purple: 'индиго', emerald: 'оливка', sunset: 'терракота' };
    var sel = document.getElementById('setTheme');
    if (sel) Array.prototype.forEach.call(sel.options, function (o) { if (names[o.value]) o.textContent = names[o.value]; });

    var action = new URLSearchParams(location.search).get('action');
    if (action) {
      setTimeout(function () {
        try {
          if (action === 'add' && typeof openAddModal === 'function') openAddModal();
          else if ((action === 'tasks' || action === 'schedule') && typeof tab === 'function') {
            tab(action, document.querySelector('.nav-btn[data-tab="' + action + '"]'));
          }
        } catch (err) { /* не критично */ }
        history.replaceState(null, '', location.pathname);
      }, 900);
    }
  });

  // --- Установка PWA на Android (Chrome) ---
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var body = document.querySelector('#setModal .modal-body');
    if (!body || document.getElementById('installPwaBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'installPwaBtn';
    btn.className = 'btn-main';
    btn.textContent = 'установить приложение';
    btn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(function () { deferredPrompt = null; btn.remove(); });
    });
    body.insertBefore(btn, body.firstChild);
  });
  window.addEventListener('appinstalled', function () {
    var b = document.getElementById('installPwaBtn');
    if (b) b.remove();
    deferredPrompt = null;
  });
})();
