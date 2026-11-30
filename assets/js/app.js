(function () {
  'use strict';

  var TK = window.TK;
  var showEquipmentTab = TK.showEquipmentTab !== false;
  var page = document.body.getAttribute('data-page');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Утилиты ---------- */

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function photoGallery(photos) {
    return '<div class="photo-gallery">' + photos.map(function (photo) {
      var src = esc(photo.src);
      return '<a href="' + src + '" target="_blank" rel="noopener">' +
        '<img src="' + src + '" alt="' + esc(photo.alt) + '" loading="lazy" decoding="async"></a>';
    }).join('') + '</div>';
  }

  function plural(n, forms) {
    var a = Math.abs(n) % 100;
    var b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }

  function priceHTML(p, level) {
    var v = p[level];
    if (v == null) return null;
    var maximum = p[level + 'Max'];
    return (p.from === true || p.from === level ? '<small>от</small> ' : '') +
      fmt(v) + (maximum != null ? '–' + fmt(maximum) : '') + ' ₽';
  }

  function norm(s) {
    return String(s).toLowerCase().replace(/ё/g, 'е').replace(/₂/g, '2');
  }

  var icons = {
    arrow: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg>',
    close: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg>',
  };

  var P = TK.procedures;
  var catById = {};
  TK.categories.forEach(function (c) {
    catById[c.id] = c;
  });
  var zoneById = {};
  ['face', 'body'].forEach(function (plate) {
    TK.zones[plate].forEach(function (z) {
      zoneById[z.id] = { id: z.id, name: z.name, plate: plate };
    });
  });
  var deviceById = {};
  TK.devices.forEach(function (d) {
    deviceById[d.id] = d;
  });

  var stats = {
    total: P.length,
    onlyD: P.filter(function (p) { return p.d != null && p.e == null; }).length,
    onlyE: P.filter(function (p) { return p.d == null && p.e != null; }).length,
    both: P.filter(function (p) { return p.d != null && p.e != null; }).length,
    devices: TK.devices.length,
    people: TK.specialists.length,
  };

  function inZone(p, zone) {
    if (!zone) return true;
    if (zone === 'plate:face' || zone === 'plate:body') {
      var plate = zone.split(':')[1];
      return p.zones.some(function (z) { return zoneById[z] && zoneById[z].plate === plate; });
    }
    return p.zones.indexOf(zone) !== -1;
  }

  function zoneCount(zone) {
    return P.filter(function (p) { return inZone(p, zone); }).length;
  }

  function ghost(text) {
    return '<span class="ghost">' + esc(text || 'нужно от салона') + '</span>';
  }

  /* ---------- Общие элементы ---------- */

  function renderFooter() {
    var el = $('[data-footer]');
    if (!el) return;
    var phone = TK.salon.phone;
    var phoneLink = phone ? '<a href="tel:' + phone.replace(/[^+0-9]/g, '') + '">' + esc(phone) + '</a>' : ghost();
    el.innerHTML =
      '<div class="wrap">' +
      '<div class="footer-grid">' +
      '<div class="footer-col"><img src="assets/img/logo-white.png" alt="Территория красоты" width="340" height="230" loading="lazy">' +
      '<p style="margin:20px 0 0;max-width:30ch">Медицинский салон косметологии. г.&nbsp;Старый Оскол, м-н&nbsp;Лесной,&nbsp;10</p></div>' +
      '<div class="footer-col"><h2>Разделы</h2><ul>' +
      '<li><a href="index.html">Главная</a></li><li><a href="uslugi.html">Услуги</a></li>' +
      (showEquipmentTab ? '<li><a href="uslugi.html?tab=devices">Оборудование</a></li>' : '') +
      '<li><a href="mastera.html">Мастера</a></li>' +
      '<li><a href="kontakty.html">Контакты</a></li></ul></div>' +
      '<div class="footer-col"><h2>Связь</h2><ul>' +
      '<li>Телефон: ' + phoneLink + '</li><li><a href="kontakty.html#messengers">Мессенджеры</a></li></ul></div>' +
      '<div class="footer-col"><h2>Документы</h2><ul>' +
      '<li>' + ghost('Реквизиты организации') + '</li>' +
      '<li>' + ghost('Лицензия на мед. деятельность') + '</li>' +
      '<li>' + ghost('Политика обработки ПДн') + '</li>' +
      '<li>' + ghost('Согласие на обработку ПДн') + '</li></ul></div>' +
      '</div>' +
      '<div class="footer-legal">' +
      '<span class="warning">Имеются противопоказания. Необходима консультация специалиста</span>' +
      '</div></div>';
  }

  function initMenu() {
    var header = $('.site-header');
    var btn = $('.menu-toggle');
    if (!header || !btn) return;
    btn.addEventListener('click', function () {
      var open = header.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    });
  }

  function initReveal() {
    var els = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      els.forEach(function (e) { e.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* Переключатель уровня: одна «рукоять» на всю страницу */
  function initLevelSwitch(root, initial, onChange) {
    if (!root) return;
    var thumb = $('.level-switch__thumb', root);
    var buttons = $$('button', root);

    function place(btn) {
      thumb.style.width = btn.offsetWidth + 'px';
      thumb.style.transform = 'translateX(' + (btn.offsetLeft - 3) + 'px)';
    }

    function set(level, silent) {
      buttons.forEach(function (b) {
        var on = b.getAttribute('data-level') === level;
        b.setAttribute('aria-pressed', String(on));
        if (on) place(b);
      });
      if (!silent) onChange(level);
    }

    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('aria-pressed') === 'true') return;
        set(b.getAttribute('data-level'));
      });
    });
    window.addEventListener('resize', function () {
      var cur = $('button[aria-pressed="true"]', root);
      if (cur) place(cur);
    });
    set(initial, true);
    // Шрифты могут изменить ширину кнопок
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        var cur = $('button[aria-pressed="true"]', root);
        if (cur) place(cur);
      });
    }
  }

  function swapAnimate(nodes) {
    if (reduceMotion) return;
    nodes.forEach(function (n, i) {
      n.classList.remove('price-swap');
      void n.offsetWidth;
      n.style.setProperty('--i', Math.min(i, 30));
      n.classList.add('price-swap');
    });
  }

  /* ---------- Главная ---------- */

  var MARKS = {
    face: {
      face: [183, 258],
      scalp: [167, 102],
      eyes: [233, 189],
      nasolabial: [244, 266],
      lips: [262, 294],
      upperlip: [244, 339],
    },
    body: {
      body: [200, 168],
      arms: [76, 205],
      underarms: [166, 141],
      back: [201, 150],
      bikini: [166, 239],
      legs: [179, 305],
    },
  };

  // Координаты зон и счётчик — для сцен вариантов, которые рисуют зоны по-своему
  window.TK_MARKS = MARKS;
  window.TK_zoneCount = zoneCount;

  function renderAtlas() {
    var NS = 'http://www.w3.org/2000/svg';
    ['face', 'body'].forEach(function (plate) {
      var g = $('[data-marks="' + plate + '"]');
      var legend = $('[data-legend="' + plate + '"]');
      if (!g || !legend) return;
      var hits = '';
      var items = '';
      TK.zones[plate].forEach(function (z) {
        var pos = MARKS[plate][z.id];
        if (!pos) return;
        var n = zoneCount(z.id);
        var href = 'uslugi.html?zone=' + z.id;
        // Невидимая мишень на рисунке: наведение на зону тоже включает прожектор
        hits += '<a class="zone-hit" href="' + href + '" data-zone="' + z.id + '" tabindex="-1" aria-hidden="true">' +
          '<circle cx="' + pos[0] + '" cy="' + pos[1] + '" r="26"/></a>';
        items +=
          '<li><a href="' + href + '" data-zone="' + z.id + '">' +
          '<span class="lg-num" aria-hidden="true"></span>' +
          '<span class="lg-name">' + esc(z.name) + '</span>' +
          '<span class="lg-count">' + n + '</span></a></li>';
      });
      // Прожектор: затемнение всего рисунка, кроме мягкого круга над зоной, и расходящиеся кольца
      g.innerHTML =
        '<defs>' +
        '<radialGradient id="spot-g-' + plate + '"><stop offset="0" stop-color="#000"/><stop offset="0.55" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>' +
        '<mask id="spot-m-' + plate + '" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="520">' +
        '<rect width="400" height="520" fill="#fff"/>' +
        '<circle class="spot-hole" cx="0" cy="0" r="78" fill="url(#spot-g-' + plate + ')"/></mask>' +
        '</defs>' +
        '<rect class="spot-dim" width="400" height="520" mask="url(#spot-m-' + plate + ')"/>' +
        '<g class="spot-mark"><circle class="spot-ring" r="15"/><circle class="spot-ring spot-ring--2" r="15"/><circle class="spot-core" r="15"/><circle class="spot-dot" r="3.2"/></g>' +
        hits;
      legend.innerHTML = items;

      var total = zoneCount('plate:' + plate);
      $('[data-plate-total="' + plate + '"]').textContent =
        total + ' ' + plural(total, ['процедура', 'процедуры', 'процедур']) + ' с указанной зоной';
    });

    // Прожектор: наведение/фокус на пункт списка или на зону рисунка; без наведения — автопоказ
    $$('[data-plate]').forEach(function (plateEl) {
      var key = plateEl.getAttribute('data-plate');
      var hole = $('.spot-hole', plateEl);
      var mark = $('.spot-mark', plateEl);
      if (!hole || !mark) return;
      var zones = Object.keys(MARKS[key]);
      var current = null;
      var cycleI = 0;
      var cycleTimer = null;
      var resumeTimer = null;
      var visible = false;
      var placed = false;
      var hovering = false;
      // Вариант может попросить подсветку только по наведению (data-no-cycle на атласе)
      var noCycle = !!plateEl.closest('[data-no-cycle]');
      var startTimer = null;

      function activate(zone) {
        current = zone;
        plateEl.classList.toggle('is-spot', !!zone);
        // Спина: фигура разворачивается — вид сзади
        plateEl.classList.toggle('is-back-view', zone === 'back');
        $$('[data-zone]', plateEl).forEach(function (el) {
          el.classList.toggle('is-active', el.getAttribute('data-zone') === zone);
        });
        if (!zone) return;
        var pos = MARKS[key][zone];
        var t = 'translate(' + pos[0] + 'px,' + pos[1] + 'px)';
        if (!placed) {
          // Первый показ — сразу на месте, без перелёта из угла
          hole.style.transition = mark.style.transition = 'none';
          hole.style.transform = mark.style.transform = t;
          void mark.getBoundingClientRect();
          hole.style.transition = mark.style.transition = '';
          placed = true;
        }
        hole.style.transform = t;
        mark.style.transform = t;
      }

      function stopCycle() {
        clearInterval(cycleTimer);
        cycleTimer = null;
      }
      function startCycle() {
        if (reduceMotion || cycleTimer || !visible || hovering || noCycle) return;
        activate(zones[cycleI % zones.length]);
        cycleTimer = setInterval(function () {
          cycleI++;
          activate(zones[cycleI % zones.length]);
        }, 2600);
      }
      function userOn(zone) {
        hovering = true;
        stopCycle();
        clearTimeout(resumeTimer);
        clearTimeout(startTimer);
        cycleI = Math.max(0, zones.indexOf(zone));
        activate(zone);
      }
      function userOff() {
        hovering = false;
        activate(null);
        clearTimeout(resumeTimer);
        resumeTimer = setTimeout(startCycle, 3500);
      }

      $$('[data-zone]', plateEl).forEach(function (el) {
        var zone = el.getAttribute('data-zone');
        el.addEventListener('mouseenter', function () { userOn(zone); });
        el.addEventListener('focus', function () { userOn(zone); });
        el.addEventListener('mouseleave', userOff);
        el.addEventListener('blur', userOff);
      });

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en) {
          visible = en[0].isIntersecting;
          if (visible) {
            clearTimeout(startTimer);
            if (!current) startTimer = setTimeout(startCycle, 1200);
          } else {
            stopCycle();
          }
        }, { threshold: 0.35 }).observe(plateEl);
      }
    });

    // Вкладки на телефоне
    var tabs = $$('[data-plate-tab]');
    function showPlate(which) {
      tabs.forEach(function (t) {
        t.setAttribute('aria-selected', String(t.getAttribute('data-plate-tab') === which));
      });
      $$('[data-plate]').forEach(function (p) {
        if (p.getAttribute('data-plate') === which) p.removeAttribute('hidden-mobile');
        else p.setAttribute('hidden-mobile', '');
      });
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () { showPlate(t.getAttribute('data-plate-tab')); });
    });
    showPlate('face');

    // Проявление линий
    var atlas = $('[data-atlas]') || $('.atlas');
    if (!atlas) return;
    function develop() {
      atlas.classList.remove('is-developing');
      atlas.classList.add('is-developed');
    }
    if (reduceMotion) {
      develop();
    } else {
      requestAnimationFrame(function () { requestAnimationFrame(develop); });
    }
  }

  function renderStats() {
    var el = $('[data-stats]');
    if (el) {
      el.innerHTML =
        '<span>м-н Лесной, 10</span>' +
        '<span><b>' + stats.total + '</b> ' + plural(stats.total, ['процедура', 'процедуры', 'процедур']) + '</span>' +
        '<span><b>' + stats.devices + '</b> ' + plural(stats.devices, ['аппарат', 'аппарата', 'аппаратов']) + '</span>' +
        '<span><b>' + stats.people + '</b> ' + plural(stats.people, ['специалист', 'специалиста', 'специалистов']) + '</span>';
    }
    $$('[data-count]').forEach(function (n) {
      n.textContent = stats[n.getAttribute('data-count')];
    });
  }

  function renderCompare() {
    var table = $('[data-compare-table]');
    if (!table) return;
    var rows = P.filter(function (p) { return p.d != null && p.e != null; });
    var body = $('tbody', table);
    body.innerHTML = rows.map(function (p, i) {
      return '<tr' + (i >= 8 ? ' data-extra hidden' : '') + '><th scope="row">' + esc(p.name) + '</th>' +
        '<td class="p" data-l="d">' + priceHTML(p, 'd') + '</td>' +
        '<td class="p" data-l="e">' + priceHTML(p, 'e') + '</td></tr>';
    }).join('');
    if (rows.length > 8) {
      var more = document.createElement('button');
      more.type = 'button';
      more.className = 'chip-clear';
      more.style.marginTop = '16px';
      more.textContent = 'Показать все ' + rows.length;
      more.addEventListener('click', function () {
        $$('[data-extra]', table).forEach(function (r) { r.hidden = false; });
        more.remove();
      });
      table.after(more);
    }
    initLevelSwitch($('[data-level-switch]'), 'all', function (level) {
      var cells = $$('td.p', table);
      cells.forEach(function (c) {
        var l = c.getAttribute('data-l');
        c.style.opacity = level === 'all' || level === l ? '1' : '0.25';
      });
      swapAnimate(cells.filter(function (c) {
        return level === 'all' || c.getAttribute('data-l') === level;
      }));
    });
  }

  function minPrice(list) {
    var m = Infinity;
    list.forEach(function (p) {
      if (p.d != null) m = Math.min(m, p.d);
      if (p.e != null) m = Math.min(m, p.e);
    });
    return m;
  }

  function renderToc() {
    var el = $('[data-toc]');
    if (!el) return;
    var groups = [
      { key: 'face', title: 'Лицо' },
      { key: 'body', title: 'Тело' },
      { key: 'both', title: 'Лицо и тело' },
    ];
    el.innerHTML = groups.map(function (g) {
      var cats = TK.categories.filter(function (c) { return c.plate === g.key; });
      return '<div class="toc__group"><h3 class="display h3">' + g.title + '</h3><ul>' +
        cats.map(function (c) {
          var list = P.filter(function (p) { return p.cat === c.id; });
          return '<li><a href="uslugi.html?cat=' + c.id + '">' +
            '<span class="toc__name">' + esc(c.name) + '</span>' +
            '<span class="toc__count">' + list.length + '</span>' +
            '<span class="toc__from">от ' + fmt(minPrice(list)) + ' ₽</span></a></li>';
        }).join('') + '</ul></div>';
    }).join('');
    var lead = $('[data-toc-lead]');
    if (lead) {
      lead.textContent = stats.total + ' ' + plural(stats.total, ['процедура', 'процедуры', 'процедур']) +
        ' в ' + TK.categories.length + ' разделах. Цены — из прайс-листов от 9 января.';
    }
  }

  function renderFlagships() {
    var el = $('[data-flagships]');
    if (!el) return;
    el.innerHTML = TK.devices.filter(function (d) { return d.flagship; }).map(function (d) {
      return '<article class="device">' +
        '<div class="ghost-media"><span>Фото аппарата — от салона</span></div>' +
        '<div class="device__name"><h3 class="display h3">' + esc(d.name) + '</h3></div>' +
        '<div class="device__meta">' + esc(d.maker) + ' · ' + esc(d.country) + '</div>' +
        '<p>' + esc(d.procedures) + '</p>' +
        '</article>';
    }).join('');
  }

  function renderTeam() {
    var el = $('[data-team]');
    if (!el) return;
    el.innerHTML = TK.specialists.map(function (s) {
      return '<article class="person">' +
        '<div class="ghost-media"><span>Фото — после согласия на публикацию</span></div>' +
        '<h3 class="display h3">' + esc(s.name) + '</h3>' +
        '<div class="person__role">' + esc(s.role) + '</div>' +
        '</article>';
    }).join('');
  }

  /* ---------- Услуги ---------- */

  function initCatalog() {
    var params = new URLSearchParams(location.search);
    var state = {
      tab: showEquipmentTab && params.get('tab') === 'devices' ? 'devices' : 'services',
      level: ['d', 'e'].indexOf(params.get('level')) !== -1 ? params.get('level') : 'all',
      cat: catById[params.get('cat')] ? params.get('cat') : null,
      zone: zoneById[params.get('zone')] ? params.get('zone') : (params.get('plate') === 'face' || params.get('plate') === 'body' ? 'plate:' + params.get('plate') : null),
      q: params.get('q') || '',
    };

    var cardsEl = $('[data-cards]');
    var sortedWidth = 0;
    var procedureDialog = $('[data-procedure-dialog]');
    var countEl = $('[data-results]');
    var clearEl = $('[data-clear]');
    var catList = $('[data-cat-filter]');
    var zoneList = $('[data-zone-filter]');
    var search = $('[data-search]');
    var tabButtons = showEquipmentTab ? $$('[data-tab]') : [];
    var panels = $$('[data-panel]');
    var selectedVariants = {};
    var openedProcedure = null;

    if (showEquipmentTab) {
      $('[data-catalog-tabs]').hidden = false;
      $('[data-tab-count="services"]').textContent = stats.total;
      $('[data-tab-count="devices"]').textContent = stats.devices;
    } else {
      var servicesPanel = $('#panel-services');
      servicesPanel.removeAttribute('role');
      servicesPanel.removeAttribute('aria-labelledby');
    }

    function syncURL() {
      var p = new URLSearchParams();
      if (state.tab === 'devices') p.set('tab', 'devices');
      if (state.level !== 'all') p.set('level', state.level);
      if (state.cat) p.set('cat', state.cat);
      if (state.zone) {
        if (state.zone.indexOf('plate:') === 0) p.set('plate', state.zone.split(':')[1]);
        else p.set('zone', state.zone);
      }
      if (state.q) p.set('q', state.q);
      var qs = p.toString();
      var hash = !showEquipmentTab && deviceById[location.hash.slice(1)] ? '' : location.hash;
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + hash);
    }

    function byLevel(p) {
      if (state.level === 'd') return p.d != null;
      if (state.level === 'e') return p.e != null;
      return true;
    }

    function byQuery(p, option) {
      if (!state.q) return true;
      var words = norm(state.q.trim()).split(/[\s—–-]+/).filter(Boolean);
      var names = norm(p.name + ' ' + option.name + ' ' + (p.searchAlias || ''));
      return words.every(function (word) { return names.indexOf(word) !== -1; });
    }

    function optionsFor(p, except) {
      return (p.variants || [p]).filter(function (option) {
        return byLevel(option) && byQuery(p, option) &&
          (except === 'zone' || inZone(option, state.zone));
      });
    }

    function selectedOption(p) {
      var options = optionsFor(p);
      return options.find(function (option) { return option.id === selectedVariants[p.id]; }) || options[0];
    }

    function filtered(except) {
      return P.filter(function (p) {
        return (except === 'cat' || !state.cat || p.cat === state.cat) && optionsFor(p, except).length;
      });
    }

    function renderFilters() {
      var base = filtered('cat');
      catList.innerHTML =
        '<li><button type="button" data-cat="" aria-pressed="' + (!state.cat) + '"><span>Все разделы</span><span class="num">' + base.length + '</span></button></li>' +
        TK.categories.map(function (c) {
          var n = base.filter(function (p) { return p.cat === c.id; }).length;
          return '<li><button type="button" data-cat="' + c.id + '" aria-pressed="' + (state.cat === c.id) + '"' + (n ? '' : ' disabled') + '>' +
            '<span>' + esc(c.name) + '</span><span class="num">' + n + '</span></button></li>';
        }).join('');

      var zbase = filtered('zone');
      function zbtn(id, name) {
        var n = zbase.filter(function (p) {
          return optionsFor(p, 'zone').some(function (option) { return inZone(option, id); });
        }).length;
        return '<li><button type="button" data-zone-btn="' + (id || '') + '" aria-pressed="' + (state.zone === id) + '"' + (n || !id ? '' : ' disabled') + '>' +
          '<span>' + esc(name) + '</span><span class="num">' + n + '</span></button></li>';
      }
      zoneList.innerHTML =
        zbtn(null, 'Любая зона') +
        zbtn('plate:face', 'Лицо — все зоны') +
        TK.zones.face.filter(function (z) { return z.id !== 'face'; }).map(function (z) { return zbtn(z.id, '— ' + z.name); }).join('') +
        zbtn('plate:body', 'Тело — все зоны') +
        TK.zones.body.filter(function (z) { return z.id !== 'body'; }).map(function (z) { return zbtn(z.id, '— ' + z.name); }).join('');
    }

    function renderSummaries() {
      var sc = $('[data-sum-cat]');
      var sz = $('[data-sum-zone]');
      sc.textContent = 'Раздел: ' + (state.cat ? catById[state.cat].name : 'все');
      var zn = 'любая';
      if (state.zone === 'plate:face') zn = 'лицо';
      else if (state.zone === 'plate:body') zn = 'тело';
      else if (state.zone) zn = zoneById[state.zone].name.toLowerCase();
      sz.textContent = 'Зона: ' + zn;
    }

    function catalogPrice(option) {
      if (option.price != null) return fmt(option.price) + ' ₽';
      if (state.level !== 'all') return priceHTML(option, state.level);

      var doctor = priceHTML(option, 'd');
      var esthetician = priceHTML(option, 'e');
      if (!doctor || !esthetician || doctor === esthetician) return doctor || esthetician;
      return '<small>от</small> ' + fmt(Math.min(option.d, option.e)) + ' ₽';
    }

    function variantSelector(p, option, place) {
      if (!p.variants) return '';
      var id = esc('variant-' + place + '-' + p.id);
      return '<div class="procedure-choice"><span id="' + id + '-label">' + esc(p.variantLabel || 'Зона процедуры') + '</span>' +
        '<details class="procedure-choice__picker" data-procedure-variant="' + esc(p.id) + '">' +
        '<summary id="' + id + '" aria-labelledby="' + id + '-label ' + id + '-value"><span id="' + id + '-value">' +
        esc(option.name) + '</span></summary><div class="procedure-choice__list" role="group" aria-labelledby="' + id + '-label">' +
        optionsFor(p).map(function (item) {
          return '<button type="button" data-variant-value="' + esc(item.id) + '" aria-pressed="' + (item.id === option.id) + '">' +
            esc(item.name) + '</button>';
        }).join('') + '</div></details></div>';
    }

    function optionHTML(p, option, place) {
      var duration = option.duration || (p.durationShared ? p.duration : null);
      var durationLabel = option.duration ? 'Длительность: ' : 'Длительность процедуры: ';
      return variantSelector(p, option, place) +
        '<div class="procedure-selection" aria-live="polite" aria-atomic="true">' +
        '<dl class="prices"><div class="prices__row"><dt>Стоимость</dt><dd>' +
        (catalogPrice(option) || ghost('Стоимость уточняется')) + '</dd></div></dl>' +
        (option.price != null ? '<p class="card__note">' + ghost('Уровень специалиста уточняется') + '</p>' : '') +
        (option.note ? '<p class="card__note">' + esc(option.note) + '</p>' : '') +
        (duration ? '<span class="card__duration">' + durationLabel + esc(duration) + '</span>' :
          ghost(p.variants ? 'Длительность выбранного варианта уточняется' : 'Длительность')) + '</div>';
    }

    function cardHTML(p) {
      var cat = catById[p.cat];
      var option = selectedOption(p);
      var specialist = p.specialist && TK.specialists.find(function (s) { return s.id === p.specialist; });
      var device = p.device && deviceById[p.device];
      var dev = '';
      if (device) {
        var deviceName = esc(device.name);
        if (showEquipmentTab) {
          deviceName = '<a href="uslugi.html?tab=devices#' + esc(device.id) + '">' + deviceName + '</a>';
        }
        dev = '<div class="card__device">Аппарат: ' + deviceName + '</div>';
      }
      var hasDetails = p.details && p.details.length;
      return '<article class="card" data-procedure-card="' + esc(p.id) + '">' +
        '<h3 class="card__title">' + esc(p.name) + '</h3>' +
        '<div class="card__cat">' + esc(cat.name) +
        (specialist ? '<br><a href="mastera.html?master=' + encodeURIComponent(specialist.id) + '">' +
          esc(masterName(specialist)) + '</a>' : '') + '</div>' +
        '<div class="card__options">' + optionHTML(p, option, 'card') + '</div>' +
        dev +
        (p.summary ? '<p class="card__note">' + esc(p.summary) + '</p>' : '') +
        (p.summary ? '' : '<div class="card__ghosts">' + ghost('Описание') + '</div>') +
        (procedureDialog && (hasDetails || p.photos) ? '<button type="button" class="photo-trigger" aria-haspopup="dialog" data-procedure-details="' + esc(p.id) + '">' +
          (hasDetails ? 'Подробнее' : 'Как проходит процедура') + '</button>' : '') +
        '<div class="card__foot"><span>Имеются противопоказания. Необходима консультация специалиста</span>' +
        '<a href="kontakty.html#zapis">Записаться</a></div>' +
        '</article>';
    }

    function sortCardsByHeight() {
      sortedWidth = cardsEl.clientWidth;
      var cards = $$('.card', cardsEl);
      if (!sortedWidth || cards.length < 2) return;

      // Measure collapsed cards at the same column width before stretching each row.
      cardsEl.classList.add('cards--measuring');
      var sorted = cards.map(function (card) {
        return { card: card, height: card.offsetHeight };
      }).sort(function (a, b) { return b.height - a.height; });
      cardsEl.classList.remove('cards--measuring');

      if (sorted.some(function (item, i) { return item.card !== cards[i]; })) {
        var focused = cardsEl.contains(document.activeElement) ? document.activeElement : null;
        cardsEl.replaceChildren.apply(cardsEl, sorted.map(function (item) { return item.card; }));
        if (focused) focused.focus({ preventScroll: true });
      }
    }

    function renderCards(animate) {
      var list = filtered();
      if (!list.length) {
        cardsEl.innerHTML = '<div class="empty" style="grid-column:1/-1"><p>По&nbsp;выбранным условиям процедур нет.</p>' +
          '<button type="button" class="chip-clear" data-reset>Сбросить фильтры</button></div>';
      } else {
        cardsEl.innerHTML = list.map(cardHTML).join('');
        sortCardsByHeight();
      }
      countEl.innerHTML = 'Показано <b class="num">' + list.length + '</b> из ' + stats.total;
      var active = state.cat || state.zone || state.q || state.level !== 'all';
      clearEl.hidden = !active;
      if (animate) swapAnimate($$('.prices__row dd', cardsEl));
    }

    function renderDevices() {
      var el = $('[data-devices]');
      function card(d) {
        var rows = [
          ['Производитель', d.maker ? esc(d.maker) : ghost()],
          ['Страна', d.country ? esc(d.country) : ghost()],
          ['Процедуры', esc(d.procedures)],
        ];
        if (d.pending) rows.push(['Уточнение', ghost(d.pending)]);
        rows.push(['Рег. удостоверение', ghost()]);
        return '<article class="device-card" id="' + d.id + '">' +
          '<div class="ghost-media"><span>Фото аппарата — от салона</span></div>' +
          '<div class="device__name"><h3>' + esc(d.name) + '</h3>' + (d.flagship ? '<span class="mark-flag">Флагман</span>' : '') + '</div>' +
          '<dl>' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>' +
          '</article>';
      }
      var flag = TK.devices.filter(function (d) { return d.flagship; });
      var rest = TK.devices.filter(function (d) { return !d.flagship; });
      el.innerHTML =
        '<h2 class="group-title display h3">Флагманское оборудование <span class="num" style="font-family:var(--font-body);font-size:14px;color:var(--ink-3)">' + flag.length + '</span></h2>' +
        '<div class="device-cards">' + flag.map(card).join('') + '</div>' +
        '<h2 class="group-title display h3">Остальное оборудование <span class="num" style="font-family:var(--font-body);font-size:14px;color:var(--ink-3)">' + rest.length + '</span></h2>' +
        '<div class="device-cards">' + rest.map(card).join('') + '</div>';
    }

    function setTab(tab, focus) {
      state.tab = tab;
      tabButtons.forEach(function (b) {
        var on = b.getAttribute('data-tab') === tab;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      panels.forEach(function (p) {
        p.hidden = p.getAttribute('data-panel') !== tab;
      });
      $('[data-toolbar]').hidden = tab !== 'services';
      syncURL();
    }

    tabButtons.forEach(function (b, i) {
      b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          var next = tabButtons[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabButtons.length) % tabButtons.length];
          setTab(next.getAttribute('data-tab'), true);
        }
      });
    });

    catList.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b.disabled) return;
      state.cat = b.getAttribute('data-cat') || null;
      update();
    });

    zoneList.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b.disabled) return;
      state.zone = b.getAttribute('data-zone-btn') || null;
      update();
    });

    search.value = state.q;
    var t;
    search.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        state.q = search.value;
        update();
      }, 120);
    });

    function reset() {
      state.cat = null;
      state.zone = null;
      state.q = '';
      search.value = '';
      update();
    }

    clearEl.addEventListener('click', function () {
      state.level = 'all';
      $$('[data-level-switch] button').forEach(function (b) {
        if (b.getAttribute('data-level') === 'all') b.click();
      });
      reset();
    });

    cardsEl.addEventListener('click', function (e) {
      if (e.target.closest('[data-reset]')) reset();
      var trigger = e.target.closest('[data-procedure-details]');
      if (!trigger || !procedureDialog) return;
      var procedure = P.find(function (p) { return p.id === trigger.dataset.procedureDetails; });
      openedProcedure = procedure;
      $('[data-procedure-category]', procedureDialog).textContent = catById[procedure.cat].name;
      $('[data-procedure-title]', procedureDialog).textContent = procedure.name;
      var summary = $('[data-procedure-summary]', procedureDialog);
      summary.textContent = procedure.summary || '';
      summary.hidden = !procedure.summary;
      $('[data-procedure-options]', procedureDialog).innerHTML = optionHTML(procedure, selectedOption(procedure), 'dialog');
      var details = $('[data-procedure-content]', procedureDialog);
      details.innerHTML = (procedure.details || []).map(function (field) {
        return '<div><dt>' + esc(field[0]) + '</dt><dd>' + esc(field[1]) + '</dd></div>';
      }).join('');
      details.hidden = !details.hasChildNodes();
      var gallery = $('[data-procedure-gallery]', procedureDialog);
      gallery.hidden = !procedure.photos;
      gallery.innerHTML = procedure.photos ? photoGallery(procedure.photos) : '';
      procedureDialog.showModal();
    });

    function changeVariant(button) {
      var picker = button.closest('[data-procedure-variant]');
      var procedure = P.find(function (p) { return p.id === picker.dataset.procedureVariant; });
      selectedVariants[procedure.id] = button.dataset.variantValue;
      var inDialog = procedureDialog && procedureDialog.contains(picker);
      var card = $('[data-procedure-card="' + procedure.id + '"]', cardsEl);
      $('.card__options', card).innerHTML = optionHTML(procedure, selectedOption(procedure), 'card');
      if (procedureDialog && procedureDialog.open && openedProcedure === procedure) {
        $('[data-procedure-options]', procedureDialog).innerHTML = optionHTML(procedure, selectedOption(procedure), 'dialog');
      }
      var control = $('#variant-' + (inDialog ? 'dialog' : 'card') + '-' + procedure.id, inDialog ? procedureDialog : cardsEl);
      control.focus({ preventScroll: true });
    }

    function closeOtherPickers(event) {
      var openPicker = $('details[data-procedure-variant][open]');
      if (openPicker && !openPicker.contains(event.target)) openPicker.open = false;
    }

    document.addEventListener('focusin', closeOtherPickers);
    document.addEventListener('click', function (event) {
      closeOtherPickers(event);
      var button = event.target.closest('[data-variant-value]');
      if (button) changeVariant(button);
    });

    document.addEventListener('keydown', function (event) {
      var picker = event.target.closest('details[data-procedure-variant]');
      if (!picker) return;
      if (event.key === 'Escape' && picker.open) {
        event.preventDefault();
        picker.open = false;
        $('summary', picker).focus();
        return;
      }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(event.key) === -1) return;
      event.preventDefault();
      picker.open = true;
      var buttons = $$('[data-variant-value]', picker);
      var index = buttons.indexOf(event.target);
      if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = buttons.length - 1;
      else if (index === -1) index = buttons.indexOf($('[aria-pressed="true"]', picker));
      else index = Math.max(0, Math.min(buttons.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
      buttons[index].focus();
    });

    if (procedureDialog) {
      procedureDialog.addEventListener('close', function () {
        if (!openedProcedure) return;
        var trigger = $('[data-procedure-details="' + openedProcedure.id + '"]', cardsEl);
        if (trigger) trigger.focus({ preventScroll: true });
      });
    }

    function update(animate) {
      renderFilters();
      renderSummaries();
      renderCards(animate);
      syncURL();
    }

    initLevelSwitch($('[data-level-switch]'), state.level, function (level) {
      state.level = level;
      update(true);
    });

    if (window.matchMedia('(max-width: 900px)').matches) {
      $$('.filters details').forEach(function (d) { d.open = false; });
    }

    if (showEquipmentTab) renderDevices();
    setTab(state.tab);
    update();
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        if (cardsEl.clientWidth !== sortedWidth) requestAnimationFrame(sortCardsByHeight);
      }).observe(cardsEl);
    }
    if (document.fonts) document.fonts.ready.then(sortCardsByHeight);

    if (location.hash && state.tab === 'devices') {
      var target = document.getElementById(location.hash.slice(1));
      if (target) setTimeout(function () { target.scrollIntoView({ block: 'center' }); }, 60);
    }
  }

  /* ---------- Мастера ---------- */

  function masterName(s) {
    return s.surname ? s.surname + ' ' + s.name : s.name;
  }

  function masterDocuments(s) {
    function tiles(docs) {
      var dir = '../assets/img/masters/' + encodeURIComponent(s.id) + '/documents/';
      return docs.map(function (doc) {
        var file = encodeURIComponent(doc.file) + '.webp';
        return '<a class="master-doc" data-document-scan href="' + dir + file + '">' +
          '<img src="' + dir + 'thumbs/' + file + '" alt="" loading="lazy" decoding="async">' +
          '<span>' + esc(doc.title) + '</span>' + (doc.year ? ' <small>' + esc(doc.year) + '</small>' : '') + '</a>';
      }).join('');
    }
    function group(label, docs) {
      if (!docs || !docs.length) return '';
      return '<details><summary>' + label + ' (' + docs.length + ')</summary>' +
        '<div class="master-documents__certificates">' + tiles(docs) + '</div></details>';
    }
    return '<section class="master-documents" id="documents" aria-labelledby="documents-title">' +
      '<h2 class="display h2" id="documents-title">Дипломы и сертификаты</h2>' +
      '<div class="master-documents__diplomas">' + tiles(s.diplomas) + '</div>' +
      group('Сертификаты о прохождении обучения', s.certificates) +
      group('Чемпионаты и награды', s.awards) + '</section>';
  }

  function renderMasters() {
    var el = $('[data-masters]');
    if (!el) return;
    var back = $('[data-master-back]');
    var selectedId = back && new URLSearchParams(location.search).get('master');
    var selected = TK.specialists.find(function (s) { return s.id === selectedId; });
    if (selected) {
      var title = $('#page-title');
      title.textContent = masterName(selected);
      title.classList.add('master-profile-title');
      $('[data-master-lead]').textContent = selected.role;
      back.hidden = false;
      document.title = title.textContent + ' — Территория красоты';
    }
    el.innerHTML = (selected ? [selected] : TK.specialists).map(function (s) {
      var profileUrl = 'mastera.html?master=' + encodeURIComponent(s.id);
      var catalogUrl = 'uslugi.html?level=' + encodeURIComponent(s.level);
      if (s.catalogCategory) catalogUrl += '&cat=' + encodeURIComponent(s.catalogCategory);
      var name = esc(masterName(s));
      var cardName = s.id === 'polina' ? name.replace(/\s+/g, '<br> ') : name;
      var facts = [
        ['Специализация', s.focus ? esc(s.focus) : ghost()],
        ['Выполняет', s.scope ? esc(s.scope) : ghost()],
      ];
      if (!s.surname) facts.push(['Фамилия', ghost()]);
      facts.push(
        ['Стаж', s.experience ? esc(s.experience) : ghost()],
        ['Образование', s.education ? esc(s.education) : ghost()],
        ['Сертификаты', s.certificates ? '<a href="' + (selected ? '' : profileUrl) + '#documents">Посмотреть документы</a>' : ghost()],
      );
      var portrait = s.portrait
          ? '<img class="specialist-portrait" src="' + esc(s.portrait) + '" alt="" loading="lazy" decoding="async">'
          : '<div class="ghost-media"><span>Фото — после письменного согласия на публикацию</span></div>';
      if (back && !selected) {
        portrait = '<a class="master__portrait-link" href="' + profileUrl + '" aria-label="Профиль — ' + name + '">' + portrait + '</a>';
      }
      return '<article class="master reveal" id="' + s.id + '">' + portrait +
        '<div><h2 class="display h2 master__name">' + (selected ? 'О специалисте' : cardName) + '</h2>' +
        (selected ? '' : '<p class="master__role">' + esc(s.role) + '</p>') +
        '<dl class="master__facts">' + facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('') + '</dl></div>' +
        '<div class="master__side">' +
        (back && !selected ? '<a class="btn btn--navy" href="' + profileUrl + '">Открыть профиль</a>' : '') +
        '<a class="btn btn--navy" href="' + esc(catalogUrl) + '">Процедуры и цены</a>' +
        '<a class="btn btn--outline-navy" href="kontakty.html#zapis">Записаться</a>' +
        '</div>' +
        (selected && s.certificates ? masterDocuments(s) : '') +
        (selected && s.workPhotos ? '<section class="master__work"><h2 class="display h2">В работе</h2>' + photoGallery(s.workPhotos) + '</section>' : '') +
        '</article>';
    }).join('');
  }

  /* ---------- Запуск ---------- */

  renderFooter();
  initMenu();

  if (page !== 'home' && $('[data-marks]')) renderAtlas();

  if (page === 'home') {
    renderStats();
    renderAtlas();
    renderCompare();
    renderToc();
    renderFlagships();
    renderTeam();
  } else if (page === 'services') {
    initCatalog();
  } else if (page === 'masters') {
    renderMasters();
  }

  initReveal();
})();
