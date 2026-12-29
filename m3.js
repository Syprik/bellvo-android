/* bellvo · Android (Material 3) — JS-надстройка */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var waveAnimationFrames = new WeakMap();
  var observedWaves = new WeakSet();
  var waveResizeObserver = typeof ResizeObserver === 'function'
    ? new ResizeObserver(function (entries) {
        entries.forEach(function (entry) {
          renderWavyProgress(entry.target, Number(entry.target.dataset.phase) || 0);
        });
      })
    : null;

  function ensureWavyProgress(element) {
    var svg = element.querySelector('.m3-wavy-svg');
    if (svg) return svg;
    if (element.dataset.value === undefined) {
      var initialValue = Number(element.getAttribute('aria-valuenow')) || 0;
      element.dataset.value = String(Math.max(0, Math.min(1, initialValue / 100)));
    }

    svg = document.createElementNS(SVG_NS, 'svg');
    svg.classList.add('m3-wavy-svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    var active = document.createElementNS(SVG_NS, 'path');
    active.classList.add('m3-wavy-active');
    active.setAttribute('fill', 'none');
    active.setAttribute('stroke-width', '4');
    active.setAttribute('stroke-linecap', 'round');
    active.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(active);

    var track = document.createElementNS(SVG_NS, 'line');
    track.classList.add('m3-wavy-track');
    track.setAttribute('stroke-width', '4');
    track.setAttribute('stroke-linecap', 'round');
    svg.appendChild(track);

    var stop = document.createElementNS(SVG_NS, 'circle');
    stop.classList.add('m3-wavy-stop');
    stop.setAttribute('r', '2');
    svg.appendChild(stop);
    element.appendChild(svg);

    if (waveResizeObserver && !observedWaves.has(element)) {
      waveResizeObserver.observe(element);
      observedWaves.add(element);
    }
    return svg;
  }

  function renderWavyProgress(element, phase) {
    var svg = ensureWavyProgress(element);
    var width = Math.max(0, Math.round(element.getBoundingClientRect().width));
    if (!width) return;

    var value = Math.max(0, Math.min(1, Number(element.dataset.value) || 0));
    var activeWidth = Math.min(Math.max(0, width - 10), width * value);
    var xEnd = Math.max(2, activeWidth - 2);
    var active = svg.querySelector('.m3-wavy-active');
    var track = svg.querySelector('.m3-wavy-track');
    var stop = svg.querySelector('.m3-wavy-stop');
    var trackX = activeWidth + 6;
    var pathData = '';
    var currentPhase = Number(phase) || 0;
    var waveY = function (x) {
      return 5 + 3 * Math.sin(((x + currentPhase) / 40) * Math.PI * 2);
    };

    for (var x = 2; x <= xEnd; x += 2) {
      pathData += (pathData ? ' L' : 'M') + x + ' ' + waveY(x);
    }
    if (xEnd > 2 && (xEnd - 2) % 2 !== 0) {
      pathData += ' L' + xEnd + ' ' + waveY(xEnd);
    }

    svg.setAttribute('viewBox', '0 0 ' + width + ' 10');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', '10');
    svg.style.width = width + 'px';
    svg.style.height = '10px';
    active.setAttribute('d', pathData);
    track.setAttribute('x1', String(trackX));
    track.setAttribute('y1', '5');
    track.setAttribute('x2', String(width - 4));
    track.setAttribute('y2', '5');
    track.style.display = trackX < width - 4 ? '' : 'none';
    stop.setAttribute('cx', String(width - 2));
    stop.setAttribute('cy', '5');
  }

  function startWavyAnimation(element) {
    if (waveAnimationFrames.has(element) || !window.requestAnimationFrame) return;
    var startedAt = performance.now();
    var initialPhase = Number(element.dataset.phase) || 0;
    function frame(timestamp) {
      if (!element.classList.contains('is-running')) {
        waveAnimationFrames.delete(element);
        return;
      }
      var phase = (initialPhase + ((timestamp - startedAt) / 1800 * 40)) % 40;
      element.dataset.phase = String(phase);
      renderWavyProgress(element, phase);
      waveAnimationFrames.set(element, window.requestAnimationFrame(frame));
    }
    waveAnimationFrames.set(element, window.requestAnimationFrame(frame));
  }

  function stopWavyAnimation(element) {
    var frame = waveAnimationFrames.get(element);
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    waveAnimationFrames.delete(element);
  }

  function getCircularConfig(element) {
    var size = Math.max(1, Number(element.dataset.size) || 44);
    var center = size / 2;
    return {
      size: size,
      center: center,
      radius: Math.max(1, Number(element.dataset.radius) || (size === 260 ? 112 : 18)),
      strokeWidth: Math.max(1, Number(element.dataset.strokeWidth) || (size === 260 ? 16 : 8)),
      visualGap: Math.max(0, Number(element.dataset.visualGap) || (size === 260 ? 8 : 4))
    };
  }

  function ensureCircularProgress(element) {
    var svg = element.querySelector('.m3-circular-svg');
    if (svg) return svg;

    var config = getCircularConfig(element);
    svg = document.createElementNS(SVG_NS, 'svg');
    svg.classList.add('m3-circular-svg');
    svg.setAttribute('viewBox', '0 0 ' + config.size + ' ' + config.size);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    var group = document.createElementNS(SVG_NS, 'g');
    svg.appendChild(group);

    var track = document.createElementNS(SVG_NS, 'circle');
    track.classList.add('m3-circular-track');
    track.setAttribute('cx', config.center);
    track.setAttribute('cy', config.center);
    track.setAttribute('r', config.radius);
    track.setAttribute('stroke-width', config.strokeWidth);
    track.setAttribute('stroke-linecap', 'round');
    group.appendChild(track);

    var active = document.createElementNS(SVG_NS, 'circle');
    active.classList.add('m3-circular-active');
    active.setAttribute('cx', config.center);
    active.setAttribute('cy', config.center);
    active.setAttribute('r', config.radius);
    active.setAttribute('stroke-width', config.strokeWidth);
    active.setAttribute('stroke-linecap', 'round');
    group.appendChild(active);

    element.appendChild(svg);
    return svg;
  }

  function renderCircularProgress(element) {
    var svg = ensureCircularProgress(element);
    var config = getCircularConfig(element);
    var circumference = 2 * Math.PI * config.radius;
    var gapCenter = config.strokeWidth + config.visualGap;
    var gapDeg = gapCenter / circumference * 360;
    var value = Math.max(0, Math.min(1, Number(element.dataset.value) || 0));
    var active = svg.querySelector('.m3-circular-active');
    var track = svg.querySelector('.m3-circular-track');
    var rawActive = circumference * value - gapCenter;
    var rawTrack = circumference * (1 - value) - gapCenter;
    var previousValue = element.dataset.circularRenderedValue;
    var shouldSnap = previousValue !== undefined && Math.abs(value - Number(previousValue)) > 0.15;

    if (shouldSnap) element.classList.add('m3-circular-snap');

    active.style.display = rawActive <= 2 ? 'none' : '';
    track.style.display = rawTrack <= 2 ? 'none' : '';
    active.style.transform = 'rotate(' + (-90 + gapDeg / 2) + 'deg)';
    track.style.transform = 'rotate(' + (-90 + value * 360 + gapDeg / 2) + 'deg)';

    if (rawActive > 2) {
      active.setAttribute('stroke-dasharray', rawActive + ' ' + circumference);
      active.setAttribute('stroke-dashoffset', '0');
    }
    if (rawTrack > 2) {
      track.setAttribute('stroke-dasharray', rawTrack + ' ' + circumference);
      track.setAttribute('stroke-dashoffset', '0');
    }

    element.dataset.circularRenderedValue = String(value);
    if (shouldSnap) {
      void svg.getBoundingClientRect().width;
      window.requestAnimationFrame(function () {
        element.classList.remove('m3-circular-snap');
      });
    }
  }

  function upgradeCircularLoaders(root) {
    root.querySelectorAll('.ai-inline-spinner').forEach(function (element) {
      element.classList.add('m3-circular-progress', 'm3-circular-loader', 'is-indeterminate');
      if (element.dataset.value === undefined) element.dataset.value = '0.68';
      if (element.getAttribute('aria-valuenow') === null) element.setAttribute('aria-valuenow', '68');
      ensureCircularProgress(element);
      renderCircularProgress(element);
    });
    root.querySelectorAll('.m3-circular-progress').forEach(function (element) {
      ensureCircularProgress(element);
      renderCircularProgress(element);
    });
  }

  window.setM3Progress = function (element, value, options) {
    if (!element) return;
    var clamped = Math.max(0, Math.min(1, Number(value) || 0));

    if (element.classList.contains('m3-wavy-progress')) {
      element.dataset.value = String(clamped);
      element.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
      element.style.setProperty('--m3-progress-value', (clamped * 100) + '%');
      var running = !!(options && options.running);
      var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      element.classList.toggle('is-running', running);
      renderWavyProgress(element, Number(element.dataset.phase) || 0);
      if (running && !reducedMotion) startWavyAnimation(element);
      else stopWavyAnimation(element);
      return;
    }

    if (element.classList.contains('m3-circular-progress')) {
      element.dataset.value = String(clamped);
      element.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
      element.classList.toggle('is-indeterminate', !!(options && options.indeterminate));
      renderCircularProgress(element);
      return;
    }

    if (options && options.indeterminate) {
      element.indeterminate = true;
      return;
    }
    element.indeterminate = false;
    element.value = clamped;
    element.style.setProperty('--m3-progress-value', (clamped * 100) + '%');
  };

  // --- Капсула «bellvo» полностью статична: отключаем всё, что её меняет ---
  window.checkTitleScroll = function () {};
  window.setCapsuleTitle = function () {};
  // Уведомления и таймер показываются обычным всплывающим окном (#toast), без анимации «острова».
  window.animateBrandState = function (notifying) {
    var c = document.getElementById('toast');
    var n = document.getElementById('brandNotice');
    var d = document.getElementById('brandDefault');
    if (!c) return;
    if (notifying && n) {
      var noticeWidth = Math.ceil(n.scrollWidth + 28);
      var maxWidth = Math.max(116, window.innerWidth - 32);
      c.style.setProperty('--toast-notice-width', Math.min(Math.max(136, noticeWidth), maxWidth) + 'px');
    }
    c.classList.toggle('is-notifying', !!notifying);
    if (d) d.setAttribute('aria-hidden', String(!!notifying));
    if (n) n.setAttribute('aria-hidden', String(!notifying));
    var u = document.getElementById('toastUndo');
    if (!notifying && u && !window.__m3KeepUndo) u.hidden = true;
  };

  var GLYPH_MAP = [
    ['❖', 'school'], ['↻', 'refresh'], ['✎', 'edit'], ['✕', 'close'],
    ['▾', 'expand_more'], ['☁', 'cloud_sync'], ['⚡', 'bolt'],
    ['✨', 'auto_awesome'], ['🔄', 'sync'], ['📅', 'calendar_month'],
    ['🔥', 'local_fire_department']
  ];
  var symbolFontReady = false;

  function makeCloseIcon() {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.classList.add('m3-close-icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', 'M18 6 6 18M6 6l12 12');
    svg.appendChild(path);
    return svg;
  }

  function makeInlineSvg(className, pathD) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.classList.add('m3-inline-svg', className);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', pathD);
    svg.appendChild(path);
    return svg;
  }

  function makeFlameIcon() {
    return makeInlineSvg('m3-flame-icon', 'M13.5 2.2c.2 2.4-.7 4.4-2.1 5.9-.5.5-1 .9-1.6 1.2-.2-1-.6-1.9-1.3-2.6C6.9 8.6 6 10.9 6 13.4 6 17.6 8.9 21 12.6 21c3.4 0 5.9-2.8 5.9-6.6 0-3.5-1.8-7.4-5-12.2zm-.9 16.3c-1.8 0-3.1-1.4-3.1-3.3 0-1.1.5-2.1 1.3-2.9.2.8.6 1.4 1.2 1.8.4-.9.7-1.9.8-3 1.4 1.3 2.3 2.9 2.3 4.3 0 1.8-1.1 3.1-2.5 3.1z');
  }

  function makeCloudIcon() {
    return makeInlineSvg('m3-cloud-icon', 'M6.5 19h11.3a4.2 4.2 0 0 0 .5-8.37A6 6 0 0 0 6.8 8.9 4.6 4.6 0 0 0 6.5 19z');
  }

  function isIgnoredTimerMutation(mutations) {
    if (!mutations || !mutations.length) return false;
    return mutations.every(function (m) {
      var target = m.target && m.target.nodeType === 1 ? m.target : (m.target && m.target.parentElement);
      return !!(target && target.closest && target.closest('#timerDigits, #islandDigits, .m3-wavy-svg, .m3-circular-svg'));
    });
  }

  function upgradeIcons(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = [];
    var node;
    while ((node = walker.nextNode())) {
      var parent = node.parentElement;
      if (!parent || /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(parent.tagName)) continue;
      var hasInlineIcon = node.nodeValue.indexOf('✕') !== -1 || node.nodeValue.indexOf('🔥') !== -1 || node.nodeValue.indexOf('☁') !== -1;
      var hasSymbol = symbolFontReady && GLYPH_MAP.some(function (pair) {
        return node.nodeValue.indexOf(pair[0]) !== -1;
      });
      if (hasInlineIcon || hasSymbol) {
        nodes.push(node);
      }
    }
    nodes.forEach(function (textNode) {
      var fragment = document.createDocumentFragment();
      textNode.nodeValue.split(/(❖|↻|✎|✕|▾|☁|⚡|✨|🔄|📅|🔥)/g).forEach(function (part) {
        var glyph = GLYPH_MAP.find(function (pair) { return pair[0] === part; });
        if (!glyph) {
          if (part) fragment.appendChild(document.createTextNode(part));
          return;
        }
        if (glyph[1] === 'close') {
          fragment.appendChild(makeCloseIcon());
        } else if (glyph[1] === 'local_fire_department') {
          fragment.appendChild(makeFlameIcon());
        } else if (glyph[1] === 'cloud_sync') {
          fragment.appendChild(makeCloudIcon());
        } else if (symbolFontReady) {
          var icon = document.createElement('span');
          icon.className = 'm3-sym';
          icon.setAttribute('aria-hidden', 'true');
          icon.textContent = glyph[1];
          fragment.appendChild(icon);
        } else {
          fragment.appendChild(document.createTextNode(part));
        }
      });
      if (textNode.parentNode) textNode.parentNode.replaceChild(fragment, textNode);
    });
  }

  function attachRipples(root) {
    var selector = '.btn-main, .btn-act, .chip, .seg-btn, .icon-btn, .nav-btn, .dock-add-btn, .dock-settings-btn, .day-pill';
    var expressiveSelector = '.btn-main, .btn-act, .icon-btn, .dock-add-btn, .dock-settings-btn, .chip, .day-pill, #btnRefreshAI';
    root.querySelectorAll(expressiveSelector).forEach(function (element) {
      element.classList.add('m3-expressive-shape');
    });
    root.querySelectorAll('.timer-adjust-row').forEach(function (group) {
      group.classList.add('m3-connected-button-group');
    });
    root.querySelectorAll(selector).forEach(function (element) {
      if (element.querySelector(':scope > md-ripple')) return;
      element.appendChild(document.createElement('md-ripple'));
    });
  }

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
    attachRipples(document.body);
    upgradeIcons(document.body);
    upgradeCircularLoaders(document.body);
    document.querySelectorAll('.m3-wavy-progress').forEach(function (element) {
      ensureWavyProgress(element);
      renderWavyProgress(element);
    });
    if (!waveResizeObserver) {
      window.addEventListener('resize', function () {
        document.querySelectorAll('.m3-wavy-progress').forEach(function (element) {
          renderWavyProgress(element, Number(element.dataset.phase) || 0);
        });
      });
    }
    document.fonts.load('400 24px "Material Symbols Rounded"', 'school').then(function (fonts) {
      symbolFontReady = fonts.length > 0;
      if (symbolFontReady) upgradeIcons(document.body);
    }).catch(function (error) {
      console.warn('[M3] Material Symbols font unavailable; keeping text icons.', error);
    });

    var observerTimer = null;
    new MutationObserver(function (mutations) {
      if (isIgnoredTimerMutation(mutations)) return;
      clearTimeout(observerTimer);
      observerTimer = setTimeout(function () {
        upgradeIcons(document.body);
        upgradeCircularLoaders(document.body);
        attachRipples(document.body);
      }, 60);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });

    var themeLabel = document.querySelector('label[for="setTheme"]');
    if (themeLabel) themeLabel.textContent = 'тема оформления:';
    var names = {
      dark: 'Material Бирюза',
      light: 'Material Фарфор',
      purple: 'Material Индиго',
      emerald: 'Material Шалфей',
      sunset: 'Material Терракота'
    };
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
