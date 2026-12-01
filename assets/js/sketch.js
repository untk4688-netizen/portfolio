/* ==========================================================================
   Euntaek Bae — Portfolio : Sketchbook engine
   - 화면 한 장(.sheet)을 스케치북 한 장처럼 넘긴다
   - 넘김: 오른쪽 아래 모서리가 들리며 왼쪽 위로 말려 올라가 뒤로 넘어감
   - 클릭만 해도 넘어가고, 누른 채 끌면 모서리가 손을 따라온다
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeInOut = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const pad = $('#pad');
  if (!pad) return;
  const header = $('.site-header');

  /* ---------------------------------------------------------------
     1. 장 수집 · 가장자리 라벨
     --------------------------------------------------------------- */
  const sheets = [];
  $$('.chapter', pad).forEach((ch) => {
    const info = { id: ch.dataset.ch, name: ch.dataset.name || '', no: ch.dataset.no || '', cat: ch.dataset.cat || '' };
    $$(':scope > .sheet', ch).forEach((s) => { s._ch = info; sheets.push(s); });
  });
  sheets.forEach((s) => pad.appendChild(s));
  $$('.chapter', pad).forEach((c) => c.remove());
  const N = sheets.length;

  const span = (cls, text) => { const e = document.createElement('span'); e.className = cls; e.textContent = text; e.setAttribute('aria-hidden', 'true'); return e; };
  sheets.forEach((s, i) => {
    s.dataset.i = i;
    s.style.zIndex = String((N - i) * 10);
    const c = s._ch;
    if (c.no && !s.hasAttribute('data-noedge')) {
      s.appendChild(span('edge edge--l', c.name));
      if (c.cat) s.appendChild(span('edge edge--r', c.cat));
    }
  });

  /* ---------------------------------------------------------------
     2. 넘김 효과 요소 (들린 종이 뒷면 · 아래 장에 드리우는 그림자)
     --------------------------------------------------------------- */
  const mk = (cls, tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const shadow = mk('curl-shadow', 'i');
  const wrap = mk('curl-flapwrap');
  const flap = mk('curl-flap');
  const shade = mk('', 'i');
  flap.appendChild(shade); wrap.appendChild(flap);
  pad.append(shadow, wrap);

  let W = 0, H = 0;
  const measure = () => { W = pad.clientWidth; H = pad.clientHeight; };

  // 다각형을 반평면(f(p) >= 0)으로 자르기 (Sutherland–Hodgman)
  function clipPoly(poly, f) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  const polygon = (pts) => 'polygon(' + pts.map((p) => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')';
  const EMPTY = 'polygon(0 0, 0 0, 0 0)';

  function hideFx() { shadow.style.display = 'none'; wrap.style.display = 'none'; }

  /* el 장의 오른쪽 아래 모서리(C)를 P 로 옮겼을 때의 모습
     접히는 선 = C·P 의 수직이등분선. C 쪽은 들려서 뒷면이 선 너머로 뒤집혀 보인다. */
  function curl(el, P) {
    const cx = W, cy = H;
    const dx = cx - P.x, dy = cy - P.y, L = Math.hypot(dx, dy);
    if (L < 0.5) { el.style.clipPath = ''; hideFx(); return; }
    const nx = dx / L, ny = dy / L;
    const mx = (cx + P.x) / 2, my = (cy + P.y) / 2;
    const k = mx * nx + my * ny;
    const side = (p) => p[0] * nx + p[1] * ny - k; // > 0 : 들린 쪽
    const rect = [[0, 0], [W, 0], [W, H], [0, H]];
    const stay = clipPoly(rect, (p) => -side(p));
    const lift = clipPoly(rect, side);
    el.style.clipPath = stay.length >= 3 ? polygon(stay) : EMPTY;
    if (lift.length < 3) { hideFx(); return; }

    const z = +el.style.zIndex;
    // 뒷면: 접힌 선을 기준으로 반사
    const a = 1 - 2 * nx * nx, b = -2 * nx * ny, d = 1 - 2 * ny * ny;
    flap.style.transform = `matrix(${a},${b},${b},${d},${2 * k * nx},${2 * k * ny})`;
    flap.style.clipPath = polygon(lift);
    wrap.style.zIndex = String(z + 5);
    wrap.style.display = 'block';

    const depth = Math.max(1, ...lift.map(side));
    const diag = Math.hypot(W, H);
    const ang = Math.atan2(ny, nx);
    const place = `translate(${mx.toFixed(1)}px,${my.toFixed(1)}px) rotate(${ang}rad) translate(0,-50%)`;
    // 뒷면 음영: 접힌 곳은 둥글게 말린 빛, 모서리 쪽으로 갈수록 살짝 어둡게
    const hl = Math.min(26, depth * .18), fadeTo = Math.min(160, depth * .55);
    shade.style.width = depth.toFixed(1) + 'px';
    shade.style.height = (diag * 3).toFixed(0) + 'px';
    shade.style.transform = place;
    shade.style.background = `linear-gradient(to right, rgba(40,28,18,.20) 0, rgba(255,255,255,.75) ${hl.toFixed(1)}px, rgba(255,255,255,0) ${fadeTo.toFixed(1)}px, rgba(40,28,18,.10) 100%)`;
    // 드러난 아래 장 위의 그림자 (접힌 선에서 바깥으로 옅어짐)
    const sw = Math.min(depth * .45, diag * .16) + 16;
    const so = clamp(depth / (diag * .25), .15, 1) * .42;
    shadow.style.width = sw.toFixed(1) + 'px';
    shadow.style.height = (diag * 3).toFixed(0) + 'px';
    shadow.style.transform = place;
    shadow.style.background = `linear-gradient(to right, rgba(25,18,10,${so.toFixed(3)}) 0, rgba(25,18,10,${(so * .35).toFixed(3)}) 30%, rgba(25,18,10,0) 100%)`;
    shadow.style.zIndex = String(z - 5);
    shadow.style.display = 'block';
  }

  // 넘어가는 경로: 오른쪽 아래 → 왼쪽 위 (처음엔 위로 들리듯 살짝 휘어짐)
  function dir() { const ax = -0.95 * W, ay = -1.25 * H, l = Math.hypot(ax, ay); return { x: ax / l, y: ay / l }; }
  const sEnd = (d) => 2 * -(W * d.x + H * d.y) + 60; // 장 전체가 접힌 선 너머로 넘어가는 거리
  function pathP(t) {
    const d = dir(), s = sEnd(d) * t;
    const bulge = Math.sin(Math.PI * t) * Math.min(W, H) * .16;
    return { x: W + d.x * s - d.y * bulge, y: H + d.y * s + d.x * bulge };
  }

  /* ---------------------------------------------------------------
     3. 애니메이션 · 이동
     --------------------------------------------------------------- */
  let cur = 0;
  let anim = null, looping = false, queued = null;

  function showOnly(list) { sheets.forEach((s, i) => s.classList.toggle('is-off', !list.includes(i))); }
  function rest() {
    sheets.forEach((s, i) => { s.classList.toggle('is-off', !(i === cur || i === cur + 1)); s.style.clipPath = ''; });
    hideFx();
    settle();
  }

  function animate(o) {
    anim = Object.assign({ t0: performance.now(), ease: easeInOut, off: null }, o);
    if (!looping) { looping = true; requestAnimationFrame(frame); }
  }
  function frame(now) {
    const a = anim;
    if (!a) { looping = false; return; }
    const p = clamp((now - a.t0) / a.dur, 0, 1);
    const e = a.ease(p);
    let P;
    if (a.mode === 'path') P = pathP(a.from + (a.to - a.from) * e);
    else P = { x: a.from.x + (a.to.x - a.from.x) * e, y: a.from.y + (a.to.y - a.from.y) * e };
    if (a.off) { P.x += a.off.x * (1 - e); P.y += a.off.y * (1 - e); }
    curl(a.el, P);
    if (p >= 1) {
      anim = null;
      a.done();
      if (queued !== null) { const q = queued; queued = null; goTo(q); }
    }
    if (anim) requestAnimationFrame(frame); else looping = false;
  }
  function finishNow() { if (!anim) return; const a = anim; anim = null; a.done(); }

  function goTo(t, opts = {}) {
    t = clamp(t, 0, N - 1);
    if (anim) { // 넘기는 중이면 남은 동작을 빠르게 끝내고 이어서 넘김
      if (t !== cur) queued = t;
      const now = performance.now(), p = clamp((now - anim.t0) / anim.dur, 0, 1), nd = 240;
      if (anim.dur > nd) { anim.t0 = now - p * nd; anim.dur = nd; }
      return;
    }
    if (t === cur) return;
    const peekOff = stopPeek();
    const from = cur;
    if (opts.instant || reduceMotion.matches) { cur = t; rest(); onChange(); return; }
    if (t > from) {
      const A = sheets[from];
      showOnly([from, t]);
      cur = t; onChange();
      animate({ el: A, mode: 'path', from: 0, to: 1, dur: 950, off: peekOff, done: rest });
    } else {
      const A = sheets[t];
      showOnly([t, from]);
      curl(A, pathP(1));
      cur = t; onChange();
      animate({ el: A, mode: 'path', from: 1, to: 0, dur: 950, done: rest });
    }
  }
  const go = (d) => goTo((anim && queued !== null ? queued : cur) + d); // 넘기는 중 연속 클릭도 한 장씩 누적

  /* ---------------------------------------------------------------
     4. UI — 헤더 색 · 페이지 표시 · 주소
     --------------------------------------------------------------- */
  const pager = $('.pager');
  const pagerCur = $('.pager__cur'), pagerTotal = $('.pager__total'), pagerChap = $('.pager__chap');
  const prevBtn = $('.pager__prev'), nextBtn = $('.pager__next');
  const announce = $('#announce');
  const pad2 = (n) => String(n).padStart(2, '0');
  if (pagerTotal) pagerTotal.textContent = pad2(N);

  function onChange() {
    const s = sheets[cur], head = s.dataset.head || '';
    header.classList.toggle('brand-dark', head === 'dark');
    header.classList.toggle('nav-dark', head === 'dark' || head === 'nav-dark');
    if (pager) { pager.classList.toggle('is-dark', head === 'dark' || head === 'nav-dark'); pager.classList.toggle('is-cover', cur === 0); }
    if (pagerCur) pagerCur.textContent = pad2(cur + 1);
    if (pagerChap) pagerChap.textContent = s._ch.no ? s._ch.name : '';
    if (prevBtn) prevBtn.disabled = cur <= 0;
    if (nextBtn) nextBtn.disabled = cur >= N - 1;
    const sec = s.id === 'intro' ? 'intro' : s.id === 'contact' ? 'contact' : (s._ch.no || s.id === 'contents') ? 'contents' : '';
    $$('.nav a').forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + sec)));
    const hash = cur === 0 ? '' : '#' + (s.id || 's' + (cur + 1));
    if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname + location.search);
    if (announce) announce.textContent = `${s.getAttribute('aria-label') || ''} — ${cur + 1} / ${N}`;
  }
  function settle() {
    sheets.forEach((s, i) => { s.inert = i !== cur; });
    sheets[cur].classList.add('is-seen');
  }

  function indexOfHash(h) {
    h = decodeURIComponent((h || '').replace(/^#/, ''));
    if (!h) return 0;
    const m = /^s(\d+)$/.exec(h);
    if (m) return clamp(+m[1] - 1, 0, N - 1);
    const el = document.getElementById(h);
    const s = el && el.closest('.sheet');
    return s ? +s.dataset.i : null;
  }
  // 같은 페이지 안 링크(#…)는 스크롤 대신 넘기기로
  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element && e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    if (suppressClick) return;
    const i = indexOfHash(a.getAttribute('href'));
    if (i !== null) goTo(i);
  });
  addEventListener('hashchange', () => { const i = indexOfHash(location.hash); if (i !== null) goTo(i); });
  if (prevBtn) prevBtn.addEventListener('click', () => go(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => go(1));

  /* ---------------------------------------------------------------
     5. 입력 — 클릭 · 드래그 · 모서리 엿보기 · 휠 · 키보드
     --------------------------------------------------------------- */
  const INTERACTIVE = 'a, button, input, select, textarea, label, .compare, [data-nodrag]';
  let drag = null, suppressClick = false;

  // 이미지 기본 끌어다 놓기가 넘김 드래그를 취소하지 않도록
  pad.addEventListener('dragstart', (e) => e.preventDefault());
  const NODRAG = 'a, button:not(.zoom-btn), input, select, textarea, label, .compare, [data-nodrag]';
  pad.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || lightboxOpen()) return;
    if (e.target.closest(NODRAG)) return; // 확대 버튼 위에서 시작해도 끌어서 넘길 수 있음
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, started: false, samples: [] };
  });

  addEventListener('pointermove', (e) => {
    if (!drag) { if (e.pointerType === 'mouse' && !e.buttons) hoverPeek(e); return; }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    const d = dir();
    if (!drag.started) {
      if (Math.hypot(dx, dy) < 8) return;
      const proj = dx * d.x + dy * d.y;
      // 세로로 스크롤할 수 있는 장(모바일)에서 세로 움직임은 스크롤에 양보
      const s = sheets[cur];
      if (s.scrollHeight > s.clientHeight + 2 && Math.abs(dy) > Math.abs(dx) * 1.3) { drag = null; return; }
      const fwd = proj > 0;
      if ((fwd && cur >= N - 1) || (!fwd && cur <= 0) || Math.abs(proj) < 3) { drag = null; return; }
      finishNow();
      queued = null;
      const peek = stopPeek();
      drag.started = true; drag.fwd = fwd;
      if (fwd) { drag.A = sheets[cur]; showOnly([cur, cur + 1]); drag.ox = peek ? peek.x : 0; drag.oy = peek ? peek.y : 0; }
      else { drag.A = sheets[cur - 1]; showOnly([cur - 1, cur]); }
      try { pad.setPointerCapture(e.pointerId); } catch (_) {}
      pad.classList.add('is-dragging');
      try { window.getSelection().removeAllRanges(); } catch (_) {}
    }
    let P, prog;
    if (drag.fwd) {
      const g = 1.3;
      P = { x: Math.min(W, W + drag.ox + dx * g), y: Math.min(H, H + drag.oy + dy * g) };
      prog = ((P.x - W) * d.x + (P.y - H) * d.y) / sEnd(d);
    } else {
      const proj = -(dx * d.x + dy * d.y);
      const t = 1 - clamp(proj / (0.7 * Math.hypot(W, H)), 0, 1);
      P = pathP(t); prog = t;
    }
    drag.P = P; drag.prog = prog;
    curl(drag.A, P);
    const now = performance.now();
    drag.samples.push({ t: now, v: prog });
    while (drag.samples.length > 2 && now - drag.samples[0].t > 110) drag.samples.shift();
  });

  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const g = drag; drag = null;
    if (!g.started) return;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 60);
    pad.classList.remove('is-dragging');
    const sm = g.samples, n = sm.length;
    const vel = n > 1 ? (sm[n - 1].v - sm[0].v) / Math.max(16, sm[n - 1].t - sm[0].t) * 1000 : 0; // 진행률/초
    if (g.fwd) {
      const done = !cancelled && (g.prog > .08 || vel > .5) && vel > -.4;
      if (done) { cur += 1; onChange(); animate({ el: g.A, mode: 'lerp', from: g.P, to: pathP(1), dur: 700, ease: easeOut, done: rest }); }
      else animate({ el: g.A, mode: 'lerp', from: g.P, to: { x: W, y: H }, dur: 380, ease: easeOut, done: rest });
    } else {
      const done = !cancelled && (g.prog < .9 || vel < -.5) && vel < .4;
      if (done) { cur -= 1; onChange(); animate({ el: g.A, mode: 'path', from: g.prog, to: 0, dur: 650, ease: easeOut, done: rest }); }
      else animate({ el: g.A, mode: 'path', from: g.prog, to: 1, dur: 420, ease: easeOut, done: rest });
    }
  }
  addEventListener('pointerup', (e) => endDrag(e, false));
  addEventListener('pointercancel', (e) => endDrag(e, true));

  // 클릭 = 다음 장 (링크 · 버튼 · 비교 슬라이더 · 확대 버튼 제외)
  pad.addEventListener('click', (e) => {
    if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
    if (lightboxOpen()) return;
    if (e.target.closest(INTERACTIVE)) return;
    if (String(window.getSelection ? window.getSelection() : '')) return;
    go(1);
  });

  // 오른쪽 아래 모서리에 마우스를 가져가면 종이 끝이 살짝 들림
  let peekP = null, peekT = null, peekRaf = 0;
  function hoverPeek(e) {
    if (anim || drag || lightboxOpen() || cur >= N - 1) return;
    const R = Math.min(W, H) * .26;
    const amt = clamp(1 - Math.hypot(W - e.clientX, H - e.clientY) / R, 0, 1);
    const unit = Math.min(W, H) / 820;
    peekT = amt > 0 ? { x: W - (30 + 60 * amt) * unit, y: H - (22 + 48 * amt) * unit } : null;
    if (!peekRaf && (peekT || peekP)) peekRaf = requestAnimationFrame(peekLoop);
  }
  function peekLoop() {
    peekRaf = 0;
    if (anim || drag) return;
    const tgt = peekT || { x: W, y: H };
    if (!peekP) peekP = { x: W, y: H };
    peekP.x += (tgt.x - peekP.x) * .22; peekP.y += (tgt.y - peekP.y) * .22;
    const s = sheets[cur];
    if (!peekT && Math.hypot(W - peekP.x, H - peekP.y) < .6) { peekP = null; s.style.clipPath = ''; hideFx(); return; }
    curl(s, peekP);
    peekRaf = requestAnimationFrame(peekLoop);
  }
  function stopPeek() {
    if (peekRaf) cancelAnimationFrame(peekRaf);
    peekRaf = 0; peekT = null;
    const off = peekP ? { x: peekP.x - W, y: peekP.y - H } : null;
    peekP = null;
    return off;
  }
  pad.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !drag) { peekT = null; if (!peekRaf && peekP) peekRaf = requestAnimationFrame(peekLoop); } });

  // 휠 — 한 번의 제스처에 한 장 (장 안에 스크롤할 내용이 있으면 먼저 스크롤)
  let wAcc = 0, wLock = 0, wLast = 0;
  addEventListener('wheel', (e) => {
    if (lightboxOpen() || e.ctrlKey) return;
    const s = sheets[cur];
    if (s.scrollHeight > s.clientHeight + 2) {
      const atTop = s.scrollTop <= 0, atEnd = s.scrollTop + s.clientHeight >= s.scrollHeight - 2;
      if ((e.deltaY > 0 && !atEnd) || (e.deltaY < 0 && !atTop)) return;
    }
    e.preventDefault();
    const now = performance.now();
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1;
    const dlt = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit;
    if (wLock) {
      if (now - wLast > 240 || (now - wLock > 700 && Math.abs(dlt) >= 60)) { wLock = 0; wAcc = 0; }
      else { wLast = now; return; }
    }
    wLast = now; wAcc += dlt;
    if (Math.abs(wAcc) >= 40) { go(wAcc > 0 ? 1 : -1); wAcc = 0; wLock = now; }
  }, { passive: false });

  addEventListener('keydown', (e) => {
    if (lightboxOpen() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t instanceof Element && t.closest('input, textarea, select')) return;
    const onBtn = t instanceof Element && t.closest('a, button');
    const k = e.key;
    const s = sheets[cur], scrolls = s.scrollHeight > s.clientHeight + 2;
    if (k === 'ArrowRight' || k === 'PageDown' || (k === 'ArrowDown' && !scrolls) || (k === ' ' && !e.shiftKey && !onBtn)) { e.preventDefault(); go(1); }
    else if (k === 'ArrowLeft' || k === 'PageUp' || (k === 'ArrowUp' && !scrolls) || (k === ' ' && e.shiftKey && !onBtn)) { e.preventDefault(); go(-1); }
    else if (k === 'Home') { e.preventDefault(); goTo(0); }
    else if (k === 'End') { e.preventDefault(); goTo(N - 1); }
  });

  /* ---------------------------------------------------------------
     6. 장 안의 기능 — 비교 슬라이더 · 목차 미리보기 · 확대 버튼
     --------------------------------------------------------------- */
  $$('.compare').forEach((c) => {
    const input = $('input[type=range]', c);
    const set = (v) => c.style.setProperty('--pos', v + '%');
    input.addEventListener('input', () => set(input.value));
    input.addEventListener('pointerup', () => setTimeout(() => input.blur(), 0));
    set(input.value);
  });

  const preview = mk('preview');
  preview.setAttribute('aria-hidden', 'true');
  const previewImg = mk('', 'img'); previewImg.alt = '';
  preview.appendChild(previewImg);
  document.body.appendChild(preview);
  $$('[data-preview]').forEach((a) => {
    a.addEventListener('mouseenter', () => { previewImg.src = a.dataset.preview; preview.classList.add('is-on'); });
    a.addEventListener('mouseleave', () => preview.classList.remove('is-on'));
    a.addEventListener('mousemove', (e) => {
      const pw = preview.offsetWidth, ph = preview.offsetHeight;
      preview.style.left = Math.min(e.clientX + 28, innerWidth - pw - 16) + 'px';
      preview.style.top = clamp(e.clientY - ph / 2, 70, innerHeight - ph - 16) + 'px';
    });
  });

  // 라이트박스 — 클릭은 넘김이므로 이미지 확대는 돋보기 버튼으로
  let lb = null, lbList = [], lbIdx = 0, lbLastFocus = null;
  function lightboxOpen() { return !!(lb && lb.classList.contains('is-open')); }
  const imgOf = (el) => (el.tagName === 'IMG' ? el : $('img', el));
  const srcOf = (el) => el.dataset.zoom || (imgOf(el) ? imgOf(el).currentSrc || imgOf(el).src : '');
  const capOf = (el) => el.dataset.caption || (imgOf(el) ? imgOf(el).alt : '');
  const ZOOM_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6"/></svg>';
  $$('[data-zoom]', pad).forEach((z) => {
    const host = z.tagName === 'IMG' ? z.parentElement : z;
    host.classList.add('has-zoom');
    const b = mk('zoom-btn', 'button');
    b.type = 'button';
    b.setAttribute('aria-label', '크게 보기: ' + capOf(z));
    b.innerHTML = ZOOM_ICON;
    b.addEventListener('click', (ev) => { ev.stopPropagation(); if (!suppressClick) openLightbox(z); });
    host.appendChild(b);
  });

  function ensureLightbox() {
    if (lb) return;
    lb = mk('lightbox');
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', '이미지 크게 보기');
    lb.innerHTML = `
      <div class="lightbox__stage"><img alt=""></div>
      <div class="lightbox__bar"><span class="lightbox__cap"></span><span class="lightbox__count"></span></div>
      <button class="lightbox__close" type="button" aria-label="닫기">Close ✕</button>
      <button class="lightbox__prev" type="button" aria-label="이전 이미지">←</button>
      <button class="lightbox__next" type="button" aria-label="다음 이미지">→</button>`;
    document.body.appendChild(lb);
    $('.lightbox__close', lb).addEventListener('click', closeLightbox);
    $('.lightbox__prev', lb).addEventListener('click', () => showLb(lbIdx - 1));
    $('.lightbox__next', lb).addEventListener('click', () => showLb(lbIdx + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb || e.target.classList.contains('lightbox__stage')) closeLightbox(); });
    addEventListener('keydown', (e) => {
      if (!lightboxOpen()) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') showLb(lbIdx - 1);
      else if (e.key === 'ArrowRight') showLb(lbIdx + 1);
      else return;
      e.preventDefault();
    });
    let sx = null;
    lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (sx === null) return;
      const ddx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(ddx) > 50) showLb(lbIdx + (ddx < 0 ? 1 : -1));
    });
    addEventListener('resize', () => { if (lightboxOpen()) fitLb($('.lightbox__stage img', lb)); });
  }
  function fitLb(img) { // 작은 원본도 화면에 맞게 (최대 2.2배)
    if (!img.naturalWidth) return;
    const st = img.parentElement, cs = getComputedStyle(st);
    const sw = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const sh = st.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const s = Math.min(sw / img.naturalWidth, sh / img.naturalHeight, 2.2);
    img.style.width = Math.round(img.naturalWidth * s) + 'px';
    img.style.height = Math.round(img.naturalHeight * s) + 'px';
  }
  function showLb(i) {
    lbIdx = (i + lbList.length) % lbList.length;
    const el = lbList[lbIdx], img = $('.lightbox__stage img', lb);
    img.style.width = img.style.height = '';
    img.onload = () => fitLb(img);
    img.src = srcOf(el); img.alt = capOf(el);
    if (img.complete) fitLb(img);
    $('.lightbox__cap', lb).textContent = capOf(el);
    $('.lightbox__count', lb).textContent = lbList.length > 1 ? `${lbIdx + 1} / ${lbList.length}` : '';
  }
  function openLightbox(el) {
    ensureLightbox();
    lbList = $$('[data-zoom]', sheets[cur]);
    let i = lbList.indexOf(el);
    if (i < 0) { lbList.unshift(el); i = 0; }
    lb.dataset.count = String(lbList.length);
    lbLastFocus = document.activeElement;
    showLb(i);
    lb.classList.add('is-open');
    $('.lightbox__close', lb).focus();
  }
  function closeLightbox() {
    lb.classList.remove('is-open');
    if (lbLastFocus && lbLastFocus.focus) lbLastFocus.focus();
  }

  /* ---------------------------------------------------------------
     7. 시작
     --------------------------------------------------------------- */
  measure();
  cur = indexOfHash(location.hash) ?? 0;
  rest(); onChange();
  pad.classList.add('is-ready');

  let rto = 0;
  addEventListener('resize', () => {
    clearTimeout(rto);
    rto = setTimeout(() => { measure(); finishNow(); stopPeek(); rest(); }, 80);
  });

  // 테스트용 최소 API
  window.__sketch = { get cur() { return cur; }, N, goTo, go, get busy() { return !!anim; } };
})();
