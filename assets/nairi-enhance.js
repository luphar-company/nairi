/* ============================================================
   NAIRI — слой улучшений поверх основной вёрстки.
   Исходную разметку не меняет: всё дорисовывается сверху
   и снимается удалением двух тегов перед </body>.

   Сайт собран конструктором (dc-runtime), который перерисовывает
   DOM после загрузки, поэтому слой идемпотентен и сам
   восстанавливается после каждой перерисовки.
   ============================================================ */
(() => {
  'use strict';

  const D = document;
  const root = D.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Перехватываем таймеры автолистания до того, как конструктор смонтирует
     компоненты. Нужно, чтобы карусели можно было ставить на паузу. */
  const ncTimers = [];
  const nativeSetInterval = window.setInterval;
  try {
    window.setInterval = function (fn, delay) {
      const id = nativeSetInterval.apply(window, arguments);
      if (delay === 7000 || delay === 6500) ncTimers.push({ id: id, fn: fn, delay: delay, paused: false });
      return id;
    };
  } catch (e) { /* среда не даёт переопределить — просто живём без паузы */ }

  function pauseAuto(delay) {
    ncTimers.forEach(tm => {
      if (tm.delay === delay && !tm.paused) { clearInterval(tm.id); tm.paused = true; }
    });
  }
  function resumeAuto(delay) {
    const live = ncTimers.filter(tm => tm.delay === delay);
    if (!live.length) return;
    const last = live[live.length - 1];
    if (!last.paused) return;
    live.forEach(tm => { clearInterval(tm.id); tm.paused = true; });
    last.id = nativeSetInterval.call(window, last.fn, delay);
    last.paused = false;
  }

  /* ─────────── словарь добавленных строк ─────────── */
  const T = {
    en: { place:'Dzoraghbyur', unit:'M', dawn:'Dawn',      day:'Daylight', dusk:'Dusk',      night:'Night',   reel:'Scroll',     badge:'View',      quote:'We believe luxury is quiet.',            cap:'Dzoraghbyur · Kotayk', sceneEye:'The Estate', estL:'Established', altL:'Above sea level', coordL:'Coordinates', sceneNote:'Orchards, stone paths and open arenas in the green hills of Kotayk — twenty minutes from Yerevan and a world away from it.' },
    ru: { place:'Дзорахбюр',   unit:'М', dawn:'Рассвет',   day:'День',     dusk:'Закат',     night:'Ночь',    reel:'Прокрутите', badge:'Смотреть',  quote:'Мы верим, что роскошь — это тишина.',    cap:'Дзорахбюр · Котайк', sceneEye:'Усадьба', estL:'Основан', altL:'Над уровнем моря', coordL:'Координаты', sceneNote:'Сады, каменные дорожки и открытые манежи в зелёных холмах Котайка — двадцать минут от Еревана и целая жизнь в стороне от него.' },
    am: { place:'Ձորաղբյուր',  unit:'Մ', dawn:'Արշալույս', day:'Ցերեկ',    dusk:'Մայրամուտ', night:'Գիշեր',  reel:'Ոլորեք',     badge:'Դիտել',     quote:'Մենք հավատում ենք՝ շքեղությունը լռություն է։', cap:'Ձորաղբյուր · Կոտայք', sceneEye:'Կալվածք', estL:'Հիմնադրվել է', altL:'Ծովի մակարդակից', coordL:'Կոորդինատներ', sceneNote:'Այգիներ, քարե արահետներ և բաց մանեժներ Կոտայքի կանաչ բլուրներում՝ Երևանից քսան րոպե և բոլորովին այլ աշխարհ։' }
  };
  let lang = (root.lang || 'en').slice(0, 2).toLowerCase();
  if (!T[lang]) lang = 'en';
  const t = k => (T[lang] || T.en)[k];

  /* ─────────── время в усадьбе (Ереван, UTC+4) ─────────── */
  function clubNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Yerevan', hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(new Date());
      const g = n => +parts.find(p => p.type === n).value;
      return { h: g('hour'), m: g('minute') };
    } catch (e) {
      const d = new Date(Date.now() + (4 * 60 + new Date().getTimezoneOffset()) * 60000);
      return { h: d.getHours(), m: d.getMinutes() };
    }
  }
  const dayPartOf = h => (h >= 5 && h < 8) ? 'dawn'
                       : (h >= 8 && h < 17) ? 'day'
                       : (h >= 17 && h < 21) ? 'dusk' : 'night';

  function applyLight() {
    const { h, m } = clubNow();
    root.dataset.ncDaypart = dayPartOf(h);
    const time = D.querySelector('.nc-m-time');
    const part = D.querySelector('.nc-m-part');
    const place = D.querySelector('.nc-m-place');
    const unit = D.querySelector('.nc-m-unit');
    const rw = D.querySelector('.nc-reel-word');
    if (rw) rw.textContent = t('reel');
    const bw = D.querySelector('.nc-badge-w');
    if (bw) bw.textContent = t('badge');
    const sq = D.querySelector('.nc-scene-q');
    if (sq) sq.textContent = t('quote');
    const sc = D.querySelector('.nc-scene-c');
    if (sc) sc.textContent = t('cap');
    const set = (sel, val) => { const n = D.querySelector(sel); if (n) n.textContent = val; };
    set('.nc-scene-eye', t('sceneEye'));
    set('.nc-scene-note', t('sceneNote'));
    set('.nc-scene-estL', t('estL'));
    set('.nc-scene-altL', t('altL'));
    set('.nc-scene-coordL', t('coordL'));
    set('.nc-scene-alt', '1500 ' + t('unit'));
    if (time)  time.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    if (part)  part.textContent = t(dayPartOf(h));
    if (place) place.textContent = t('place');
    if (unit)  unit.textContent = t('unit');
  }

  const el = (tag, cls, html) => {
    const n = D.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    n.setAttribute('aria-hidden', 'true');
    return n;
  };

  /* ─────────── сборка: вызывается повторно, ничего не дублирует ─────────── */
  function mount() {
    /* световая вуаль поверх всей страницы */
    if (!D.querySelector('.nc-daylight')) D.body.appendChild(el('div', 'nc-daylight'));

    /* герой: герб, засечки кадра, строка «где и когда» */
    const hero = D.getElementById('top');
    if (hero) {
      const h1 = hero.querySelector('h1');
      if (h1 && !hero.querySelector('.nc-hero-crest')) {
        const crest = el('img', 'nc-hero-crest');
        crest.src = 'assets/crest-cream.png';
        crest.alt = '';
        h1.parentElement.insertBefore(crest, h1);
      }
      if (!hero.querySelector('.nc-ticks')) {
        hero.appendChild(el('div', 'nc-ticks', '<i></i><i></i><i></i><i></i>'));
      }
      const slot = h1 ? h1.parentElement : hero;
      if (!hero.querySelector('.nc-moment')) {
        slot.appendChild(el('div', 'nc-moment',
          '<span class="nc-dot"></span>' +
          '<b class="nc-m-place"></b><s>·</s>' +
          '<span>40°11′N 44°38′E</span><s>·</s>' +
          '<span>1500 <span class="nc-m-unit"></span></span><s>·</s>' +
          '<b class="nc-m-time">--:--</b><s>·</s>' +
          '<span class="nc-m-part"></span>'));
      }
    }

    /* Герб водяным знаком в полосе «Наши лошади».
       Рисуем псевдоэлементом через класс: вставлять <img> внутрь секции
       нельзя — карусель конструктора сбивается, если менять состав её детей. */
    const stable = D.getElementById('horses');
    if (stable) stable.classList.add('nc-wm');

    /* разделители полос */
    ['lookbook', 'faq'].forEach(id => {
      const s = D.getElementById(id);
      if (!s || !s.parentElement) return;
      const prev = s.previousElementSibling;
      if (prev && prev.classList && prev.classList.contains('nc-sep')) return;
      s.parentElement.insertBefore(el('div', 'nc-sep', '<i></i><b></b><i></i>'), s);
    });

    /* конь-попутчик */
    const horse = D.getElementById('nc-horse-anim');
    if (horse && !reduce) {
      takeOverFrames(horse);                 /* галоп работает на любой ширине */
      if (innerWidth > 860) {                /* поездка по странице — только на больших экранах */
        horse.classList.add('nc-travel');
        if (!D.querySelector('.nc-horse-ground')) {
          D.body.appendChild(el('div', 'nc-horse-ground', '<i></i>'));
        }
      }
    }

    applyLight();
  }






  /* ============================================================
     СЦЕНА: многослойный параллакс между «Конюшней» и «Усадьбой»
     ============================================================ */
  function buildScene() {
    if (D.querySelector('.nc-scene')) return;
    const map = D.getElementById('map');
    if (!map || !map.parentElement) return;
    /* Ждём, пока конструктор достроит карту. Его инициализация зависит от
       состава детей обёртки, и вставка ДО неё оставляет карту без меток.
       extras() вызывается повторно, так что сцена появится, как только можно. */
    if (!D.querySelector('#map .nc-map-pt')) return;

    /* Именно <div>, а не <section>: код конструктора перебирает секции
       по индексу, и лишний <section> ломает инициализацию карты. */
    const sec = D.createElement('div');
    sec.className = 'nc-scene';
    sec.setAttribute('aria-hidden', 'true');
    sec.innerHTML =
      /* Фон — не растянутое фото (640 px в ширину экрана мылятся),
         а тёмная плита, поверх которой снимок работает текстурой. */
      '<div class="nc-scene__bg" data-par="56"><img src="assets/green-path.jpg" alt="" loading="lazy" decoding="async"></div>' +
      '<div class="nc-scene__veil"></div>' +
      '<div class="nc-scene__crest" data-par="-34"></div>' +
      '<div class="nc-scene__inner">' +
        '<div class="nc-scene__head" data-par="-18">' +
          '<span class="nc-scene-eye"></span>' +
          '<i></i>' +
          '<em class="nc-scene-c"></em>' +
        '</div>' +
        '<figure class="nc-scene__ph nc-scene__ph--a" data-par="-185">' +
          '<img src="assets/man-lead-bw.jpg" alt="" loading="lazy" decoding="async" width="640" height="853"></figure>' +
        '<figure class="nc-scene__ph nc-scene__ph--b" data-par="118">' +
          '<img src="assets/arena-rider.jpg" alt="" loading="lazy" decoding="async" width="640" height="853"></figure>' +
        '<figure class="nc-scene__ph nc-scene__ph--c" data-par="-72">' +
          '<img src="assets/rider-dress.jpg" alt="" loading="lazy" decoding="async" width="640" height="800"></figure>' +
        '<div class="nc-scene__mid" data-par="-26">' +
          '<p class="nc-scene__q"><span class="nc-scene-q"></span></p>' +
          '<p class="nc-scene__note nc-scene-note"></p>' +
        '</div>' +
        '<ul class="nc-scene__facts" data-par="26">' +
          '<li><b>2014</b><span class="nc-scene-estL"></span></li>' +
          '<li><b class="nc-scene-alt"></b><span class="nc-scene-altL"></span></li>' +
          '<li><b>40°11′N 44°35′E</b><span class="nc-scene-coordL"></span></li>' +
        '</ul>' +
      '</div>';

    map.parentElement.insertBefore(sec, map);
    applyLight();   /* разом проставляет все тексты сцены на текущем языке */
  }

  /* коллаж в «О клубе» тоже едет: снимки расходятся по скроллу */
  function collageTick() {
    const grid = D.querySelector('#about .nc-about-grid');
    const wrap = grid && grid.querySelector('.nc-cl');
    if (!wrap || reduce) return;
    const r = grid.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const mid = r.top + r.height / 2;
    const p = (innerHeight / 2 - mid) / (innerHeight / 2 + r.height / 2);
    wrap.querySelectorAll('[data-par]').forEach(n => {
      n.style.setProperty('--py', (p * (+n.dataset.par || 0)).toFixed(1) + 'px');
    });
  }

  /* слои едут с разной скоростью — отсюда ощущение глубины */
  function sceneTick() {
    const sec = D.querySelector('.nc-scene');
    if (!sec || reduce) return;
    const r = sec.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const mid = r.top + r.height / 2;
    const p = (innerHeight / 2 - mid) / (innerHeight / 2 + r.height / 2);   /* примерно -1 … 1 */
    sec.querySelectorAll('[data-par]').forEach(n => {
      n.style.setProperty('--py', (p * (+n.dataset.par || 0)).toFixed(1) + 'px');
    });
  }

  /* ============================================================
     БЕЙДЖ ЗА КУРСОРОМ на кликабельных кадрах
     ============================================================ */
  let badgeEl = null, bx = 0, by = 0, tx = 0, ty = 0, bRaf = 0;

  function badgeLoop() {
    bRaf = 0;
    bx += (tx - bx) * 0.18;
    by += (ty - by) * 0.18;
    if (badgeEl) {
      badgeEl.style.setProperty('--bx', bx.toFixed(1) + 'px');
      badgeEl.style.setProperty('--by', by.toFixed(1) + 'px');
    }
    if (Math.abs(tx - bx) > 0.4 || Math.abs(ty - by) > 0.4) bRaf = requestAnimationFrame(badgeLoop);
  }
  const badgeMove = e => {
    tx = e.clientX; ty = e.clientY;
    if (!bRaf) bRaf = requestAnimationFrame(badgeLoop);
  };

  function buildBadge() {
    if (badgeEl || reduce || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    badgeEl = el('div', 'nc-badge', '<i><b class="nc-badge-w"></b><s>↗</s></i>');
    D.body.appendChild(badgeEl);
    badgeEl.querySelector('.nc-badge-w').textContent = t('badge');
  }

  function wireBadge() {
    buildBadge();
    if (!badgeEl) return;
    D.querySelectorAll('.nc-reel__card, #gallery .nc-masonry img').forEach(n => {
      if (n.dataset.ncBadge) return;
      n.dataset.ncBadge = '1';
      n.addEventListener('mouseenter', e => {
        tx = bx = e.clientX; ty = by = e.clientY;
        badgeEl.style.setProperty('--bx', bx + 'px');
        badgeEl.style.setProperty('--by', by + 'px');
        badgeEl.classList.add('on');
        root.classList.add('nc-badge-on');
      });
      n.addEventListener('mousemove', badgeMove);
      n.addEventListener('mouseleave', () => {
        badgeEl.classList.remove('on');
        root.classList.remove('nc-badge-on');
      });
    });
  }

  /* ============================================================
     КОЛЛАЖ В «О КЛУБЕ»: снимки под углами вокруг главного кадра
     ============================================================ */
  function buildCollage() {
    const grid = D.querySelector('#about .nc-about-grid');
    if (!grid || grid.querySelector('.nc-cl')) return;
    if (innerWidth < 760) return;

    const shots = [
      { src: 'assets/man-lead-bw.jpg',  cls: 'nc-cl__c--a nc-cl__c--bw', alt: '', par: -95 },
      { src: 'assets/hero-embrace.jpg', cls: 'nc-cl__c--b',              alt: '', par: 75  },
      { src: 'assets/green-path.jpg',   cls: 'nc-cl__c--c',              alt: '', par: -45 }
    ];

    const wrap = el('div', 'nc-cl');
    const cards = [];
    shots.forEach((s, i) => {
      const key = s.cls.split(' ')[0].slice(-1);           /* a | b | c */
      const box = D.createElement('div');
      box.className = 'nc-cl__w nc-cl__w--' + key;
      box.dataset.par = s.par;
      const fig = D.createElement('figure');
      fig.className = 'nc-cl__c ' + s.cls;
      fig.style.setProperty('--d', (160 + i * 140) + 'ms');
      const im = D.createElement('img');
      im.src = s.src; im.alt = s.alt; im.loading = 'lazy'; im.decoding = 'async';
      im.width = 800; im.height = 1000;          /* пропорция до загрузки */
      fig.appendChild(im);
      box.appendChild(fig);
      wrap.appendChild(box);
      cards.push(fig);
    });
    grid.appendChild(wrap);
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        cards.forEach(c => c.classList.add('in'));
        obs.disconnect();
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    io.observe(grid);
    setTimeout(() => cards.forEach(c => c.classList.add('in')), 5000);
  }

  /* ============================================================
     КИНЕТИЧЕСКИЙ ГЕРОЙ: кадр схлопывается в слово при прокрутке
     ============================================================ */
  function buildKinetic() {
    const bg = D.getElementById('nc-herobg');
    if (!bg || reduce) return;
    const prev = bg.querySelector('.nc-kin');
    /* старая разметка (одним куском) — заменяем на побуквенную */
    if (prev && prev.querySelector('.nc-kin__w')) return;
    if (prev) prev.remove();
    const k = el('div', 'nc-kin');
    const w = el('div', 'nc-kin__w');
    'NAIRI'.split('').forEach(ch => {
      const box = D.createElement('i');
      const gl = D.createElement('b');
      gl.textContent = ch;
      box.appendChild(gl);
      w.appendChild(box);
    });
    k.appendChild(w);
    bg.appendChild(k);
  }

  let kinSettling = false;

  /* smoothstep: без рывка на входе и выходе */
  const ss = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

  function kineticTick() {
    const k = D.querySelector('.nc-kin');
    const hero = D.getElementById('top');
    if (!k || !hero) return;
    const w = k.querySelector('.nc-kin__w');
    if (!w) return;
    const r = hero.getBoundingClientRect();
    const h = r.height || innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / h));

    /* Тёмное поле наплывает МЕДЛЕННО и до конца прозрачным не бывает:
       раньше оно вспыхивало за 16 % пути и кадр будто гасили — это и не нравилось. */
    const panel = ss((p - 0.04) / 0.34);

    /* Буквы не схлопываются из гигантского масштаба (экран от этого чернел,
       а в кадре болтался обрывок одной буквы). Каждая буква вытирается
       снизу вверх из-под маски, с небольшим перехлёстом по времени. */
    const glyphs = w.querySelectorAll('b');
    const n = glyphs.length || 1;
    for (let i = 0; i < n; i++) {
      const s0 = 0.07 + i * 0.045;
      const u = ss((p - s0) / 0.20);
      glyphs[i].style.setProperty('--u', u.toFixed(3));
    }

    /* Слово приходит крупным и оседает до обычного размера: 2.4 → 1.
       Не 16, как в первой версии (тогда экран чернел и в нём болтался
       обрывок буквы) — на 2.4 слово целиком помещается в кадр и читается
       с первого мгновения, а уменьшение видно и ощущается. */
    const settle = 1 + 1.4 * (1 - ss((p - 0.04) / 0.44));

    /* Держим слово по центру ТОГО, ЧТО ОТ ГЕРОЯ ОСТАЛОСЬ НА ЭКРАНЕ,
       и ужимаем под высоту этой полосы: иначе его режет нижний край секции. */
    /* Верх полосы считаем не от края экрана, а из-под шапки: она фиксированная
       и накрывает герой сверху. Иначе слово визуально сидит выше центра. */
    const hdr = D.getElementById('nc-header');
    const hdrB = hdr ? hdr.getBoundingClientRect().bottom : 0;
    const vTop = Math.max(hdrB, r.top);
    const vBot = Math.min(innerHeight, r.top + h);
    const band = Math.max(0, vBot - vTop);
    /* ВАЖНО: слой лежит внутри #nc-herobg, а тот живёт своей жизнью —
       параллакс оригинального сайта двигает его И увеличивает (scale ~1.12).
       Поэтому: центр берём у самого слоя, а смещение переводим в его
       собственные единицы, деля на этот масштаб. Без деления слово
       улетало ниже секции и его срезал её overflow:hidden. */
    const kb = k.getBoundingClientRect();
    const sc = k.offsetHeight ? kb.height / k.offsetHeight : 1;
    const want = (vTop + vBot) / 2 + band * 0.05;   /* чуть ниже середины */

    const base = (w.offsetHeight || 110) * sc;   /* высота слова на экране */
    const fit = band > 0 ? (band * 0.75) / base : 0;
    const shown = Math.min(settle, Math.max(0.30, fit));
    const bandFade = band < 170 ? Math.max(0, band / 170) : 1;

    /* Смещение не вычисляем «по формуле», а правим по факту: смотрим, где
       слово оказалось в прошлом кадре, и двигаем его ровно на разницу.
       Так нам не нужно знать, что именно вытворяет с #nc-herobg параллакс
       оригинального сайта (а он и сдвигает его, и масштабирует). */
    const rw = w.getBoundingClientRect();
    const prevKy = parseFloat(w.style.getPropertyValue('--ky')) || 0;
    const err = want - (rw.top + rw.height / 2);
    const ky = prevKy + err / (sc || 1);

    /* Параллакс оригинала двигает #nc-herobg в своём обработчике, и бывает,
       что он отрабатывает уже после нас. Тогда последний кадр прокрутки
       оставляет слово сдвинутым. Досчитываем ещё кадр, пока ошибка заметна. */
    if (Math.abs(err) > 0.5 && !kinSettling) {
      kinSettling = true;
      requestAnimationFrame(() => { kinSettling = false; kineticTick(); });
    }

    k.style.opacity = (panel * bandFade).toFixed(3);
    w.style.setProperty('--k', shown.toFixed(3));
    w.style.setProperty('--ky', ky.toFixed(1) + 'px');

    /* Кадр внутри букв подсвечиваем. Чем меньше от героя осталось, тем сильнее:
       к концу на экране остаётся верх кадра — там небо и кроны, почти чёрные,
       и слово-окно проваливалось в них. Вне букв поле всё равно чёрное
       (умножение на чёрный), так что пересветить картинку это не может. */
    const vid = D.getElementById('nc-hero-video');
    if (vid) {
      const low = 1 - Math.min(1, band / innerHeight);
      vid.style.setProperty('--nc-kin-b', (1 + panel * 0.95 + low * 1.7).toFixed(3));
      vid.style.setProperty('--nc-kin-s', (1 + panel * 0.30 + low * 0.35).toFixed(3));
    }

    /* текст героя уходит, пока поле наплывает — иначе он висит поверх тёмного */
    const h1 = hero.querySelector('h1');
    const box = h1 && h1.parentElement;
    if (box) box.style.opacity = (1 - Math.min(1, p / 0.38)).toFixed(3);
  }

  /* ============================================================
     ЛЕНТА: прокрутка управляет сценой, а не просто листает страницу.
     Секция залипает, кадры едут вбок, глубина считается покадрово.
     ============================================================ */
  let reelCards = [];

  function buildReel() {
    const sec = D.getElementById('gallery');
    if (!sec || sec.querySelector('.nc-reel-track')) return;
    if (reduce || innerWidth < 900) return;

    const masonry = sec.querySelector('.nc-masonry');
    if (!masonry) return;
    const imgs = [...masonry.querySelectorAll('img')];
    if (imgs.length < 4) return;

    const track = el('div', 'nc-reel-track');
    track.removeAttribute('aria-hidden');
    const stage = el('div', 'nc-reel-stage');
    stage.removeAttribute('aria-hidden');
    const reel = el('div', 'nc-reel');
    reel.removeAttribute('aria-hidden');

    imgs.forEach((im, i) => {
      const card = D.createElement('figure');
      card.className = 'nc-reel__card';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      const alt = im.getAttribute('alt') || '';
      const pic = D.createElement('img');
      pic.src = im.currentSrc || im.src;
      pic.alt = alt;
      /* размеры проставляем заранее: без них у кадра height:100% / width:auto
         даёт нулевую ширину, и лента схлопывается до загрузки снимка */
      const w = im.getAttribute('width') || im.naturalWidth;
      const h = im.getAttribute('height') || im.naturalHeight;
      if (w && h) { pic.width = w; pic.height = h; }
      pic.loading = 'eager';
      pic.decoding = 'async';
      const cap = D.createElement('figcaption');
      cap.innerHTML = '<em>' + String(i + 1).padStart(2, '0') + '</em><span></span>';
      cap.querySelector('span').textContent = alt;
      card.appendChild(pic);
      card.appendChild(cap);
      card.addEventListener('click', () => openLb(i));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(i); }
      });
      reel.appendChild(card);
    });

    stage.appendChild(reel);
    stage.appendChild(el('div', 'nc-reel__bar', '<i></i>'));
    stage.appendChild(el('div', 'nc-reel__hint', '<i></i><span class="nc-reel-word"></span>'));
    stage.appendChild(el('div', 'nc-reel__count', '<b>01</b> / ' + String(imgs.length).padStart(2, '0')));
    track.appendChild(stage);
    masonry.parentElement.appendChild(track);
    sec.classList.add('nc-reel-on');

    reelCards = [...reel.children];
    const word = stage.querySelector('.nc-reel-word');
    if (word) word.textContent = t('reel');

    /* снимки грузятся — пересчитываем длину прогона */
    let pending = 0;
    reel.querySelectorAll('img').forEach(im => {
      if (im.complete) return;
      pending++;
      im.addEventListener('load', () => { sizeReel(); reelTick(); if (!--pending) sizeReel(); }, { once: true });
      im.addEventListener('error', () => { if (!--pending) sizeReel(); }, { once: true });
    });
    sizeReel();
    reelTick();
  }

  /* длина вертикальной прокрутки равна тому, что лента проезжает вбок */
  function sizeReel() {
    const track = D.querySelector('.nc-reel-track');
    const reel = D.querySelector('.nc-reel');
    if (!track || !reel) return;
    const travel = Math.max(0, reel.scrollWidth - innerWidth);
    track.style.height = (travel + innerHeight) + 'px';
    track.dataset.travel = travel;
  }

  function reelTick() {
    const track = D.querySelector('.nc-reel-track');
    if (!track || !track.offsetParent) return;
    const reel = track.querySelector('.nc-reel');
    const travel = +track.dataset.travel || 0;
    if (!reel || travel <= 0) return;

    const rect = track.getBoundingClientRect();
    const top = rect.top;
    const span = track.offsetHeight - innerHeight;
    const p = span > 0 ? Math.min(1, Math.max(0, -top / span)) : 0;

    /* ручное закрепление сцены */
    const stage = track.querySelector('.nc-reel-stage');
    if (stage) {
      if (top > 0 || span <= 0) {
        if (stage.className !== 'nc-reel-stage') { stage.className = 'nc-reel-stage'; stage.style.cssText = ''; }
      } else if (-top >= span) {
        if (stage.className !== 'nc-reel-stage is-end') { stage.className = 'nc-reel-stage is-end'; stage.style.cssText = ''; }
      } else {
        stage.className = 'nc-reel-stage is-fixed';
        stage.style.left = rect.left + 'px';
        stage.style.width = rect.width + 'px';
      }
    }

    reel.style.transform = 'translate3d(' + (-p * travel).toFixed(1) + 'px,0,0)';

    const bar = track.querySelector('.nc-reel__bar i');
    if (bar) bar.style.setProperty('--p', p.toFixed(4));

    /* глубина: чем дальше кадр от центра экрана, тем он мельче и темнее */
    const cx = innerWidth / 2;
    let focus = 0, best = 1e9;
    reelCards.forEach((c, i) => {
      const r = c.getBoundingClientRect();
      const d = (r.left + r.width / 2 - cx) / cx;       /* -1 … 1 */
      const a = Math.min(Math.abs(d), 1.4);
      /* Без translateZ: перспектива отсчитывается от центра самой ленты,
         а она шире экрана в несколько раз — дальние кадры утягивало к центру
         и они наезжали друг на друга. Поворот и масштаб дают ту же глубину,
         но ничего не смещают. */
      c.style.transform =
        'rotateY(' + (-d * 15).toFixed(2) + 'deg) ' +
        'scale(' + (1 - a * 0.12).toFixed(3) + ')';
      c.style.filter = 'brightness(' + (1 - a * 0.32).toFixed(3) + ')';
      c.style.zIndex = String(50 - Math.round(a * 40));   /* ближний — поверх */
      if (a < best) { best = a; focus = i; }
      c.classList.toggle('is-focus', false);
    });
    if (reelCards[focus]) reelCards[focus].classList.add('is-focus');
    const cnt = track.querySelector('.nc-reel__count b');
    if (cnt) cnt.textContent = String(focus + 1).padStart(2, '0');
  }

  /* ─────────── конь: галоп покадрово ───────────
     В исходной сборке кадр менялся раз в ~1/50 высоты страницы —
     примерно раз в 300 px прокрутки, поэтому бега не было видно.
     Здесь кадры крутятся по времени, а их скорость берётся от скорости
     прокрутки: быстрее листаете — быстрее бежит; остановились — конь
     доигрывает шаг и встаёт.                                            */
  const FRAMES = 10;
  const frameSrc = [];
  for (let i = 0; i < FRAMES; i++) {
    const src = 'uploads/' + (i + 1) + '.jpg';
    frameSrc[i] = src;
    const pre = new Image();
    pre.src = src;                       /* прогрев кеша — смена кадра без мигания */
  }

  let phase = 0, speed = 0, curIdx = -1, rafId = 0, lastT = 0;

  /* подменяем <img> своим клоном: обработчик исходной сборки остаётся
     жив, но пишет уже в отсоединённый узел и ничему не мешает */
  function takeOverFrames(wrap) {
    if (D.getElementById('nc-horse-frame')) return;
    const orig = D.getElementById('nc-horse-img');
    if (!orig || !orig.parentElement) return;
    const fresh = orig.cloneNode(true);
    fresh.id = 'nc-horse-frame';
    fresh.removeAttribute('style');
    fresh.alt = '';
    orig.parentElement.insertBefore(fresh, orig);
    /* Исходный <img> НЕ удаляем: инициализация конструктора ищет его по id
       и без него зависает в цикле повторов, из-за чего не стартует
       карусель лошадей. Просто прячем — их код пишет в него впустую. */
    orig.style.display = 'none';
    orig.setAttribute('aria-hidden', 'true');
    curIdx = -1;
  }

  function tick(ts) {
    rafId = 0;
    const img = D.getElementById('nc-horse-frame');
    if (!img) return;
    const dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
    lastT = ts;

    speed *= Math.exp(-dt / 0.30);       /* выбег до остановки ≈ 1 с */
    if (speed > 0.6) {
      phase += speed * dt;
      const idx = Math.floor(phase) % FRAMES;
      if (idx !== curIdx) { curIdx = idx; img.src = frameSrc[idx]; }
      rafId = requestAnimationFrame(tick);
    } else {
      speed = 0; lastT = 0;
    }
  }

  function gallop(delta) {
    const want = 4 + Math.min(10, Math.abs(delta) * 0.4);   /* кадров в секунду */
    speed = Math.max(speed, want);
    if (!rafId) { lastT = 0; rafId = requestAnimationFrame(tick); }
  }

  /* ─────────── конь: положение по прогрессу чтения ─────────── */
  const luminance = rgb => {
    const m = (rgb || '').match(/\d+/g);
    if (!m || m.length < 3) return 1;
    return (0.2126 * +m[0] + 0.7152 * +m[1] + 0.0722 * +m[2]) / 255;
  };

  let lastY = 0, dir = 1, ticking = false;
  function ride() {
    ticking = false;
    const horse = D.getElementById('nc-horse-anim');
    const delta0 = scrollY - lastY;
    const ground = D.querySelector('.nc-horse-ground');
    if (!horse || !ground || !horse.classList.contains('nc-travel')) {
      lastY = scrollY;
      if (Math.abs(delta0) > 0.5) gallop(delta0);   /* на мобильных конь стоит, но бежит ногами */
      return;
    }

    const max = D.body.scrollHeight - innerHeight;
    const prog = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    /* по краям оставляем место под плавающие кнопки «Ambient» и «Concierge» */
    const padL = innerWidth > 1100 ? 196 : 150;
    const padR = innerWidth > 1100 ? 210 : 160;
    const w = horse.offsetWidth || 130;

    const delta = scrollY - lastY;
    if (delta > 2) dir = 1;
    else if (delta < -2) dir = -1;
    lastY = scrollY;
    if (Math.abs(delta) > 0.5) gallop(delta);

    const x = padL + prog * Math.max(0, innerWidth - w - padL - padR);
    horse.style.setProperty('--nc-horse-x', x.toFixed(1) + 'px');
    horse.style.setProperty('--nc-horse-dir', dir);
    ground.style.setProperty('--nc-prog', prog.toFixed(4));
    const riding = scrollY > innerHeight * 0.75;
    ground.classList.toggle('on', riding);
    horse.classList.toggle('riding', riding);

    /* под копытами тёмная полоса? — конь и дорожка светлеют */
    const y = innerHeight - 40;
    let dark = false;
    for (const s of D.querySelectorAll('section, footer')) {
      const r = s.getBoundingClientRect();
      if (r.top <= y && r.bottom >= y) { dark = luminance(getComputedStyle(s).backgroundColor) < 0.45; break; }
    }
    horse.classList.toggle('on-dark', dark);
    ground.classList.toggle('on-dark', dark);
  }
  const frame = () => { ride(); reelTick(); kineticTick(); sceneTick(); collageTick(); };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };


  /* ============================================================
     Доработка: просмотр снимков, каскад плитки, счётчики, наверх
     ============================================================ */
  root.classList.add('nc-js');

  /* ─────────── 1. появление: подъём с раскрытием кадра ─────────── */
  function riseIn(sel, step) {
    const els = [...D.querySelectorAll(sel)].filter(e => !e.dataset.ncRise);
    if (!els.length) return;
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.style.transitionDelay = Math.min((+e.target.dataset.ncI || 0) * step, 700) + 'ms';
        e.target.classList.add('nc-in');
        obs.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    els.forEach((el, i) => {
      el.dataset.ncRise = '1';
      el.dataset.ncI = i;
      el.classList.add('nc-rise');
      io.observe(el);
    });
    /* страховка: если наблюдатель не сработает — показать всё */
    setTimeout(() => els.forEach(e => e.classList.add('nc-in')), 4500);
  }

  function cascadeTiles() {
    riseIn('#gallery .nc-masonry > div', 70);
    riseIn('#lookbook .nc-look', 90);
    riseIn('.nc-insta-grid .nc-insta', 70);
    riseIn('#contact .nc-footer-grid > div', 110);
  }

  /* ─────────── 1b. марка в подвале вместо пустоты ─────────── */
  function footerMark() {
    const f = D.getElementById('contact');
    if (!f || f.querySelector('.nc-foot-mark')) return;
    const grid = f.querySelector('.nc-footer-grid');
    if (!grid || !grid.parentElement) return;
    const I = window.NC_I18N;
    const place = (I && I.t) ? I.t('foot_place') : 'Dzoraghbyur · Kotayk · Armenia';
    const m = el('div', 'nc-foot-mark',
      '<b>Nairi Country Club</b><i class="nc-foot-place" data-i18n="foot_place">' + place + '</i>');
    grid.parentElement.insertBefore(m, grid);
  }

  /* ─────────── 2. счётчики в цифрах «О клубе» ─────────── */
  function countUp() {
    const about = D.getElementById('about');
    if (!about) return;
    const nodes = [...about.querySelectorAll('div:not([data-nc-count])')].filter(d =>
      d.children.length === 0 &&
      /^\d/.test(d.textContent.trim()) &&
      parseFloat(getComputedStyle(d).fontSize) > 30);
    if (!nodes.length) return;
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        obs.unobserve(e.target);
        const full = e.target.textContent.trim();
        const m = full.match(/^(\d+)(.*)$/);
        if (!m) return;                       /* «∞» и прочее оставляем как есть */
        const target = +m[1], suffix = m[2];
        const dur = 1300;
        const t0 = performance.now();
        const step = now => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          e.target.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(step);
        };
        e.target.textContent = '0' + suffix;
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    nodes.forEach(n => { n.dataset.ncCount = '1'; io.observe(n); });
  }

  /* ─────────── 3. полноэкранный просмотр снимков ─────────── */
  let lbShots = [], lbIdx = 0, lbBox = null;

  function buildLightbox() {
    if (D.querySelector('.nc-lb')) return D.querySelector('.nc-lb');
    const box = D.createElement('div');
    box.className = 'nc-lb';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Gallery');
    box.innerHTML =
      '<img class="nc-lb__img" alt="">' +
      '<button class="nc-lb__btn nc-lb__close" type="button" aria-label="Close">' +
        '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
      '<button class="nc-lb__btn nc-lb__prev" type="button" aria-label="Previous">' +
        '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg></button>' +
      '<button class="nc-lb__btn nc-lb__next" type="button" aria-label="Next">' +
        '<svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg></button>' +
      '<div class="nc-lb__bar"><span class="nc-lb__cap"></span><span class="nc-lb__n"></span></div>';
    D.body.appendChild(box);

    box.querySelector('.nc-lb__close').addEventListener('click', closeLb);
    box.querySelector('.nc-lb__prev').addEventListener('click', e => { e.stopPropagation(); showLb(lbIdx - 1); });
    box.querySelector('.nc-lb__next').addEventListener('click', e => { e.stopPropagation(); showLb(lbIdx + 1); });
    box.addEventListener('click', e => { if (e.target === box) closeLb(); });

    /* свайп на тач-экранах */
    let sx = 0;
    box.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 48) showLb(lbIdx + (dx < 0 ? 1 : -1));
    }, { passive: true });

    lbBox = box;
    return box;
  }

  function showLb(i) {
    if (!lbShots.length) return;
    lbIdx = (i + lbShots.length) % lbShots.length;
    const shot = lbShots[lbIdx];
    const box = buildLightbox();
    const img = box.querySelector('.nc-lb__img');
    box.classList.remove('ready');
    const next = new Image();
    next.onload = () => {
      img.src = shot.src;
      img.alt = shot.alt || '';
      box.querySelector('.nc-lb__cap').textContent = shot.alt || '';
      box.querySelector('.nc-lb__n').textContent =
        String(lbIdx + 1).padStart(2, '0') + ' / ' + String(lbShots.length).padStart(2, '0');
      requestAnimationFrame(() => box.classList.add('ready'));
    };
    next.src = shot.src;
    /* подогреваем соседний кадр */
    const nb = new Image(); nb.src = lbShots[(lbIdx + 1) % lbShots.length].src;
  }

  function openLb(i) {
    const box = buildLightbox();
    D.body.classList.add('nc-lb-open');
    box.classList.add('open');
    showLb(i);
    const c = box.querySelector('.nc-lb__close');
    if (c) c.focus({ preventScroll: true });
  }
  function closeLb() {
    if (!lbBox) return;
    lbBox.classList.remove('open', 'ready');
    D.body.classList.remove('nc-lb-open');
  }

  function wireGallery() {
    const imgs = [...D.querySelectorAll('#gallery .nc-masonry img')];
    if (!imgs.length) return;
    lbShots = imgs.map(im => ({ src: im.currentSrc || im.src, alt: im.getAttribute('alt') || '' }));
    imgs.forEach((im, i) => {
      if (im.dataset.ncLb) { im.dataset.ncLbI = i; return; }
      im.dataset.ncLb = '1';
      im.dataset.ncLbI = i;
      im.setAttribute('role', 'button');
      im.setAttribute('tabindex', '0');
      im.addEventListener('click', () => openLb(+im.dataset.ncLbI));
      im.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(+im.dataset.ncLbI); }
      });
    });
  }

  D.addEventListener('keydown', e => {
    if (!lbBox || !lbBox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowRight') showLb(lbIdx + 1);
    else if (e.key === 'ArrowLeft') showLb(lbIdx - 1);
  });

  /* ─────────── 4. кнопка «наверх» ─────────── */
  function buildTop() {
    if (D.querySelector('.nc-top')) return;
    const b = D.createElement('button');
    b.className = 'nc-top';
    b.type = 'button';
    b.setAttribute('aria-label', 'Back to top');
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    b.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
    D.body.appendChild(b);
  }
  function toggleTop() {
    const b = D.querySelector('.nc-top');
    if (b) b.classList.toggle('on', scrollY > innerHeight * 1.2);
  }

  /* ─────────── 5. лёгкое видео, даже если разметку переэкспортировали ─────────── */
  function lightenHero() {
    const v = D.getElementById('nc-hero-video');
    if (!v || v.dataset.ncLight) return;
    v.dataset.ncLight = '1';
    if (/arajinvd\.mp4(\?|$)/.test(v.getAttribute('src') || '')) {
      v.setAttribute('preload', 'metadata');
      v.setAttribute('poster', 'assets/hero-poster.jpg');
      v.src = 'assets/arajinvd-web.mp4';
      v.load();
    }
  }

  /* ─────────── 6. автолистание замирает под курсором ─────────── */
  function hoverPause() {
    [['reviews', 7000], ['horses', 6500]].forEach(pair => {
      const sec = D.getElementById(pair[0]);
      if (!sec || sec.dataset.ncPause) return;
      sec.dataset.ncPause = '1';
      sec.addEventListener('mouseenter', () => pauseAuto(pair[1]));
      sec.addEventListener('mouseleave', () => resumeAuto(pair[1]));
      sec.addEventListener('focusin', () => pauseAuto(pair[1]));
      sec.addEventListener('focusout', () => resumeAuto(pair[1]));
    });
  }

  /* ─────────── 7. лошадей листают стрелки клавиатуры ─────────── */
  function arrowKeys() {
    if (D.body.dataset.ncArrows) return;
    D.body.dataset.ncArrows = '1';
    D.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (lbBox && lbBox.classList.contains('open')) return;       /* там свои стрелки */
      const tag = (e.target && e.target.tagName) || '';
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable)) return;
      const sec = D.getElementById('horses');
      if (!sec) return;
      const r = sec.getBoundingClientRect();
      if (r.top > innerHeight * 0.6 || r.bottom < innerHeight * 0.4) return;  /* секция не на экране */
      const btn = sec.querySelector('button[aria-label="' +
        (e.key === 'ArrowLeft' ? 'Previous horse' : 'Next horse') + '"]');
      if (btn) { e.preventDefault(); btn.click(); }
    });
  }


  /* ============================================================
     FAQ — «картотека». Родной аккордеон не работал: его обработчик
     вешается в componentDidMount конструктора, а dc-runtime потом
     перерисовывает DOM и слушатели умирают вместе со старыми узлами.
     Лечим делегированием от document: оно переживает любую перерисовку.
     Разметку не трогаем — только классы, стили и поведение.
     ============================================================ */
  let faqWired = false, faqTouched = false;

  function faqItems() {
    return [...D.querySelectorAll('#faq .nc-faq')];
  }

  function faqCount() {
    const b = D.querySelector('.nc-faq2__count b');
    if (!b) return;
    const list = faqItems();
    const i = list.findIndex(n => n.classList.contains('nc-faq-on'));
    b.textContent = i < 0 ? '—' : String(i + 1).padStart(2, '0');
  }

  function faqOpen(item) {
    const list = faqItems();
    const was = item && item.classList.contains('nc-faq-on');

    /* всегда сначала приводим всё к закрытому виду: если родной обработчик
       всё-таки сработал раньше нас, мы просто перекрываем его результат */
    list.forEach(o => {
      o.classList.remove('nc-faq-on');
      o.removeAttribute('data-open');
      const a = o.querySelector('.nc-faq-a');
      const b = o.querySelector('.nc-faq-q');
      if (a) a.style.maxHeight = '0px';
      if (b) b.setAttribute('aria-expanded', 'false');
    });

    if (was || !item) { faqCount(); return; }

    item.classList.add('nc-faq-on');
    const a = item.querySelector('.nc-faq-a');
    const b = item.querySelector('.nc-faq-q');
    if (a) a.style.maxHeight = a.scrollHeight + 'px';
    if (b) b.setAttribute('aria-expanded', 'true');
    faqCount();
  }

  function faqResize() {
    const on = D.querySelector('#faq .nc-faq.nc-faq-on .nc-faq-a');
    if (on) on.style.maxHeight = on.scrollHeight + 'px';
  }

  function buildFaq() {
    const sec = D.getElementById('faq');
    if (!sec) return;
    const inner = sec.firstElementChild;
    if (!inner) return;
    const head = inner.firstElementChild;
    const list = head && head.nextElementSibling;
    if (!head || !list || !list.querySelector('.nc-faq')) return;

    sec.classList.add('nc-faq2');
    inner.classList.add('nc-faq2__grid');
    head.classList.add('nc-faq2__head');
    list.classList.add('nc-faq2__list');

    if (!head.querySelector('.nc-faq2__count')) {
      const n = faqItems().length;
      head.appendChild(el('div', 'nc-faq2__count',
        '<b>—</b><i></i><span>' + String(n).padStart(2, '0') + '</span>'));
    }
    faqCount();

    /* Первый вопрос открыт сразу: секция не выглядит пустым списком.
       Проверяем на каждой пересборке — конструктор может заменить узлы
       и состояние потеряется, — но только пока посетитель сам не кликал. */
    if (!faqTouched && !D.querySelector('#faq .nc-faq.nc-faq-on')) {
      const first = faqItems()[0];
      if (first) faqOpen(first);
    }

    if (faqWired) return;
    faqWired = true;
    /* делегирование: узлы могут быть заменены, document — нет */
    D.addEventListener('click', e => {
      const t = e.target;
      const btn = t && t.closest ? t.closest('#faq .nc-faq-q') : null;
      if (!btn) return;
      e.preventDefault();
      faqTouched = true;
      faqOpen(btn.closest('.nc-faq'));
    });
    addEventListener('resize', faqResize);
  }

  function extras() {
    lightenHero();
    footerMark();
    buildReel();
    buildKinetic();
    buildCollage();
    buildScene();
    wireBadge();
    buildFaq();
    hoverPause();
    arrowKeys();
    cascadeTiles();
    countUp();
    wireGallery();
    buildTop();
    toggleTop();
  }
  addEventListener('scroll', toggleTop, { passive: true });

  /* ─────────── запуск и восстановление после перерисовок ─────────── */
  let pending;
  const remount = () => { clearTimeout(pending); pending = setTimeout(() => { mount(); extras(); lastY = scrollY; ride(); }, 140); };

  mount();
  extras();
  addEventListener('DOMContentLoaded', remount);
  addEventListener('load', remount);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { sizeReel(); remount(); });
  setInterval(applyLight, 30000);
  [400, 1200, 2500].forEach(ms => setTimeout(remount, ms));

  new MutationObserver(muts => {
    for (const m of muts) {
      for (const n of m.addedNodes) {
        if (n.nodeType === 1 && !(n.className && String(n.className).startsWith('nc-'))) { remount(); return; }
      }
      if (m.removedNodes.length) { remount(); return; }
    }
  }).observe(D.documentElement, { childList: true, subtree: true });

  /* смена языка — перерисовать добавленные строки */
  D.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-lang]');
    if (!b) return;
    const v = (b.getAttribute('data-lang') || '').slice(0, 2).toLowerCase();
    if (T[v]) { lang = v; setTimeout(applyLight, 60); }
  });
  /* the builder also announces the switch — catch it whatever triggered it */
  D.addEventListener('nc:lang', e => {
    const v = String(e.detail || '').slice(0, 2).toLowerCase();
    if (T[v] && v !== lang) { lang = v; }
    setTimeout(applyLight, 60);
  });

  window.NAIRI_ENHANCE = { mount, extras, buildScene, sceneTick, wireBadge, buildCollage, buildKinetic, kineticTick, buildReel, sizeReel, reelTick, pauseAuto, resumeAuto, applyLight, clubNow, dayPartOf, openLb, get lang() { return lang; } };
})();
