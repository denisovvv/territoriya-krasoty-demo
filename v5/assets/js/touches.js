/*
 * Вариант 5 — «фишки» страниц. Один язык на весь вариант: латунный блик,
 * мягкий свет — как шёлк на фоне.
 *   · блик проходит по главному заголовку страницы;
 *   · белые карточки подсвечиваются под курсором, карточки специалистов наклоняются;
 *   · переключатель «Врач / Эстетист» — бегунок, цены перекатываются;
 *   · поиск в каталоге подсказывает названия процедур «машинкой»;
 *   · на месте фото — монограмма по первой букве имени;
 *   · копирование адреса, маршрут.
 * При prefers-reduced-motion остаётся только полезное: без анимаций.
 */
(function () {
  'use strict';

  var TK = window.TK;
  if (!TK) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- Блик по заголовку ---------- */
  if (!reduce) {
    $$('.s-hero__title, .page-head .s-title').forEach(function (h) {
      h.setAttribute('data-text', h.textContent.replace(/\s+/g, ' ').trim());
      h.classList.add('sheen5');
    });
  }

  /* ---------- Свет под курсором на белых карточках ---------- */
  var GLOW = '.card, .device-card, .card5, .master';
  if (fine && !reduce) {
    document.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest(GLOW);
      if (!c) return;
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  /* ---------- Наклон карточек специалистов ----------
     Карточка догоняет курсор с инерцией (сглаживание каждый кадр),
     а после ухода курсора так же мягко возвращается в покой. */
  if (fine && !reduce) {
    $$('.person5').forEach(function (card) {
      var s = { x: 0, y: 0, h: 0, tx: 0, ty: 0, th: 0 };
      var raf = 0;
      function frame() {
        s.x += (s.tx - s.x) * 0.075;
        s.y += (s.ty - s.y) * 0.075;
        s.h += (s.th - s.h) * 0.06;
        card.style.transform = 'perspective(1200px) rotateX(' + (-s.y * 7).toFixed(3) + 'deg) rotateY(' +
          (s.x * 9).toFixed(3) + 'deg) translateY(' + (-4 * s.h).toFixed(2) + 'px)';
        var rest = !s.th && Math.abs(s.x) < 0.002 && Math.abs(s.y) < 0.002 && s.h < 0.01;
        if (rest) {
          raf = 0;
          card.classList.remove('is-tilt');
          card.style.transform = '';
          return;
        }
        raf = requestAnimationFrame(frame);
      }
      function run() {
        card.classList.add('is-tilt');
        if (!raf) raf = requestAnimationFrame(frame);
      }
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        s.tx = (e.clientX - r.left) / r.width - 0.5;
        s.ty = (e.clientY - r.top) / r.height - 0.5;
        s.th = 1;
        run();
      });
      card.addEventListener('pointerleave', function () {
        s.tx = 0;
        s.ty = 0;
        s.th = 0;
        run();
      });
    });
  }

  /* ---------- Монограммы вместо фото ---------- */
  $$('.master, .person5').forEach(function (m) {
    var name = $('.master__name, h3', m);
    var media = $('.ghost-media', m);
    if (!name || !media || $('.mono5', media)) return;
    media.classList.add('has-mono');
    media.insertAdjacentHTML('afterbegin', '<b class="mono5" aria-hidden="true">' + esc(name.textContent.trim().charAt(0)) + '</b>');
  });

  /* ---------- Поиск в каталоге подсказывает процедуры ---------- */
  var search = $('[data-search]');
  if (search && !reduce) {
    var base = search.getAttribute('placeholder');
    var pool = TK.procedures
      .map(function (p) { return p.name; })
      .filter(function (n) { return n.length <= 26; });
    pool.sort(function () { return Math.random() - 0.5; });
    var qi = 0, ci = 0, dir = 1, timer = null;
    var typeTick = function () {
      if (document.activeElement === search || search.value) {
        search.setAttribute('placeholder', base);
        timer = setTimeout(typeTick, 1200);
        return;
      }
      var word = pool[qi % pool.length];
      ci += dir;
      search.setAttribute('placeholder', 'Например: ' + word.slice(0, ci) + (dir > 0 ? '▏' : ''));
      var wait = dir > 0 ? 60 : 28;
      if (dir > 0 && ci >= word.length) { dir = -1; wait = 1600; }
      else if (dir < 0 && ci <= 0) { dir = 1; qi++; wait = 400; }
      timer = setTimeout(typeTick, wait);
    };
    timer = setTimeout(typeTick, 1800);
  }

  /* ---------- Адрес: копирование ---------- */
  $$('[data-copy]').forEach(function (b) {
    var label = b.textContent;
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy');
      var done = function () {
        b.textContent = 'Адрес скопирован';
        b.classList.add('is-done');
        setTimeout(function () { b.textContent = label; b.classList.remove('is-done'); }, 1800);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, function () {});
      } else {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (err) { /* нет доступа к буферу */ }
        ta.remove();
      }
    });
  });
})();
