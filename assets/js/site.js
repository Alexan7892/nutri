/* NUTRI — интерактив. Без зависимостей, без сборки.
   Всё построено на прогрессивном улучшении: если JS не загрузился, сайт и контент работают. */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- 1. Появление блоков при скролле ---------- */
  function initReveal() {
    var items = $$('.reveal, .reveal-left, .reveal-scale, .reveal-mask');
    if (!items.length) return;

    // Авто-задержка для элементов внутри одной группы
    $$('[data-stagger]').forEach(function (group) {
      var step = parseInt(group.getAttribute('data-stagger'), 10) || 70;
      $$(':scope > .reveal, :scope > .reveal-scale, :scope > .reveal-left', group).forEach(function (el, i) {
        if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', (i * step) + 'ms');
      });
    });

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    items.forEach(function (el) {
      // Если блок уже в зоне видимости при загрузке — показываем сразу
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add('is-in');
      } else {
        io.observe(el);
      }
    });
  }

  /* ---------- 2. Шапка: «прилипание» и скрытие при скролле вниз ---------- */
  function initHeader() {
    var header = $('.site-header');
    if (!header) return;
    var lastY = window.scrollY;
    var ticking = false;

    function update() {
      var y = window.scrollY;
      header.classList.toggle('is-stuck', y > 8);
      if (!reduceMotion) {
        if (y > 420 && y > lastY + 4) {
          header.classList.add('is-hidden');
        } else if (y < lastY - 4 || y < 180) {
          header.classList.remove('is-hidden');
        }
      }
      lastY = y;
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });

    update();
  }

  /* ---------- 3. Мобильное меню ---------- */
  function initMenu() {
    var burger = $('.burger');
    var menu = $('.mobile-menu');
    if (!burger || !menu) return;

    function setOpen(open) {
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.classList.toggle('is-locked', open);
      if (open) {
        var first = menu.querySelector('a, button');
        if (first) first.focus({ preventScroll: true });
      } else {
        burger.focus({ preventScroll: true });
      }
    }

    burger.addEventListener('click', function () {
      setOpen(!menu.classList.contains('is-open'));
    });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) setOpen(false);
      // Простая «ловушка» фокуса внутри открытого меню
      if (e.key === 'Tab' && menu.classList.contains('is-open')) {
        var focusables = $$('a, button', menu).filter(function (el) { return el.offsetParent !== null; });
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // Закрываем меню при переходе на широкий экран
    window.matchMedia('(min-width: 1000px)').addEventListener('change', function (e) {
      if (e.matches && menu.classList.contains('is-open')) setOpen(false);
    });

    setOpen(false);
  }

  /* ---------- 4. Аккордеон FAQ ---------- */
  function initFaq() {
    $$('.faq__item').forEach(function (item) {
      var btn = $('.faq__q', item);
      if (!btn) return;
      btn.addEventListener('click', function () {
        var open = item.classList.contains('is-open');
        // Раскрываем только один пункт в пределах списка
        var list = item.parentElement;
        if (list) {
          $$('.faq__item.is-open', list).forEach(function (other) {
            if (other !== item) {
              other.classList.remove('is-open');
              var q = $('.faq__q', other);
              if (q) q.setAttribute('aria-expanded', 'false');
            }
          });
        }
        item.classList.toggle('is-open', !open);
        btn.setAttribute('aria-expanded', !open ? 'true' : 'false');
      });
    });
  }

  /* ---------- 5. Счётчики ---------- */
  function initCounters() {
    var els = $$('[data-count]');
    if (!els.length) return;

    function run(el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var suffix = el.getAttribute('data-suffix') || '';
      var prefix = el.getAttribute('data-prefix') || '';
      if (isNaN(target)) return;
      if (reduceMotion) { el.textContent = prefix + target + suffix; return; }
      var dur = 1400;
      var start = performance.now();
      function tick(now) {
        var p = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        var value = target * eased;
        el.textContent = prefix + (target % 1 === 0 ? Math.round(value) : value.toFixed(1)) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 6. Лёгкий 3D-наклон карточек ---------- */
  function initTilt() {
    if (reduceMotion) return;
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fine) return;

    $$('[data-tilt]').forEach(function (el) {
      var max = 6;
      var raf = null;
      function onMove(e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          el.style.transform = 'perspective(900px) rotateX(' + (-py * max) + 'deg) rotateY(' + (px * max) + 'deg) translateY(-4px)';
          raf = null;
        });
      }
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', function () {
        el.style.transform = '';
      });
    });
  }

  /* ---------- 7. Прогресс чтения (фолбэк для браузеров без scroll-driven) ---------- */
  function initReadingProgress() {
    var bar = $('.reading-progress span');
    if (!bar) return;
    var supportsSDA = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'));
    if (supportsSDA || reduceMotion) return;

    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      bar.style.transform = 'scaleX(' + p + ')';
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- 8. Активное оглавление статьи ---------- */
  function initToc() {
    var toc = $('.toc');
    if (!toc) return;
    var links = $$('a[href^="#"]', toc);
    if (!links.length) return;
    var map = {};
    var targets = [];
    links.forEach(function (link) {
      var id = link.getAttribute('href').slice(1);
      var el = document.getElementById(id);
      if (el) { map[id] = link; targets.push(el); }
    });
    if (!targets.length || !('IntersectionObserver' in window)) return;

    var headerOffset = 110;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          links.forEach(function (l) { l.classList.remove('is-active'); });
          var active = map[entry.target.id];
          if (active) active.classList.add('is-active');
        }
      });
    }, { rootMargin: '-' + headerOffset + 'px 0px -65% 0px', threshold: 0 });
    targets.forEach(function (t) { io.observe(t); });
  }

  /* ---------- 9. Кнопка «Скопировать ссылку» ---------- */
  function initCopy() {
    $$('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var text = btn.getAttribute('data-copy') || window.location.href;
        var done = function () {
          var original = btn.getAttribute('data-label') || btn.textContent;
          btn.setAttribute('data-label', original);
          btn.textContent = 'Ссылка скопирована';
          setTimeout(function () { btn.textContent = original; }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(function () {});
        } else {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); done(); } catch (e) {}
          document.body.removeChild(ta);
        }
      });
    });
  }

  /* ---------- 10. Форма заявки (AJAX) ---------- */
  function initLeadForm() {
    var form = $('[data-lead-form]');
    if (!form) return;
    var status = $('.form__status', form);
    var button = $('button[type="submit"]', form);
    var demo = form.hasAttribute('data-lead-demo');

    function show(kind, text) {
      if (!status) return;
      status.className = 'form__status form__status--' + kind + ' is-visible';
      status.textContent = text;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (button && button.disabled) return;

      // Клиентская валидация
      var invalid = null;
      $$('[required]', form).forEach(function (input) {
        var field = input.closest('.field');
        var empty = !input.value.trim();
        if (field) field.classList.toggle('field--error', empty);
        if (empty && !invalid) invalid = input;
      });
      if (invalid) { invalid.focus(); show('err', 'Заполните обязательные поля.'); return; }

      // Демо-режим (статическая версия на GitHub Pages): проверяем поля, но никуда не отправляем
      if (demo) {
        show('ok', 'Проверка пройдена — но это демо-версия на GitHub Pages: отправка пока отключена. Напишите мне в Telegram, отвечу лично.');
        return;
      }

      var data = new FormData(form);
      if (button) { button.disabled = true; button.dataset.label = button.textContent; button.textContent = 'Отправляем…'; }

      fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { 'Accept': 'application/json', 'X-Requested-With': 'fetch' }
      })
        .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Ошибка ответа сервера' }; }); })
        .then(function (res) {
          if (res && res.ok) {
            show('ok', res.message || 'Спасибо! Сообщение отправлено — отвечу в течение дня.');
            form.reset();
          } else {
            show('err', (res && res.error) || 'Не удалось отправить. Напишите мне в Telegram — так быстрее.');
          }
        })
        .catch(function () {
          show('err', 'Нет связи с сервером. Напишите мне в Telegram — так быстрее.');
        })
        .finally(function () {
          if (button) { button.disabled = false; button.textContent = button.dataset.label || 'Отправить'; }
        });
    });
  }

  /* ---------- 10b. Клиентский поиск и фильтр (статическая версия) ---------- */
  function initStaticFilter() {
    var indexEl = document.getElementById('nutri-search-index');
    if (!indexEl) return;

    // Карточки блога или каталога
    var cards = $$('.posts .post-card, .catalog-grid .product-card');
    if (!cards.length) return;

    var isCatalog = cards[0].classList.contains('product-card');
    var noun = isCatalog
      ? function (n) { return n === 1 ? 'позиция' : (n >= 2 && n <= 4 ? 'позиции' : 'позиций'); }
      : function (n) { return n === 1 ? 'статья' : (n >= 2 && n <= 4 ? 'статьи' : 'статей'); };

    var form = $('.blog-tools .search-form');
    var input = form ? form.querySelector('input[name="q"]') : null;
    var summary = document.getElementById('filter-summary');
    var empty = document.getElementById('filter-empty');

    // Перехватываем только фильтры по категориям (они на ?category=),
    // ссылки на отдельные страницы категорий работают как обычные переходы.
    var filters = $$('.blog-tools .filter').filter(function (f) {
      return /[?&]category=/.test(f.getAttribute('href') || '');
    });

    function params() {
      var p = new URLSearchParams(location.search);
      return { q: (p.get('q') || '').trim(), cat: (p.get('category') || '').trim() };
    }

    function normalize(s) {
      return (s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
    }

    function apply(push) {
      var state = params();
      var words = normalize(state.q).split(' ').filter(Boolean);
      var shown = 0;

      cards.forEach(function (card) {
        var hay = normalize(card.getAttribute('data-q'));
        var cat = card.getAttribute('data-cat') || '';
        var okQ = words.every(function (w) { return hay.indexOf(w) !== -1; });
        var okC = !state.cat || cat === state.cat;
        var ok = okQ && okC;
        card.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });

      filters.forEach(function (f) {
        var href = f.getAttribute('href') || '';
        var m = href.match(/[?&]category=([^&]+)/);
        var fcat = m ? decodeURIComponent(m[1]) : '';
        f.classList.toggle('is-active', fcat === state.cat && (fcat !== '' || state.cat === ''));
      });

      if (summary) {
        if (state.q || state.cat) {
          var parts = [];
          if (state.q) parts.push('по запросу «' + state.q + '»');
          if (state.cat) {
            var activeF = filters.filter(function (f) { return f.classList.contains('is-active'); })[0];
            if (activeF) parts.push('в разделе «' + activeF.textContent.replace(/\s*\d+\s*$/, '').trim() + '»');
          }
          summary.textContent = 'Найдено ' + shown + ' ' + noun(shown) +
            (parts.length ? ' ' + parts.join(' ') : '') + '.';
          summary.hidden = false;
        } else {
          summary.hidden = true;
        }
      }

      if (empty) empty.hidden = shown !== 0;

      if (push) {
        var url = location.pathname;
        var qs = new URLSearchParams();
        if (state.q) qs.set('q', state.q);
        if (state.cat) qs.set('category', state.cat);
        var str = qs.toString();
        history.replaceState(null, '', url + (str ? '?' + str : '') + location.hash);
      }
    }

    // Фильтр по категориям работает через историю браузера
    filters.forEach(function (f) {
      f.addEventListener('click', function (e) {
        e.preventDefault();
        var m = (f.getAttribute('href') || '').match(/[?&]category=([^&]+)/);
        var cat = m ? decodeURIComponent(m[1]) : '';
        var qs = new URLSearchParams(location.search);
        if (cat) { qs.set('category', cat); } else { qs.delete('category'); }
        history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs.toString() : ''));
        apply(false);
      });
    });

    if (form && input) {
      var timer = null;
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var qs = new URLSearchParams(location.search);
        if (input.value.trim()) { qs.set('q', input.value.trim()); } else { qs.delete('q'); }
        history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs.toString() : ''));
        apply(false);
      });
      input.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          var qs = new URLSearchParams(location.search);
          if (input.value.trim()) { qs.set('q', input.value.trim()); } else { qs.delete('q'); }
          history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs.toString() : ''));
          apply(false);
        }, 180);
      });
    }

    // Подставляем значение из адреса в поле поиска и применяем фильтр
    var initial = params();
    if (input && initial.q) input.value = initial.q;
    apply(false);
  }

  /* ---------- 11. Бесконечная бегущая строка ---------- */
  function initMarquee() {
    $$('.marquee').forEach(function (marquee) {
      var track = $('.marquee__track', marquee);
      if (!track || marquee.querySelectorAll('.marquee__track').length > 1) return;
      if (reduceMotion) return;
      var clone = track.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      marquee.appendChild(clone);
    });
  }

  /* ---------- 12. Подсветка текущего раздела в меню при скролле лендинга ---------- */
  function initScrollSpy() {
    var links = $$('.nav__link[href^="/#"], .nav__link[href^="#"]');
    if (links.length < 2 || !('IntersectionObserver' in window)) return;

    var map = {};
    var sections = [];
    links.forEach(function (link) {
      var href = link.getAttribute('href');
      var id = href.replace(/^\/?#/, '');
      if (!id) return;
      var el = document.getElementById(id);
      if (el) { map[id] = link; sections.push(el); }
    });
    if (!sections.length) return;

    var onHome = location.pathname === '/' || location.pathname === '/index.php';
    if (!onHome) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (l) { l.classList.remove('is-current'); });
        var id = entry.target.id;
        // hero (#top) — сбрасываем подсветку, ссылки на него в меню нет
        if (id === 'top') return;
        var link = map[id];
        if (link) link.classList.add('is-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    var hero = document.querySelector('.hero');
    if (hero) io.observe(hero);
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ---------- Запуск ---------- */
  function boot() {
    initReveal();
    initHeader();
    initMenu();
    initFaq();
    initCounters();
    initTilt();
    initReadingProgress();
    initToc();
    initCopy();
    initLeadForm();
    initStaticFilter();
    initMarquee();
    initScrollSpy();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
