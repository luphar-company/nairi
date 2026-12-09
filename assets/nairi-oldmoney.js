/* ═══════════════════════════════════════════════════════════════════
   NAIRI — "OLD MONEY" LAYER (behaviour)

   1. THE GALLOP. One pinned chapter before "Meet Our Horses": on cream,
      the horse gallops in place through three sections — each a near-still
      photograph with its text crossing right to left;
      then it moves right and the chapter gradually turns racing
      green, the horse turning cream, still galloping into the stable.
   2. Inertia scrolling (Lenis), word-by-word title reveals, chapter
      numerals, curtain unveils, graded photography, progress hairline,
      velocity-skewed marquee.
   Idempotent: the builder re-renders the DOM, so everything re-applies.
   ═══════════════════════════════════════════════════════════════════ */
(() => {
  const D = document, W = window;
  const reduce = W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'];

  /* ─────────── 1. THE GALLOP — one pinned chapter before "Meet Our Horses" ───────────
     Cream page, the horse in racing-green ink galloping in place while
     three sections pass in turn: a photograph fades in and holds almost
     still while its headline and an italic line cross right to left. Then the horse moves to the right and the whole chapter slowly turns:
     the page to racing green, the horse to cream — ending on the exact
     green of the stable section below, the horse still galloping.

     The colour change is continuous: background, text and the horse's ink
     are interpolated together as the horse moves right.
     Pinning is manual (absolute → fixed → absolute): .nc-cursor-host has
     overflow:hidden auto, which breaks position:sticky (see README).      */
  /* every string this script injects lives in the page dictionary
     (window.NC_I18N); the second argument is the English fallback used
     before the builder's script has run.                               */
  const T = (k, fb) => { const I = W.NC_I18N; const v = I && I.t ? I.t(k) : null; return (v && v !== k) ? v : fb; };

  const FRAMES = 10;
  const PX_PER_FRAME = 38;
  const INK_GREEN = [31, 42, 23], INK_CREAM = [240, 231, 210];

  let srcImgs = [], framesG = [], framesC = [], boxW = 0, OUT_H = 0, ready = false;
  const dprOf = () => Math.min(2, W.devicePixelRatio || 1);
  const displayH = () => {
    /* a hidden or not-yet-laid-out tab reports innerWidth/innerHeight 0 */
    const vw = innerWidth || D.documentElement.clientWidth || 0;
    const vh = innerHeight || D.documentElement.clientHeight || 0;
    return Math.round(Math.min(vh * .45, vw * .42, 560));
  };

  /* Line art is tiny (≈160 px): upscale in 2× steps at the exact device-pixel
     size, blur a touch so the pixel staircase melts, then re-threshold the
     alpha with a narrow smoothstep → smooth, vector-like engraved strokes. */
  function upscale(img, w, h) {
    let c = D.createElement('canvas'), cw = img.naturalWidth, ch = img.naturalHeight;
    c.width = cw; c.height = ch;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch); x.drawImage(img, 0, 0);
    while (cw * 2 < w) {
      const n = D.createElement('canvas'); n.width = cw * 2; n.height = ch * 2;
      const nx = n.getContext('2d'); nx.imageSmoothingQuality = 'high';
      nx.drawImage(c, 0, 0, n.width, n.height);
      c = n; cw = n.width; ch = n.height;
    }
    const out = D.createElement('canvas'); out.width = w; out.height = h;
    const ox = out.getContext('2d', { willReadFrequently: true });
    ox.fillStyle = '#fff'; ox.fillRect(0, 0, w, h);
    const k = w / img.naturalWidth;
    ox.filter = 'blur(' + (k * .38).toFixed(2) + 'px)';
    ox.imageSmoothingQuality = 'high';
    ox.drawImage(c, 0, 0, w, h);
    ox.filter = 'none';
    return { ox, k };
  }

  function tinted(alpha, w, h, ink) {
    const c = D.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), d = x.createImageData(w, h), p = d.data;
    for (let i = 0, j = 0; j < alpha.length; i += 4, j++) {
      p[i] = ink[0]; p[i + 1] = ink[1]; p[i + 2] = ink[2]; p[i + 3] = alpha[j];
    }
    x.putImageData(d, 0, 0);
    return c;
  }

  function buildFrames() {
    const imgs = srcImgs.filter(i => i.naturalWidth > 0 && i.naturalHeight > 0);
    const outH = Math.round(displayH() * dprOf());
    const maxH = imgs.length ? Math.max(...imgs.map(i => i.naturalHeight)) : 0;
    /* the viewport can still measure 0 (hidden tab, pane not laid out yet):
       a zero scale would make 0-wide canvases and getImageData would throw,
       so bail out and let the resize handler / boot poll try again        */
    if (!imgs.length || outH < 1 || maxH < 1) return false;
    OUT_H = outH;
    const scale = OUT_H / maxH;
    boxW = Math.ceil(Math.max(...imgs.map(i => i.naturalWidth)) * scale);
    framesG = []; framesC = [];
    imgs.forEach(img => {
      const w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
      const { ox, k } = upscale(img, w, h);
      const p = ox.getImageData(0, 0, w, h).data;
      /* light ink on dark reads thinner than dark on light (irradiation),
         so the cream version is cut with a lower threshold → bolder line */
      const alphaG = new Uint8ClampedArray(w * h), alphaC = new Uint8ClampedArray(w * h);
      const soft = Math.min(.18, 1.6 / k), loG = .24 - soft / 2, loC = .13 - soft / 2;
      for (let i = 0, j = 0; i < p.length; i += 4, j++) {
        const ink = 1 - (p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114) / 255;
        let a = Math.min(1, Math.max(0, (ink - loG) / soft));
        let c = Math.min(1, Math.max(0, (ink - loC) / soft));
        alphaG[j] = a * a * (3 - 2 * a) * 255;
        alphaC[j] = c * c * (3 - 2 * c) * 255;
      }
      framesG.push(tinted(alphaG, w, h, INK_GREEN));
      framesC.push(tinted(alphaC, w, h, INK_CREAM));
    });
    ready = framesG.length > 0;
    return ready;
  }

  function loadFrames() {
    return Promise.all(Array.from({ length: FRAMES }, (_, i) => new Promise(res => {
      const im = new Image();
      im.onload = () => res(im); im.onerror = () => res(null);
      im.src = 'uploads/' + (i + 1) + '.jpg';
    }))).then(list => list.filter(Boolean));
  }

  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = t => t * t * (3 - 2 * t);
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* act I content: three sections in sequence. In each, a photograph fades
     in and barely drifts, while its headline and a smaller italic line
     cross the screen from right to left (the italic line a little slower).
     Copy is the site's own About text and figures.                        */
  const SECTIONS = [
    // key, headline, italic line, photo, alt, photo side (r/l), window [start, end] of scene progress, photo fade-in point
    ['om_s1', 'Where the gallop <em>sets the pace</em>', 'Nairi Country Club · since 2014', 'assets/arena-rider.jpg', 'Rider in the Nairi arena', 'r', [0, .3], .06],
    ['om_s2', '<em>Luxury</em> is quiet', 'the weight of a saddle, the warmth of a horse’s breath', 'assets/rider-dress.jpg', 'Rider with a Friesian', 'r', [.26, .54], .06],
    /* by now the horse has run to the right, so the last photograph takes the left */
    ['om_s3', 'Fourteen horses. <em>Nine hectares.</em>', 'one unhurried pace', 'assets/man-lead-bw.jpg', 'A horse led by hand', 'l', [.52, .9], .3],
  ];
  const PLATES = ['The Arena', 'The Friesians', 'Led by Hand'];
  const content = () => SECTIONS.map(([k, h, sub, src, alt, side], i) =>
    '<div class="om-s">' +
      '<div class="om-s__h"><span>' + T(k + '_h', h) + '</span></div>' +
      '<figure class="om-s__ph om-s__ph--' + side + '">' +
        '<div class="om-s__mat"><div class="om-s__img"><img src="' + src + '" alt="' + alt + '"></div></div>' +
        '<figcaption><b>' + ['I', 'II', 'III'][i] + '</b><i></i>' + T('om_plate' + (i + 1), PLATES[i]) + '</figcaption>' +
      '</figure>' +
      '<div class="om-s__sub"><span><i></i>' + T(k + '_sub', sub) + '</span></div>' +
    '</div>').join('');

  /* palette the chapter travels through, cream → racing green. The page goes
     via a warm olive-brass (a straight RGB blend turns muddy grey); the ink
     flips quickly around the middle so the horse never loses contrast.   */
  const PAL = {
    bg:     [[242, 234, 219], [150, 138, 98], [31, 42, 23]],
    ink:    [[31, 42, 23], [240, 231, 210]],
    accent: [[168, 131, 74], [205, 178, 131]],
  };
  const mix = (stops, t) => {
    if (stops.length === 3) { const a = t < .5 ? 0 : 1; t = t < .5 ? t * 2 : (t - .5) * 2; stops = [stops[a], stops[a + 1]]; }
    return stops[0].map((v, i) => Math.round(v + (stops[1][i] - v) * t));
  };
  const inkT = t => smooth(clamp((t - .4) / .2));
  const rgb = c => 'rgb(' + c.join(',') + ')';

  let G = null;
  function buildScene() {
    if (!ready || D.getElementById('om-gallop')) return;
    const anchor = D.getElementById('horses');
    if (!anchor || !anchor.parentElement) return;
    const o = D.createElement('div');
    o.id = 'om-gallop';
    o.innerHTML =
      '<div class="om-g__stage">' +
        content() +
        '<div class="om-g__ground"></div>' +
        '<div class="om-g__shadow"></div>' +
        '<canvas class="om-g__horse" aria-hidden="true"></canvas>' +
        '<div class="om-g__outro"><img src="assets/crest-cream.png" alt=""><span>' + T('om_outro_label', 'The Stable') + '</span><em>' + T('om_outro_line', 'Now, meet the horses.') + '</em></div>' +
      '</div>';
    anchor.parentElement.insertBefore(o, anchor);
    const cv = o.querySelector('canvas');
    G = {
      o, stage: o.firstChild, cv, ctx: cv.getContext('2d'),
      sections: [...o.querySelectorAll('.om-s')].map((el, i) => ({
        el, h: el.querySelector('.om-s__h span'), sub: el.querySelector('.om-s__sub span'),
        ph: el.querySelector('.om-s__ph'), win: SECTIONS[i][6], fi: SECTIONS[i][7],
        img: el.querySelector('.om-s__img'), pic: el.querySelector('.om-s__img img'), cap: el.querySelector('figcaption'),
      })),
    };
    sizeScene();
    sy = W.scrollY; lastKey = ''; kick();
  }

  function sizeScene() {
    if (!G) return;
    const dpr = dprOf();
    G.cv.width = boxW; G.cv.height = OUT_H;
    G.cv.style.width = boxW / dpr + 'px'; G.cv.style.height = OUT_H / dpr + 'px';
    G.hw = boxW / dpr;
    G.stage.style.setProperty('--om-hw', G.hw + 'px');
    lastKey = '';
  }

  let rsz = 0;
  addEventListener('resize', () => {
    clearTimeout(rsz);
    rsz = setTimeout(() => {
      if (!srcImgs.length) return;
      if (Math.abs(Math.round(displayH() * dprOf()) - OUT_H) >= 8) buildFrames();
      sizeScene(); kick();
    }, 250);
  });

  /* one canvas: blend the fine (dark-on-light) and bold (light-on-dark)
     stroke cuts by t, then tint the whole horse with the current ink */
  let lastKey = '';
  function paint(idx, t) {
    const key = idx + '|' + t.toFixed(3);
    if (key === lastKey) return;
    lastKey = key;
    const ctx = G.ctx, fg = framesG[idx], fc = framesC[idx];
    if (!fg || !fc) return;
    const x = Math.round((boxW - fg.width) / 2), y = OUT_H - fg.height;   // hooves on one line
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, boxW, OUT_H);
    ctx.globalAlpha = 1;
    ctx.drawImage(fg, x, y);
    const k = inkT(t);
    if (k > 0) { ctx.globalAlpha = k; ctx.drawImage(fc, x, y); ctx.globalAlpha = 1; }
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = rgb(mix(PAL.ink, inkT(t)));
    ctx.fillRect(0, 0, boxW, OUT_H);
    ctx.globalCompositeOperation = 'source-over';
  }

  let sy = 0, speed = 0, raf = 0, sceneT = 0;
  function sceneLoop() {
    raf = 0;
    marqueeTick();
    if (G && !G.o.isConnected) G = null;
    if (!G) return;
    const target = W.scrollY, prev = sy;
    sy += (target - sy) * .25;
    if (Math.abs(target - sy) < .05) sy = target;
    speed += (Math.min(40, Math.abs(sy - prev)) - speed) * .12;

    const r = G.o.getBoundingClientRect();
    if (r.bottom > -innerHeight && r.top < innerHeight * 2) {
      const run = G.o.offsetHeight - innerHeight;
      G.stage.classList.toggle('is-fixed', r.top <= 0 && r.bottom > innerHeight);
      G.stage.classList.toggle('is-end', r.bottom <= innerHeight);

      const lag = target - sy;                                    // smoothing offset
      const p = clamp((-r.top - lag) / run);
      const vw = innerWidth;

      /* act I — section by section: text crosses right → left, the photo
         holds almost still (a slow drift of a few pixels)                  */
      const vh = innerHeight;
      G.sections.forEach(sec => {
        const [s0, s1] = sec.win;
        const q = (p - s0) / (s1 - s0);
        const live = q > 0 && q < 1;
        sec.el.style.visibility = live ? 'visible' : 'hidden';
        if (!live) return;
        const hw = sec.h.offsetWidth, sw = sec.sub.offsetWidth;
        sec.h.style.transform = 'translate3d(' + (vw - q * (vw + hw)).toFixed(1) + 'px,0,0)';
        const qs = clamp((q - .08) / .92);                       // italic line trails a beat behind
        sec.sub.style.transform = 'translate3d(' + (vw - qs * (vw + sw)).toFixed(1) + 'px,0,0)';
        /* the photograph opens as an arched window, then breathes in very
           slowly while it is on show                                       */
        const inA = smooth(clamp((q - sec.fi) / .18));
        const outA = smooth(clamp((q - .76) / .2));
        const open = easeIO(clamp((q - sec.fi - .04) / .26));
        sec.ph.style.opacity = (inA * (1 - outA)).toFixed(3);
        sec.ph.style.transform = 'translate3d(0,' + ((.5 - q) * vh * .04 + (1 - inA) * 18).toFixed(1) + 'px,0)';
        /* arched window: a small arch at the sill opens up and out to full */
        sec.img.style.clipPath = 'inset(' + ((1 - open) * 58).toFixed(2) + '% ' + ((1 - open) * 36).toFixed(2) +
          '% 0 ' + ((1 - open) * 36).toFixed(2) + '% round 999px 999px 0 0)';
        sec.pic.style.transform = 'scale(' + (1.14 - .12 * clamp(q)).toFixed(4) + ')';
        sec.cap.style.opacity = (smooth(clamp((q - sec.fi - .2) / .15)) * (1 - outA)).toFixed(3);
      });

      /* act II — the horse moves to the right and, as it goes, the whole
         chapter turns: cream page → racing green, green ink → cream      */
      const t = easeIO(clamp((p - .5) / .3));
      sceneT = t;
      const small = vw < 760;
      const homeX = vw * (small ? .5 : .26) - G.hw / 2;
      const endX = vw * (small ? .5 : .72) - G.hw / 2;
      const hx = homeX + t * (endX - homeX);

      const st = G.stage.style;
      st.setProperty('--hx', hx.toFixed(1) + 'px');
      if (!G.stage.classList.contains('is-end')) {           // once ended, the stable section drives the colour
        st.setProperty('--bg', rgb(mix(PAL.bg, t)));
        st.setProperty('--ink', rgb(mix(PAL.ink, inkT(t))));
        st.setProperty('--accent', rgb(mix(PAL.accent, inkT(t))));
        st.setProperty('--om-fade', '0');
      }
      st.setProperty('--t', t.toFixed(3));
      st.setProperty('--in', smooth(clamp(p / .05)).toFixed(3));
      st.setProperty('--outro', smooth(clamp((p - .88) / .08)).toFixed(3));
      st.setProperty('--lean', (clamp(speed / 30) * 1.4 + Math.sin(t * Math.PI) * 1.2).toFixed(2) + 'deg');

      /* stride: distance scrolled inside the chapter */
      paint(mod(Math.floor(Math.max(0, -r.top - lag) / PX_PER_FRAME), framesG.length), t);
      stableBgTick();
      headerTick();
    }
    if (Math.abs(target - sy) > .05 || speed > .05) raf = requestAnimationFrame(sceneLoop);
    else speed = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(sceneLoop); };

  /* ─────────── 2. INERTIA SCROLL ─────────── */
  let lenis = null;
  function startLenis() {
    if (reduce || matchMedia('(pointer: coarse)').matches) return;
    const s = D.createElement('script');
    s.src = 'https://unpkg.com/lenis@1.1.13/dist/lenis.min.js';
    s.onload = () => {
      if (!W.Lenis) return;
      lenis = new W.Lenis({
        duration: 1.25,
        easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: .95,
        prevent: node => !!(node.closest && node.closest('.nc-lb, #nc-gift-dialog, .nc-mobilemenu, [data-lenis-prevent], select, textarea')),
      });
      const tick = t => {
        /* modals and the lightbox lock the page: hand control back */
        const locked = /nc-lb-open|nc-menu-open|nc-unavail-open/.test(D.body.className) ||
          getComputedStyle(D.body).overflow === 'hidden';
        if (locked && !lenis.isStopped) lenis.stop(); else if (!locked && lenis.isStopped) lenis.start();
        lenis.raf(t); requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      /* in-page anchors glide through Lenis (respecting the fixed header) */
      D.addEventListener('click', e => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
        const a = e.target.closest && e.target.closest('a[href^="#"]');
        if (!a) return;
        const id = a.getAttribute('href');
        if (id.length < 2) return;
        const t = D.querySelector(id);
        if (!t) return;
        e.preventDefault();
        lenis.scrollTo(t, { offset: -70, duration: 1.6 });
      });
    };
    D.head.appendChild(s);
  }

  /* ─────────── 3. ORNAMENT & MOTION ─────────── */
  const shown = new WeakSet(), seen = new WeakSet();
  const addC = (el, c) => { if (!el.classList.contains(c)) el.classList.add(c); };
  const io = 'IntersectionObserver' in W ? new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) { shown.add(e.target); addC(e.target, 'om-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0 }) : null;
  const watch = el => {
    if (reduce || !io || shown.has(el)) { addC(el, 'om-in'); return; }
    if (!seen.has(el)) { seen.add(el); io.observe(el); }
  };

  /* split a heading into masked words; re-run after i18n swaps its text */
  function splitWords(h) {
    if (h.querySelector('.om-w')) return;
    const walker = D.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
    let i = 0;
    nodes.forEach(t => {
      const frag = D.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(D.createTextNode(part)); return; }
        const w = D.createElement('span'); w.className = 'om-w';
        const inner = D.createElement('span'); inner.className = 'om-wi'; inner.textContent = part;
        inner.style.setProperty('--i', i++);
        w.appendChild(inner); frag.appendChild(w);
      });
      t.parentNode.replaceChild(frag, t);
    });
  }

  function builderReady() { return D.querySelectorAll('#map .nc-map-pt').length > 0; }

  function decorate() {
    if (!D.getElementById('om-progress')) {
      const p = D.createElement('div'); p.id = 'om-progress'; D.body.appendChild(p);
    }

    /* the cursor circle carries the "View" word (translated with the site) */
    const vw = D.querySelector('.nc-badge-w'), cur = D.getElementById('nc-cursor');
    if (cur) { const word = (vw && vw.textContent.trim()) || 'View'; if (cur.dataset.view !== word) cur.dataset.view = word; }

    /* the estate map inks itself in; list rows rise in turn */
    const msvg = D.querySelector('#map svg');
    if (msvg) { const panel = msvg.parentElement; addC(panel, 'om-mapdraw'); watch(panel); }
    const mlist = D.querySelector('#map .nc-map-link');
    if (mlist) { const box = mlist.parentElement; addC(box, 'om-maplist'); watch(box); }

    /* curtain unveil on service-card photos and the about image */
    D.querySelectorAll('.nc-svc > div:first-child, .nc-about-img').forEach(el => {
      addC(el, 'om-veil'); watch(el);
    });

    if (!builderReady()) return;          /* inserting nodes earlier breaks the builder (see README) */

    /* titles: masked word reveal — never touch #horses (carousel) or the hero */
    D.querySelectorAll('section:not(#horses):not(#top) h2').forEach(h => {
      if (!reduce) splitWords(h);
      addC(h, 'om-h'); watch(h);
    });

    /* chapter rule above each title: ——— II ——— */
    let ch = 0;
    D.querySelectorAll('section:not(#top)').forEach(sec => {
      const h = sec.querySelector('h2');
      if (!h) return;
      ch++;
      if (sec.id === 'horses') return;
      const prev = h.previousElementSibling;
      if (prev && prev.classList.contains('om-rule')) return;
      const r = D.createElement('span'); r.className = 'om-rule';
      r.innerHTML = '<em>' + (ROMAN[ch - 1] || '') + '</em>';
      if (getComputedStyle(h).textAlign === 'center') r.classList.add('om-rule--c');
      h.parentElement.insertBefore(r, h); watch(r);
    });

    /* hero monogram line */
    const h1 = D.querySelector('#top h1');
    if (h1 && !D.querySelector('.om-est')) {
      const e = D.createElement('span');
      e.className = 'om-est';
      e.innerHTML = T('om_est', 'Est. 2014') + ' <small>' + T('om_est_sub', 'Dzoraghbyur · Armenia') + '</small>';
      h1.insertAdjacentElement('afterend', e);
    }

    /* heraldic marquee between About and Services */
    const svc = D.getElementById('services');
    if (svc && !D.querySelector('.om-marquee')) {
      const fb = ['Private Equestrian Estate', 'Friesian Horses', 'Dzoraghbyur', 'Est. MMXIV', 'Members & Guests'];
      const words = fb.map((w, i) => T('om_mq' + (i + 1), w));
      const run = words.map(w => '<span>' + w + '</span><b>&amp;</b>').join('');
      const m = D.createElement('div');
      m.className = 'om-marquee'; m.setAttribute('aria-hidden', 'true');
      m.innerHTML = '<div class="om-marquee__t">' + run + run + run + '</div>';
      svc.parentElement.insertBefore(m, svc);
    }
  }

  let mVel = 0, lastY = W.scrollY;
  function marqueeTick() {
    const y = W.scrollY;
    mVel += ((y - lastY) - mVel) * .2; lastY = y;
    const t = D.querySelector('.om-marquee__t');
    if (!t || reduce) return;
    const r = t.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const third = t.scrollWidth / 3;
    t.style.setProperty('--om-mx', (-((y * .55) % third)).toFixed(1) + 'px');
    t.style.setProperty('--om-skew', Math.max(-8, Math.min(8, -mVel * .25)).toFixed(2) + 'deg');
  }

  function progressTick() {
    const p = D.getElementById('om-progress'); if (!p) return;
    const max = D.documentElement.scrollHeight - innerHeight;
    p.style.setProperty('--om-p', max > 0 ? (W.scrollY / max).toFixed(4) : 0);
  }

  function revealSweep() {
    D.querySelectorAll('.om-veil:not(.om-in), h2.om-h:not(.om-in), .om-rule:not(.om-in), .om-mapdraw:not(.om-in), .om-maplist:not(.om-in)').forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight * .88) { shown.add(el); addC(el, 'om-in'); }
    });
  }

  /* ─────────── HERO — the arch that opens ───────────
     The hero is pinned for an extra screen of scrolling. Its video sits in
     a tall arched window on the cream page; scrolling widens the arch until
     the film fills the screen. The headline stays centred inside, the
     subline and buttons arrive as it opens, a seal turns at the sill.
     Pinning is manual (absolute → fixed → absolute) — see README on sticky. */
  let heroFull = false;
  function heroBuild() {
    const hero = D.getElementById('top');
    if (!hero || hero.querySelector('.om-seal')) return;
    const seal = D.createElement('div');
    seal.className = 'om-seal';
    seal.innerHTML =
      '<a href="#about" aria-label="Scroll to discover">' +
        '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><path id="om-seal-c" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"/></defs>' +
        '<text><textPath href="#om-seal-c">' + T('om_seal', 'scroll to discover · nairi country club · ') + '</textPath></text></svg>' +
        '<span>↓</span>' +
      '</a>';
    hero.appendChild(seal);
    D.documentElement.classList.add('om-hero');
  }
  function heroTick() {
    const hero = D.getElementById('top');
    if (!hero || !D.documentElement.classList.contains('om-hero')) return;
    const vw = innerWidth, vh = innerHeight;
    const r = hero.getBoundingClientRect();
    const run = hero.offsetHeight - vh;
    hero.classList.toggle('om-fix', r.top <= 0 && r.bottom > vh);
    hero.classList.toggle('om-end', r.bottom <= vh);
    const p = clamp(-r.top / run);
    const e = easeIO(clamp(p / .8));
    const small = vw < 760;
    const w0 = small ? vw * .82 : Math.min(vw * .42, 640);
    const top0 = Math.max(118, vh * .16);
    const st = hero.style;
    st.setProperty('--om-at', ((1 - e) * top0).toFixed(1) + 'px');
    st.setProperty('--om-al', ((1 - e) * (vw - w0) / 2).toFixed(1) + 'px');
    st.setProperty('--om-ar', ((1 - e) * w0 / 2).toFixed(1) + 'px');
    st.setProperty('--om-aw', (w0 + e * (vw - w0)).toFixed(1) + 'px');
    st.setProperty('--om-vs', (1.14 - .14 * e).toFixed(4));
    st.setProperty('--om-rev', smooth(clamp((p - .3) / .35)).toFixed(3));
    heroFull = e > .94;
    D.documentElement.classList.toggle('om-hero-full', heroFull);
    /* while the hero is under the bar, the bar floats with no background */
    const hb = (D.getElementById('nc-header') || hero).getBoundingClientRect().bottom;
    D.documentElement.classList.toggle('om-in-hero', r.bottom > hb + 2);
  }

  /* ─────────── STABLE — the horses carousel as a stud book ───────────
     Nothing is inserted inside #horses (that breaks the builder's carousel,
     see README). This only reads the track's position and marks the active
     slide with a class, and writes the "01 / 04" count as an attribute.   */
  let horseMO = null, horseTrack = null;
  function stableTick() {
    const track = D.getElementById('nc-horse-track');
    if (!track) return;
    const slides = [...track.children];
    const m = (track.style.transform || '').match(/-?[\d.]+/);
    const idx = Math.max(0, Math.min(slides.length - 1, Math.round(Math.abs(m ? +m[0] : 0) / 100)));
    slides.forEach((sl, i) => { const on = i === idx; if (sl.classList.contains('om-on') !== on) sl.classList.toggle('om-on', on); });
    const sec = D.getElementById('horses');
    const nav = sec && sec.querySelector('[data-horse="next"]');
    const box = nav && nav.parentElement;
    const label = String(idx + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
    if (box && box.getAttribute('data-om-count') !== label) {
      box.setAttribute('data-om-count', label);
      box.classList.add('om-hnav');
    }
    const wrap = track.parentElement;
    if (wrap) {
      if (!wrap.classList.contains('om-htrack')) wrap.classList.add('om-htrack');
      wrap.style.setProperty('--om-hp', ((idx + 1) / slides.length).toFixed(3));
    }
    if (track !== horseTrack) {                    // builder may swap the node — re-attach
      horseTrack = track;
      if (horseMO) horseMO.disconnect();
      horseMO = new MutationObserver(stableTick);
      horseMO.observe(track, { attributes: true, attributeFilter: ['style'] });
    }
  }

  /* ─────────── STABLE — green eases back to cream ───────────
     The gallop chapter ends on racing green; Meet Our Horses picks that green
     up and eases back to cream as it rises (background, type and controls
     together). Only CSS variables on #horses are written — no nodes.     */
  let stableT = 0;
  function stableBgTick() {
    const sec = D.getElementById('horses');
    if (!sec) return;
    const vh = innerHeight, r = sec.getBoundingClientRect();
    if (r.bottom < -50 || r.top > vh + 50) return;
    /* one uniform colour for the whole view, driven by scroll — like the
       gallop chapter. It starts as the stable enters and is cream by the
       time its heading reaches the upper third of the screen.            */
    const t = easeIO(clamp((vh * .9 - r.top) / (vh * .6)));
    stableT = t;
    const mixc = (a, b) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';
    const bg = mixc([31, 42, 23], [242, 234, 219]), ink = mixc([244, 235, 213], [31, 42, 23]);
    const acc = mixc([205, 178, 131], [168, 131, 74]);
    sec.style.setProperty('--om-hb', bg);
    sec.style.setProperty('--om-hink', ink);
    sec.style.setProperty('--om-hsoft', mixc([220, 211, 189], [74, 70, 54]));
    sec.style.setProperty('--om-hacc', acc);
    if (!sec.classList.contains('om-hfade')) sec.classList.add('om-hfade');
    /* the finished gallop chapter above shares the same colour, so the two
       read as one screen changing — never a seam between them           */
    if (G && G.stage.classList.contains('is-end')) {
      G.stage.style.setProperty('--bg', bg);
      G.stage.style.setProperty('--ink', ink);
      G.stage.style.setProperty('--accent', acc);
      G.stage.style.setProperty('--om-fade', t.toFixed(3));
    }
  }

  /* ─────────── STABLE → ESTATE — the gate opens ───────────
     The estate scene that follows the horses starts as an arched opening in
     the stable's green and widens as it rises, until the photograph fills
     the frame. Pure CSS shape: a pseudo-element with an arch radius whose
     huge box-shadow paints the green "wall" (nothing inserted).           */
  function gateTick() {
    const sc = D.querySelector('.nc-scene');
    if (!sc) return;
    const vh = innerHeight, vw = sc.offsetWidth;
    const r = sc.getBoundingClientRect();
    if (r.bottom < -50 || r.top > vh + 50) return;
    const open = easeIO(clamp((vh - r.top) / (vh * .85)));
    const w0 = Math.min(vw * .44, 560);
    const w = w0 + open * (vw - w0 + 4);
    st(sc, '--om-gw', w.toFixed(1) + 'px');
    st(sc, '--om-gt', ((1 - open) * Math.min(140, vh * .16)).toFixed(1) + 'px');
    st(sc, '--om-gr', ((1 - open) * w0 / 2).toFixed(1) + 'px');
    st(sc, '--om-go', open.toFixed(3));
    if (!sc.classList.contains('om-gate')) sc.classList.add('om-gate');
  }
  const st = (el, k, v) => el.style.setProperty(k, v);

  /* header follows the page: green bar + cream type over dark bands */
  function headerTick() {
    const hdr = D.getElementById('nc-header');
    if (!hdr) return;
    const y = hdr.getBoundingClientRect().bottom - 2;
    let dark = false;
    for (const el of D.querySelectorAll('#om-gallop, .om-marquee, section, footer')) {
      const r = el.getBoundingClientRect();
      if (r.top > y || r.bottom < y) continue;
      if (el.id === 'om-gallop') dark = (G && G.stage.classList.contains('is-end')) ? stableT < .5 : sceneT > .5;
      else if (el.id === 'top') dark = false;          // the bar stays cream over the hero, even when the film fills the screen
      else dark = lum(getComputedStyle(el).backgroundColor) < .4;
      break;
    }
    if (hdr.classList.contains('om-hdr-dark') !== dark) hdr.classList.toggle('om-hdr-dark', dark);
  }
  const lum = rgb => {
    const m = (rgb || '').match(/[\d.]+/g);
    if (!m || m.length < 3 || (m.length > 3 && +m[3] === 0)) return 1;
    return (.2126 * m[0] + .7152 * m[1] + .0722 * m[2]) / 255;
  };

  let queued = false;
  const frame = () => { queued = false; kick(); heroTick(); stableBgTick(); gateTick(); progressTick(); revealSweep(); headerTick(); };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };

  /* ─────────── LOADER → HEADER CREST ───────────
     The loader shows only the crest. It comes into focus (fade, blur
     clearing, a slight settle), then the crest flies (FLIP)
     into its place in the centre of the navbar while the cream loader
     lifts away like a curtain. The builder's own 2.5 s fade is overridden
     in CSS (html.om-pre) so the two never fight.                        */
  function loaderIntro() {
    const html = D.documentElement;
    /* the builder re-renders the DOM right after load, so never hold on to
       nodes — always look the loader and both crests up fresh             */
    const getPre = () => D.getElementById('nc-preloader');
    const crestOf = () => { const p = getPre(); return p && p.querySelector('img'); };
    if (!getPre()) return;
    html.classList.add('om-pre');

    const finish = () => {
      html.classList.remove('om-pre', 'om-pre-fly');
      html.classList.add('om-pre-done');
    };
    if (reduce) { setTimeout(finish, 1200); return; }

    /* the crest always gets its moment, even when the page loaded slowly */
    const wait = Math.max(1900, 2300 - performance.now());
    setTimeout(() => {
      const pre = getPre(), from = crestOf(), to = D.getElementById('nc-hdr-crest');
      const a = from && from.getBoundingClientRect(), b = to && to.getBoundingClientRect();
      if (!pre || !a || !b || !a.width || !b.width) { finish(); return; }

      /* two stacked crests: the dark one fades to the cream one when the
         bar it lands in is dark (over the hero video or a green band)    */
      const fly = D.createElement('div');
      fly.className = 'om-pre__fly';
      fly.innerHTML = '<img src="assets/crest.png" alt=""><img src="assets/crest-cream.png" alt="">';
      Object.assign(fly.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
      D.body.appendChild(fly);
      html.classList.add('om-pre-fly');                       // hides the loader crest
      const hdr = D.getElementById('nc-header');
      if (hdr && hdr.classList.contains('om-hdr-dark')) {
        fly.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 650, easing: 'ease-in-out', fill: 'forwards' });
      }

      const dx = (b.left + b.width / 2) - (a.left + a.width / 2);
      const dy = (b.top + b.height / 2) - (a.top + a.height / 2);
      const k = b.width / a.width;
      const ease = 'cubic-bezier(.76,0,.24,1)';
      /* a gentle arc: drift up a little first, then glide home */
      const flight = fly.animate([
        { transform: 'translate(0,0) scale(1)', offset: 0 },
        { transform: 'translate(' + dx * .18 + 'px,' + (dy * .1 - 18) + 'px) scale(' + (1 - (1 - k) * .25) + ')', offset: .3 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ')', offset: 1 },
      ], { duration: 1500, easing: ease, fill: 'forwards' });
      pre.animate([
        { clipPath: 'inset(0 0 0 0)' },
        { clipPath: 'inset(0 0 100% 0)' },
      ], { duration: 1250, delay: 220, easing: ease, fill: 'forwards' });
      /* hand over when the crest has actually landed (not on a timer) */
      let done = false;
      const land = () => { if (done) return; done = true; finish(); fly.remove(); };
      flight.finished.then(land, land);
      setTimeout(land, 6000);                                  // safety net
    }, wait);
  }

  function boot() {
    loaderIntro();
    decorate();
    let mq = 0;
    new MutationObserver(() => {
      if (mq) return;
      mq = requestAnimationFrame(() => { mq = 0; decorate(); if (builderReady()) buildScene(); });
    }).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    loadFrames().then(imgs => { if (imgs.length) { srcImgs = imgs; buildFrames(); if (builderReady()) buildScene(); } });
    startLenis();
    /* the builder and the frames finish in either order — poll until both are in */
    let tries = 0;
    const poll = setInterval(() => {
      if (!ready && srcImgs.length) buildFrames();            // viewport may have had no size yet
      if (!builderReady() || !ready) { if (++tries > 200) clearInterval(poll); return; }
      decorate(); buildScene(); heroBuild(); heroTick(); stableTick();
      if (D.getElementById('om-gallop')) clearInterval(poll);
    }, 250);
    frame();
  }

  /* language switch: the strings above are baked into nodes this script
     built, so drop those nodes and let decorate()/buildScene() write them
     again in the new language.                                           */
  D.addEventListener('nc:lang', () => {
    ['.om-est', '.om-marquee', '.om-seal', '#om-gallop'].forEach(sel => {
      const n = D.querySelector(sel); if (n) n.remove();
    });
    G = null;
    requestAnimationFrame(() => {
      decorate(); heroBuild(); heroTick();
      if (ready && builderReady()) buildScene();
      stableTick();
    });
  });

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
