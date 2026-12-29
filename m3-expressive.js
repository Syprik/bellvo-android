/* bellvo · Android — M3 Expressive Enhancements (v2.2.0)
   1. Haptic feedback (navigator.vibrate)
   2. Dynamic Top App Bar on scroll
   3. Deterministic tonal subject badges
   4. Stagger entrance animations on task cards
   5. Swipe-to-complete / swipe-to-tomorrow on task cards
   6. Material Bottom Sheet picker for #setTheme & #tasksModeSelect */
(function () {
  'use strict';

  // --- 1. Haptic feedback ---
  function haptic(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) { /* noop */ }
  }
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-act="done"]')) haptic([10, 20, 12]);
    else if (t.closest('.dock-add-btn, .btn-main')) haptic(12);
    else if (t.closest('.nav-btn, .seg-btn, .day-pill, .chip')) haptic(8);
  }, { passive: true });

  // --- 2. Dynamic Top App Bar on scroll ---
  function updateHeaderScroll() {
    var hdr = document.querySelector('header');
    if (!hdr) return;
    hdr.classList.toggle('is-scrolled', window.scrollY > 10);
  }
  window.addEventListener('scroll', updateHeaderScroll, { passive: true });

  // --- 3. Deterministic tonal subject badges ---
  var SUBJ_PALETTE_DARK = [
    ['rgba(83, 219, 201, 0.16)', '#7deee0'],
    ['rgba(147, 197, 253, 0.16)', '#a8d1ff'],
    ['rgba(196, 181, 253, 0.18)', '#d5c7ff'],
    ['rgba(253, 186, 116, 0.16)', '#ffd09c'],
    ['rgba(134, 239, 172, 0.16)', '#9ef5be'],
    ['rgba(249, 168, 212, 0.16)', '#ffbce0'],
    ['rgba(252, 211, 77, 0.15)', '#ffe082'],
    ['rgba(165, 243, 252, 0.15)', '#b2f5ff']
  ];
  var SUBJ_PALETTE_LIGHT = [
    ['#d2f1eb', '#005047'],
    ['#dbeafe', '#1e3a8a'],
    ['#ede9fe', '#4c1d95'],
    ['#ffedd5', '#9a3412'],
    ['#dcfce7', '#14532d'],
    ['#fce7f3', '#831843'],
    ['#fef9c3', '#713f12'],
    ['#cffafe', '#155e75']
  ];
  function hashText(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) {
      h = ((h << 5) - h) + str.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }
  function colorizeSubjectBadges() {
    var isLight = document.documentElement.getAttribute('data-theme') === 'light';
    var palette = isLight ? SUBJ_PALETTE_LIGHT : SUBJ_PALETTE_DARK;
    document.querySelectorAll('.task-subj-badge, #curDayTasks .badge-prio').forEach(function (el) {
      var label = (el.textContent || '').trim().toLowerCase();
      if (!label || label === 'в фокусе') return;
      var pair = palette[hashText(label) % palette.length];
      el.style.setProperty('--subj-bg', pair[0]);
      el.style.setProperty('--subj-fg', pair[1]);
    });
  }

  // --- 4 & 5. Stagger animations + Swipe gestures on task cards ---
  function enhanceTaskCards() {
    var list = document.getElementById('tasksList');
    if (!list) return;
    var cards = list.querySelectorAll('.task-card');
    cards.forEach(function (card, idx) {
      if (!card.dataset.m3Enhanced) {
        card.dataset.m3Enhanced = '1';
        card.classList.add('m3-stagger');
        card.style.setProperty('--stagger-idx', String(Math.min(idx, 8)));

        // Wrap card for swipe actions (only if not already wrapped)
        if (!card.parentElement.classList.contains('m3-swipe-wrap')) {
          var wrap = document.createElement('div');
          wrap.className = 'm3-swipe-wrap';
          var bg = document.createElement('div');
          bg.className = 'm3-swipe-bg';
          bg.innerHTML = '<span class="m3-swipe-label"></span>';
          card.parentNode.insertBefore(wrap, card);
          wrap.appendChild(bg);
          wrap.appendChild(card);
          attachSwipe(card, bg);
        }
      }
    });
  }

  function attachSwipe(card, bg) {
    var startX = 0, startY = 0, dx = 0, tracking = false, horizontal = null;
    var THRESHOLD = 84;
    var labelEl = bg.querySelector('.m3-swipe-label');

    card.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest('button, input, select, textarea, a, .task-more-menu')) return;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      horizontal = null;
      tracking = true;
      card.style.transition = 'none';
    }, { passive: true });

    card.addEventListener('pointermove', function (e) {
      if (!tracking) return;
      var moveX = e.clientX - startX;
      var moveY = e.clientY - startY;
      if (horizontal === null) {
        if (Math.abs(moveX) < 10 && Math.abs(moveY) < 10) return;
        horizontal = Math.abs(moveX) > Math.abs(moveY);
        if (!horizontal) { tracking = false; return; }
      }
      dx = Math.max(-130, Math.min(130, moveX));
      if (card.parentElement) card.parentElement.classList.add('is-swiping');
      card.style.transform = 'translateX(' + dx + 'px)';
      if (dx > 18) {
        bg.className = 'm3-swipe-bg is-complete';
        labelEl.textContent = '✓ выполнено';
      } else if (dx < -18) {
        bg.className = 'm3-swipe-bg is-tomorrow';
        labelEl.textContent = 'на завтра →';
      } else {
        bg.className = 'm3-swipe-bg';
        labelEl.textContent = '';
      }
    }, { passive: true });

    function finish() {
      if (!tracking) return;
      tracking = false;
      card.style.transition = 'transform 0.28s cubic-bezier(0.38, 1.21, 0.22, 1)';
      if (dx >= THRESHOLD) {
        haptic([10, 20, 12]);
        var doneBtn = card.querySelector('[data-act="done"]');
        if (doneBtn) doneBtn.click();
      } else if (dx <= -THRESHOLD) {
        haptic(12);
        var tmBtn = card.querySelector('[data-act="tomorrow"]');
        if (tmBtn) tmBtn.click();
      }
      card.style.transform = '';
      if (card.parentElement) card.parentElement.classList.remove('is-swiping');
      bg.className = 'm3-swipe-bg';
      labelEl.textContent = '';
      dx = 0;
    }
    card.addEventListener('pointerup', finish, { passive: true });
    card.addEventListener('pointercancel', finish, { passive: true });
  }

  // --- 6. Material Bottom Sheet picker for <select> ---
  var sheetEl = null;
  function ensureSheet() {
    if (sheetEl) return sheetEl;
    sheetEl = document.createElement('div');
    sheetEl.className = 'm3-sheet-overlay';
    sheetEl.innerHTML =
      '<div class="m3-sheet-box" role="dialog" aria-modal="true">' +
        '<div class="m3-sheet-handle"></div>' +
        '<div class="m3-sheet-title"></div>' +
        '<div class="m3-sheet-list"></div>' +
      '</div>';
    sheetEl.addEventListener('click', function (e) {
      if (e.target === sheetEl) closeSheet();
    });
    document.body.appendChild(sheetEl);
    return sheetEl;
  }
  function closeSheet() {
    if (sheetEl) sheetEl.classList.remove('active');
  }
  function openSelectSheet(select, title) {
    var sheet = ensureSheet();
    sheet.querySelector('.m3-sheet-title').textContent = title;
    var list = sheet.querySelector('.m3-sheet-list');
    list.innerHTML = '';
    Array.prototype.forEach.call(select.options, function (opt) {
      if (opt.hidden || opt.disabled) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'm3-sheet-opt' + (opt.value === select.value ? ' is-selected' : '');
      btn.innerHTML = '<span></span><span class="m3-sheet-radio" aria-hidden="true"></span>';
      btn.firstChild.textContent = opt.textContent;
      btn.addEventListener('click', function () {
        haptic(10);
        select.value = opt.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        closeSheet();
      });
      list.appendChild(btn);
    });
    requestAnimationFrame(function () { sheet.classList.add('active'); });
  }
  function bindSelectSheet(id, title) {
    var el = document.getElementById(id);
    if (!el || el.dataset.m3SheetBound) return;
    el.dataset.m3SheetBound = '1';

    // Обёртка с pointer-events: none на самом <select>, чтобы Android Chrome не открывал нативный пикер.
    if (!el.parentElement || !el.parentElement.classList.contains('m3-select-wrap')) {
      var wrap = document.createElement('div');
      wrap.className = 'm3-select-wrap' + (id === 'tasksModeSelect' ? ' is-inline' : '');
      wrap.setAttribute('role', 'button');
      wrap.setAttribute('tabindex', '0');
      wrap.setAttribute('aria-haspopup', 'listbox');
      wrap.setAttribute('aria-label', title);
      el.parentNode.insertBefore(wrap, el);
      wrap.appendChild(el);
      el.setAttribute('tabindex', '-1');

      var open = function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof el.blur === 'function') el.blur();
        haptic(8);
        openSelectSheet(el, title);
      };
      wrap.addEventListener('pointerdown', open);
      wrap.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
      });
      wrap.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') open(e);
      });
    }
  }

  function isIgnoredTimerMutation(mutations) {
    if (!mutations || !mutations.length) return false;
    return mutations.every(function (m) {
      var target = m.target && m.target.nodeType === 1 ? m.target : (m.target && m.target.parentElement);
      return !!(target && target.closest && target.closest('#timerDigits, #islandDigits, .m3-wavy-svg, .m3-circular-svg'));
    });
  }

  function runAll() {
    updateHeaderScroll();
    colorizeSubjectBadges();
    enhanceTaskCards();
    bindSelectSheet('setTheme', 'Тема оформления');
    bindSelectSheet('tasksModeSelect', 'Сортировка и режим');
  }

  document.addEventListener('DOMContentLoaded', function () {
    runAll();
    new MutationObserver(colorizeSubjectBadges).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    var timer = null;
    new MutationObserver(function (mutations) {
      if (isIgnoredTimerMutation(mutations)) return;
      clearTimeout(timer);
      timer = setTimeout(runAll, 45);
    }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheetEl && sheetEl.classList.contains('active')) closeSheet();
    });
  });
})();
