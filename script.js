/* ==========================================================================
   Cánova Studio · script.js
   Sin librerías externas: IntersectionObserver, canvas 2D y un bucle rAF.
   Regla de oro: el contenido es visible por defecto; todo estado oculto de
   animación solo existe bajo html.js-ok y siempre tiene respaldo por geometría.
   ========================================================================== */

/* Único lugar donde vive el número de WhatsApp (formato internacional, sin +). */
const WHATSAPP_NUMBER = '522224588112';

(() => {
  'use strict';

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const desk = window.matchMedia('(min-width: 1024px)');

  /* Marca que el script arrancó: a partir de aquí se permiten los estados ocultos. */
  root.classList.add('js-ok');

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const safe = (fn) => { try { fn(); } catch (e) { /* un efecto roto nunca debe romper la página */ } };

  const S = { y: window.scrollY, vh: window.innerHeight, vw: window.innerWidth };
  const tasks = [];

  /* ------------------------------------------------------------------ */
  /* WhatsApp                                                            */
  /* ------------------------------------------------------------------ */
  const hasWA = /^\d{10,15}$/.test(WHATSAPP_NUMBER);
  const waUrl = (msg) => 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);

  function initWhatsApp() {
    $$('[data-wa]').forEach((a) => {
      if (!hasWA) { a.hidden = true; a.style.display = 'none'; return; }
      a.href = waUrl(a.dataset.msg || 'Hola, quiero información sobre sus servicios.');
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });
    if (!hasWA) {
      const send = $('#formSend');
      if (send) send.style.display = 'none';
      const st = $('#f-status');
      if (st) st.textContent = 'Por ahora el contacto por WhatsApp no está disponible.';
    }
  }

  /* ------------------------------------------------------------------ */
  /* Cargador                                                            */
  /* ------------------------------------------------------------------ */
  function initLoader() {
    const L = $('#loader');
    if (!L) { root.classList.add('is-ready'); return; }
    const count = $('#lcount');
    const DUR = reduce ? 250 : 1500;
    const t0 = performance.now();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (count) count.textContent = '100';
      L.classList.add('is-open');
      root.classList.add('is-ready');
      setTimeout(() => L.classList.add('is-gone'), reduce ? 400 : 760);
    };
    const step = (now) => {
      if (done) return;
      const p = clamp((now - t0) / DUR);
      if (count) count.textContent = String(Math.round(ease(p) * 100)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(step); else setTimeout(finish, 40);
    };
    requestAnimationFrame(step);
    setTimeout(finish, 1800); /* respaldo duro: el telón siempre se abre */
  }

  /* ------------------------------------------------------------------ */
  /* Header, progreso, menú, volver arriba                               */
  /* ------------------------------------------------------------------ */
  const hdr = $('#hdr');
  const prog = $('#prog');
  const totop = $('#totop');
  let scrollQueued = false;
  const pending = new Set();

  function onScrollWork() {
    scrollQueued = false;
    S.y = window.scrollY;
    S.vh = window.innerHeight;
    S.vw = window.innerWidth;
    if (hdr) hdr.classList.toggle('is-solid', S.y > 40);
    if (prog) {
      const max = document.documentElement.scrollHeight - S.vh;
      prog.style.transform = 'scaleX(' + (max > 0 ? clamp(S.y / max) : 0).toFixed(4) + ')';
    }
    revealByGeometry();
  }
  function queueScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(onScrollWork);
  }

  function initMenu() {
    const burger = $('#burger');
    const menu = $('#menu');
    if (!burger || !menu) return;
    const setOpen = (open) => {
      root.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', String(!open));
    };
    burger.addEventListener('click', () => setOpen(!root.classList.contains('menu-open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setOpen(false); burger.focus(); } });
    desk.addEventListener('change', () => { if (desk.matches) setOpen(false); });
  }

  function initToTop() {
    if (!totop) return;
    totop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  }

  /* ------------------------------------------------------------------ */
  /* Revelado por scroll (IntersectionObserver + respaldo por geometría) */
  /* ------------------------------------------------------------------ */
  const REVEAL_SEL = '.rv, .ln, .arq, .paso, .ico, .fw, .sello, .stairs';
  function show(el) { el.classList.add('in'); pending.delete(el); }

  function revealByGeometry() {
    if (!pending.size) return;
    const vh = window.innerHeight;
    pending.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      if (r.top < vh * 0.94 && r.bottom > 0) show(el);
    });
  }

  function initReveal() {
    const els = $$(REVEAL_SEL);
    els.forEach((el) => pending.add(el));
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
      }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
      els.forEach((el) => io.observe(el));
    }
    window.addEventListener('scroll', queueScroll, { passive: true });
    window.addEventListener('resize', queueScroll, { passive: true });
    window.addEventListener('load', () => { queueScroll(); setTimeout(revealByGeometry, 400); });
    setTimeout(revealByGeometry, 2000);
    setTimeout(revealByGeometry, 4500);
    revealByGeometry();
    onScrollWork();
  }

  /* ------------------------------------------------------------------ */
  /* Hero: titular rotativo, polvo de oro, colonnade 3D                   */
  /* ------------------------------------------------------------------ */
  const hero = $('#top');
  const stage = $('#stage');
  let heroVis = true;
  let dust = null;

  function initRotator() {
    const lines = $$('.rot__line');
    if (reduce || lines.length < 2) return;
    let k = 0;
    setInterval(() => {
      if (document.hidden) return;
      const cur = lines[k];
      cur.classList.remove('is-on');
      cur.classList.add('is-out');
      k = (k + 1) % lines.length;
      const nxt = lines[k];
      nxt.classList.remove('is-out');
      nxt.classList.add('is-on');
      setTimeout(() => cur.classList.remove('is-out'), 1100);
    }, 3200);
  }

  function initDust() {
    const cv = $('#dust');
    if (!cv || !hero) return null;
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    const N = window.innerWidth < 768 ? 28 : 70;
    const rnd = (a, b) => a + Math.random() * (b - a);
    let W = 0, H = 0, P = [];

    function size() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = hero.clientWidth; H = hero.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make() {
      P = Array.from({ length: N }, () => {
        const x = rnd(0, W);
        return { x0: x, y: rnd(0, H), r: rnd(.6, 2), v: rnd(8, 26), ph: rnd(0, 6.28), amp: rnd(6, 22), fr: rnd(.4, 1.1) };
      });
    }
    function draw(t, dt) {
      ctx.clearRect(0, 0, W, H);
      const s = t / 1000;
      const pts = P.map((p) => {
        p.y -= p.v * dt;
        if (p.y < -10) { p.y = H + 10; p.x0 = rnd(0, W); }
        return { x: p.x0 + Math.sin(s * p.fr + p.ph) * p.amp, y: p.y, r: p.r, a: Math.max(.08, .4 + .45 * Math.sin(s * p.fr * 1.6 + p.ph)) };
      });
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
          const d = Math.hypot(dx, dy);
          if (d < 110) {
            ctx.strokeStyle = 'rgba(230,207,154,' + (.08 * (1 - d / 110)).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y); ctx.stroke();
          }
        }
      }
      pts.forEach((p) => {
        ctx.fillStyle = 'rgba(230,207,154,' + p.a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      });
    }
    size(); make();
    window.addEventListener('resize', () => { size(); make(); if (reduce) draw(0, 0); }, { passive: true });
    return { draw };
  }

  function initHero() {
    if (!hero) return;
    dust = initDust();
    if (reduce) { if (dust) dust.draw(0, 0); return; }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { heroVis = es[0].isIntersecting; }, { threshold: 0 }).observe(hero);
    }
    const ptr = { x: 0, y: 0, t: -9999 };
    if (fine) {
      hero.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        ptr.x = (e.clientX / window.innerWidth - .5) * 2;
        ptr.y = (e.clientY / window.innerHeight - .5) * 2;
        ptr.t = performance.now();
      }, { passive: true });
    }
    let mx = 0, my = 0, hp = 0;
    tasks.push((t, dt) => {
      if (!heroVis || !stage) return;
      const heroH = hero.offsetHeight || S.vh;
      const hpT = clamp(S.y / (heroH * .85));
      let tx, ty;
      if (fine && performance.now() - ptr.t < 2500) { tx = ptr.x; ty = ptr.y; }
      else { tx = Math.sin(t * .0006) * .6; ty = Math.cos(t * .0005) * .35; }
      mx = lerp(mx, tx, .06); my = lerp(my, ty, .06); hp = lerp(hp, hpT, .1);
      stage.style.setProperty('--mx', mx.toFixed(3));
      stage.style.setProperty('--my', my.toFixed(3));
      stage.style.setProperty('--hp', hp.toFixed(3));
      if (dust) dust.draw(t, dt);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Parallax suavizado                                                  */
  /* ------------------------------------------------------------------ */
  function initParallax() {
    if (reduce) return;
    const items = $$('[data-par]').map((el) => ({ el, k: parseFloat(el.dataset.par) || 0, sec: el.closest('section') || el.parentElement, cur: 0 }));
    tasks.push(() => {
      items.forEach((p) => {
        const r = p.sec.getBoundingClientRect();
        if (r.bottom < -300 || r.top > S.vh + 300) return;
        const target = (r.top + r.height / 2 - S.vh / 2) * p.k;
        p.cur = lerp(p.cur, target, .08);
        p.el.style.transform = 'translate3d(0,' + p.cur.toFixed(1) + 'px,0)';
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Manifiesto: palabra por palabra                                     */
  /* ------------------------------------------------------------------ */
  function initManifesto() {
    const h = $('.manif__text');
    if (!h || reduce) return;
    const wrapNode = (node) => {
      Array.from(node.childNodes).forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = part; s.style.opacity = '.55';
            frag.appendChild(s);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1) wrapNode(ch);
      });
    };
    wrapNode(h);
    const words = $$('.w', h);
    const n = words.length;
    tasks.push(() => {
      const r = h.getBoundingClientRect();
      if (r.bottom < -100 || r.top > S.vh + 100) return;
      const p = clamp((S.vh * .92 - r.top) / (r.height + S.vh * .1));
      words.forEach((w, i) => {
        const o = clamp((p * (n + 5) - i) / 5);
        w.style.opacity = (.55 + .45 * o).toFixed(3);
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Servicios: tarjeta activa, contador, apilado móvil, inclinación 3D   */
  /* ------------------------------------------------------------------ */
  function initServices() {
    const cards = $$('.svc');
    if (!cards.length) return;
    const strip = $('#cntStrip');
    const marks = $$('#marks i');
    const setActive = (i) => {
      cards.forEach((c, k) => c.classList.toggle('is-active', k === i));
      marks.forEach((m, k) => m.classList.toggle('on', k === i));
      if (strip) strip.style.setProperty('--n', i);
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) setActive(Number(e.target.dataset.i)); });
      }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
      cards.forEach((c) => io.observe(c));
    }
    if (fine && !reduce) {
      cards.forEach((c) => {
        c.addEventListener('pointermove', (e) => {
          if (!desk.matches) return;
          const r = c.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          c.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
          c.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
        });
        c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
      });
    }
    if (reduce) return;
    tasks.push(() => {
      if (desk.matches) {
        cards.forEach((c) => { c.style.removeProperty('--s'); c.style.removeProperty('--b'); });
        return;
      }
      const list = $('#svcList');
      if (!list) return;
      const lr = list.getBoundingClientRect();
      if (lr.bottom < -200 || lr.top > S.vh + 200) return;
      cards.forEach((c, i) => {
        const next = cards[i + 1];
        if (!next) return;
        const a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
        const t = clamp(1 - (b.top - a.top - 14) / (a.height * .7));
        c.style.setProperty('--s', (1 - .04 * t).toFixed(4));
        c.style.setProperty('--b', (1 - .35 * t).toFixed(3));
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Estilo: zoom a pantalla completa                                    */
  /* ------------------------------------------------------------------ */
  function initZoom() {
    const sec = $('#estilo');
    if (!sec || reduce) return;
    const track = $('#zTrack'), stick = $('#zStick'), grid = $('#zGrid');
    const center = $('#zCenter'), head = $('#zHead'), fin = $('#zFinal');
    if (!track || !stick || !grid || !center) return;
    sec.classList.add('estilo--zoom');
    const cols = $$('.zcol', grid);
    let Sz = 8;
    const calc = () => {
      const pw = center.offsetWidth || 1, ph = center.offsetHeight || 1;
      Sz = Math.max(stick.clientWidth / pw, stick.clientHeight / ph) * 1.02;
    };
    calc();
    window.addEventListener('resize', calc, { passive: true });
    window.addEventListener('load', calc);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(calc);
    let sp = null;
    tasks.push((t) => {
      const r = track.getBoundingClientRect();
      if (r.bottom < -80 || r.top > S.vh + 80) {
        /* Fuera de pantalla: deja el estado final correcto (nunca a medias) */
        if (r.bottom < -80 && fin && sp !== 2) {
          sp = 1.0;
          fin.style.opacity = '1'; fin.classList.add('on');
          if (head) head.style.visibility = 'hidden';
        }
        if (r.top > S.vh + 80) sp = null;
        return;
      }
      const total = Math.max(1, track.offsetHeight - stick.clientHeight);
      const p = clamp(-r.top / total);
      /* Si el salto es grande (scroll rápido, ancla) se salta sin suavizar */
      sp = sp === null || Math.abs(p - sp) > .25 ? p : lerp(sp, p, .12);
      if (Math.abs(p - sp) < .004) sp = p;
      const e1 = ease(clamp(sp / .35));
      const rx = 58 * (1 - e1), rz = -32 * (1 - e1), s0 = .9 + .1 * e1;
      const z = ease(clamp((sp - .35) / .45));
      const sc = s0 * (1 + (Sz - 1) * z);
      grid.style.transform = 'translate(-50%,-50%) rotateX(' + rx.toFixed(2) + 'deg) rotateZ(' + rz.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
      grid.style.setProperty('--o', (1 - clamp((sp - .35) / .25)).toFixed(3));
      const df = 1 - clamp((sp - .15) / .25);
      cols.forEach((c, i) => {
        const dy = (i === 1 ? -1 : 1) * Math.sin(t / 4456) * 40 * df;
        c.style.transform = 'translateY(' + dy.toFixed(1) + 'px)';
      });
      const bgm = ease(clamp(sp / .3));
      stick.style.setProperty('--bgm', bgm.toFixed(3));
      if (head) {
        const ho = 1 - clamp((sp - .2) / .15);
        head.style.opacity = ho.toFixed(3);
        head.style.visibility = ho < .02 ? 'hidden' : 'visible';
        head.classList.toggle('on-navy', bgm > .5);
      }
      if (fin) {
        const fo = ease(clamp((sp - .75) / .17));
        fin.style.opacity = fo.toFixed(3);
        fin.classList.toggle('on', fo > .6);
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Método: escalera                                                    */
  /* ------------------------------------------------------------------ */
  function initSteps() {
    const ol = $('#pasos');
    const path = $('#stairsPath');
    if (!ol) return;
    const layout = () => {
      if (!path || !desk.matches) return;
      let d = '';
      $$('.paso', ol).forEach((li, i) => {
        const x1 = li.offsetLeft, x2 = x1 + li.offsetWidth, y = li.offsetTop - 12;
        d += (i ? ' L' : 'M') + x1 + ' ' + y + ' L' + x2 + ' ' + y;
      });
      path.setAttribute('d', d);
    };
    layout();
    window.addEventListener('resize', layout, { passive: true });
    window.addEventListener('load', layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    if (reduce) return;
    tasks.push(() => {
      if (desk.matches) return;
      const r = ol.getBoundingClientRect();
      if (r.bottom < -100 || r.top > S.vh + 100) return;
      ol.style.setProperty('--fill', clamp((S.vh * .7 - r.top) / r.height).toFixed(3));
    });
  }

  /* ------------------------------------------------------------------ */
  /* Calidad: resplandor que sigue al puntero                             */
  /* ------------------------------------------------------------------ */
  function initGlow() {
    const sec = $('#calidad'), glow = $('#qGlow');
    if (!sec || !glow || reduce) return;
    let gx = 0, gy = 0, tx = 0, ty = 0, inited = false;
    const ptr = { x: 0, y: 0, t: -9999 };
    sec.addEventListener('pointermove', (e) => {
      const r = sec.getBoundingClientRect();
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.t = performance.now();
    }, { passive: true });
    tasks.push((t) => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > S.vh) return;
      if (performance.now() - ptr.t < 3000) { tx = ptr.x; ty = ptr.y; }
      else { tx = r.width * (.5 + Math.sin(t * .0004) * .28); ty = r.height * (.5 + Math.cos(t * .0003) * .25); }
      if (!inited) { gx = tx; gy = ty; inited = true; }
      gx = lerp(gx, tx, .08); gy = lerp(gy, ty, .08);
      glow.style.transform = 'translate3d(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px,0)';
    });
  }

  /* ------------------------------------------------------------------ */
  /* Antes / Después                                                     */
  /* ------------------------------------------------------------------ */
  function initBA() {
    const ba = $('#ba'), range = $('#baRange');
    if (!ba || !range) return;
    let userTouched = false, raf = 0;
    const set = (v) => { ba.style.setProperty('--x', v + '%'); range.value = v; };
    range.addEventListener('input', () => { userTouched = true; cancelAnimationFrame(raf); ba.style.setProperty('--x', range.value + '%'); });
    if (reduce || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), D = 1800;
      const path = [50, 10, 90, 55];
      const tick = (now) => {
        if (userTouched) return;
        const p = clamp((now - t0) / D);
        const seg = Math.min(2, Math.floor(p * 3));
        const q = ease(p * 3 - seg);
        set(lerp(path[seg], path[seg + 1], q).toFixed(1));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      setTimeout(() => { if (!userTouched) raf = requestAnimationFrame(tick); }, 500);
    }, { threshold: .4 });
    io.observe(ba);
  }

  /* ------------------------------------------------------------------ */
  /* Para quién: la fila del centro se enciende                           */
  /* ------------------------------------------------------------------ */
  function initPQ() {
    const rows = $$('.pq__row');
    if (!rows.length || reduce) return;
    const list = $('#pq');
    let cur = -1;
    tasks.push(() => {
      const lr = list.getBoundingClientRect();
      if (lr.bottom < -100 || lr.top > S.vh + 100) return;
      let best = -1, bd = Infinity;
      rows.forEach((row, i) => {
        const r = row.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - S.vh / 2);
        if (d < bd) { bd = d; best = i; }
      });
      if (bd > S.vh * .3) best = -1;
      if (best !== cur) {
        cur = best;
        rows.forEach((row, i) => row.classList.toggle('is-on', i === best));
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* FAQ con transición de alto                                          */
  /* ------------------------------------------------------------------ */
  function initFAQ() {
    $$('.faq details').forEach((d) => {
      const sum = $('summary', d);
      sum.addEventListener('click', (e) => {
        e.preventDefault();
        if (d.open) {
          d.classList.remove('is-open');
          setTimeout(() => { if (!d.classList.contains('is-open')) d.open = false; }, reduce ? 0 : 620);
        } else {
          d.open = true;
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
        }
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Formulario → WhatsApp                                               */
  /* ------------------------------------------------------------------ */
  function initForm() {
    const form = $('#form');
    if (!form) return;
    const status = $('#f-status');
    const nameEl = $('#f-nombre');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!hasWA) return;
      const nombre = nameEl.value.trim();
      const negocio = $('#f-negocio').value.trim();
      const msg = $('#f-msg').value.trim();
      const needs = $$('input[name="need"]:checked', form).map((i) => i.value);
      nameEl.parentElement.classList.remove('has-err');
      status.classList.remove('is-err');
      if (!nombre) {
        nameEl.parentElement.classList.add('has-err');
        status.classList.add('is-err');
        status.textContent = 'Escribe tu nombre para poder saludarte.';
        nameEl.focus();
        return;
      }
      const parts = ['Hola, soy ' + nombre + '.'];
      if (negocio) parts.push('Mi negocio: ' + negocio + '.');
      if (needs.length) parts.push('Me interesa: ' + needs.join(', ') + '.');
      if (msg) parts.push(msg);
      status.textContent = 'Abriendo WhatsApp…';
      const w = window.open(waUrl(parts.join(' ')), '_blank');
      if (w) { try { w.opener = null; } catch (err) { /* nada */ } } else { window.location.href = waUrl(parts.join(' ')); }
    });
    nameEl.addEventListener('input', () => { nameEl.parentElement.classList.remove('has-err'); if (status.classList.contains('is-err')) { status.textContent = ''; status.classList.remove('is-err'); } });
  }

  /* ------------------------------------------------------------------ */
  /* Botón flotante, cursor y botones magnéticos                          */
  /* ------------------------------------------------------------------ */
  function initFloat() {
    const wa = $('#waFloat');
    if (!wa || !hasWA) { if (wa) wa.style.display = 'none'; return; }
    if (fine) {
      setTimeout(() => wa.classList.add('show-lbl'), 7000);
      setTimeout(() => wa.classList.remove('show-lbl'), 13000);
    }
  }

  function initCursor() {
    const cur = $('#cur');
    if (!cur || !fine || reduce) return;
    root.classList.add('has-cur');
    let x = -100, y = -100, cx = -100, cy = -100, sc = 1, tsc = 1;
    window.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    document.addEventListener('pointerover', (e) => { tsc = e.target.closest && e.target.closest('a, button, summary, .chip, input, textarea, .ba__range') ? 1.8 : 1; });
    tasks.push(() => {
      cx = lerp(cx, x, .2); cy = lerp(cy, y, .2); sc = lerp(sc, tsc, .15);
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
    });
  }

  function initMagnetic() {
    if (!fine || reduce) return;
    $$('[data-mag]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        b.style.transform = 'translate(' + (dx * .2).toFixed(1) + 'px,' + (dy * .3).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Bucle principal                                                     */
  /* ------------------------------------------------------------------ */
  function startLoop() {
    if (reduce) return;
    let last = performance.now();
    const frame = (t) => {
      const dt = Math.min(.05, (t - last) / 1000 || 0);
      last = t;
      S.y = window.scrollY; S.vh = window.innerHeight; S.vw = window.innerWidth;
      for (let i = 0; i < tasks.length; i++) { try { tasks[i](t, dt); } catch (e) { /* sigue */ } }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ */
  /* Arranque                                                            */
  /* ------------------------------------------------------------------ */
  safe(initLoader);
  safe(initReveal);
  safe(initWhatsApp);
  safe(initMenu);
  safe(initToTop);
  safe(initRotator);
  safe(initHero);
  safe(initParallax);
  safe(initManifesto);
  safe(initServices);
  safe(initZoom);
  safe(initSteps);
  safe(initGlow);
  safe(initBA);
  safe(initPQ);
  safe(initFAQ);
  safe(initForm);
  safe(initFloat);
  safe(initCursor);
  safe(initMagnetic);
  safe(startLoop);
})();
