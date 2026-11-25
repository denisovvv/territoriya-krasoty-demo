/*
 * Вариант 5 — «Шёлк»: контент главной поверх WebGL-шёлка (silk.js).
 */
(function () {
  'use strict';

  var TK = window.TK;
  if (!TK) return;
  var motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = motionPreference.matches;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Шапка становится плотной при прокрутке
  var header = $('.site-header--clear');
  function onScroll() { header.classList.toggle('is-solid', scrollY > 40); }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function initGalleryViewer() {
    var viewer = $('.contact-viewer');
    if (!viewer || typeof viewer.showModal !== 'function') return;
    var photos = $$('.contact-gallery__photo, [data-document-scan]', viewer.parentElement);
    if (!photos.length) return;
    var stage = $('.contact-viewer__stage', viewer);
    var image = $('img', stage);
    var counter = $('.contact-viewer__counter', viewer);
    var full = $('[data-document-full]', viewer);
    var title = $('[data-document-title]', viewer);
    var index = 0;
    var opener;
    var startTouch;

    function showPhoto(nextIndex) {
      index = (nextIndex + photos.length) % photos.length;
      image.src = photos[index].href;
      image.alt = $('img', photos[index]).alt || photos[index].textContent.trim();
      if (title) title.textContent = image.alt;
      if (full) full.href = photos[index].href;
      counter.textContent = (index + 1) + ' / ' + photos.length;
    }

    photos.forEach(function (photo, photoIndex) {
      photo.setAttribute('aria-haspopup', 'dialog');
      photo.addEventListener('click', function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        opener = photo;
        showPhoto(photoIndex);
        viewer.showModal();
      });
    });

    $$('[data-photo-step]', viewer).forEach(function (button) {
      button.addEventListener('click', function () {
        showPhoto(index + Number(button.dataset.photoStep));
      });
    });

    viewer.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      showPhoto(index + (event.key === 'ArrowLeft' ? -1 : 1));
    });

    viewer.addEventListener('close', function () {
      startTouch = null;
      if (opener) opener.focus({ preventScroll: true });
    });

    stage.addEventListener('touchstart', function (event) {
      startTouch = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });

    stage.addEventListener('touchend', function (event) {
      if (!startTouch) return;
      var endTouch = event.changedTouches[0];
      var dx = endTouch.clientX - startTouch.clientX;
      var dy = endTouch.clientY - startTouch.clientY;
      startTouch = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        showPhoto(index + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });

    stage.addEventListener('touchcancel', function () {
      startTouch = null;
    }, { passive: true });
  }

  initGalleryViewer();

  // Дальше — только главная; внутренние страницы рендерит общий app.js
  if (document.body.dataset.page !== 'home5') return;

  var P = TK.procedures;
  $('[data-count="total"]').textContent = P.length;

  // Строка разделов под атласом
  $('[data-cats]').innerHTML = TK.categories.map(function (c) {
    var list = P.filter(function (p) { return p.cat === c.id; });
    return '<a class="cat5" href="uslugi.html?cat=' + c.id + '">' + esc(c.name) + '<span>' + list.length + '</span></a>';
  }).join('');

  // Закреплённая карточка показывает позицию списка в центре экрана.
  function initShowcase(section, items) {
    if (!section || section.hidden || !items.length) return;

    var list = $('[data-show-list]', section);
    list.innerHTML = items.map(function (item, i) {
      return '<li class="show5__item" data-show="' + i + '"><h3>' + esc(item.name) + '</h3><p>' + esc(item.description) + '</p>' +
        (item.pending ? '<span class="ghost">' + esc(item.pending) + '</span>' : '') + '</li>';
    }).join('');
    var cards = $$('.show5__item', list);
    var showName = $('[data-show-name]', section);
    var showMeta = $('[data-show-meta]', section);
    var showIdx = $('[data-show-idx]', section);
    var showBar = $('[data-show-bar]', section);
    $('[data-show-total]', section).textContent = '/ ' + String(items.length).padStart(2, '0');
    var shown = -1;
    function setShow(i) {
      if (i === shown) return;
      shown = i;
      showName.textContent = items[i].name;
      showMeta.textContent = items[i].meta;
      showIdx.textContent = String(i + 1).padStart(2, '0');
      showBar.style.transform = 'scaleX(' + (i + 1) / items.length + ')';
      cards.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
      if (!reduce) {
        [showName, showMeta, showIdx].forEach(function (el) {
          el.classList.remove('is-swap');
          void el.offsetWidth;
          el.classList.add('is-swap');
        });
      }
    }
    setShow(0);
    if ('IntersectionObserver' in window) {
      var showIO = new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          if (e.isIntersecting) setShow(+e.target.getAttribute('data-show'));
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      cards.forEach(function (el) { showIO.observe(el); });
    }
  }
  var flagships = TK.devices.filter(function (d) { return d.flagship; }).map(function (d) {
    return { name: d.name, meta: d.maker + ' · ' + d.country, description: d.procedures, pending: d.pending };
  });
  initShowcase($('section[aria-labelledby="devices-title"]'), flagships);

  var popular = [
    { id: 'P19', description: 'Ультразвуковой лифтинг лица и тела.' },
    { name: 'Эндолифтинг', description: 'Лазерная подтяжка кожи. Зону процедуры врач подбирает на консультации.' },
    { id: 'P11', description: 'Радиочастотная процедура с микроиглами на аппарате Morpheus 8.' },
    { id: 'sketch', description: 'Массаж лица или тела насадкой с вращающимися роликами-«звёздочками».' },
    { id: 'P88', description: 'Аппаратная процедура сочетает вакуум, роликовый массаж и прогрев.' },
    { id: 'P63', description: 'Вакуумно-роликовый массаж тела в индивидуальном костюме.' },
    { id: 'P05', description: 'Аппаратный уход с вакуумным очищением и увлажнением кожи лица.' },
  ].map(function (item) {
    var procedure = P.find(function (p) { return p.id === item.id; });
    if (!procedure && !item.name) return null;
    return {
      name: procedure ? procedure.name : item.name,
      description: item.description,
      href: procedure ? 'uslugi.html?q=' + encodeURIComponent(procedure.name) : 'kontakty.html#zapis',
      action: procedure ? 'Смотреть в каталоге' : 'Записаться на консультацию',
    };
  }).filter(Boolean);

  function initPopular(items) {
    var track = $('.popular5');
    if (!track || !items.length) return;
    var stage = $('.popular5__stage', track);
    var list = $('[data-popular-cards]', stage);
    var position = $('[data-show-idx]', stage);
    var bar = $('[data-show-bar]', stage);
    $('[data-show-total]', stage).textContent = '/ ' + String(items.length).padStart(2, '0');
    bar.style.transform = 'scaleX(' + 1 / items.length + ')';
    list.innerHTML = items.map(function (item) {
      return '<li class="popular5__card"><h3>' + esc(item.name) + '</h3><p>' + esc(item.description) + '</p>' +
        '<p class="popular5__notice">Имеются противопоказания. Необходима консультация специалиста.</p>' +
        '<a class="pill5 pill5--line" href="' + esc(item.href) + '">' + esc(item.action) + '</a></li>';
    }).join('');

    var cards = $$('.popular5__card', list);
    var active = 0;
    cards[active].classList.add('is-on');
    track.style.setProperty('--popular-count', cards.length);
    track.classList.add('is-scrollable');

    var frame = 0;
    var step = 0;
    var stickyTop = 0;
    function update() {
      frame = 0;
      if (!step) return;
      var distance = stickyTop - track.getBoundingClientRect().top;
      var next = Math.max(0, Math.min(cards.length - 1, Math.floor(distance / step)));
      if (next === active) return;
      var focused = cards[active].contains(document.activeElement);
      list.classList.toggle('is-backward', next < active);
      cards[active].classList.remove('is-on');
      cards[next].classList.add('is-on');
      active = next;
      position.textContent = String(active + 1).padStart(2, '0');
      bar.style.transform = 'scaleX(' + (active + 1) / cards.length + ')';
      if (focused) $('a', cards[active]).focus({ preventScroll: true });
    }

    function scheduleUpdate() {
      if (step && !frame) frame = requestAnimationFrame(update);
    }

    function measure() {
      // В обычном списке нет дополнительной высоты для пролистывания.
      step = (parseFloat(getComputedStyle(track, '::after').height) || 0) / cards.length;
      stickyTop = parseFloat(getComputedStyle(stage).top) || 0;
      scheduleUpdate();
    }

    addEventListener('scroll', scheduleUpdate, { passive: true });
    addEventListener('resize', measure);
    motionPreference.addEventListener('change', measure);
    measure();
  }
  initPopular(popular);

  // Специалисты
  $('[data-team]').innerHTML = TK.specialists.map(function (s) {
    return '<article class="card5 person5" data-in>' +
      (s.portrait
        ? '<img class="specialist-portrait" src="' + esc(s.portrait) + '" alt="" loading="lazy" decoding="async">'
        : '<div class="ghost-media"><span>Фото — после согласия на публикацию</span></div>') +
      '<h3>' + esc(s.name) + '</h3><p class="person5__role">' + esc(s.role) + '</p>' +
      (s.focus ? '<p>' + esc(s.focus) + '.</p>' : '') +
      '<div class="person5__links">' +
      '<a href="mastera.html?master=' + encodeURIComponent(s.id) + '">Открыть профиль ›</a>' +
      '<a href="uslugi.html?level=' + s.level + '">Процедуры и цены ›</a></div></article>';
  }).join('');

  // Появление
  var els = $$('[data-in]');
  if (!('IntersectionObserver' in window) || reduce) {
    els.forEach(function (e) { e.classList.add('is-in'); });
    return;
  }
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (e, i) {
    // Лёгкая лесенка для соседних карточек
    e.style.transitionDelay = (e.closest('.cards2, .devices5') ? (i % 3) * 80 : 0) + 'ms';
    io.observe(e);
  });
})();
