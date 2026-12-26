/* =========================================================================
   화면 렌더링 · 차트 · 인터랙션
   콘텐츠는 data.js, 시계열은 series.js, 모션 영상은 motion.js
   ========================================================================= */
(function () {
  'use strict';
  const R = window.RESUME, S = window.SERIES;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const mLabel = m => `${m.slice(2, 4)}.${+m.slice(5)}`;
  const nf = (v, d = 0) => v == null ? '–' : v.toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const tenureIdx = S.months.indexOf(S.tenureStart);
  const lastIdx = S.months.length - 1;
  const N = S.months.length;
  const LAST = mLabel(S.months[lastIdx]);   // 차트 끝 달 라벨(「26.10」) — 기준 달이 바뀌어도 손으로 고치지 않게 (2026-11-21)
  /* (2026-11-23) 공유판 — 주소 ?share 면 index.html 머리 스크립트가 html.share-view 를 붙인다. 메일 · 전화를 그리지 않고(화면 · 인쇄 · PDF),
     EN · 이력서 PDF 로 가는 링크에도 ?share 를 이어 붙인다(그 페이지들도 같은 표시로 연락처를 숨김). CLAUDE.md 5-6 */
  /* (2026-12-06) 상단 「연락처 가리기 ↔ 보기」(#shareBtn · wireShareBtn)로 그 자리에서 바뀌므로 let — 연락처를 그리는 곳은 paintContact() 한 곳에서 다시 그린다 */
  let SHARE = document.documentElement.classList.contains('share-view');
  const shareQ = u => SHARE ? u.replace(/^([^?#]*)(\?[^#]*)?/, (m, p, q) => p + (q ? q + '&share' : '?share')) : u;
  // 쿼리에서 share 만 빼고(값 있든 없든) 나머지는 그대로 — 「for=md&share」 → 「for=md」
  const dropShare = q => q.replace(/^\?/, '').split('&').filter(p => p && !/^share(=|$)/.test(p)).join('&');

  const ICON = {
    mail: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1.5" y="3" width="13" height="10" rx="1.5"/><path d="m2 4 6 5 6-5"/></svg>',
    phone: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3.5 1.8h2.2l1.1 3-1.5 1a8 8 0 0 0 4.9 4.9l1-1.5 3 1.1v2.2a1.5 1.5 0 0 1-1.6 1.5A12.5 12.5 0 0 1 2 3.4a1.5 1.5 0 0 1 1.5-1.6z"/></svg>',
    pin: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 14.5s5-4.6 5-8.5a5 5 0 0 0-10 0c0 3.9 5 8.5 5 8.5z"/><circle cx="8" cy="6" r="1.8"/></svg>',
    copy: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="5" width="9" height="9" rx="1.5"/><path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"/></svg>',
    play: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5v11l9-5.5z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="3.5" y="2.5" width="3" height="11" rx="1"/><rect x="9.5" y="2.5" width="3" height="11" rx="1"/></svg>',
    grid: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>',
    expand: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9"/></svg>',
    ext: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 2.5h4.5V7"/><path d="M13.5 2.5 7 9"/><path d="M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3"/></svg>',
    top: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 2.5h9"/><path d="M8 13.5V6"/><path d="M4.5 9.5 8 6l3.5 3.5"/></svg>',
    doc: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 1.5h6l3 3v10h-9z"/><path d="M9.5 1.5v3h3"/><path d="M5.5 8h5M5.5 10.5h5"/></svg>',
    lock: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="10" height="7.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>',
  };

  /* ------------------------------------------------------------ helpers */
  function el(tag, attrs, html) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) { if (v != null) e.setAttribute(k, v); }
    if (html != null) e.innerHTML = html;
    return e;
  }
  function s(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, str, cls, anchor, style) {
    const t = s('text', { x, y, class: cls, 'text-anchor': anchor || 'start', style }, parent);
    t.textContent = str;
    return t;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  function niceTicks(min, max, count) {
    const span = max - min; const step0 = span / count; const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const norm = step0 / mag; const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step; const out = [];
    for (let v = lo; v <= hi + step / 2; v += step) out.push(+v.toFixed(6));
    return out;
  }
  function onFirstView(node, fn, threshold = 0.25) {
    if (!('IntersectionObserver' in window)) return fn();
    const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.disconnect(); fn(); } }, { threshold });
    io.observe(node);
  }
  const pathD = pts => { let d = '', on = false; pts.forEach(p => { if (!p) { on = false; return; } d += (on ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); on = true; }); return d; };

  const roMap = new Map();
  const ro = 'ResizeObserver' in window ? new ResizeObserver(es => {
    for (const e of es) { const f = roMap.get(e.target); if (!f) continue; const w = Math.round(e.contentRect.width); if (f.w !== w) { f.w = w; clearTimeout(f.t); f.t = setTimeout(f.fn, 60); } }
  }) : null;
  function observeWidth(node, fn) { if (!ro) return; roMap.set(node, { fn, w: Math.round(node.clientWidth), t: 0 }); ro.observe(node); }
  // 폭과 높이를 모두 본다 — 첫 화면 차트는 칸 높이에 맞춰 그리므로 창 높이만 바뀌어도 다시 그린다
  const ro2 = 'ResizeObserver' in window ? new ResizeObserver(es => {
    for (const e of es) { const f = roMap.get(e.target); if (!f) continue; const w = Math.round(e.contentRect.width), h = Math.round(e.contentRect.height); if (f.w !== w || f.h !== h) { f.w = w; f.h = h; clearTimeout(f.t); f.t = setTimeout(f.fn, 60); } }
  }) : null;
  function observeSize(node, fn) { if (!ro2) return; roMap.set(node, { fn, w: Math.round(node.clientWidth), h: Math.round(node.clientHeight), t: 0 }); ro2.observe(node); }

  /* 개선 구간 강조선 — 입사 이후 구간이 오른쪽으로 갈수록 밝아지고(다크: 흰색) 굵어진다 */
  let gradSeq = 0;
  function progLine(parent, pts, from, color, w0, w1) {
    const idx = []; for (let i = from; i < pts.length; i++) if (pts[i]) idx.push(i);
    if (idx.length < 2) return null;
    const id = 'pg' + (++gradSeq);
    const lg = s('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: pts[idx[0]][0], x2: pts[idx[idx.length - 1]][0], y1: 0, y2: 0 }, s('defs', {}, parent));
    s('stop', { offset: 0, style: `stop-color:${color}` }, lg);
    s('stop', { offset: 0.55, style: `stop-color:${color}` }, lg);
    s('stop', { offset: 1, style: 'stop-color:var(--hi-end)' }, lg);
    const g = s('g', {}, parent);
    for (let k = 0; k < idx.length - 1; k++) {
      const a = pts[idx[k]], b = pts[idx[k + 1]], f = k / Math.max(1, idx.length - 2);
      s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'seg', 'data-k': k, style: `stroke:url(#${id});stroke-width:${(w0 + (w1 - w0) * f).toFixed(2)};stroke-linecap:round` }, g);
    }
    const last = pts[idx[idx.length - 1]];
    s('circle', { cx: last[0], cy: last[1], r: 5, class: 'pulse', style: 'fill:none;stroke:var(--hi-end);stroke-width:2' }, g);
    s('circle', { cx: last[0], cy: last[1], r: 5, class: 'enddot', style: 'fill:var(--hi-end);stroke:var(--surface);stroke-width:2' }, g);
    return g;
  }
  function animateSegs(svg, base) {
    $$('line.seg', svg).forEach(l => {
      const len = Math.hypot(l.x2.baseVal.value - l.x1.baseVal.value, l.y2.baseVal.value - l.y1.baseVal.value) + 1;
      l.animate?.([{ strokeDasharray: `${len}`, strokeDashoffset: `${len}` }, { strokeDasharray: `${len}`, strokeDashoffset: '0' }], { duration: 130, delay: base + (+l.dataset.k) * 85, easing: 'linear', fill: 'backwards' });
    });
    $$('circle.enddot, circle.pulse', svg).forEach(c => {
      const k = $$('line.seg', svg).length;
      c.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: base + k * 85, fill: 'backwards' });
      // (2026-11-26) 끝점 물결은 한 번만 — 선이 끝점에 닿은 뒤에 퍼지게(움직임 없이 그리면 CSS .pulse 대로 .3초 뒤)
      if (c.classList.contains('pulse')) c.style.animationDelay = (base + k * 85 + 250) + 'ms';
    });
  }
  function growBars(svg, sel, base, step, originBottom = true) {
    $$(sel, svg).forEach((r, n) => {
      r.style.transformBox = 'fill-box'; r.style.transformOrigin = originBottom ? '50% 100%' : '0% 50%';
      r.animate?.([{ transform: originBottom ? 'scaleY(0)' : 'scaleX(0)' }, { transform: 'none' }], { duration: 560, delay: base + (+(r.dataset.k ?? n)) * step, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    });
  }

  /* ------------------------------------------------------------ tooltip */
  const tip = $('#tip');
  function showTip(html, x, y) {
    tip.innerHTML = html; tip.classList.add('on');
    const r = tip.getBoundingClientRect(); const pad = 14;
    let left = x + pad, top = y + pad;
    if (left + r.width > innerWidth - 8) left = x - r.width - pad;
    if (top + r.height > innerHeight - 8) top = y - r.height - pad;
    tip.style.left = Math.max(8, left) + 'px'; tip.style.top = Math.max(8, top) + 'px';
  }
  const hideTip = () => tip.classList.remove('on');
  /* (2026-12-23) 읽기 프로그램 안내 한 칸(보이지 않음 · 인쇄 제외) — 장 넘김 장 번호 · 이메일 복사 결과 */
  const live = document.body.appendChild(el('div', { class: 'sr sr-live', role: 'status', 'aria-live': 'polite' }));
  const say = t => { live.textContent = ''; if (t) setTimeout(() => { live.textContent = t; }, 60); };
  /* (2026-12-23) 손가락으로 톡 눌러 띄운 성과 차트 풀이 — 바깥을 누르거나 굴리면(차트가 8px 넘게 움직이면) 닫는다. 듣개는 여기 한 번만, 차트를 다시 그려도 쌓이지 않는다 */
  let tap = null;   // { box, top, clear }
  const tapOff = () => { if (tap) { const c = tap.clear; tap = null; c(); } };
  const tapHit = (hit, box, at, clear) => {
    let touch = false;
    hit.addEventListener('pointerdown', ev => { touch = ev.pointerType !== 'mouse'; });
    hit.addEventListener('click', ev => { if (!touch) return; at(ev); tap = { box, top: box.getBoundingClientRect().top, clear }; });
  };
  document.addEventListener('pointerdown', e => { if (tap && !tap.box.contains(e.target)) tapOff(); });
  document.addEventListener('scroll', () => { if (tap && Math.abs(tap.box.getBoundingClientRect().top - tap.top) > 8) tapOff(); }, { passive: true, capture: true });
  document.addEventListener('tm:nav', tapOff);

  /* 숫자 굴리기: 시작값 → 목표값. 형식(부호·쉼표·소수점)은 목표 문자열을 따른다 */
  /* (12-10) 굴리기 전에 시작값부터 보이게 — 「처음 보일 때 + 잠시 뒤 굴림」 사이에 목표값이 먼저 보였다가 0 으로 떨어져 굴러가던 것
     (장 넘김 3D 큐브에서 주요 성과 장이 다 그려진 채 돌아 들어와 드러남). 굴리지 않을 값(동작 줄이기 · 숫자 아님 · 같은 값)은 건드리지 않는다 */
  function rollPrime(scope) {
    if (reduceMotion) return;
    $$('[data-roll-to]', scope).forEach(node => {
      if (node.dataset.rolled) return;
      const toStr = node.dataset.rollTo.trim();
      const to = parseFloat(toStr.replace(/[^0-9.]/g, '')), from = parseFloat((node.dataset.rollFrom || '').replace(/[^0-9.]/g, ''));
      if (!isFinite(to) || !isFinite(from) || from === to) return;
      const dec = (toStr.split('.')[1] || '').replace(/[^0-9]/g, '').length;
      const sign = toStr.startsWith('+'), neg = /^[−-]/.test(toStr), comma = toStr.includes(',');
      const tail = node.querySelector('small');
      node.innerHTML = (sign ? '+' : neg ? '−' : '') + (comma ? from.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : from.toFixed(dec)) + (tail ? tail.outerHTML : '');
    });
  }
  function rollNumbers(scope) {
    $$('[data-roll-to]', scope).forEach(node => {
      if (node.dataset.rolled) return; node.dataset.rolled = '1';
      const toStr = node.dataset.rollTo.trim();
      const neg = /^[−-]/.test(toStr);
      const to = parseFloat(toStr.replace(/[^0-9.]/g, ''));
      const from = parseFloat((node.dataset.rollFrom || '').replace(/[^0-9.]/g, ''));
      if (reduceMotion || !isFinite(to) || !isFinite(from) || from === to) return;
      const dec = (toStr.split('.')[1] || '').replace(/[^0-9]/g, '').length;
      const sign = toStr.startsWith('+'), comma = toStr.includes(',');
      const tail = node.querySelector('small'); const tailHTML = tail ? tail.outerHTML : '';
      const fmt = v => (sign ? '+' : neg ? '−' : '') + (comma ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec));
      const dur = 1200, t0 = performance.now();
      const tick = now => {
        if (node._rollDone) return;   // (2026-10-03) 인쇄 직전에 목표값으로 마무리됐으면 멈춘다
        const p = clamp((now - t0) / dur, 0, 1);
        node.innerHTML = fmt(from + (to - from) * ease(p)) + tailHTML;
        if (p < 1) requestAnimationFrame(tick); else { node.innerHTML = toStr + tailHTML; node.classList.add('pop'); setTimeout(() => node.classList.remove('pop'), 900); }
      };
      requestAnimationFrame(tick);
    });
  }
  /* (2026-10-03) 인쇄 · PDF 저장 직전에는 굴리던 숫자를 모두 목표값으로 — 「전체 PDF」가 지연 이미지를 받으려 스크롤하는 사이
     굴리기가 시작되고 곧바로 인쇄 창이 떠, 「+0.0」 · 「1,202%」 같은 중간값이 PDF 에 찍힌 적이 있다 */
  addEventListener('beforeprint', () => $$('[data-roll-to]').forEach(node => {
    node.dataset.rolled = '1'; node._rollDone = true;
    const tail = node.querySelector('small'); node.innerHTML = node.dataset.rollTo.trim() + (tail ? tail.outerHTML : '');
  }));

  /* ------------------------------------------------------------ 갈래(포지션)별 첫 화면
     ?for=performance | md | growth | leader — 첫 화면 세 줄과 요약 네 줄의 차례만 바꾼다.
     값이 없거나 모르는 값이면 아무 일도 하지 않는다(기본 문구 그대로). */
  function applyAngle() {
    let key = '';
    try { key = (new URLSearchParams(location.search).get('for') || '').toLowerCase().trim(); } catch (e) {}
    const A = R.angles && R.angles[key];
    if (!A) return;
    document.documentElement.dataset.angle = key;
    if (A.kicker) R.profile.kicker = A.kicker;
    if (A.thesis) R.profile.thesis = A.thesis;
    if (A.lede) R.profile.lede = A.lede;
    if (A.first && Array.isArray(R.profile.highlights)) {
      const i = R.profile.highlights.findIndex(h => h[0] === A.first);
      if (i > 0) R.profile.highlights.unshift(R.profile.highlights.splice(i, 1)[0]);
    }
  }
  /* ------------------------------------------------------------ 연락처 (2026-12-06)
     연락처를 그리는 곳을 한 함수로 — 첫 화면 연락처 줄 · 연락처 절 칩 · 절 꼬리표 · 안내 문장 · 바닥 줄 · 인쇄 안내 주소 · EN / 이력서 보기 링크의 ?share.
     처음 그릴 때(renderHero)와 상단 「연락처 가리기 ↔ 보기」(setShare)가 부른다.
     공유판(SHARE)은 메일 · 전화 자리에 「연락처 비공개」 칩을 둔다(본인 「연락처가 없어도 기존 UI 휑하지 않도록」) — 예전엔 첫 화면 연락처 줄을 통째로 접어
     넓은 화면은 첫 화면 배율이 커지고 휴대폰은 핵심 성과가 올라와, 가리기 ↔ 보기를 오갈 때 첫 화면이 들썩였고 연락처 절은 칩 두 개만 남아 비어 보였다.
     지역 칩은 .loc — 첫 화면에서 휴대폰 · 인쇄 표지는 뺀다(style.css — 예전 nth-child(3) 규칙과 같은 뜻, 공유판에서는 둘째 칩이라 클래스로) */
  const ORIG = {};
  /* (2026-12-23) 공유판 「추천 요약 복사」 — 헤드헌터가 고객사 메일에 그대로 붙일 글. 새 숫자 · 문구를 적지 않고 data.js 의 핵심 성과 · 경력 · 찾는 자리를 엮는다(기간은 늘 함께).
     메일 · 전화는 넣지 않는다. 연락처 단추가 아니라 data-copy 를 달지 않는다(그 속성은 방문 분석 가림 대상) */
  function briefText() {
    const P = R.profile, plain = h => h.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const j = R.jobs, ym = s => s || '재직 중';
    return [`${P.name} · ${P.role} · ${P.career}`, '',
      `[${j[0].co}] ${j[0].role} (${j[0].from} – ${ym(j[0].to)})`,
      ...R.kpis.map(k => `- ${k.k} ${k.v}${k.u} (${k.s}) : ${plain(k.d)}`), '',
      '[이전 경력]', ...j.slice(1).map(x => `- ${x.co} · ${x.role} (${x.from} – ${ym(x.to)})`), '',
      ...R.facts.seeking.map(([a, b]) => `${a} : ${plain(b)}`), '',
      '포트폴리오(연락처 제외) : https://sjpark-growth.github.io/?share'].join('\n');
  }
  function paintContact() {
    const P = R.profile;
    const pin = `<span class="chip loc">${ICON.pin}<span>${P.location}</span></span>`;
    const off = t => `<span class="chip ct-off">${ICON.lock}<span>${t}</span></span>`;
    const mailTel = `
      <a class="chip" href="mailto:${P.email}">${ICON.mail}<span>${P.email}</span></a>
      <a class="chip" href="tel:${P.phone.replace(/-/g, '')}">${ICON.phone}<span>${P.phone}</span></a>`;
    /* 첫 화면은 복사 버튼 자리에 업력 요약을 둔다 — 복사 버튼은 맨 아래 연락처에 그대로 (2026-09-19) */
    $('#heroContact').innerHTML = (SHARE ? off('연락처 비공개 · 담당자를 통해 연락') : mailTel) + pin;
    const copyChip = SHARE ? '' : `<button class="chip copy" type="button" data-copy="${P.email}">${ICON.copy}<span>이메일 복사</span></button>`;
    /* (2026-12-03 T-53) 연락처 절에도 이력서 PDF 칩 — 첫 화면은 「핵심 성과」 제목 줄 링크(index.html .hk-cv). 둘 다 보기 페이지를 새 창으로 · 인쇄에선 숨김 */
    const cvChip = `<a class="chip cv" href="${shareQ('resume-pdf.html')}" target="_blank" rel="noopener nofollow" title="이력서 PDF — 새 창에서 보고 내려받기">${ICON.doc}<span>이력서 PDF</span></a>`;
    const briefChip = SHARE ? `<button class="chip brief" type="button" title="핵심 성과 · 경력 · 찾는 자리를 글로 복사합니다 — 이메일 · 전화는 들어가지 않습니다">${ICON.copy}<span>추천 요약 복사</span></button>` : '';
    $('#contact2').innerHTML = (SHARE ? off('이메일 · 전화 비공개') : mailTel) + pin + copyChip + cvChip + briefChip;   // 안내 문장(아래)이 「담당자를 통해」를 말하므로 칩은 짧게
    const tg = $('#contact .tag'), pn = $('.printnote b');
    if (tg) { if (ORIG.tag == null) ORIG.tag = tg.textContent; tg.textContent = SHARE ? 'Facts' : ORIG.tag; }
    if (pn) { if (ORIG.pn == null) ORIG.pn = pn.textContent; pn.textContent = SHARE ? ORIG.pn + '/?share' : ORIG.pn; }
    $('#contact-lede').textContent = SHARE ? `${P.role} · ${P.career}. 연락은 담당자를 통해 부탁드립니다.`   /* 원래 문장보다 길면 요약 PDF 끝에 빈 장이 생겼다(7 → 8장, 11-23) */
      : `${P.role} · ${P.career}. 편하게 연락 주세요 — 메일이 가장 빠릅니다.`;
    const fl = $('#footLine');
    if (fl) fl.innerHTML = `© ${P.name} · ${new Date().getFullYear()}` + (SHARE ? '' : `<span class="fsep">/</span><a href="mailto:${P.email}">${P.email}</a><span class="fsep">/</span><a href="tel:${P.phone.replace(/-/g, '')}">${P.phone}</a>`) +
      `<span class="foot-cv"><span class="fsep">/</span><a href="${shareQ('resume-pdf.html')}" target="_blank" rel="noopener nofollow" title="이력서 PDF — 새 창에서 보고 내려받기">이력서 PDF</a></span>`;   /* (11-22) 가린판 이력서(회사명 가림 · 연락처 제외) — GNB 아래 줄(topics.js tm-copy)과 같은 곳. (11-22 둘째, 본인 「클릭 시 새 페이지에서 보이게 하고 거기서 다운로드」) 바로 받지 않고 보기 페이지 resume-pdf.html 을 새 창으로 */
    // EN · 이력서 보기로 가는 링크(상단 EN · 첫 화면 .hk-cv · 장 넘김 GNB 아래 줄 topics.js tm-copy 포함)에 ?share 를 붙이거나 뗀다 — 그 페이지들도 같은 표시로 연락처를 숨긴다
    $$('a[href^="en.html"], a[href^="resume-pdf.html"]').forEach(a => {
      const h = a.getAttribute('href'), i = h.search(/[?#]/), base = i < 0 ? h : h.slice(0, i), rest = i < 0 ? '' : h.slice(i);
      const hash = (/#.*$/.exec(rest) || [''])[0];
      let q = dropShare(rest.replace(/#.*$/, '')); if (SHARE) q = q ? q + '&share' : 'share';
      a.setAttribute('href', base + (q ? '?' + q : '') + hash);
    });
  }

  /* (2026-12-06 본인 「헤드헌터를 위한 연락처 보기 버튼 — 이메일과 연락처 등 개인 연락처 가려서 볼 수 있게」 · 「연락처 가리기 버튼 추가 테스트」)
     상단 #shareBtn — 누르면 그 자리에서 공유판 ↔ 본판. 페이지를 새로 읽지 않고(보던 자리 · 장 넘김 그대로) paintContact 로 연락처만 다시 그리고,
     주소의 ?share 를 붙이거나 뗀다(replaceState — 뒤로 가기 기록은 그대로). 그 주소를 그대로 보내면 받는 쪽도 연락처 없이 보고, 그 상태로 PDF 를 저장하면 「연락처제외」 PDF.
     가린 탭에는 psj-share-by=btn 을 적어 새로고침해도 「연락처 보기」가 남는다. ?share 주소로 처음 연 탭은 단추가 없다(index.html 머리 · html.share-lock).
     글자(「연락처 가리기」 · 「연락처 보기」)와 아이콘은 CSS 가 html.share-view 로 고른다(style.css 맨 끝 「연락처 가리기」) — 여기서는 읽기 프로그램 이름 · 풍선 도움말 · 알림만 */
  function setShare(on) {
    const root = document.documentElement;
    SHARE = on;
    root.classList.toggle('share-view', on); root.classList.remove('share-lock');
    try { if (on) { sessionStorage.setItem('psj-share', '1'); sessionStorage.setItem('psj-share-by', 'btn'); } else { sessionStorage.removeItem('psj-share'); sessionStorage.removeItem('psj-share-by'); } } catch (e) {}
    try { let q = dropShare(location.search); if (on) q = q ? q + '&share' : 'share';
      history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '') + location.hash); } catch (e) {}
    paintContact();
    document.dispatchEvent(new CustomEvent('psj:share', { detail: on }));   // track.js — 이후 이벤트의 psj_share
  }
  function wireShareBtn() {
    const b = $('#shareBtn'); if (!b) return;
    const name = () => {
      b.setAttribute('aria-label', SHARE ? '연락처 보기' : '연락처 가리기');   // 휴대폰 · 장 넘김은 아이콘만이라 글자가 읽히지 않는다
      b.title = SHARE ? '가린 이메일 · 전화를 다시 보이게 합니다' : '이메일 · 전화를 가린 화면으로 바꿉니다 — 바뀐 주소를 보내거나 PDF 로 저장하면 연락처 없이 보입니다';
    };
    name();
    // 알림 — 가린 뒤 「주소 복사」(헤드헌터가 바로 보낼 수 있게). 상단 바 아래 작은 상자 · 읽기 프로그램에는 status. 마우스 · 초점이 있으면 닫지 않는다
    const toast = el('div', { class: 'sv-toast', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(toast);
    let tT = 0;
    const hide = () => { clearTimeout(tT); if (toast.contains(document.activeElement)) b.focus({ preventScroll: true }); toast.classList.remove('on'); };
    const arm = ms => { clearTimeout(tT); tT = setTimeout(hide, ms); };
    toast.addEventListener('mouseenter', () => clearTimeout(tT));
    toast.addEventListener('mouseleave', () => { if (toast.classList.contains('on') && !toast.contains(document.activeElement)) arm(3000); });
    toast.addEventListener('focusin', () => clearTimeout(tT));
    toast.addEventListener('focusout', e => { if (!toast.contains(e.relatedTarget)) arm(3000); });
    toast.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); hide(); } });   // 초점은 hide() 가 단추로 돌린다
    toast.addEventListener('click', async e => {
      if (e.target.closest('.sv-x')) { hide(); return; }
      const c = e.target.closest('.sv-copy'); if (!c) return;
      const url = location.href.replace(/#.*$/, '');
      try { await navigator.clipboard.writeText(url); c.textContent = '복사됨'; }
      catch (err) { const t = document.createElement('code'); t.textContent = url; c.replaceWith(t); }   // 복사가 막힌 브라우저 — 주소를 글자로 보여 직접 고르게
    });
    const say = on => {
      toast.innerHTML = (on
        ? '<p><b>연락처를 가렸습니다.</b> 지금 주소를 보내거나 PDF 로 저장하면 이메일 · 전화 없이 보입니다.</p><button type="button" class="sv-copy">주소 복사</button>'
        : '<p><b>연락처를 다시 보이게 했습니다.</b></p>') + '<button type="button" class="sv-x" aria-label="알림 닫기">×</button>';
      toast.classList.add('on'); arm(on ? 9000 : 3000);
    };
    /* 키보드로 눌렀으면(click detail 0 — Enter · Space) 가린 뒤 「주소 복사」로 초점을 옮긴다 — 알림은 body 끝이라 Tab 으로는 페이지 전체를 지나야 닿았다(교차 검증 12-06).
       초점이 알림 안에 있는 동안은 닫히지 않고, 나가면 3초 뒤 · Esc · × 는 바로 닫히며 초점은 단추로. 마우스로 누르면 초점을 옮기지 않는다(9초 뒤 저절로 닫히게) */
    b.addEventListener('click', e => {
      setShare(!SHARE); name(); say(SHARE);
      if (SHARE && e.detail === 0) { const c = toast.querySelector('.sv-copy'); if (c) c.focus({ preventScroll: true }); }
    });
    addEventListener('beforeprint', hide);
  }

  /* ------------------------------------------------------------ hero */
  function renderHero() {
    const P = R.profile;
    $('#h-role').textContent = P.role;
    $('#h-career').textContent = P.career;
    $('#h-name').innerHTML = `<span class="sr">${P.name}</span><span aria-hidden="true">${[...P.name].map((c, i) => `<span class="ch" style="--i:${i}">${c}</span>`).join('')}</span><span class="en">${P.nameEn}</span>`;
    $('#h-thesis').innerHTML = P.thesis;
    if (P.kicker) $('#h-kicker').textContent = P.kicker; else $('#h-kicker').remove();
    const ph = $('#h-photo');
    if (P.photo) { ph.src = P.photo; ph.addEventListener('error', () => ph.closest('.portrait').remove()); } else ph.closest('.portrait').remove();
    paintContact();
    $('#heroSum').innerHTML = (() => { let sub = false; return (P.highlights || []).map(h => { // 'gap' 줄부터는 구분선 아래 검은 글씨
      const sep = h[2] === 'gap' && !sub ? '<li class="hs-sep" aria-hidden="true"></li>' : ''; if (h[2] === 'gap') sub = true;
      return `${sep}<li${sub ? ' class="sub"' : ''}><b class="hs-k">${h[0]}</b><span>${h[1]}</span></li>`; }).join(''); })();
    // 요약 띠
    $('#h-lede').innerHTML = P.lede;
    // (2026-12-13) 끝에 「경력 전체 보기 ↓」 — 클래리티에서 이 칸 글자를 누르다 상단 메뉴 · 레일로 경력을 찾아간 방문(12-03 관찰 · 할일 T-54). 화면만(인쇄 숨김)
    $('#h-now').innerHTML = P.now.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('') + '<dd class="now-go"><a href="#career">경력 전체 보기 ↓</a></dd>';
    /* 핵심 성과 — 바로 위 차트 칸에 큰 숫자로 이미 나온 지표(board)는 뺀다 */
    const onBoard = new Set(R.board.filter(b => !b.off).map(b => b.id));
    $('#kpis').innerHTML = R.kpis.filter(k => !k.board || !onBoard.has(k.board)).map(k => `
      <li class="kpi">
        <span class="k">${k.e ? `<span class="emo" aria-hidden="true">${k.e}</span>` : ''}${k.k}</span>
        <span class="v"><span class="shine" data-roll-from="${k.from}" data-roll-to="${k.v}">${k.v}</span><small>${k.u}</small></span>
        <span class="d">${k.d}</span>
        ${R.config.showAbsolute && k.abs ? `<span class="abs">${k.abs}</span>` : ''}
        <span class="s">${k.s}</span>
      </li>`).join('');
    $('#moreWins').innerHTML = (R.moreWins || []).map(w => `<li>${w}</li>`).join('');
    /* (2026-11-20 넷째, 본인 「핵심 요약도 다른 맥락으로 — 주요 · 기타 스킬 위주로 나열」) 화면에서는 「그 밖의 개선」(성과 — 주요 성과 · 역량과 겹침) 대신
       주요 스킬(data.js tools) · 기타 스킬(toolsMore)을 나열한다 — 역량 절 아래 도구 칩을 옮겨 온 것(화면에서 그쪽은 숨김). 인쇄 · PDF 는 예전 그대로.
       묶음 옆 한 줄은 이미 공개된 문구만(역량 · 주요 업무) */
    const chipsOf = list => list.map(t => t[0] === '*' ? `<span class="hot">${t.slice(1)}</span>` : `<span>${t}</span>`).join('');
    const SK_NOTE = { '광고': '9개 매체 · 대부분 대행 없이 직접 운영', '커머스': '30여 개 몰 상품 · 가격 · 기획전', '데이터': '데이터 취합 · 분석 · 리포트', '자동화 · AI': '자동화 8건 · Claude Code 로 직접 구축' };
    /* (11-22 둘째 본인 「좌측이 핵심 스킬이고 우측이 기타 스킬이라는 가독성이 떨어짐 — 구분을 명확히」 · 「기타는 더 보기로 원하면 스크롤」)
       왼쪽 = 「핵심 스킬」 + 꼬리표(직접 운영 · 주력), 강조색 제목선 · 카드. 오른쪽 = 연한 상자 안 「기타 스킬」 + 꼬리표(써 본 도구 · 보조 업무),
       앞 묶음부터 정해진 높이만 보이고(아래 흐림) 「더 보기」를 누르면 같은 높이 안에서 스크롤(높이가 같아 장 나눔이 바뀌지 않는다 — style.css 「핵심 · 기타 스킬 구분」) */
    if ($('#sumMain') && R.tools) $('#sumMain').innerHTML = `<h3 class="sk-h sk-h-core">핵심 스킬 <em>직접 운영 · 주력</em></h3>` + R.tools.map(([h, list]) =>
      `<div class="sk-grp"><div class="sk-top"><b>${h}</b>${SK_NOTE[h] ? `<span>${SK_NOTE[h]}</span>` : ''}</div><div class="tools">${chipsOf(list)}</div></div>`).join('');
    if ($('#sumOther') && R.toolsMore) {
      const cnt = R.toolsMore.reduce((n, [, l]) => n + l.length, 0);
      $('#sumOther').innerHTML = `<h3 class="sk-h sk-h-etc">기타 스킬 <span>${cnt}</span><em>써 본 도구 · 보조 업무</em></h3>` +
        `<div class="sk-box"><div class="sk-scroll" id="skScroll" role="region" aria-label="기타 스킬 목록">` + R.toolsMore.map(([h, list]) =>
        `<div class="sk-row"><b>${h}</b><div class="tools">${chipsOf(list)}</div></div>`).join('') +
        `</div><button type="button" class="sk-more" aria-expanded="false" aria-controls="skScroll"><span>기타 스킬 더 보기</span><i aria-hidden="true">▾</i></button></div>`;
      const box = $('#sumOther .sk-box'), sc = $('#skScroll'), btn = $('#sumOther .sk-more');
      btn.addEventListener('click', () => {
        const open = !box.classList.contains('open');
        box.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open));
        btn.firstChild.textContent = open ? '접기' : '기타 스킬 더 보기';
        if (open) sc.setAttribute('tabindex', '0'); else { sc.removeAttribute('tabindex'); sc.scrollTop = 0; }
      });
      /* 넓은 화면(≥1101px · 두 단)은 상자 아래 끝을 왼쪽 핵심 스킬 아래 끝에 맞춘다 — 목록 높이 = 왼쪽 높이 − (오른쪽 높이 − 목록 높이).
         좁은 화면 · 한 단은 style.css 기본 높이(--sk-h 없음) */
      const main = $('#sumMain'), other = $('#sumOther'), wideMQ = matchMedia('screen and (min-width: 1101px)');
      const fitSk = () => {
        if (!wideMQ.matches || !main.offsetHeight) { sc.style.removeProperty('--sk-h'); return; }
        const h = Math.round(main.offsetHeight - (other.offsetHeight - sc.offsetHeight));
        sc.style.setProperty('--sk-h', Math.max(180, h) + 'px');
      };
      if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(fitSk)).observe(main);
      wideMQ.addEventListener && wideMQ.addEventListener('change', fitSk);
      requestAnimationFrame(fitSk);
    }
  }

  /* ------------------------------------------------------------ 첫 화면 성과 리포트 (대시보드 1칸 + 차트 3칸)
     넓은 화면에서는 칸 높이가 창 높이에 맞춰 정해지고, 차트는 그 칸의 남은 높이를 채운다(boardH).
     좁은 화면 · 인쇄에서는 예전처럼 110px 높이로 그린다. */
  function renderBoard() {
    const host = $('#mboard');
    const feat = R.projects.find(x => x.featured) || {};
    R.board.filter(b => !b.off).forEach((b, i) => {
      const a = el('article', { class: 'mp' + (b.poster ? ' mp-dash' : ''), 'data-id': b.id, style: `--d:${i}` });
      const head = `<header><div>${b.group ? `<span class="mp-group ${b.poster ? 'g-live' : b.group === '체질 개선' ? 'g-body' : 'g-roas'}">${b.poster ? '<i aria-hidden="true"></i>' : ''}${b.group}</span>` : ''}<h3>${b.title}</h3></div><span class="mp-tag">${b.tag}</span></header>`;
      if (b.poster) {
        // 대시보드 칸 — 가벼운 썸네일만 먼저 보이고, 누르면 실제 데모(약 3MB)를 연다
        a.innerHTML = `${head}
          <p class="mp-sub">${b.sub}</p>
          <button class="mp-shot" type="button" aria-label="${feat.demoOff ? '숫자는 모두 임의 값 설명 보기 ↓ — 퍼포먼스 대시보드' : '숫자는 모두 임의 값 클릭해서 직접 조작 — 퍼포먼스 대시보드 데모 크게 열기'}">
            <img src="${b.poster}" alt="" width="800" height="450" loading="lazy" decoding="async">
            <span class="mp-badge">숫자는 모두 임의 값</span>
            <span class="mp-open">${feat.demoOff ? '설명 보기 ↓' : ICON.expand + '클릭해서 직접 조작'}</span>
          </button>
          <p class="mp-span">${b.span || ''}<a href="#dash">자세히 보기 ↓</a></p>`;
        host.appendChild(a);
        $('.mp-shot', a).addEventListener('click', () => { if (feat.demoOff) return $('.mp-span a', a).click(); openDemo(feat.demo || 'dashboard-demo.html?video&explore'); });
        return;
      }
      a.innerHTML = `${head}
        <div class="mp-big">${b.from ? `<span class="from">${b.from}${b.unit}</span><span class="ar" aria-hidden="true">→</span>` : ''}<span class="to shine" data-roll-from="${b.from || '0'}" data-roll-to="${b.to}">${b.to}<small>${b.unit}</small></span></div>
        <p class="mp-sub">${b.sub}</p>
        <div class="mp-chart"></div>
        <p class="mp-span">${b.span}</p>`;
      host.appendChild(a);
      const box = a.querySelector('.mp-chart');
      const draw = anim => { const svg = BOARD[b.id](box); if (anim && !reduceMotion) animateBoard(svg, b.id); };
      draw(false);
      observeSize(box, () => draw(false));
      a._draw = draw;
      a.addEventListener('mouseenter', () => { if (!a._busy) { a._busy = true; draw(true); setTimeout(() => a._busy = false, 1600); } });
    });
    // 처음 한 번 그리며 움직이고, 그 뒤로는 마우스를 올릴 때 · 휴대폰 넘겨 보기로 넘어올 때(rollBoard)만 다시.
    // (2026-11-26 본인 「장식 애니메이션은 한 번만 돌고 멈추게」 — 예전엔 보이는 동안 12초마다 다시 그렸다)
    const cards = $$('.mp', host).filter(c => c._draw);
    let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => cards.forEach(c => c._draw(false)), 120); });
    // 창 높이가 확정된 뒤 크기가 바뀌면 observeSize(ResizeObserver)가 다시 그린다 — load 때 무조건 다시 그리던 것은 뺐다(2026-11-26: 4칸을 한 번 더 그리는 데
    // 4배 감속 약 0.2초, 게다가 막 시작한 그리기 움직임을 끊었다). ResizeObserver 가 없는 브라우저만 예전처럼
    if (!('ResizeObserver' in window)) addEventListener('load', () => setTimeout(() => cards.forEach(c => c._draw(false)), 60));
    addEventListener('beforeprint', () => { PRINTING = true; cards.forEach(c => c._draw(false)); });
    addEventListener('afterprint', () => { PRINTING = false; cards.forEach(c => c._draw(false)); });
    setTimeout(() => { cards.forEach((c, i) => setTimeout(() => c._draw(true), i * 180)); rollNumbers(host); }, reduceMotion ? 0 : 500);
  }
  function animateBoard(svg, id) {
    if (id === 'mix') { growBars(svg, 'rect.gcol', 0, 45); $$('path.mixline', svg).forEach(p => { const len = p.getTotalLength(); p.animate?.([{ strokeDasharray: `${len}`, strokeDashoffset: `${len}` }, { strokeDasharray: `${len}`, strokeDashoffset: '0' }], { duration: 900, delay: 950, easing: 'cubic-bezier(.4,.1,.2,1)', fill: 'backwards' }); }); }
    if (id === 'brand') growBars(svg, 'rect.gb', 0, 45);
    if (id === 'roas') { animateSegs(svg, 150); $$('path.ar', svg).forEach(p => p.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 300, fill: 'backwards' })); }
    if (id === 'multi') growBars(svg, 'rect.gm', 0, 160, false);
  }
  /* ------------------------------------------------------------ 휴대폰 성과 리포트 넘겨 보기 (2026-10-25)
     620px 이하 화면에서만 네 칸을 가로로 한 장씩(style.css 맨 아래 블록). 아래 점으로 칸을 고르고, ⏸ 로 자동 넘김을 끈다.
     4.5초마다 다음 칸 · 손으로 넘기거나 점을 누르면 8초 쉼. 칸이 화면 밖 · 다른 탭 · 데모 창 · 「동작 줄이기」이거나
     키보드 초점 · 마우스가 칸 위에 있으면 넘기지 않고, 칸이 화면에 막 들어오면 4.5초를 처음부터 센다. PC · 인쇄는 2×2 그대로 */
  function rollBoard() {
    const host = $('#mboard'), cards = $$('.mp', host), RM = window.matchMedia('(prefers-reduced-motion: reduce)');
    const EVERY = 4500, PAUSE = 8000;   // 넘김 간격 4.5초(2026-10-25 본인 「4~5초 사이」)
    if (cards.length < 2) return;
    let dots = null, play = null, timer = 0, pt = 0, idx = 0, visible = true, stopped = false, resumed = false, jumpUntil = 0;
    const step = () => (cards[1].offsetLeft - cards[0].offsetLeft) || host.clientWidth || 1;
    const mark = () => {
      $$('.mb-dot', dots).forEach((b, i) => b.setAttribute('aria-current', String(i === idx)));
      // 넘어온 차트 칸은 그래프를 다시 그린다(대시보드 칸은 _draw 가 없다)
      clearTimeout(pt); pt = setTimeout(() => { if (cards[idx]._draw && !RM.matches) cards[idx]._draw(true); }, 380);
    };
    // 코드로 부드럽게 넘기는 동안엔 지나가는 칸으로 점을 바꾸지 않는다(손이 닿으면 바로 손을 따라간다)
    const sync = () => { if (Date.now() < jumpUntil) return; const i = Math.min(cards.length - 1, Math.round(host.scrollLeft / step())); if (i !== idx) { idx = i; mark(); } };
    const go = i => {
      idx = (i + cards.length) % cards.length;
      jumpUntil = RM.matches ? 0 : Date.now() + 900;
      host.scrollTo({ left: idx * step(), behavior: RM.matches ? 'auto' : 'smooth' });
      mark();
    };
    // 키보드 초점(마우스 · 손가락으로 누른 초점은 빼고)이나 마우스가 칸 · 점 위에 있으면 붙잡고 있는 것으로 본다.
    // 단 ⏵ 로 막 다시 켰으면 그 버튼에 남은 초점 · 마우스는 빼고 바로 돈다(버튼을 떠나면 풀림)
    const keyFocus = a => { try { return a.matches(':focus-visible'); } catch (e) { return true; } };
    const held = () => {
      if (resumed) return false;
      const a = document.activeElement;
      return (a && (host.contains(a) || dots.contains(a)) && keyFocus(a)) || (window.matchMedia('(hover: hover)').matches && (host.matches(':hover') || dots.matches(':hover')));
    };
    const demoOpen = () => { const m = $('#demoModal'); return !!m && !m.hidden; };
    const plan = ms => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (!RM.matches && !document.hidden && visible && !held() && !demoOpen()) go(idx + 1); plan(EVERY); }, ms);
    };
    const hold = () => { if (!stopped && ROLL.matches) plan(PAUSE); };
    const start = () => {
      if (!ROLL.matches) { clearTimeout(timer); return; }
      if (!dots) {
        dots = el('div', { class: 'mb-dots', role: 'group', 'aria-label': '핵심 과업 넘기기' });
        play = el('button', { type: 'button', class: 'mb-play', 'aria-label': '자동 넘김 멈추기' }, ICON.pause);
        play.addEventListener('click', () => {
          stopped = !stopped;
          play.innerHTML = stopped ? ICON.play : ICON.pause;
          play.setAttribute('aria-label', stopped ? '자동 넘김 켜기' : '자동 넘김 멈추기');
          if (stopped) { clearTimeout(timer); resumed = false; } else { resumed = true; plan(EVERY); }
        });
        play.addEventListener('blur', () => { resumed = false; });
        dots.appendChild(play);
        cards.forEach((c, i) => {
          const b = el('button', { type: 'button', class: 'mb-dot', 'aria-label': `${i + 1}번째 칸 보기 — ${$('h3', c)?.textContent || ''}` });
          b.addEventListener('click', () => { go(i); hold(); });
          dots.appendChild(b);
        });
        host.after(dots);
        host.addEventListener('scroll', sync, { passive: true });
        if ('onscrollend' in window) host.addEventListener('scrollend', () => { jumpUntil = 0; sync(); });
        ['touchstart', 'pointerdown', 'wheel'].forEach(ev => host.addEventListener(ev, () => { jumpUntil = 0; hold(); }, { passive: true }));
        [host, dots].forEach(n => ['focusin', 'focusout', 'mouseleave'].forEach(ev => n.addEventListener(ev, hold)));
        dots.addEventListener('mouseleave', () => { resumed = false; });
        if ('IntersectionObserver' in window) new IntersectionObserver(es => {
          const was = visible; visible = es[0].isIntersecting;
          if (visible && !was && !stopped && ROLL.matches) plan(EVERY);
        }, { threshold: 0.3 }).observe(host);
        // 다른 탭 · 앱에 다녀오면 4.5초를 처음부터(숨은 동안은 타이머도 멈춤), 데모 창을 닫으면 8초 쉼 — iOS 는 닫을 때 칸에 초점이 돌아오지 않는다
        document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (!stopped && ROLL.matches) plan(EVERY); });
        const dm = $('#demoModal');
        if (dm) new MutationObserver(() => { if (dm.hidden) hold(); }).observe(dm, { attributes: true, attributeFilter: ['hidden'] });
      }
      sync(); mark();
      if (!stopped) plan(EVERY);
    };
    start();
    // PC 폭 ↔ 휴대폰 폭을 오가면 그때 켜고 끈다(PC 에서는 칸이 2×2 라 점 · 넘김이 없다)
    if (ROLL.addEventListener) ROLL.addEventListener('change', start); else ROLL.addListener(start);
  }
  const ymTitle = i => `${S.months[i].replace('-', '년 ')}월${i === lastIdx && S.partialLast ? ` (1~${S.days[lastIdx]}일)` : ''}${i < tenureIdx ? ' · 입사 전' : ''}`;
  // 첫 화면 차트 호버 — 해당 달만 또렷하고 살짝 커지며, 값 라벨과 전분기·전년 동월 점선이 뜬다
  // val = { get(i) → 숫자, y(i) → 차트 위 y, fmt(v) → 표시 문자열, dot: 선 차트면 점 표시 }
  function boardHover(svg, W, H, x0, step, sel, html, val) {
    const Xc = i => x0 + (i + .5) * step;
    const hit = s('rect', { x: x0, y: 0, width: step * N, height: H, style: 'fill:transparent;cursor:crosshair' }, svg);
    const cross = s('line', { x1: 0, x2: 0, y1: 0, y2: H - 16, style: 'stroke:var(--ink-3);stroke-width:1;opacity:0;pointer-events:none' }, svg);
    const refs = [['전분기', 3], ['전년 동월', 12]].map(([lb, off]) => [
      s('line', { x1: 0, x2: 0, y1: 8, y2: H - 16, style: 'stroke:var(--ink-3);stroke-width:1;stroke-dasharray:2 3;opacity:0;pointer-events:none' }, svg),
      txt(svg, 0, 7, lb, 'tick', 'middle', 'opacity:0;font-size:9.5px;pointer-events:none'), off]);
    const dot = val && val.dot ? s('circle', { cx: 0, cy: 0, r: 0, style: 'fill:var(--hi-end);stroke:var(--surface);stroke-width:2;pointer-events:none;transition:r .2s' }, svg) : null;
    const vlab = val ? txt(svg, 0, 0, '', 'dlab', 'middle', 'opacity:0;font-size:12px;pointer-events:none') : null;
    hit.addEventListener('pointermove', ev => {
      const r = svg.getBoundingClientRect(); const i = clamp(Math.floor(((ev.clientX - r.left) / r.width * W - x0) / step), 0, N - 1);
      const cx = Xc(i); cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.style.opacity = '.45';
      if (sel) $$(sel, svg).forEach(e => { const on = +e.dataset.i === i; e.style.filter = on ? '' : 'opacity(.35)'; e.style.transform = on ? (e.classList.contains('gcol') ? 'scaleX(1.4)' : 'scale(1.35, 1.06)') : ''; });
      refs.forEach(([ln, lb, off]) => { const j = i - off, show = j >= 0 && (!val || val.get(j) != null); ln.style.opacity = show ? '.7' : '0'; lb.style.opacity = show ? '1' : '0'; if (show) { ln.setAttribute('x1', Xc(j)); ln.setAttribute('x2', Xc(j)); lb.setAttribute('x', Xc(j)); } });
      let cmp = '';
      if (val) {
        const v = val.get(i), y = val.y(i);
        vlab.textContent = val.fmt(v); vlab.setAttribute('x', clamp(cx, 22, W - 22)); vlab.setAttribute('y', Math.max(12, y - 8)); vlab.style.opacity = '1';
        if (dot) { dot.setAttribute('cx', cx); dot.setAttribute('cy', y); dot.setAttribute('r', 5.5); }
        cmp = [['전분기', 3], ['전년 동월', 12]].filter(([, o]) => i - o >= 0 && val.get(i - o) != null).map(([lb, o]) => `${lb}(${mLabel(S.months[i - o])}) ${val.fmt(val.get(i - o))}`).join(' · ');
      }
      showTip(html(i) + (cmp ? `<div class="f" style="margin-top:4px">${cmp}</div>` : ''), ev.clientX, ev.clientY);
    });
    hit.addEventListener('pointerleave', () => {
      cross.style.opacity = '0'; refs.forEach(([ln, lb]) => { ln.style.opacity = '0'; lb.style.opacity = '0'; });
      if (sel) $$(sel, svg).forEach(e => { e.style.filter = ''; e.style.transform = ''; });
      if (vlab) vlab.style.opacity = '0'; if (dot) dot.setAttribute('r', 0);
      hideTip();
    });
  }
  // 첫 화면이 한 화면에 들어오도록 — 넓은 화면(2열 배치)에서는 차트 칸(.mp-chart)의 남은 높이를 그대로 쓴다.
  // 휴대폰 넘겨 보기(ROLL)도 칸이 가장 긴 칸(대시보드)에 맞춰 늘어나므로 남은 높이를 쓴다(최소 110px — style.css).
  // 그 사이 폭 · 인쇄에서는 칸 높이가 차트에서 정해지므로 고정 110px
  const ROLL = window.matchMedia('screen and (max-width: 620px)');
  const FILL = window.matchMedia('(min-width: 1101px), screen and (max-width: 620px)');
  let PRINTING = false;   // 인쇄할 때는 차트를 낮게 다시 그려 1쪽(표지)에 차트 네 칸까지 들어가게 한다
  /* (2026-11-05) 인쇄(A4 본문 폭 약 718px)에서 차지하는 폭 — 성과 차트 · 경력 타임라인은 창 폭으로 그린 SVG 가 종이 폭에 맞춰
     늘거나 줄어, 넓은 창에서 인쇄하면 글자가 약 57%(6pt 안팎)로 작아지고 휴대폰에서 인쇄하면 약 1.8배로 커져 쪽이 늘었다.
     인쇄 직전(beforeprint)에 이 폭으로 다시 그리고, 끝나면(afterprint) 화면 폭으로 되돌린다. 값은 인쇄 배치(style.css)에서 잰 폭 */
  const PRINT_W = { perf: 627, gantt: 655 };
  const TM_WIDE = () => document.documentElement.classList.contains('tabmode') && matchMedia('screen and (min-width: 1180px) and (min-height: 560px)').matches;   // 주제별 보기 넓은 화면(topics.js wideMQ)
  const boardH = box => {
    if (PRINTING) return 84;
    if (!FILL.matches || !box) return 110;
    const h = Math.round(box.clientHeight);
    return h > 40 ? Math.min(260, h) : 110;
  };
  const BOARD = {
    mix(box) {
      const W = Math.max(240, box.clientWidth || 360), H = boardH(box), m = { l: 0, r: 0, t: 4, b: 16 };
      const step = (W - m.l - m.r) / N, bw = Math.max(3, step - 3);
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '매체별 광고비 비중 월별' });
      const Y = p => m.t + (1 - p / 100) * (H - m.t - m.b);
      // 1P·윙·네이버는 원래 색, 소액만 연하게 — 1P 비중 추이는 잉크색 선으로 따로 보여 준다
      const keys = [['cp1', 'var(--c-1p)', 1], ['cp3', 'var(--c-3p)', 1], ['naver', 'var(--c-nv)', 1], ['small4', 'var(--c-sm)', .3]];
      S.months.forEach((mo, i) => {
        const g = s('g', { opacity: i < tenureIdx ? .4 : 1 }, svg);
        let acc = 0;
        keys.forEach(([k, col, op]) => { const v = S.mix[k][i] || 0; const y0 = Y(acc), y1 = Y(acc + v); acc += v; s('rect', { x: m.l + i * step + 1.5, y: y1 + 1, width: bw, height: Math.max(0, y0 - y1 - 2), rx: 1.5, class: 'gcol', 'data-k': i, 'data-i': i, style: `fill:${col};fill-opacity:${op}` }, g); });
      });
      // 1P 비중 선 (1P 는 맨 아래 칸이라 그 윗변이 곧 비중) — 입사 첫 달 → 지금
      const p1 = S.months.map((mo, i) => i < tenureIdx ? null : [m.l + (i + .5) * step, Y(S.mix.cp1[i])]);
      s('path', { d: pathD(p1), class: 'mixline', style: 'fill:none;stroke:var(--surface);stroke-width:5;stroke-linejoin:round;stroke-linecap:round;opacity:.9' }, svg);
      s('path', { d: pathD(p1), class: 'mixline', style: 'fill:none;stroke:var(--ink);stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round' }, svg);
      const a1 = p1[tenureIdx], z1 = p1[lastIdx];
      s('circle', { cx: a1[0], cy: a1[1], r: 3.5, style: 'fill:var(--surface);stroke:var(--ink);stroke-width:2' }, svg);
      s('circle', { cx: z1[0], cy: z1[1], r: 4, style: 'fill:var(--ink);stroke:var(--surface);stroke-width:2' }, svg);
      txt(svg, a1[0] + 5, a1[1] - 5, `1P ${nf(S.mix.cp1[tenureIdx], 1)}%`, 'dlab', 'start', 'font-size:11px');
      const endY = Math.max(z1[1], p1[lastIdx - 1][1]) + 14;   // 앞 달이 더 낮으면 그 선 아래로(2026-12-26)
      txt(svg, z1[0] - 3, endY, `${nf(S.mix.cp1[lastIdx], 1)}%`, 'dlab', 'end', 'font-size:11px');
      // 최신 달 윙·네이버 비중 — 각 칸의 가운데 높이, 마지막 막대 바로 왼쪽
      // 첫 화면 칸이 낮아 끝 라벨(1P %)과 겹치는 라벨은 뺀다 — 색 설명(범례)과 말풍선에 그대로 있다
      const lx = m.l + lastIdx * step - 1;
      [['윙', 'cp3', S.mix.cp1[lastIdx]], ['네이버', 'naver', S.mix.cp1[lastIdx] + S.mix.cp3[lastIdx]]].forEach(([n, k, base]) => {
        const v = S.mix[k][lastIdx], ly = Y(base + v / 2) + 4;
        if (Math.abs(ly - endY) < 12 || ly < 9) return;
        txt(svg, lx, ly, `${n} ${nf(v, 1)}%`, 'dlab', 'end', 'font-size:11px');
      });
      const tx = m.l + step * tenureIdx; s('line', { x1: tx, x2: tx, y1: 0, y2: H - m.b, style: 'stroke:var(--accent);stroke-width:1.5' }, svg);
      txt(svg, 0, H - 3, '25.1', 'tick'); txt(svg, tx, H - 3, '입사', 'tick strong', 'middle', 'fill:var(--accent-ink)'); txt(svg, W, H - 3, LAST, 'tick', 'end');
      boardHover(svg, W, H, m.l, step, 'rect[data-i]', i => `<div class="t">${ymTitle(i)}</div>${[['쿠팡 1P', 'cp1', '--c-1p'], ['쿠팡 윙', 'cp3', '--c-3p'], ['네이버', 'naver', '--c-nv'], ['소액 4채널', 'small4', '--c-sm']].map(([n, k, c]) => `<div class="r"><span><i style="background:var(${c})"></i>${n}</span><b>${nf(S.mix[k][i], 1)}%</b></div>`).join('')}`, { get: i => S.mix.cp1[i], y: i => Y(S.mix.cp1[i]), fmt: v => `1P ${nf(v, 1)}%` });
      box.replaceChildren(svg);
      if (!box.nextElementSibling.classList.contains('mp-key')) box.insertAdjacentHTML('afterend', `<div class="mp-key">${[['쿠팡 1P', '--c-1p'], ['윙', '--c-3p'], ['네이버', '--c-nv'], ['소액', '--c-sm']].map(([n, c]) => `<span><i style="background:var(${c})"></i>${n}</span>`).join('')}</div>`);
      return svg;
    },
    brand(box) {
      const W = Math.max(240, box.clientWidth || 360), H = boardH(box), m = { l: 0, r: 0, t: 8, b: 16 };
      const step = W / N, Y = v => m.t + (1 - v / 50) * (H - m.t - m.b);
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '브랜드 키워드 의존도 월별' });
      s('rect', { x: 0, y: 0, width: step * tenureIdx, height: H - m.b, style: 'fill:var(--band-b)' }, svg);
      const bB = S.periods.B.brand.total, ry = Y(bB); s('line', { x1: 0, x2: W, y1: ry, y2: ry, style: 'stroke:var(--before);stroke-dasharray:3 3' }, svg);
      txt(svg, W - 4, ry - 4, `입사 전 평균 ${nf(bB, 1)}%`, 'tick', 'end');
      S.brand.total.forEach((v, i) => {
        const x = i * step + 1.5, bw = Math.max(2, step - 3), yy = Y(v), after = i >= tenureIdx, f = after ? (i - tenureIdx) / (N - 1 - tenureIdx) : 0;
        s('rect', { x, y: yy, width: bw, height: (H - m.b) - yy, rx: 2, class: after ? 'gb' : 'gb0', 'data-k': i - tenureIdx, 'data-i': i, style: after ? `fill:var(--accent);opacity:${(.45 + .55 * f).toFixed(2)}` : 'fill:var(--before);opacity:.55' }, svg);
      });
      const tx = step * tenureIdx; s('line', { x1: tx, x2: tx, y1: 0, y2: H - m.b, style: 'stroke:var(--accent);stroke-width:1.5' }, svg);
      // 가장 최근 값은 마우스를 올리지 않아도 보이게
      const lv = S.brand.total[lastIdx];
      txt(svg, W - 1, Y(lv) - 6, `${nf(lv, 1)}%`, 'dlab', 'end', 'font-size:12.5px;fill:var(--accent-ink)');
      txt(svg, 0, H - 3, '25.1', 'tick'); txt(svg, tx, H - 3, '입사', 'tick strong', 'middle', 'fill:var(--accent-ink)'); txt(svg, W, H - 3, LAST, 'tick', 'end');
      boardHover(svg, W, H, 0, step, 'rect[data-i]', i => `<div class="t">${ymTitle(i)}</div><div class="r"><span>브랜드 키워드 의존도</span><b>${nf(S.brand.total[i], 1)}%</b></div><div class="f">입사 전 평균 ${nf(bB, 1)}%</div>`, { get: i => S.brand.total[i], y: i => Y(S.brand.total[i]), fmt: v => `${nf(v, 1)}%` });
      box.replaceChildren(svg); return svg;
    },
    roas(box) {
      const W = Math.max(240, box.clientWidth || 360), H = boardH(box), m = { l: 2, r: 8, t: 10, b: 16 };
      const step = (W - m.l - m.r) / N, X = i => m.l + (i + .5) * step, Y = v => m.t + (1 - (v - 700) / 1000) * (H - m.t - m.b);
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '통합 ROAS 월별' });
      s('rect', { x: 0, y: 0, width: m.l + step * tenureIdx, height: H - m.b, style: 'fill:var(--band-b)' }, svg);
      const rB = S.periods.B.roas.total, ry = Y(rB); s('line', { x1: 0, x2: W, y1: ry, y2: ry, style: 'stroke:var(--before);stroke-dasharray:3 3' }, svg);
      txt(svg, W - 4, ry + 13, `입사 전 6개월 ${nf(rB, 0)}%`, 'tick', 'end');
      const pts = S.roas.total.map((v, i) => [X(i), Y(v)]);
      s('path', { d: pathD(pts.slice(tenureIdx)) + ` L ${X(lastIdx)} ${H - m.b} L ${X(tenureIdx)} ${H - m.b} Z`, class: 'ar', style: 'fill:var(--accent);opacity:.1' }, svg);
      s('path', { d: pathD(pts.slice(0, tenureIdx + 1)), style: 'fill:none;stroke:var(--before);stroke-width:2;stroke-linejoin:round' }, svg);
      progLine(svg, pts, tenureIdx, 'var(--accent)', 2, 4.6);
      // 큰 숫자(26 상반기 평균)가 차트의 어디인지 — 구간선 + 끝 점 라벨
      const h0 = S.months.indexOf('2026-01'), h1 = S.months.indexOf('2026-06'), hy = Y(S.periods.H1.roas.total);
      // 라벨은 선과 겹치지 않는 왼쪽 빈 공간(입사 전 구간 위쪽)에 두고 점선으로 구간까지 잇는다
      s('line', { x1: 4, x2: X(h0) - step / 2, y1: hy, y2: hy, style: 'stroke:var(--good);stroke-width:1;stroke-dasharray:2 3;opacity:.6' }, svg);
      s('line', { x1: X(h0) - step / 2, x2: X(h1) + step / 2, y1: hy, y2: hy, style: 'stroke:var(--good);stroke-width:2.2;stroke-dasharray:4 3' }, svg);
      // 값은 바로 위 큰 숫자에 있다 — 라벨에 붙이면 「입사」 세로선이 글자를 가른다(2026-12-23)
      txt(svg, 4, hy - 5, '26 상반기 평균', 'tick strong', 'start', 'fill:var(--good);font-size:10.5px');
      // 「입사 전 평균」 라벨과 겹치거나 끝 값이 최근 석 달의 낮은 달보다 낮지 않으면(그 선이 점 아래 라벨을 지나감 — 26.10 = 26.11 1,195% 처럼 같아도, 2026-12-26) 점 위로
      let ly = Y(S.roas.total[lastIdx]) + 16; if (Math.abs(ly - (ry + 13)) < 12 || S.roas.total[lastIdx] >= Math.min(...S.roas.total.slice(lastIdx - 3, lastIdx))) ly = Y(S.roas.total[lastIdx]) - 9;
      txt(svg, X(lastIdx) - 2, ly, `${LAST} ${nf(S.roas.total[lastIdx], 0)}%`, 'tick', 'end', 'font-size:10px;paint-order:stroke;stroke:var(--surface);stroke-width:3px;stroke-linejoin:round');
      const tx = m.l + step * tenureIdx; s('line', { x1: tx, x2: tx, y1: 0, y2: H - m.b, style: 'stroke:var(--accent);stroke-width:1.5' }, svg);
      txt(svg, 0, H - 3, '25.1', 'tick'); txt(svg, tx, H - 3, '입사', 'tick strong', 'middle', 'fill:var(--accent-ink)'); txt(svg, W, H - 3, LAST, 'tick', 'end');
      boardHover(svg, W, H, m.l, step, null, i => `<div class="t">${ymTitle(i)}</div><div class="r"><span>통합 ROAS</span><b>${nf(S.roas.total[i], 0)}%</b></div><div class="f">입사 전 6개월 ${nf(rB, 0)}% 대비 ${S.roas.total[i] >= rB ? '+' : ''}${nf(S.roas.total[i] - rB, 0)}%p</div>`, { get: i => S.roas.total[i], y: i => Y(S.roas.total[i]), fmt: v => `${nf(v, 0)}%`, dot: true });
      box.replaceChildren(svg); return svg;
    },
    multi(box) {
      // 한 줄 = 매체 | 개선 전 | 막대(점선 = 개선 전 크기) | 개선 후 | 개선 폭
      const rows = R.boardMulti, W = Math.max(260, box.clientWidth || 360), rowH = Math.max(21, Math.min(27, Math.round(boardH(box) / 4.3))), H = rows.length * rowH + 16;
      const lw = 66, bw0 = 44, aw = 44, dw = 48, bx = lw + bw0, bwMax = Math.max(40, W - bx - aw - dw - 8), maxR = 3.3;
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '매체별 ROAS 개선 전후' });
      const cols = ['var(--c-1p)', 'var(--c-nv)', 'var(--c-3p)', 'var(--c-sm)'];
      const cA = lw + bw0 / 2 - 2, cB = bx + bwMax + aw / 2 + 2; // 개선 전·후 숫자 칸의 가운데
      txt(svg, cA, 9, '개선 전', 'tick', 'middle', 'font-size:9.5px');
      txt(svg, cB, 9, '개선 후', 'tick', 'middle', 'font-size:9.5px');
      rows.forEach(([name, a, b, d], k) => {
        const y = 14 + k * rowH, ratio = b / a, bh = Math.min(15, rowH - 8);
        txt(svg, 0, y + bh - 2, name, 'plabel', 'start', 'font-size:11px');
        txt(svg, cA, y + bh - 2, `${nf(a)}%`, 'tick', 'middle', 'font-size:10.5px;fill:var(--ink-3)');
        s('rect', { x: bx, y: y + 2, width: bwMax, height: bh, rx: 4, style: 'fill:var(--sunk)' }, svg);
        s('rect', { x: bx, y: y + 2, width: bwMax / maxR, height: bh, rx: 4, style: 'fill:none;stroke:var(--before);stroke-dasharray:3 2' }, svg);
        s('rect', { x: bx, y: y + 2, width: bwMax * ratio / maxR, height: bh, rx: 4, class: 'gm', 'data-k': k, style: `fill:${cols[k]}` }, svg);
        txt(svg, cB, y + bh - 1, `${nf(b)}%`, 'dlab', 'middle', 'font-size:12px');
        txt(svg, W, y + bh - 1, d, 'dlab', 'end', 'font-size:12px;fill:var(--good)');
        const hit = s('rect', { x: 0, y, width: W, height: rowH - 2, style: 'fill:transparent;cursor:default' }, svg);
        hit.addEventListener('pointermove', ev => { $$('rect.gm', svg).forEach(r => r.style.filter = +r.dataset.k === k ? '' : 'opacity(.3)'); showTip(`<div class="t">${name}</div><div class="r"><span>개선 전</span><b>${nf(a)}%</b></div><div class="r"><span>개선 후</span><b>${nf(b)}%</b></div><div class="f">${d} · ${rows[k][4]}</div>`, ev.clientX, ev.clientY); });
        hit.addEventListener('pointerleave', () => { $$('rect.gm', svg).forEach(r => r.style.filter = ''); hideTip(); });
      });
      box.replaceChildren(svg); return svg;
    },
  };

  /* ------------------------------------------------------------ 광고 밖 그로스 설계 */
  // 카드마다 몰 화면을 단순화한 미니 일러스트 — 마우스를 올리면 재설계 전후가 바뀐다
  const GILL = {
    main: `<svg viewBox="0 0 240 150" aria-hidden="true">
      <rect x="6" y="6" width="228" height="138" rx="10" class="gi-frame"/>
      <rect x="6" y="6" width="228" height="18" rx="10" class="gi-bar"/><circle cx="18" cy="15" r="2.5" class="gi-dot"/><circle cx="27" cy="15" r="2.5" class="gi-dot"/><circle cx="36" cy="15" r="2.5" class="gi-dot"/>
      <rect x="16" y="32" width="208" height="38" rx="6" class="gi-hero"/><text x="28" y="56" class="gi-t">기획전 · 타임배너</text>
      <g class="gi-tiles"><rect x="16" y="78" width="64" height="44" rx="5" class="gi-a"/><rect x="88" y="78" width="64" height="44" rx="5" class="gi-b"/><rect x="160" y="78" width="64" height="44" rx="5" class="gi-c"/></g>
      <text x="48" y="104" class="gi-s" text-anchor="middle">주력</text><text x="120" y="104" class="gi-s" text-anchor="middle">확장</text><text x="192" y="104" class="gi-s" text-anchor="middle">세트</text>
      <rect x="16" y="128" width="208" height="8" rx="4" class="gi-cta"/><rect class="gi-sweep" x="-60" y="30" width="40" height="110"/>
    </svg>`,
    cat: `<svg viewBox="0 0 240 150" aria-hidden="true">
      <rect x="6" y="6" width="228" height="138" rx="10" class="gi-frame"/>
      <text x="18" y="26" class="gi-t">대표 카테고리</text><rect x="150" y="14" width="74" height="16" rx="8" class="gi-chip"/><text x="187" y="26" class="gi-s" text-anchor="middle">랭킹 ↑</text>
      ${Array.from({ length: 12 }, (_, k) => { const c = k % 4, r = Math.floor(k / 4); const on = k < 5 ? 'gi-on' : k < 9 ? 'gi-new' : 'gi-off'; return `<rect x="${18 + c * 52}" y="${40 + r * 34}" width="44" height="26" rx="5" class="gi-cell ${on}" style="--k:${k}"/>`; }).join('')}
    </svg>`,
    coupon: `<svg viewBox="0 0 240 150" aria-hidden="true">
      <rect x="6" y="6" width="228" height="138" rx="10" class="gi-frame"/>
      <g class="gi-cp gi-cp1"><path d="M22 34h120a8 8 0 0 0 0 16 8 8 0 0 0 0 16H22z" class="gi-ticket"/><text x="34" y="55" class="gi-t">첫구매 쿠폰</text></g>
      <g class="gi-cp gi-cp2"><path d="M98 82h120a8 8 0 0 0 0 16 8 8 0 0 0 0 16H98z" class="gi-ticket2"/><text x="110" y="103" class="gi-t">재구매 쿠폰</text></g>
      <text x="22" y="134" class="gi-s">+ 네플 쿠폰 분리 · PMC 최대 −95%</text>
    </svg>`,
  };
  function renderGrowth() {
    const G = R.growth; if (!G) return;
    $('#growth-h').textContent = G.headline;
    $('#growth-lede').innerHTML = G.lede;
    $('#gcards').innerHTML = G.items.map((it, i) => `
      <article class="gcard" style="--d:${i}">
        <div class="gill gill-${it.id}">${GILL[it.id] || ''}</div>
        <div class="gbody">
          <span class="gwhere">${it.where}</span>
          <h3>${it.title}</h3>
          <ul class="gwhat">${it.what.map(w => `<li>${w}</li>`).join('')}</ul>
          <div class="gres">${it.result.map(([v, k]) => `<span><b class="shine">${v}</b>${k}</span>`).join('')}</div>
        </div>
      </article>`).join('');
    const X = G.extra, ex = $('#gextra');
    if (X && ex) { ex.hidden = false; ex.innerHTML = `<h3>${X.title}</h3><ul>${X.items.map(([e, k]) => `<li><span aria-hidden="true">${e}</span>${k}</li>`).join('')}${X.tail ? `<li class="tail">${X.tail}</li>` : ''}</ul>`; }
  }

  /* ------------------------------------------------------------ 구축 내용 — 칩을 누르면 아래에 설명이 펼쳐짐 (2026-11-20)
     본인 「우측 하단 설명이 너무 장황해 — 핵심 위주로」 → (같은 날 둘째) 「좌측 아래가 너무 비어 보여 — 블록 위 제목 하나 더, 블록 간격 · 글자 살짝 키우고,
     클릭 시 아래에 내용이 펼쳐지게」. how 줄(「<b>이름</b> — 설명」)의 이름만 칩으로 보이고, 고른 칩의 설명을 칩 아래 칸(.how-panel)에 펼친다.
     처음엔 첫 칩이 열려 있다(아래가 비어 보이지 않게) · 열린 칩을 다시 누르면 접힘. 칩마다 설명 원문(.tip-src)은 숨겨 두고 인쇄 때만 「이름 — 설명」 줄로(style.css) */
  function howTips(list, pre, title = '구축 내용', owner = '') {   // owner = 같은 제목 구역이 여러 개일 때 앞에 붙일 이름표 id(axe landmark-unique — 기타 대시보드 「핵심 기능」 6개)
    const items = list.map(x => { const m = String(x).match(/^<b>([\s\S]*?)<\/b>\s*—\s*([\s\S]+)$/); return m ? { t: m[1], d: m[2] } : null; });
    if (!items.length || items.some(x => !x)) return `<ul class="how">${list.map(x => `<li>${x}</li>`).join('')}</ul>`;
    return `<section class="how-box" aria-labelledby="${owner ? owner + ' ' : ''}${pre}-h">
        <div class="how-head"><h3 class="how-h" id="${pre}-h">${title}</h3><span class="how-sub">항목을 누르면 설명이 펼쳐집니다</span></div>
        <ul class="how how-tips">${items.map((x, i) => `<li><button type="button" class="tip-chip" aria-expanded="${i === 0}" aria-controls="${pre}-panel">${x.t}</button><span class="tip-src" hidden>${x.d}</span></li>`).join('')}</ul>
        <div class="how-panel" id="${pre}-panel" role="region" aria-live="polite" aria-labelledby="${pre}-pt"><div class="how-pin"><b class="how-pt" id="${pre}-pt">${items[0].t}</b><p class="how-pd">${items[0].d}</p></div></div>
      </section>`;
  }
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('.how-box .tip-chip') : null; if (!b) return;
    const box = b.closest('.how-box'), panel = $('.how-panel', box), pin = $('.how-pin', panel), src = b.nextElementSibling;
    const wasOpen = b.getAttribute('aria-expanded') === 'true';
    $$('.tip-chip', box).forEach(c => c.setAttribute('aria-expanded', 'false'));
    if (wasOpen) { panel.classList.add('closed'); return; }   // 열린 칩을 다시 누르면 접힘
    b.setAttribute('aria-expanded', 'true');
    $('.how-pt', panel).innerHTML = b.innerHTML; $('.how-pd', panel).innerHTML = src ? src.innerHTML : '';
    panel.classList.remove('closed');
    pin.classList.remove('swap'); void pin.offsetWidth; pin.classList.add('swap');   // 바뀐 설명이 살짝 떠오르며 들어옴
  });

  /* ------------------------------------------------------------ 대시보드 쇼케이스 */
  function renderShowcase() {
    const p = R.projects.find(x => x.featured); if (!p) return;
    $('#dash-h').textContent = p.headline || p.title;
    const frame = $('#dashFrame'), side = $('#dashSide');
    frame.innerHTML = `
      <div class="dash-view">
        <iframe data-src="${p.tourSrc}" title="퍼포먼스 대시보드 축소판" tabindex="-1" aria-hidden="true"></iframe>
        <button class="dash-shield" type="button" aria-label="대시보드 크게 보기"><span>${ICON.expand}클릭해서 크게 보기</span></button>
        <span class="dash-badge">숫자는 모두 임의 값</span>
      </div>
      <div class="dash-bar" hidden>
        <div class="cap" aria-hidden="true"></div>
        <div class="ctl"><button class="pbtn" type="button" aria-label="재생">${ICON.play}</button><div class="bar"><div class="trk"><div class="fil"></div></div></div><span class="time">0:00</span></div>
      </div>`;
    const facts = p.facts.map(f => `<li><span class="fv">${f.v}<small>${f.u}</small></span><span class="fk">${f.k}</span></li>`).join('');
    /* (2026-11-21) 소개 · 보기 방식 · 버튼 · 숫자 3칸을 .dash-intro 한 칸으로 묶는다 — 넓은 화면 2×2 배치에서 데모 오른쪽 한 칸(style.css 「03 대시보드 2×2」) */
    side.innerHTML = `
      <div class="dash-intro">
      <div class="proj-meta">${p.pill ? `<span class="pill ${p.demoOff ? '' : p.pill.c}">${p.demoOff ? '데모 새 버전 준비 중' : p.pill.t}</span>` : ''}${p.meta.map(x => `<span>${x}</span>`).join('<span aria-hidden="true">·</span>')}</div>
      <p class="hook">${p.hook}</p>
      <div class="modesw"${p.demoOff ? ' hidden' : ''} role="group" aria-label="보기 방식">
        <button type="button" data-mode="mini" aria-pressed="true">${ICON.grid}축소판</button>
        <button type="button" data-mode="video" aria-pressed="false">${ICON.play}영상으로 보기</button>
      </div>
      <div class="actions"><button class="btn" type="button" data-big${p.demoOff ? ' hidden' : ''}>${ICON.expand}크게 보기 · 직접 조작</button><a class="btn ghost"${p.demoOff ? ' hidden' : ''} href="${p.demo}" target="_blank" rel="noopener">${ICON.ext}새 창</a>${(Array.isArray(p.demo2) ? p.demo2 : p.demo2 ? [p.demo2] : []).map(d => `<a class="btn ghost" href="${d.href}" target="_blank" rel="noopener">${ICON.ext}${d.label}</a>`).join('')}</div>
      <ul class="facts">${facts}</ul>
      </div>
      ${howTips(p.how, 'dtip')}`;

    const view = $('.dash-view', frame), ifr = $('iframe', view), shield = $('.dash-shield', view);
    const bar = $('.dash-bar', frame), cap = $('.cap', bar), pbtn = $('.pbtn', bar), fil = $('.fil', bar), time = $('.time', bar), track = $('.bar', bar);
    const T = p.tour; const st = { mode: 'mini', t: 0, playing: false, last: 0, raf: 0, ready: false, visible: false, userPaused: false };
    const post = m => { try { ifr.contentWindow.postMessage(m, '*'); } catch (e) {} };
    /* (2026-09-20) 축소판 데모는 약 3.3MB(2026-10 실측) — 첫 화면에 필요 없으므로 이 구역이 가까워졌을 때 불러온다.
       버튼을 먼저 누르는 경우를 대비해 조작 지점마다 loadFrame() 을 한 번 더 부른다(두 번째부터는 아무 일도 안 한다) */
    /* (2026-09-26) 데모가 뜨기 전(약 3MB)에는 첫 화면과 같은 썸네일을 뒤에 깔아 빈 칸으로 보이지 않게 한다.
       인쇄 직전까지 데모가 안 떴으면 썸네일이 대신 찍힌다 */
    const poster = (R.board.find(b => b.poster) || {}).poster;
    const showPoster = () => { if (poster && !view.style.backgroundImage) view.style.backgroundImage = `url("${poster}")`; };
    let frameLoaded = false;
    const loadFrame = () => { if (frameLoaded || !ifr.dataset.src) return; frameLoaded = true; showPoster(); ifr.src = ifr.dataset.src; };
    addEventListener('beforeprint', showPoster);
    if (p.demoOff) { ifr.removeAttribute('data-src'); showPoster(); frame.classList.add('is-off'); }   // (2026-12-26) 데모를 바꾸는 동안 — loadFrame 이 아무 일도 하지 않고 썸네일만 남는다
    /* (2026-09-26) 첫 화면에 대시보드 썸네일이 올라오면서 이 구역이 위로 당겨져, 700px 여유로는 첫 로드 때 데모 본체(약 3MB)까지 받았다.
       이제 페이지 로드가 끝난 뒤에, 구역이 200px 앞으로 다가왔을 때만 받는다(그 전에는 뒤에 깐 썸네일이 보인다) */
    /* (2026-10-11) 휴대폰(폭 600px 이하) · 데이터 절약 모드에서는 데모 본체(약 3MB)를 저절로 받지 않는다 — 썸네일만 깔아 두고
       「크게 보기」 · 「축소판」 · 「영상으로 보기」를 누를 때 받는다(loadFrame). 창이 600px 보다 넓어지면 그때부터 예전처럼 다가올 때 받는다 */
    /* (2026-11-22) 가로로 든 휴대폰(폭 844 · 높이 390 등)도 휴대폰 — 폭만 보면 3MB 를 저절로 받았다. 손가락 기기이고 높이 500px 이하면 같이 본다(태블릿은 예전처럼) */
    const narrow = window.matchMedia ? matchMedia('(max-width: 600px), (pointer: coarse) and (max-height: 500px)') : null;
    const saveData = !!(navigator.connection && navigator.connection.saveData);
    const watchFrame = () => {
      if (saveData) return showPoster();
      if (narrow && narrow.matches) {
        showPoster();
        const onWide = () => { if (narrow.matches) return; narrow.removeEventListener ? narrow.removeEventListener('change', onWide) : narrow.removeListener(onWide); watchFrame(); };
        narrow.addEventListener ? narrow.addEventListener('change', onWide) : narrow.addListener(onWide);
        return;
      }
      if (!('IntersectionObserver' in window)) return loadFrame();
      const watchIO = () => {
        /* (2026-12-23) 지나치기만 하면 읽지 않는다 — 0.7초 머물고 굴림이 멈췄을 때(마지막 스크롤 뒤 0.25초)만 · 한가할 때(그동안은 썸네일). 굴려 지나가기만 해도 3MB 를 읽느라 스크롤이 끊겼다.
           장 넘김의 0.8초 규칙(11-20)과 같은 뜻, 단추를 누르면 예전처럼 바로(loadFrame) */
        let t = 0, at = 0;
        const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1000 }) : f => setTimeout(f, 0);
        const moved = () => { at = performance.now(); };
        addEventListener('scroll', moved, { passive: true });
        const fire = () => {
          if (!frameLoaded && performance.now() - at < 250) { t = setTimeout(fire, 250); return; }   // 아직 굴리는 중 — 멈추면
          io.disconnect(); removeEventListener('scroll', moved); idle(loadFrame);
        };
        const io = new IntersectionObserver(es => {
          clearTimeout(t);
          if (frameLoaded) { io.disconnect(); removeEventListener('scroll', moved); return; }
          if (!es[es.length - 1].isIntersecting) return;
          showPoster();
          t = setTimeout(fire, 700);
        }, { rootMargin: '200px 0px' });
        io.observe($('#dash'));
      };
      /* (2026-11-20) 장 넘김(tabmode)에서는 판이 미끄러져 들어오는 순간 3MB 데모를 읽으면 0.78초짜리 멈춤이 됐다(같은 출처 iframe = 같은 메인 스레드).
         대시보드 판에 0.8초 넘게 머물 때 · 한가할 때만 읽는다(그동안은 썸네일). 그냥 지나가면 읽지 않는다. 「스크롤로 보기」로 바꾸면 예전 방식(IO) */
      if (document.documentElement.classList.contains('tabmode')) {
        showPoster();
        let t = 0, done = false;
        const panel = () => $('#dash').closest('.tm-panel');
        const here = () => { const pn = panel(); return !!pn && pn.classList.contains('on'); };
        const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1000 }) : f => setTimeout(f, 0);
        const arm = () => { clearTimeout(t); if (frameLoaded || done) return; if (here()) t = setTimeout(() => { if (here()) idle(loadFrame); }, 800); };
        const off = () => {
          if (done) return; done = true; clearTimeout(t);
          document.removeEventListener('tm:nav', arm); document.removeEventListener('tm:ready', arm);
          if (!frameLoaded) watchIO();
        };
        document.addEventListener('tm:nav', arm); document.addEventListener('tm:ready', arm);
        document.addEventListener('tm:stop', off, { once: true });
        setTimeout(() => { if (!panel()) off(); }, 3000);   // 장 넘김이 끝내 안 섰으면(스크립트 오류 등) 예전 방식으로
        arm();
        return;
      }
      watchIO();
    };
    if (document.readyState === 'complete') watchFrame(); else addEventListener('load', watchFrame, { once: true });
    // 축소판 박스가 오른쪽 설명 높이만큼 늘어나면, 늘어난 만큼 대시보드를 더 보여 준다
    const fitScale = () => { const w = view.clientWidth, h = view.clientHeight, sc = w / 1440; ifr.style.transform = `scale(${sc})`; ifr.style.height = Math.max(810, Math.ceil(h / sc)) + 'px'; };
    // (2026-11-26) ResizeObserver 는 처음 관찰할 때 한 번 저절로 부른다(배치가 끝난 뒤 · 그리기 전) — 그리는 도중 바로 재면 페이지 전체를 한 번 더 배치했다(4배 감속 약 0.35초)
    if ('ResizeObserver' in window) new ResizeObserver(() => fitScale()).observe(view); else fitScale();
    /* (2026-11-21) 본인 「대시보드 부분 화면 비율 · 텍스트 배치가 약간 부자연스러워」 — 넓은 화면(861px 이상)은 2×2 배치이고 데모 칸은 늘 16:9.
       데모 칸 폭(--dash-fw) = 「판 폭 − 오른쪽 소개 칸 최소(판 폭 × --dash-intro, 372px 이상 — 더 좁으면 숫자 3칸 설명이 네 줄로 꺾인다)」과 「(판 높이 − 아래 줄(구축 내용 머리 · 칩 · 펼침 칸) − 영상 막대) × 16/9」 중 작은 값.
       높이가 넉넉하면 데모가 커지고(1920×950 약 890px), 창이 낮으면 비율을 지킨 채 줄어 그만큼 소개 칸이 넓어진다(대시보드는 fitScale 이 1440×810 으로 그린다) */
    const wrap = frame.parentElement, wideQ = window.matchMedia ? matchMedia('screen and (min-width: 861px)') : null;
    const fitDash = () => {
      const unset = () => { wrap.style.removeProperty('--dash-fw'); wrap.style.removeProperty('--dash-iw'); };
      if (!wideQ || !wideQ.matches) return unset();
      /* 판 높이 H — 장 넘김은 절 높이가 장에 고정(topics.css)이라 지금 높이. 스크롤 보기 · 세로 흐름은 절이 min-height(한 화면)라
         내용이 길면 절이 늘어나므로, 늘어난 높이가 아니라 「한 화면 − 절 머리 · 여백」으로 잰다(그래야 칸 → 높이 → 칸 고리가 생기지 않는다) */
      const tmWide = document.documentElement.classList.contains('tm-wide'), sec = wrap.closest('section') || wrap.parentElement;
      const msh = tmWide ? 0 : parseFloat(getComputedStyle(sec).minHeight) || 0;
      const H = msh > 0 ? msh - (sec.clientHeight - wrap.clientHeight) : wrap.clientHeight;
      if (H < 260) return unset();   // 판 높이가 아직 안 정해짐(장 넘김 layout 전) — ResizeObserver · resize 가 다시 부른다
      const cs = getComputedStyle(wrap), cg = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || 0;
      const introMin = Math.max(372, wrap.clientWidth * (parseFloat(cs.getPropertyValue('--dash-intro')) || 0.3));
      /* 아래 줄 높이는 지금 칸 폭과 상관없는 값으로 어림한다 — 실제 칩 높이를 재면 칸이 작을 때 칩 글자가 두 줄로 꺾여 아래 줄이 높아지고,
         그 높이로 칸이 다시 작아지는 고리에 갇혔다(1280×800 첫 로드에 360px). 칩 = 줄 수 × 한 줄 높이(min-height), 펼침 칸 = 지금 글 높이 */
      const head = $('.how-head', side), tips = $('.how-tips', side), pin = $('.how-pin', side), chip = $('.tip-chip', side);
      const rows = tips ? Math.ceil(tips.children.length / 3) : 0, chipH = chip ? parseFloat(getComputedStyle(chip).minHeight) || 40 : 0;
      const tipsH = rows ? rows * chipH + (rows - 1) * (parseFloat(getComputedStyle(tips).rowGap) || 8) : 0;
      const low = (head ? head.offsetHeight + rg : 0) + Math.max(tipsH, pin ? pin.scrollHeight + 2 : 0) + rg;
      const byH = (H - low - (bar.hidden ? 0 : bar.offsetHeight) - 2) * 16 / 9, byW = wrap.clientWidth - cg - introMin;
      /* 스크롤 보기 · 세로 흐름에서 한 화면에 맞추려면 데모가 480px 아래(그리고 폭 몫의 70% 아래)로 작아질 만큼 창이 낮으면(125% 노트북 1093×520 — 360px 까지 줄고도 84px 넘침)
         한 화면 맞춤을 놓고 데모를 폭 몫대로 둔다 — 절이 조금 길어진다(1366×650 은 553px 로 한 화면에 맞춤). 장 넘김은 장 높이가 정해져 있어 늘 맞춘다(배율 --tm-z0 덕에 1180×600 도 들어감) */
      const fw = Math.floor(Math.max(360, !tmWide && byH < Math.min(480, byW * 0.7) ? byW : Math.min(byW, byH)));
      /* 데모가 높이에 막혀 작아지면 남는 폭을 소개 칸이 다 먹지 않게 상한(판 폭 42% · 540px) — 두 칸은 가운데로 모인다(style.css justify-content) */
      const iw = Math.floor(Math.max(introMin, Math.min(wrap.clientWidth - cg - fw, 540, wrap.clientWidth * 0.42)));
      /* 4px 미만 차이는 무시 — 펼침 칸 글 높이(pin)가 소개 칸 폭(iw ← fw)에 따라 바뀌어, 줄바꿈 경계에서 두 값을 오가며 ResizeObserver(영상 막대)를 다시 부를 수 있다(11-21 교차 검증) */
      const near = (k, v) => Math.abs((parseFloat(wrap.style.getPropertyValue(k)) || -99) - v) < 4;
      if (near('--dash-fw', fw) && near('--dash-iw', iw)) return;
      wrap.style.setProperty('--dash-fw', fw + 'px'); wrap.style.setProperty('--dash-iw', iw + 'px');
    };
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => fitDash()); ro.observe(wrap); ro.observe(bar); } else fitDash();   // 처음 한 번도 관찰자가(위 fitScale 과 같은 이유 · 2026-11-26)
    if (wideQ) wideQ.addEventListener ? wideQ.addEventListener('change', fitDash) : wideQ.addListener(fitDash);
    { let rq = 0; addEventListener('resize', () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => requestAnimationFrame(fitDash)); }, { passive: true }); }   // 창 크기를 바꿀 때 장 넘김 ↔ 세로 흐름이 바뀌는 사이 값이 남지 않게(1536 → 1000 에서 예전 폭이 남았다)
    addEventListener('psj-masth', fitDash);   // (2026-11-22) 상단 바 높이가 바뀌면 절 최소 높이도 바뀐다 — 절이 이미 내용으로 늘어 있으면 판 크기가 그대로라 위 관찰자가 안 불려 다시 잰다
    /* (2026-09-30) 넓은 화면에서 구역을 한 화면 높이로 고정하면서 「구축 내용」 목록이 칸 안에서 스크롤된다 — 끝까지 내리면(또는 다 보이면) 아래 흐림을 없앤다 */
    const how = $('.how', side);
    const howEnd = () => how.classList.toggle('at-end', how.scrollTop + how.clientHeight >= how.scrollHeight - 4);
    how.addEventListener('scroll', howEnd, { passive: true }); howEnd();
    if ('ResizeObserver' in window) new ResizeObserver(howEnd).observe(how);
    /* (2026-10-17) 축소판 주소에 explore 가 붙어(크게 보기와 같은 주소 — 한 번만 받기) 데모가 스스로 첫 장면(t=0) 위치로 가지 않는다.
       예전 축소판과 같은 화면이 되게 t=0 으로 한 번 맞춘 뒤 explore 로 돌린다 */
    window.addEventListener('message', e => { if (e.source === ifr.contentWindow && e.data && e.data.type === 'dash-ready') { st.ready = true; if (st.mode === 'mini') { post({ type: 'tour', t: 0 }); post({ type: 'explore' }); } else post({ type: 'tour', t: st.t }); } });
    const mmss = v => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
    function ui() {
      fil.style.width = (clamp(st.t / T.duration, 0, 1) * 100) + '%';
      time.textContent = `${mmss(Math.min(st.t, T.duration))} / ${mmss(T.duration)}`;
      let c = ''; for (const [ct, txt2] of T.chapters) if (st.t >= ct) c = txt2; if (cap.textContent !== c) cap.textContent = c;
      pbtn.innerHTML = st.playing ? ICON.pause : ICON.play; pbtn.setAttribute('aria-label', st.playing ? '일시정지' : '재생');
    }
    function loop(now) {
      if (!st.playing) return;
      st.t += Math.min(.1, (now - st.last) / 1000); st.last = now;
      if (st.t > T.duration + 1) st.t = 0;
      post({ type: 'tour', t: st.t }); ui();
      st.raf = requestAnimationFrame(loop);
    }
    const play = () => { if (st.playing) return; st.playing = true; st.userPaused = false; st.last = performance.now(); st.raf = requestAnimationFrame(loop); ui(); };
    const pause = user => { if (user) st.userPaused = true; st.playing = false; cancelAnimationFrame(st.raf); ui(); };
    function setMode(mode) {
      loadFrame();
      st.mode = mode;
      $$('.modesw button', side).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      frame.classList.toggle('is-video', mode === 'video');
      bar.hidden = mode !== 'video';
      if (mode === 'video') { post({ type: 'tour', t: st.t }); play(); }
      else { pause(); post({ type: 'explore' }); }
    }
    side.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); if (e.target.closest('[data-big]')) openDemo(p.demo); });
    shield.addEventListener('click', () => { loadFrame(); if (st.mode === 'video') { st.playing ? pause(true) : play(); } else openDemo(p.demo); });
    pbtn.addEventListener('click', () => st.playing ? pause(true) : play());
    track.addEventListener('pointerdown', e => { const r = track.getBoundingClientRect(); st.t = clamp((e.clientX - r.left) / r.width, 0, 1) * T.duration; post({ type: 'tour', t: st.t }); ui(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(en => {
      if (st.mode !== 'video') return;
      if (en.intersectionRatio >= .5 && !st.userPaused && !reduceMotion) play(); else if (en.intersectionRatio < .2) pause();
    }), { threshold: [0, .2, .5] }).observe(frame);
    ui();
  }

  /* ------------------------------------------------------------ performance board */
  const P = S.periods, PKEYS = ['B', 'H2', 'H1', 'R3', 'MTD'];
  const VIEWS = [
    { id: 'amount', label: '광고비와 매출', title: '월 광고비와 월 전환매출 (지수)', unit: '입사 전 6개월 월평균 = 100', type: 'duo',
      series: [
        { id: 'rev', name: '월 전환매출', color: 'var(--accent)', values: S.index.revenue, emph: true },
        { id: 'spend', name: '월 광고비', color: 'var(--ink-3)', values: S.index.spend },
      ], dec: 0, suffix: '',
      caption: '입사 전 월평균을 <b>100</b>으로 두면 26년 7–8월은 <b>광고비 188 · 전환매출 218</b> — 광고비를 1.9배로 늘리는 동안 전환매출은 <b>2.2배</b>가 됐습니다. 25년 9월부터는 매달 <b>광고비 1원당 전환매출이 입사 전(9.6원)보다 높습니다</b>.',
      cmp: { cols: [['월 광고비', p => p.index.spend], ['월 전환매출', p => p.index.revenue]], dec: 0, suffix: '', note: '지수 · 입사 전 6개월 월평균 = 100 · 표는 하루 평균 기준(차트는 월 합계)', deltaCol: 1 } },
    { id: 'roas', label: '통합 ROAS', title: '통합 ROAS', unit: '9개 매체 · 광고비 가중 · 순수 ROAS %',
      type: 'line', min: 700, max: 1700, ref: { v: P.B.roas.total, label: `입사 전 6개월 ${nf(P.B.roas.total, 0)}%` }, dec: 0, suffix: '%',
      series: [{ id: 'total', name: '통합 ROAS', color: 'var(--accent)', values: S.roas.total, emph: true }],
      caption: '진단 구간(25.7–8)의 저점을 지난 뒤 <b>25년 9월부터 15개월 연속 입사 전 6개월 평균(962%) 위</b>. 26년 1월 1,556%로 최고치를 찍었고, 월 광고비를 입사 전의 최대 1.9배로 늘린 확장 구간에서도 1,090% 이상을 지켰습니다.',
      cmp: { cols: [['ROAS', p => p.roas.total]], dec: 0, suffix: '%', note: '순수 ROAS · 광고비 가중', deltaCol: 0, deltaUnit: '%p' } },
    { id: 'channel', label: '채널별 ROAS', title: '주력 채널 ROAS', unit: '순수 ROAS %',
      type: 'line', min: 0, max: 2300, dec: 0, suffix: '%',
      series: [
        { id: 'tot', name: '통합 (9개 매체)', color: 'var(--c-tot)', values: S.roas.total, emph: true },
        { id: 'cp1', name: '쿠팡 1P 로켓', color: 'var(--c-1p)', values: S.roas.cp1 },
        { id: 'cp3', name: '쿠팡 윙(3P)', color: 'var(--c-3p)', values: S.roas.cp3 },
        { id: 'nv', name: '네이버 합계', color: 'var(--c-nv)', values: S.roas.naver },
      ],
      ref: { v: 1635, label: '1P 입사 전 최고 1,635%' },
      caption: '쿠팡 1P 는 <b>25년 12월부터 12개월 연속 입사 전 최고치(1,635%) 위</b>. 윙은 25년 9월 이후 입사 전 저점(474%)을 다시 밟지 않았고, 네이버는 브랜드 키워드 비중을 크게 낮추면서도 26년 11월 599%로 입사 전 평균(592%) 보다 높았습니다.',
      cmp: { cols: [['통합', p => p.roas.total], ['1P', p => p.roas.cp1], ['윙', p => p.roas.cp3], ['네이버', p => p.roas.naver]], dec: 0, suffix: '', note: '순수 ROAS %' } },
    { id: 'brand', label: '브랜드 의존도', title: '브랜드 키워드 의존도', unit: '광고비 중 브랜드 키워드 비중 %',
      type: 'line', min: 0, max: 100, dec: 1, suffix: '%',
      series: [
        { id: 'tot', name: '4개 채널 합계', color: 'var(--c-tot)', values: S.brand.total, emph: true },
        { id: 'cp1', name: '쿠팡 1P', color: 'var(--c-1p)', values: S.brand.cp1 },
        { id: 'cp3', name: '쿠팡 윙', color: 'var(--c-3p)', values: S.brand.cp3 },
        { id: 'nsa', name: '네이버 쇼핑검색', color: 'var(--c-nv)', values: S.brand.nsa },
        { id: 'npl', name: '네이버 파워링크', color: 'var(--c-sm)', values: S.brand.npl },
      ],
      caption: '합계는 <b>41.8%(25.1) → 15.9%(26.11)</b>. 파워링크는 브랜드 비중이 99%에 달하던 채널이었고, 26년 7월에는 쿠팡 1P 브랜드 비중을 21.7%에서 8.8%로 한 번에 낮췄습니다. 같은 달 1P ROAS 는 오히려 1,795% → 1,923%로 올랐습니다.',
      cmp: { cols: [['합계', p => p.brand.total], ['1P', p => p.brand.cp1], ['파워링크', p => p.brand.npl]], dec: 1, suffix: '', note: '광고비 중 브랜드 키워드 비중 %', deltaCol: 0, deltaUnit: '%p', lowerIsBetter: true } },
    { id: 'mix', label: '매체 믹스', title: '매체별 광고비 비중', unit: '월별 100% 누적',
      type: 'stack', dec: 1, suffix: '%',
      series: [
        { id: 'cp1', name: '쿠팡 1P', color: 'var(--c-1p)', values: S.mix.cp1 },
        { id: 'cp3', name: '쿠팡 윙', color: 'var(--c-3p)', values: S.mix.cp3 },
        { id: 'nv', name: '네이버', color: 'var(--c-nv)', values: S.mix.naver },
        { id: 'sm', name: '소액 4채널', color: 'var(--c-sm)', values: S.mix.small4 },
      ],
      caption: '입사 후 1P 에 몰려 있던 집행(25.10 56.8%)을 네이버와 윙으로 분산했습니다. 26년 11월 기준 <b>1P 34.0% · 윙 24.5% · 네이버 37.3%</b> — 한 채널의 정책 변화에 흔들리지 않는 구성입니다.',
      cmp: { cols: [['1P', p => p.mix.cp1], ['윙', p => p.mix.cp3], ['네이버', p => p.mix.naver]], dec: 1, suffix: '', note: '광고비 비중 %' } },
    /* (2026-11-23 본인 「문맥, 기능상 시각화 추가로 찾아서 개선해줘」) 「효율 경로」 — 다른 다섯 보기는 모두 시간축이라 절 머리 「광고비는 효율을 확인한 뒤에 늘렸습니다」의
       핵심(비슷한 광고비 수준에서 ROAS 가 어디에 있었나)이 안 보였다. 가로 = 월 광고비 지수 · 세로 = 통합 ROAS, 점 하나 = 한 달(series.js 값 그대로 — 새 숫자 없음).
       캡션 숫자는 phases · roas 캡션에 이미 있는 것만(888~923% · 1.9배 · 1,090% 이상). 그리기 drawPath, 인쇄는 「광고비와 매출」로(renderPerf) */
    { id: 'path', label: '효율 경로', title: '월 광고비와 통합 ROAS — 달별 경로', unit: '가로 = 월 광고비 지수(입사 전 6개월 월평균 = 100) · 세로 = 순수 ROAS %', type: 'path', dec: 0, suffix: '',
      series: [
        { id: 'spend', name: '월 광고비 (지수)', color: 'var(--ink-3)', values: S.index.spend },
        { id: 'roas', name: '통합 ROAS (%)', color: 'var(--accent)', values: S.roas.total, emph: true },
      ],
      caption: '점 하나가 한 달입니다. 위로 갈수록 ROAS 가 높고, 오른쪽으로 갈수록 광고비를 많이 쓴 달입니다. 진단 구간(25.7–8)은 ROAS <b>888~923%</b>였고, 월 광고비를 입사 전의 최대 1.9배로 늘린 확장 구간에서도 <b>1,090% 이상</b>을 지켰습니다. 비슷한 광고비 수준의 달끼리 위아래로 비교해 보세요.',
      cmp: { cols: [['월 광고비(지수)', p => p.index.spend], ['통합 ROAS', p => p.roas.total]], dec: 0, suffix: '', note: '광고비 = 지수(입사 전 6개월 월평균 = 100) · ROAS = 순수 ROAS % · 광고비 가중 · 표의 광고비는 하루 평균 기준(차트는 월 합계)', deltaCol: 1, deltaUnit: '%p' } },
  ];
  let curView = 'amount', showLabels = false;

  function renderPerf() {
    $('#perf-basis').textContent = `${R.config.basis} · 기준일 ${R.config.asOf}`;
    const seg = $('#viewSeg');
    seg.innerHTML = VIEWS.map(v => `<button type="button" data-view="${v.id}" aria-pressed="${v.id === curView}">${v.label}</button>`).join('');
    seg.addEventListener('click', e => { const b = e.target.closest('button[data-view]'); if (!b) return; setView(b.dataset.view); });
    $('#labelBtn').addEventListener('click', () => { showLabels = !showLabels; const b = $('#labelBtn'); b.setAttribute('aria-pressed', String(showLabels)); b.textContent = showLabels ? '세부 수치 끄기' : '세부 수치 보기'; drawPerf(false); });
    $('#tableBtn').addEventListener('click', () => {
      const t = $('#perfTable'); const open = t.hidden; t.hidden = !open;
      $('#tableBtn').setAttribute('aria-expanded', String(open)); $('#tableBtn').textContent = open ? '표 닫기' : '표로 보기';
    });
    $('#phaseList').innerHTML = R.phases.map(p => `<li><span class="pn">${p.n}</span><div><b>${p.t}</b><span class="pp">${mLabel(p.from)}–${mLabel(p.to)} · ${p.s}</span><p>${p.d}</p></div></li>`).join('');
    setView(curView, true);
    observeWidth($('#perfChart'), () => drawPerf(false));
    /* (2026-12-13) 「장으로 보기」 ↔ 「스크롤로 보기」 — 차트 높이 규칙(장 넘김 넓은 화면은 창 높이 × 0.36)이 바뀌는데 칸 폭이 그대로면 위 관찰자가 안 불려
       스크롤판에서 그린 400px 차트가 장 넘김에 그대로 남았다(11-23 스크롤판 기본 뒤 — 1463×800 성과 추이가 두 장, 둘째 장엔 네 단계 카드만). 높이가 달라질 때만 다시 그린다.
       그 자리에서(동기) 그린다 — tm:ready 직후 topics.js 가 0ms 다시 나누기(document.fonts.ready → relayout(0))를 걸어 두므로, setTimeout 으로 미루면
       그 나누기가 옛 400px 차트로 재고 끝나 두 장이 그대로 남았다(장 수가 안 바뀌어 0.8초 확인도 안 돎). tm:stop 은 tabmode 를 뗀 뒤에 온다 */
    const perfRedo = () => { const sv = $('#perfChart svg'), box = $('#perfChart'); if (!sv || !box) return; const vb = sv.viewBox && sv.viewBox.baseVal;
      if (vb && Math.round(vb.height) !== perfH(Math.max(320, box.clientWidth || 800) < 560)) drawPerf(false); };
    ['tm:ready', 'tm:mode', 'tm:stop'].forEach(ev => document.addEventListener(ev, perfRedo));
    /* (2026-11-23) 「효율 경로」를 보던 중 인쇄하면 「광고비와 매출」로 그려 찍고(PDF 쪽 수 · 글자 그대로) 끝나면 보던 보기로 되돌린다 */
    let printBack = null;
    addEventListener('beforeprint', () => { PRINTING = true; if (curView === 'path') { printBack = curView; setView('amount', true); } else drawPerf(false); });
    addEventListener('afterprint', () => { PRINTING = false; if (printBack) { const b = printBack; printBack = null; setView(b, true); } else drawPerf(false); });
  }

  function setView(id, first) {
    curView = id;
    $$('#viewSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === id)));
    const v = VIEWS.find(x => x.id === id);
    $('#chartTitle').textContent = v.title; $('#chartUnit').textContent = v.unit;
    $('#perfCaption').innerHTML = v.caption;
    $('#perfLegend').innerHTML = v.type === 'path'
      ? `<span data-sid="pre"><i class="dot" style="background:var(--before)"></i>입사 전</span>` + R.phases.map(p => `<span data-sid="p${p.n}"><i class="dot" style="background:${pathShade(p.n)}"></i>${'①②③④⑤⑥'[p.n - 1] || p.n} ${p.t}</span>`).join('')
      : v.series.map(sr => `<span data-sid="${sr.id}"${sr.emph && v.series.length > 1 ? ' class="lg-emph"' : ''}><i class="${v.type === 'stack' || sr.id === 'spend' ? 'sq' : ''}" style="background:${sr.color}"></i>${sr.name}</span>`).join('')
      + (v.type !== 'stack' ? '<span><i style="background:var(--band-b);height:10px;width:14px;border:1px solid var(--rule-2)"></i>입사 전</span>' : '');
    renderCmp(v); renderTable(v);
    drawPerf(!first);
    const lg = $('#perfLegend');
    lg.onmouseover = e => { const sp = e.target.closest('[data-sid]'); if (sp) focusSeries(sp.dataset.sid); };
    lg.onmouseleave = () => focusSeries(null);
  }
  // 계열 하나만 또렷하게, 나머지(선 · 세부 수치 · 끝 라벨 · 범례)는 연하게 — 범례와 차트 오른쪽 끝 라벨이 함께 쓴다
  function focusSeries(sid) {
    $$('#perfChart [data-sid]').forEach(g => g.style.filter = sid == null || g.dataset.sid === sid ? '' : 'opacity(.18)');
    $$('#perfLegend [data-sid]').forEach(x => x.style.opacity = sid == null ? '' : x.dataset.sid === sid ? '1' : '.45');
  }

  function phaseBands(svg, m, step, plotB, narrow) {
    const bandG = s('g', {}, svg);
    s('rect', { x: m.l, y: m.t - 44, width: step * tenureIdx, height: plotB - m.t + 44, style: 'fill:var(--band-b)' }, bandG);
    txt(bandG, m.l + step * tenureIdx / 2, m.t - 14, '입사 전', 'phase-t', 'middle', 'fill:var(--ink-3)');
    R.phases.forEach((p, k) => {
      const a = S.months.indexOf(p.from), b = S.months.indexOf(p.to);
      const x0 = m.l + a * step, x1 = m.l + (b + 1) * step, cx = (x0 + x1) / 2;
      if (k % 2 === 0) s('rect', { x: x0, y: m.t - 44, width: x1 - x0, height: plotB - m.t + 44, style: 'fill:var(--band)' }, bandG);
      s('circle', { cx, cy: m.t - 32, r: 8.5, style: 'fill:var(--accent-soft);stroke:var(--accent);stroke-width:1' }, bandG);
      txt(bandG, cx, m.t - 28.5, String(p.n), 'phase-t', 'middle', 'fill:var(--accent-ink);font-size:10.5px');
      if (!narrow) txt(bandG, cx, m.t - 11, p.t, 'phase-t', 'middle');
    });
    const tx = m.l + step * tenureIdx;
    s('line', { x1: tx, x2: tx, y1: m.t - 44, y2: plotB, style: 'stroke:var(--accent);stroke-width:1.5' }, svg);
  }

  /* (2026-12-13) 장 넘김 넓은 화면에서는 차트 높이를 CSS 로 못 박는다 — 폭 비례(height: auto)면 장 나누기(topics.js layout)가 절을 줄여(zoom) 잴 때
     폭이 넓어진 만큼 차트가 그 자리에서 커져(다시 그리기는 ResizeObserver 로 나중) 「조금 넘치면 줄여 한 장에」가 늘 실패했다 —
     성과 추이가 1463×800 에서 두 장으로 갈려 둘째 장엔 네 단계 카드 한 줄(장 높이의 17%)만 남았다. 다시 그릴 때마다 새 폭 · 같은 H 라 모양은 그대로 */
  const fixH = (svg, H) => { if (!PRINTING && TM_WIDE()) svg.style.height = H + 'px'; };
  const perfH = narrow => PRINTING ? 300 : narrow ? 320 : TM_WIDE() ? Math.round(Math.max(250, Math.min(400, innerHeight * 0.36))) : 400;
  function drawPerf(animate) {
    const v = VIEWS.find(x => x.id === curView);
    const box = $('#perfChart');
    const W = PRINTING ? PRINT_W.perf : Math.max(320, box.clientWidth || 800);
    const narrow = W < 560;
    const small = narrow && window.matchMedia('(max-width: 600px)').matches;   // 휴대폰 — 라벨이 막대 · 선에 덮이지 않게 옮긴다(2026-10-26)
    // 인쇄는 1:1 폭이라 400 이면 차트가 종이에서 너무 길다. (2026-11-16) 주제별 보기 넓은 화면(topics.html · topics.js wideMQ 와 같은 조건 — 한 장 = 화면 높이)은
    // 창 높이에 맞춰 낮춘다. 클래스(tm-wide)가 아니라 조건으로 본다 — 인쇄 뒤 app.js 가 먼저 다시 그릴 때는 클래스가 아직 빠져 있어 400 으로 그려져 「성과」가 두 장으로 갈렸다
    const H = perfH(narrow);
    if (v.type === 'path') return drawPath(v, box, W, H, narrow, animate);
    /* 오른쪽 여백 = 끝 라벨 자리. duo 는 끝 라벨이 짧아(값 · 「9월 월 환산」) 168 이면 오른쪽이 비어 보인다 (2026-09-19) */
    const m = { l: 48, r: narrow ? 56 : (v.type === 'stack' ? 110 : v.type === 'duo' ? 96 : v.series.length > 1 ? 168 : 76), t: 62, b: 30 };
    const step = (W - m.l - m.r) / N;
    const X = i => m.l + (i + 0.5) * step;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${v.title} 월별 차트` });
    fixH(svg, H);
    const plotB = H - m.b;
    phaseBands(svg, m, step, plotB, narrow);
    const grid = s('g', {}, svg), marks = s('g', {}, svg);
    const dots = [];
    let refLab = null;
    const xLabels = () => S.months.forEach((mo, i) => {
      const show = narrow ? (i === 0 || i === tenureIdx || i === lastIdx || mo.endsWith('-01')) : (mo.endsWith('-01') || i === tenureIdx || i === lastIdx || (+mo.slice(5)) % 3 === 1);
      if (!show) return;
      txt(grid, X(i), H - 9, mLabel(mo) + (i === lastIdx && S.partialLast ? '*' : ''), i === tenureIdx ? 'tick strong' : 'tick', 'middle', i === tenureIdx ? 'fill:var(--accent-ink)' : null);
    });

    if (v.type === 'duo') {
      // 위: 월 전환매출(선) / 아래: 월 광고비(막대) — 서로 다른 축을 겹치지 않고 위아래로 나눈다
      const gap = 26, topB = m.t + (plotB - m.t) * 0.62, botT = topB + gap;
      const rev = v.series[0].values, sp = v.series[1].values;
      const rT = niceTicks(0, Math.max(...rev), 4), sT = niceTicks(0, Math.max(...sp), 2);
      const Yr = x => m.t + (1 - x / rT[rT.length - 1]) * (topB - m.t), Ys = x => botT + (1 - x / sT[sT.length - 1]) * (plotB - botT);
      v._Yr = Yr; v._Ys = Ys;
      rT.forEach(t => { s('line', { x1: m.l, x2: W - m.r, y1: Yr(t), y2: Yr(t), style: 'stroke:var(--grid)' }, grid); txt(grid, m.l - 8, Yr(t) + 4, nf(t), 'tick', 'end'); });
      sT.forEach(t => { s('line', { x1: m.l, x2: W - m.r, y1: Ys(t), y2: Ys(t), style: 'stroke:var(--grid)' }, grid); txt(grid, m.l - 8, Ys(t) + 4, nf(t, t % 1 ? 1 : 0), 'tick', 'end'); });
      txt(grid, m.l + 6, m.t + 12, '월 전환매출 (지수)', 'tick strong', 'start');
      // 휴대폰에서는 입사 뒤 막대가 라벨 자리까지 올라오므로 위아래 칸 사이 빈 틈에 둔다
      txt(grid, m.l + 6, small ? botT - 14 : botT + 12, '월 광고비 (지수)', 'tick strong', 'start');
      s('line', { x1: m.l, x2: W - m.r, y1: plotB, y2: plotB, style: 'stroke:var(--axis)' }, grid);
      xLabels();
      // 광고비 막대
      const bw = Math.max(3, step - 5);
      const gs = s('g', { 'data-sid': 'spend' }, marks), gr = s('g', { 'data-sid': 'rev' }, marks);
      sp.forEach((val, i) => {
        const proj = i === lastIdx && S.partialLast;
        s('rect', { x: X(i) - bw / 2, y: Ys(val), width: bw, height: plotB - Ys(val), rx: 2, class: 'grow', 'data-i': i, style: proj ? 'fill:none;stroke:var(--ink-3);stroke-dasharray:3 2' : `fill:${i < tenureIdx ? 'var(--before)' : 'var(--ink-3)'};opacity:${i < tenureIdx ? .6 : .85}` }, gs);
      });
      // 전환매출 선
      const pts = rev.map((val, i) => [X(i), Yr(val)]);
      s('path', { d: pathD(pts.slice(tenureIdx)) + ` L ${X(lastIdx)} ${topB} L ${X(tenureIdx)} ${topB} Z`, class: 'fade', style: 'fill:var(--accent);opacity:.08' }, gr);
      s('path', { d: pathD(pts.slice(0, tenureIdx + 1)), style: 'fill:none;stroke:var(--before);stroke-width:2;stroke-linejoin:round' }, marks);
      progLine(gr, pts, tenureIdx, 'var(--accent)', 2.2, 5);
      txt(marks, X(lastIdx) + 10, Yr(rev[lastIdx]) + 4, `${nf(rev[lastIdx], 0)}`, 'dlab', 'start');
      if (!narrow) txt(marks, X(lastIdx) + 10, Yr(rev[lastIdx]) + 20, S.partialLast ? `${+S.months[lastIdx].slice(5)}월 월 환산` : mLabel(S.months[lastIdx]), 'plabel', 'start', 'font-weight:500;fill:var(--ink-3)');
      txt(marks, X(lastIdx) + 10, Ys(sp[lastIdx]) + 4, `${nf(sp[lastIdx], 0)}`, 'dlab', 'start');
      v.series.forEach(sr => { sr._dots = sr.values.map((val, i) => s('circle', { cx: X(i), cy: sr.id === 'rev' ? Yr(val) : Ys(val), r: 0, style: `fill:${sr.color};stroke:var(--surface);stroke-width:2;pointer-events:none` }, marks)); dots.push(sr); });
    } else if (v.type === 'stack') {
      const Y = p => m.t + (1 - p / 100) * (plotB - m.t);
      v._Y = Y;
      [0, 25, 50, 75, 100].forEach(p => { s('line', { x1: m.l, x2: W - m.r, y1: Y(p), y2: Y(p), style: 'stroke:var(--grid)' }, grid); txt(grid, m.l - 8, Y(p) + 4, p + '%', 'tick', 'end'); });
      s('line', { x1: m.l, x2: W - m.r, y1: plotB, y2: plotB, style: 'stroke:var(--axis)' }, grid);
      xLabels();
      const bw = Math.max(3, step - 4);
      S.months.forEach((mo, i) => {
        let acc = 0;
        v.series.forEach(sr => {
          const val = sr.values[i] || 0; if (!val) return;
          const y0 = Y(acc), y1 = Y(acc + val); acc += val;
          s('rect', { x: X(i) - bw / 2, y: y1 + 1, width: bw, height: Math.max(0, y0 - y1 - 2), rx: 2, style: `fill:${sr.color};opacity:${i < tenureIdx ? .45 : 1}`, class: 'grow', 'data-i': i, 'data-sid': sr.id }, marks);
        });
      });
      let acc = 0;
      v.series.forEach(sr => { const val = sr.values[lastIdx] || 0; const mid = Y(acc + val / 2); acc += val; if (val >= 6 && !narrow) txt(marks, W - m.r + 8, mid + 4, `${sr.name} ${nf(val, 0)}%`, 'plabel', 'start'); });
    } else {
      const all = v.series.flatMap(sr => sr.values).filter(x => x != null);
      const ticks = niceTicks(Math.min(v.min, ...all), Math.max(v.max, ...all), narrow ? 4 : 5);
      const t0 = ticks[0], t1 = ticks[ticks.length - 1];
      const Y = val => m.t + (1 - (val - t0) / (t1 - t0)) * (plotB - m.t);
      v._Y = Y;
      ticks.forEach(t => { s('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), style: 'stroke:var(--grid)' }, grid); txt(grid, m.l - 8, Y(t) + 4, nf(t), 'tick', 'end'); });
      if (v.ref) {
        const ry = Y(v.ref.v);
        s('line', { x1: m.l, x2: W - m.r, y1: ry, y2: ry, style: 'stroke:var(--ink-3);stroke-width:1;stroke-dasharray:4 4' }, grid);
        // 세부 수치를 켜면 왼쪽은 값 라벨로 붐비므로 기준선 이름을 오른쪽 끝으로
        if (showLabels) txt(grid, W - m.r - 4, ry + 14, v.ref.label, 'tick strong', 'end');
        else refLab = txt(grid, m.l + 6, ry - 6, v.ref.label, 'tick strong', 'start');
      }
      s('line', { x1: m.l, x2: W - m.r, y1: plotB, y2: plotB, style: 'stroke:var(--axis)' }, grid);
      xLabels();
      const order = [...v.series].sort((p, q) => (p.emph ? 1 : 0) - (q.emph ? 1 : 0));
      const ends = [];
      order.forEach(sr => {
        const sg = s('g', { 'data-sid': sr.id }, marks);
        const pts = sr.values.map((val, i) => val == null ? null : [X(i), Y(val)]);
        if (sr.emph) {
          s('path', { d: pathD(pts.slice(0, tenureIdx + 1)), style: `fill:none;stroke:${sr.color};stroke-width:2;opacity:.45;stroke-linejoin:round` }, sg);
          progLine(sg, pts, tenureIdx, sr.color, 2.2, 5.2);
        } else {
          s('path', { d: pathD(pts), class: 'draw', style: `fill:none;stroke:${sr.color};stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round;opacity:.85` }, sg);
        }
        const li = sr.values.length - 1 - [...sr.values].reverse().findIndex(x => x != null);
        if (!sr.emph) s('circle', { cx: X(li), cy: Y(sr.values[li]), r: 3.5, style: `fill:${sr.color};stroke:var(--surface);stroke-width:2`, class: 'fade' }, sg);
        ends.push({ sid: sr.id, y: Y(sr.values[li]), x: X(li), label: `${nf(sr.values[li], v.dec)}${v.suffix}`, name: sr.name, emph: sr.emph });
        sr._dots = sr.values.map((val, i) => val == null ? null : s('circle', { cx: X(i), cy: Y(val), r: 0, style: `fill:${sr.color};stroke:var(--surface);stroke-width:2;pointer-events:none` }, marks));
        dots.push(sr);
      });
      ends.sort((a, b) => a.y - b.y);
      for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 15) ends[k].y = ends[k - 1].y + 15;
      // 오른쪽 끝 라벨 — 계열별로 묶어(data-sid) 범례 포커스 때 함께 흐려지고,
      // 여러 계열이면 라벨에 마우스를 올려도 그 계열만 남는다 (라벨 줄 전체를 투명 칸으로 받아 잡기 쉽게)
      const multi = v.series.length > 1;
      ends.forEach(e => {
        const eg = s('g', { 'data-sid': e.sid, class: multi ? 'endlab' : null }, marks);
        if (multi) {
          s('rect', { x: e.x + 6, y: e.y - 8, width: Math.max(0, W - e.x - 6), height: 15, style: 'fill:transparent' }, eg);
          eg.addEventListener('pointerenter', () => focusSeries(e.sid));
          eg.addEventListener('pointerleave', () => focusSeries(null));
        }
        txt(eg, e.x + 10, e.y + 4, e.label, 'dlab', 'start');
        if (!narrow && multi) txt(eg, e.x + 10 + e.label.length * 7.4 + 4, e.y + 4, e.name, 'plabel', 'start', e.emph ? 'font-weight:800;fill:var(--ink)' : 'font-weight:500;fill:var(--ink-3)'); // 강조 계열(합계 등)은 검은 굵은 글씨
      });
    }

    // 크로스헤어 + 툴팁 + 키보드
    if (showLabels) drawValueLabels(v, svg, { X, m, W, narrow, plotB });
    const refs = [['전분기', 3], ['전년 동월', 12]].map(([lb, off]) => [s('line', { x1: 0, x2: 0, y1: m.t - 6, y2: plotB, style: 'stroke:var(--ink-3);stroke-width:1;stroke-dasharray:2 3;opacity:0;pointer-events:none;transition:opacity .15s' }, svg), txt(svg, 0, m.t - 1, lb, 'tick', 'middle', 'opacity:0;pointer-events:none;font-size:10.5px'), off]);
    const cross = s('line', { x1: 0, x2: 0, y1: m.t - 44, y2: plotB, style: 'stroke:var(--ink-3);stroke-width:1;opacity:0;pointer-events:none' }, svg);
    const hit = s('rect', { x: m.l, y: m.t - 44, width: W - m.l - m.r, height: plotB - m.t + 44, style: 'fill:transparent;cursor:crosshair' }, svg);
    const tipAt = (i, cx, cy) => {
      cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.style.opacity = '.5';
      dots.forEach(sr => sr._dots.forEach((c, k) => c && c.setAttribute('r', k === i ? (sr.emph ? 5 : 4) : 0)));
      if (v.type === 'stack' || v.type === 'duo') $$('rect[data-i]', marks).forEach(r => r.style.filter = +r.dataset.i === i ? '' : 'opacity(.35)');
      refs.forEach(([ln, lb, off]) => { const j = i - off; if (j >= 0) { ln.setAttribute('x1', X(j)); ln.setAttribute('x2', X(j)); ln.style.opacity = '1'; lb.setAttribute('x', X(j)); lb.style.opacity = '1'; } else { ln.style.opacity = '0'; lb.style.opacity = '0'; } });
      const phase = i < tenureIdx ? '입사 전' : (R.phases.find(p => S.months[i] >= p.from && S.months[i] <= p.to) || {}).t;
      const unitOf = sr => v.type === 'duo' ? '' : v.suffix;
      let rows = v.series.map(sr => `<div class="r"><span><i style="background:${sr.color}"></i>${sr.name}</span><b>${nf(sr.values[i], v.type === 'duo' ? 0 : v.dec)}${unitOf(sr)}</b></div>`).join('');
      if (v.type === 'duo') rows += `<div class="r"><span>광고비 1원당 매출</span><b>${nf(S.roas.total[i] / 100, 1)}원</b></div>`;
      const main = v.series.find(x => x.emph) || v.series[0], du = v.type === 'duo' ? '' : v.suffix, dd = v.type === 'duo' ? 0 : v.dec;
      const cmpRow = [['전분기', 3], ['전년 동월', 12]].filter(([, o]) => i - o >= 0 && main.values[i - o] != null).map(([lb, o]) => `${lb}(${mLabel(S.months[i - o])}) ${nf(main.values[i - o], dd)}${du}`).join(' · ');
      if (cmpRow) rows += `<div class="f" style="margin-top:4px">${main.name} — ${cmpRow}</div>`;
      const partial = i === lastIdx && S.partialLast ? (v.type === 'duo' ? ' (1~9일 → 30일 환산)' : ' (1~9일)') : '';
      showTip(`<div class="t">${S.months[i].replace('-', '년 ')}월${partial}</div>${rows}<div class="f">${phase}${i >= tenureIdx ? ' · 입사 후 ' + (i - tenureIdx + 1) + '개월째' : ''}</div>`, cx, cy);
    };
    const clear = () => { cross.style.opacity = '0'; dots.forEach(sr => sr._dots.forEach(c => c && c.setAttribute('r', 0))); $$('rect[data-i]', marks).forEach(r => r.style.filter = ''); refs.forEach(([ln, lb]) => { ln.style.opacity = '0'; lb.style.opacity = '0'; }); hideTip(); };
    const at = ev => { const r = svg.getBoundingClientRect(); const i = clamp(Math.floor(((ev.clientX - r.left) / r.width * W - m.l) / step), 0, N - 1); tipAt(i, ev.clientX, ev.clientY); };
    hit.addEventListener('pointermove', at);
    hit.addEventListener('pointerleave', clear);
    tapHit(hit, box, at, clear);   // (2026-12-23) 휴대폰 — 톡 누르면 그 달 값
    box.tabIndex = 0; box.setAttribute('aria-label', `${v.title} 차트 — 좌우 방향키로 월을 이동합니다`);
    let ki = lastIdx;
    box.onkeydown = e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault();
      ki = clamp(ki + (e.key === 'ArrowRight' ? 1 : -1), 0, N - 1);
      const r = svg.getBoundingClientRect(); tipAt(ki, r.left + (X(ki) / W) * r.width, r.top + r.height * 0.3);
    };
    box.onblur = clear;
    // 휴대폰에서는 기준선 이름(「입사 전 …」)을 선 위로 올리고 바탕색 테두리를 두른다 — 툴팁 칸은 가리지 않는다(style.css .lbl-top)
    if (small && refLab) { refLab.classList.add('lbl-top'); svg.appendChild(refLab); }
    box.replaceChildren(svg);
    if (animate !== false && !reduceMotion) {
      $$('path.draw', svg).forEach(p => { const len = p.getTotalLength(); p.animate?.([{ strokeDasharray: `${len}`, strokeDashoffset: `${len}` }, { strokeDasharray: `${len}`, strokeDashoffset: '0' }], { duration: 1100, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' }); });
      animateSegs(svg, 200);
      $$('.fade', svg).forEach(f => f.animate?.([{ opacity: 0 }, { opacity: getComputedStyle(f).opacity }], { duration: 700, delay: 500, fill: 'backwards' }));
      $$('rect.grow', svg).forEach(r => { r.style.transformBox = 'fill-box'; r.style.transformOrigin = '50% 100%'; r.animate?.([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 520, delay: +r.dataset.i * 22, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' }); });
    }
  }

  /* (2026-11-23) 「효율 경로」 그리기 — 같은 #perfChart · 같은 높이. 입사 전 = 회색 점 · 점선, 입사 뒤 = 강조색 점 · 옅은 선(달 순서), 단계 배지 ①~④ 는 성과 추이 단계 띠와 같은 모양.
     기준 점선 둘(입사 전 광고비 = 100 · 입사 전 6개월 ROAS), 「① 진단 때 광고비 수준」 옅은 세로 띠(같은 광고비에서 위아래 비교 — 처음엔 ① → ④ 화살표였으나 26.10 라벨과 겹쳐 띠로).
     범례(data-sid pre · p1~p4)에 올리면 그 무리만 또렷.
     마우스 = 가장 가까운 점의 달 · 광고비 지수 · ROAS · 단계, 키보드 ← → = 달 이동. 「세부 수치 보기」 = 입사 뒤 점 옆에 달 글자(휴대폰 제외) */
  const pathShade = n => `color-mix(in srgb, var(--accent) ${[62, 75, 88, 100][n - 1] || 100}%, var(--surface))`;   // 효율 경로 단계 농도(점 · 범례 같이) — 가장 옅은 ①도 바탕 대비 3:1 이상(라이트 · 다크, 45% 는 2.2:1 이었다)
  function drawPath(v, box, W, H, narrow, animate) {
    const sp = S.index.spend, ro = S.roas.total;
    const m = { l: narrow ? 44 : 52, r: narrow ? 14 : 26, t: 36, b: 40 };
    const xs = niceTicks(Math.min(40, ...sp), Math.max(200, ...sp), narrow ? 4 : 5), ys = niceTicks(Math.min(700, ...ro), Math.max(1700, ...ro), narrow ? 4 : 5);
    const x0 = xs[0], x1 = xs[xs.length - 1], y0 = ys[0], y1 = ys[ys.length - 1], plotB = H - m.b;
    const X = val => m.l + (val - x0) / (x1 - x0) * (W - m.l - m.r), Y = val => m.t + (1 - (val - y0) / (y1 - y0)) * (plotB - m.t);
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `월 광고비 지수와 통합 ROAS 의 달별 경로, ${mLabel(S.months[0])}–${mLabel(S.months[lastIdx])}` });
    fixH(svg, H);
    const grid = s('g', {}, svg), marks = s('g', {}, svg);
    ys.forEach(t => { s('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), style: 'stroke:var(--grid)' }, grid); txt(grid, m.l - 8, Y(t) + 4, nf(t), 'tick', 'end'); });
    xs.forEach(t => { s('line', { x1: X(t), x2: X(t), y1: m.t, y2: plotB, style: 'stroke:var(--grid)' }, grid); txt(grid, X(t), plotB + 16, nf(t), 'tick', 'middle'); });
    s('line', { x1: m.l, x2: W - m.r, y1: plotB, y2: plotB, style: 'stroke:var(--axis)' }, grid);
    const rx = X(100), ry = Y(P.B.roas.total);
    s('line', { x1: rx, x2: rx, y1: m.t, y2: plotB, style: 'stroke:var(--ink-3);stroke-width:1;stroke-dasharray:4 4' }, grid);
    s('line', { x1: m.l, x2: W - m.r, y1: ry, y2: ry, style: 'stroke:var(--ink-3);stroke-width:1;stroke-dasharray:4 4' }, grid);
    txt(grid, m.l + 6, ry + 15, `입사 전 6개월 ${nf(P.B.roas.total, 0)}%`, 'tick strong', 'start');
    txt(grid, rx + 5, plotB - 6, narrow ? '입사 전 = 100' : '입사 전 광고비 = 100', 'tick strong', 'start');
    txt(grid, W - m.r, H - 3, '월 광고비 (지수) →', 'tick', 'end');
    txt(grid, m.l - 8, m.t - 16, '↑ 통합 ROAS %', 'tick strong', 'start');
    const phaseOf = i => i < tenureIdx ? null : R.phases.find(p => S.months[i] >= p.from && S.months[i] <= p.to) || null;
    const pts = S.months.map((mo, i) => ({ i, x: X(sp[i]), y: Y(ro[i]), ph: phaseOf(i) }));
    const rOf = p => p.i === lastIdx ? 6 : p.ph ? 4.6 : 3.6;
    s('path', { d: pathD(pts.slice(0, tenureIdx + 1).map(p => [p.x, p.y])), class: 'draw', 'data-sid': 'pre', style: 'fill:none;stroke:var(--before);stroke-width:1.4;stroke-dasharray:3 3;opacity:.8' }, marks);
    s('path', { d: pathD(pts.slice(tenureIdx).map(p => [p.x, p.y])), class: 'draw', style: 'fill:none;stroke:var(--accent);stroke-width:1.5;opacity:.32;stroke-linejoin:round' }, marks);
    const groups = {}, gOf = sid => groups[sid] || (groups[sid] = s('g', { 'data-sid': sid }, marks));
    const cen = {};
    R.phases.forEach(ph => { const c = pts.filter(p => p.ph === ph); if (c.length) cen[ph.n] = { x: c.reduce((a, p) => a + p.x, 0) / c.length, y: c.reduce((a, p) => a + p.y, 0) / c.length, top: Math.min(...c.map(p => p.y)), ph }; });
    // ① 진단 때 광고비 수준 — 옅은 세로 띠(점보다 아래 층). 같은 띠 안에서 위아래(같은 광고비 · 다른 ROAS)를 비교하게 한다
    const p1 = pts.filter(p => p.ph && p.ph.n === 1);
    if (p1.length) {
      const bx0 = Math.min(...p1.map(p => p.x)) - 8, bx1 = Math.max(...p1.map(p => p.x)) + 8;
      s('rect', { x: bx0, y: m.t, width: Math.max(0, Math.min(W - m.r, bx1) - bx0), height: plotB - m.t, class: 'fade', style: 'fill:var(--band);stroke:color-mix(in srgb, var(--accent) 22%, transparent);stroke-dasharray:3 3' }, grid);
      if (!narrow) txt(grid, Math.min(W - m.r, bx1) - 4, m.t + 12, '① 진단 때 광고비 수준', 'tick strong', 'end', 'fill:var(--accent-ink)');
    }
    // 단계마다 점 농도 — ① 옅게 → ④ 진하게(「개선 구간은 점점 밝고 굵게」 — 5절). 처음엔 한 가지 파랑이라 시간 순서 · 범례가 안 읽혔다(교차 검증 11-23)
    pts.forEach(p => { p.c = s('circle', { cx: p.x, cy: p.y, r: rOf(p), class: 'fade', style: p.ph ? `fill:${pathShade(p.ph.n)};stroke:var(--surface);stroke-width:${p.i === lastIdx ? 2.5 : 1.5}` : 'fill:var(--before);stroke:var(--surface);stroke-width:1.2' }, gOf(p.ph ? 'p' + p.ph.n : 'pre')); });
    // 글자 자리(어림 상자) — 「세부 수치 보기」 달 글자가 배지 이름 · 끝 라벨 · 다른 달 글자와 겹치지 않게(교차 검증 11-23: 26.7 | 26.8 · 26.10 | 26.9 겹침)
    const boxes = [], boxOf = (x, y, w, anchor) => ({ x0: anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, x1: anchor === 'end' ? x : anchor === 'middle' ? x + w / 2 : x + w, y0: y - 10, y1: y + 3 });
    const hits = b => boxes.some(o => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
    Object.values(cen).forEach(c => {
      const g = gOf('p' + c.ph.n), by = Math.max(m.t + 9, c.top - 17);
      s('circle', { cx: c.x, cy: by, r: 8.5, style: 'fill:var(--accent-soft);stroke:var(--accent);stroke-width:1' }, g);
      txt(g, c.x, by + 3.5, String(c.ph.n), 'phase-t', 'middle', 'fill:var(--accent-ink);font-size:10.5px');
      boxes.push({ x0: c.x - 9, x1: c.x + 9, y0: by - 9, y1: by + 9 });
      if (!narrow) { txt(g, c.x + 13, by + 4, c.ph.t, 'phase-t', 'start'); boxes.push(boxOf(c.x + 13, by + 4, c.ph.t.length * 11.5, 'start')); }
    });
    const pre = pts.slice(0, tenureIdx);
    if (pre.length) { const cx = pre.reduce((a, p) => a + p.x, 0) / pre.length, low = Math.max(...pre.map(p => p.y)); txt(gOf('pre'), cx, Math.min(plotB - 8, low + 20), '입사 전', 'phase-t', 'middle', 'fill:var(--ink-3)'); }
    // 마지막 달 — 넓은 칸은 점 오른쪽(끝에 닿으면 왼쪽), 휴대폰은 점 위(옆 점과 겹치지 않게)
    const L = pts[lastIdx], lastTxt = `${mLabel(S.months[lastIdx])} ${nf(ro[lastIdx], 0)}%`, lw = lastTxt.length * 7.4;
    const la = narrow ? { x: L.x, y: L.y - 12, a: 'middle' } : L.x > W - m.r - 90 ? { x: L.x - 10, y: L.y + 4, a: 'end' } : { x: L.x + 10, y: L.y + 4, a: 'start' };
    txt(gOf('p' + (L.ph ? L.ph.n : 0)), la.x, la.y, lastTxt, 'dlab', la.a, 'paint-order:stroke;stroke:var(--surface);stroke-width:3px;stroke-linejoin:round');
    boxes.push(boxOf(la.x, la.y, lw, la.a));
    if (showLabels && !narrow) pts.slice(tenureIdx).forEach(p => {
      if (p.i === lastIdx) return;
      const t = mLabel(S.months[p.i]), w = t.length * 6.2;
      const spot = [[p.y - 9, 'middle', p.x], [p.y + 16, 'middle', p.x], [p.y + 4, 'start', p.x + 8], [p.y + 4, 'end', p.x - 8]].map(([y, a, x]) => ({ x, y, a, b: boxOf(x, y, w, a) })).find(c => !hits(c.b));
      if (!spot) return;   // 자리가 없으면 그 달 글자는 빼고(마우스 · 방향키 툴팁에는 있음)
      boxes.push(spot.b); txt(gOf('p' + p.ph.n), spot.x, spot.y, t, 'vlab', spot.a);
    });
    const hit = s('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: plotB - m.t, style: 'fill:transparent;cursor:crosshair' }, svg);
    const tipAt = (i, cx, cy) => {
      pts.forEach(p => p.c.setAttribute('r', p.i === i ? 7.5 : rOf(p)));
      const ph = pts[i].ph;
      showTip(`<div class="t">${S.months[i].replace('-', '년 ')}월</div><div class="r"><span>월 광고비 (지수)</span><b>${nf(sp[i], 0)}</b></div><div class="r"><span>통합 ROAS</span><b>${nf(ro[i], 0)}%</b></div><div class="f">${ph ? `${'①②③④⑤⑥'[ph.n - 1] || ph.n} ${ph.t} · 입사 후 ${i - tenureIdx + 1}개월째` : '입사 전'}</div>`, cx, cy);
    };
    const clear = () => { pts.forEach(p => p.c.setAttribute('r', rOf(p))); hideTip(); };
    const at = ev => {
      const r = svg.getBoundingClientRect(), k = W / r.width, mx = (ev.clientX - r.left) * k, my = (ev.clientY - r.top) * k;
      let best = null, bd = Infinity; pts.forEach(p => { const d = (p.x - mx) ** 2 + (p.y - my) ** 2; if (d < bd) { bd = d; best = p; } });
      if (best && bd < 44 * 44) tipAt(best.i, ev.clientX, ev.clientY); else clear();
    };
    hit.addEventListener('pointermove', at);
    hit.addEventListener('pointerleave', clear);
    tapHit(hit, box, at, clear);
    box.tabIndex = 0; box.setAttribute('aria-label', `${v.title} 차트 — 좌우 방향키로 달을 이동합니다`);
    let ki = lastIdx;
    box.onkeydown = e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault();
      ki = clamp(ki + (e.key === 'ArrowRight' ? 1 : -1), 0, N - 1);
      const r = svg.getBoundingClientRect(), k = r.width / W; tipAt(ki, r.left + pts[ki].x * k, r.top + pts[ki].y * k);
    };
    box.onblur = clear;
    box.replaceChildren(svg);
    if (animate !== false && !reduceMotion) {
      $$('path.draw', svg).forEach(p => { const len = p.getTotalLength(); p.animate?.([{ strokeDasharray: `${len}`, strokeDashoffset: `${len}` }, { strokeDasharray: `${len}`, strokeDashoffset: '0' }], { duration: 900, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' }); });
      pts.forEach(p => p.c.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 120 + p.i * 35, fill: 'backwards' }));
      $$('rect.fade', svg).forEach(f => f.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 700, fill: 'backwards' }));
    }
  }

  // 「세부 수치 보기」 — 차트 위에 월별 값을 직접 적는다 (좁은 화면에서는 한 달씩 건너뛰기)
  function drawValueLabels(v, svg, o) {
    const g = s('g', { class: 'vlabs', 'pointer-events': 'none' }, svg);
    const skip = i => o.narrow && i % 2 === 1 && i !== lastIdx;
    if (v.type === 'duo') {
      S.index.revenue.forEach((val, i) => { if (!skip(i)) txt(g, o.X(i), v._Yr(val) - 9, nf(val, 0), 'vlab', 'middle'); });
      S.index.spend.forEach((val, i) => { if (!skip(i)) txt(g, o.X(i), v._Ys(val) - 4, nf(val, 0), 'vlab', 'middle'); });
    } else if (v.type === 'line') {
      // 모든 계열에 값 표시 — 계열별 묶음(data-sid)이라 범례 포커스 때 함께 흐려진다
      // 같은 달 라벨이 겹치면 점 아래로 내리거나 한 줄씩 밀어낸다
      const groups = v.series.map(sr => s('g', { 'data-sid': sr.id }, g));
      const tint = sr => sr.emph || v.series.length === 1 ? '' : `fill:color-mix(in srgb, ${sr.color} 55%, var(--ink))`;
      S.months.forEach((mo, i) => {
        if (skip(i)) return;
        const items = v.series.map((sr, k) => ({ sr, k, val: sr.values[i] })).filter(it => it.val != null).sort((a, b) => b.val - a.val);
        const placed = [];
        items.forEach(it => {
          const py = v._Y(it.val), clash = y => placed.some(p => Math.abs(p - y) < 12);
          let y = py - 9;
          if (clash(y)) y = py + 17;
          while (clash(y)) y += 12;
          placed.push(y);
          txt(groups[it.k], o.X(i), y, nf(it.val, v.dec), 'vlab', 'middle', tint(it.sr));
        });
      });
    } else if (v.type === 'stack') {
      S.months.forEach((mo, i) => { let acc = 0; v.series.forEach(sr => { const val = sr.values[i] || 0; const mid = acc + val / 2; acc += val; if (val >= 8 && !skip(i)) txt(g, o.X(i), v._Y(mid) + 3.5, nf(val, 0), 'vlab inbar', 'middle'); }); });
    }
  }

  function renderCmp(v) {
    const c = v.cmp;
    const b0 = c.cols.map(([, get]) => get(P.B));
    const head = `<thead><tr><th>기간</th>${c.cols.map(([h]) => `<th>${h}</th>`).join('')}</tr></thead>`;
    const cell = (k, ci) => {
      const val = c.cols[ci][1](P[k]);
      let delta = '';
      if (c.deltaCol === ci && k !== 'B' && val != null && b0[ci] != null) {
        const dv = val - b0[ci]; const good = c.lowerIsBetter ? dv < 0 : dv > 0;
        const txtD = c.deltaUnit === '%p' ? `${dv > 0 ? '+' : ''}${nf(dv, c.dec)}%p` : `${dv > 0 ? '+' : ''}${nf(dv / b0[ci] * 100, 0)}%`;
        // (2026-12-23) 화살표 = 늘고 줄음(부호), 색(up · down) = 좋아짐 · 나빠짐 — 의존도처럼 낮을수록 좋은 값에 「▲ −21.5%p」 가 붙었다
        delta = `<div class="delta ${good ? 'up' : 'down'}">${dv > 0 ? '▲' : '▼'} ${txtD.replace('-', '−')}</div>`;
      }
      return `<span class="num">${nf(val, c.dec)}</span>${delta}`;
    };
    const rowCls = k => k === 'B' ? 'is-before' : k === 'MTD' ? 'is-now' : '';
    const body = PKEYS.map(k => {
      const p = P[k];
      const cells = c.cols.map((_, ci) => `<td>${cell(k, ci)}</td>`).join('');
      return `<tr class="${rowCls(k)}"><td>${p.name}<div style="font-size:11.5px;color:var(--ink-3)">${p.span}</div></td>${cells}</tr>`;
    }).join('');
    $('#cmpTable').innerHTML = head + `<tbody>${body}</tbody>`;
    /* (2026-12-06 본인 「PDF 페이지네이션 최적화 한 번 더」) 인쇄용 가로 표 — 기간 5칸 × 지표 줄. 같은 값 · 같은 증감을 옆으로 눕힌 것.
       세로 표(약 400px)가 대시보드 뒤 남는 자리에 못 들어가 PDF 2쪽 아래 1/3 이 비었다 → 인쇄에서는 이 표만 보인다(style.css 「PDF 쪽 맞춤 4차」) */
    let tt = $('#cmpTableT');
    if (!tt) { tt = document.createElement('table'); tt.id = 'cmpTableT'; tt.className = 'cmp-t'; $('#cmpTable').after(tt); }
    tt.innerHTML = `<thead><tr><th>기간</th>${PKEYS.map(k => `<th class="${rowCls(k)}">${P[k].name}<small>${P[k].span}</small></th>`).join('')}</tr></thead>`
      + `<tbody>${c.cols.map(([h], ci) => `<tr><th scope="row">${h}</th>${PKEYS.map(k => `<td class="${rowCls(k)}">${cell(k, ci)}</td>`).join('')}</tr>`).join('')}</tbody>`;
    $('#cmpNote').textContent = c.note + (c.deltaCol != null ? ' · 증감은 입사 전 6개월 대비' : '');
  }

  function renderTable(v) {
    const dec = sr => v.type === 'duo' ? 2 : v.dec;
    const head = `<thead><tr><th>월</th>${v.series.map(sr => `<th>${sr.name}${v.type === 'duo' ? ' (지수)' : ''}</th>`).join('')}</tr></thead>`;
    const body = S.months.map((mo, i) => `<tr class="${i === tenureIdx ? 'tenure-start' : ''}"><td>${mo.replace('-', '.')}${i === lastIdx && S.partialLast ? (v.type === 'duo' ? ' (30일 환산)' : ' (1~9일)') : ''}${i === tenureIdx ? ' · 입사' : ''}</td>${v.series.map(sr => `<td>${nf(sr.values[i], dec(sr))}</td>`).join('')}</tr>`).join('');
    $('#perfTable').innerHTML = `<table>${head}<tbody>${body}</tbody></table>`;
  }

  /* ------------------------------------------------------------ 기타 대시보드 (2026-11-16)
     절(#xdash)이 있는 틀에서만 그린다 — 2026-11-20 부터 본판 index.html 에도 있다(인쇄 제외). 내용 data.js moreDash.
     데모가 없는 판매가 트래커는 숫자 없는 그림(가격 선 · 변동 표시) */
  const XD_ART = `<svg viewBox="0 0 320 180" fill="none" aria-hidden="true">
    <rect x="1" y="1" width="318" height="178" rx="12" fill="var(--surface)" stroke="var(--rule-2)"/>
    <path d="M24 40H296M24 80H296M24 120H296M24 160H296" stroke="var(--rule)" stroke-width="1"/>
    <path d="M24 70H78V70L78 96H134V96L134 84H190V84L190 118H246V118L246 92H296" stroke="var(--ink-3)" stroke-width="2" stroke-dasharray="4 4"/>
    <path d="M24 78H78L78 104H134L134 78H190L190 132H246L246 100H296" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="78" cy="104" r="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="3"/>
    <circle cx="190" cy="132" r="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="3"/>
    <rect x="164" y="22" width="88" height="22" rx="6" fill="var(--accent-soft)"/><path d="M174 33h22M202 33h40" stroke="var(--accent-ink)" stroke-width="3" stroke-linecap="round"/>
    <rect x="52" y="128" width="72" height="20" rx="6" fill="var(--sunk)"/><path d="M60 138h56" stroke="var(--ink-3)" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
  function renderMoreDash() {
    const host = $('#moreDash'), M = R.moreDash; if (!host || !M) return;
    $('#xdashTag').textContent = M.tag; $('#xdash-h').textContent = M.title; $('#xdashLede').innerHTML = M.lede;
    /* (2026-11-20 셋째, 본인 「한 개 한 개 항목이 너무 휑 — 구성을 앞 대시보드와 같이, 시트의 역할 · 주요 기능도 우측 아래에(핵심 기능 혹은 활용)」)
       03 대시보드 판과 같은 틀: 왼쪽 큰 데모 그림 | 오른쪽(.dash-side 모양 그대로) 이름 · 한 줄 역할 · 데모 단추 · 사실 칸 3개 · 활용 · 「핵심 기능」 칩(누르면 아래 펼침).
       facts · uses · features 가 없는 항목은 예전처럼 how 줄로 */
    host.innerHTML = M.items.map((d, i) => {
      const feats = Array.isArray(d.features) && d.features.length ? d.features.map(f => `<b>${f.name}</b> — ${f.desc}`) : null;
      const facts = Array.isArray(d.facts) && d.facts.length ? `<ul class="facts">${d.facts.map(f => `<li><span class="fv">${f.v}</span><span class="fk">${f.k}</span></li>`).join('')}</ul>` : '';
      const uses = Array.isArray(d.uses) && d.uses.length ? `<div class="xd-uses"><h4 class="xd-uh">활용</h4><ul>${d.uses.map(u => `<li>${u}</li>`).join('')}</ul></div>` : '';
      return `
      <article class="xd${feats ? ' xd-full' : ''}" id="xd-${d.id}" aria-labelledby="xdt-${d.id}">
        ${d.demo ? `<a class="xd-shot" href="${d.demo}" target="_blank" rel="noopener" aria-label="${d.name} 데모 열기 (새 탭)"><img src="${d.shot}" alt="${d.name} 데모 첫 화면 — 숫자는 임의 값" width="960" height="720" loading="lazy" decoding="async"><span class="xd-open">${ICON.ext}데모 열기</span></a>`
          : `<div class="xd-shot xd-none" role="img" aria-label="${d.name} — ${d.note}">${XD_ART}<span class="xd-badge">${d.note}</span></div>`}
        <div class="xd-body${feats ? ' dash-side' : ''}">
          <div class="xd-meta"><span class="xd-n">${String(i + 1).padStart(2, '0')}</span><span>${d.kind}</span>${d.pill ? `<span class="pill">${d.pill}</span>` : ''}</div>
          <h3 id="xdt-${d.id}">${d.name}</h3>
          <p class="hook">${d.hook}</p>
          ${feats ? `<div class="actions">${d.demo ? `<a class="btn" href="${d.demo}" target="_blank" rel="noopener">${ICON.ext}데모 열기 · 직접 조작</a>` : `<span class="xd-note">${d.note}</span>`}</div>
          ${facts}${uses}${howTips(feats, 'xtip-' + d.id, '핵심 기능', 'xdt-' + d.id)}`
          : `<ul class="how">${d.how.map(x => `<li>${x}</li>`).join('')}</ul>
          ${d.demo ? `<a class="btn" href="${d.demo}" target="_blank" rel="noopener">${ICON.ext}데모 열기</a>` : `<span class="xd-note">${d.note}</span>`}`}
        </div>
      </article>`; }).join('');
    /* (2026-11-23 본인 「문맥, 기능상 시각화 추가로 찾아서 개선해줘」) 「대시보드 ─ 도구 4개」 연결 한 줄 — 설명 문구(「대시보드 옆에 만든 도구」)가
       카드만으로는 서로 어떻게 이어지는지 안 보였다. 짧은 말은 data.js items[].link(카드 사실 칸 · 기능 줄의 원문 조각 — 새 숫자 · 새 주장 없음).
       절 머리(.sec-h) 밖에 두어 장 넘김 고정 머리 사본(copyPins)에 따라가지 않게 하고, 넓은 화면 장 넘김(tm-wide)은 숨긴다(topics.css). 인쇄는 원래 #xdash 제외 */
    let map = $('#xdMap');
    if (!map) { map = el('nav', { class: 'xd-map hrow', id: 'xdMap', 'aria-label': '퍼포먼스 대시보드와 도구 6개의 연결' }); host.parentNode.insertBefore(map, host); }
    map.innerHTML = `<a class="xm-hub" href="#dash"><small>중심</small><b>퍼포먼스 대시보드</b></a><span class="xm-ar" aria-hidden="true">→</span>` +
      M.items.map((d, i) => `<a class="xm-n" href="#xd-${d.id}"${d.linkT ? ` title="${d.linkT}"` : ''}><span class="xd-n">${String(i + 1).padStart(2, '0')}</span><b>${d.name}</b>${d.link ? `<small>${d.link}</small>` : ''}</a>`).join('');
    edgeFade(map);
  }

  /* ------------------------------------------------------------ 주요 성과 (2026-11-20 · data.js results)
     현 직장 중심 — 왼쪽(넓은 화면) = 담당 외부몰 매출 · 공헌이익 전년 같은 달 대비(두 숫자 + 달마다 막대 두 줄),
     오른쪽 = 현 직장 핵심 숫자 카드(전 → 후 막대), 아래 = 이전 직장 두 줄(보조). 막대는 증가율 · 전후 값만 — 금액 축 없음 */
  /* (2026-11-20 본인 「이익 개선 부분이 너무 휑해 — 채워줘」) 같은 기간 지수 — 25년 같은 석 달 = 100 으로 두고 매출 · 공헌이익이 어디까지 왔는지 막대로.
     숫자는 lead.pair 의 증가율에서 바로 계산(100 + 증가율) — 새 숫자 아님. 점선 = 100(작년) */
  function indexBlock(L) {
    if (!L.indexLabel) return '';
    const rows = L.pair.map(p => ({ k: p.k, v: 100 + parseFloat(p.v), hot: p.hot }));
    const top = Math.max(...rows.map(r => r.v)) / 0.8, w = v => (v / top * 100).toFixed(1);
    return `<div class="rs-index" style="--b:${w(100)}%"><p class="rs-sub">${L.indexLabel}</p>${rows.map(r => `
      <div class="rs-irow${r.hot ? ' hot' : ''}"><span class="rs-ik">${r.k}</span><span class="rs-itrack"><i style="--w:${w(r.v)}%"></i></span><b>${r.v.toFixed(1)}</b></div>`).join('')}
      <p class="rs-ibase" aria-hidden="true"><span></span><span class="rs-ibt"><span>작년 = 100</span></span></p></div>`;
  }
  function renderResults() {
    const host = $('#results'), S = R.results; if (!host || !S) return;
    $('#resultsTag').textContent = S.tag; $('#results-h').textContent = S.title; $('#resultsLede').innerHTML = S.lede;
    // 가장 긴 막대 = 칸의 62% — 막대 끝에 붙는 숫자 글자(「공헌이익 +47.0%」)가 휴대폰 폭에서도 칸 안에 들어오게
    const L = S.lead, top = Math.max(...L.months.map(m => Math.max(m.s, m.c))) / 0.62;
    const bar = (v, cls, label) => `<span class="rs-bar ${cls}" style="--w:${(v / top * 100).toFixed(1)}%"><i></i><b>${label}</b></span>`;
    const num = t => parseFloat(String(t).replace(/[^\d.]/g, '')) || 0;
    /* (2026-11-20 본인 「컬러 차이 · 입체감 · 애니메이션으로 더 눈에 들어오게, 공헌이익은 첫 화면 네 칸처럼 별표 · 글자 효과」)
       숫자만인 값은 처음 보일 때 굴린다(rollNumbers — 「41억」 · 「최대 −95」처럼 글자가 섞인 값은 그대로). 공헌이익은 .shine(빛 지나감 + ✦) */
    const pure = v => /^[+\-−]?[\d,]+(\.\d+)?$/.test(String(v).trim());
    const rollv = (v, from, u, cls = 'rs-num') => pure(v) ? `<span class="${cls}" data-roll-from="${from}" data-roll-to="${v}">${v}<small>${u}</small></span>` : `${v}<small>${u}</small>`;
    $('#rsLead').innerHTML = `
      <p class="rs-label"><span>${L.label}</span><span class="rs-period">${L.period}</span></p>
      <div class="rs-pair">${L.pair.map(p => `<div class="rs-big${p.hot ? ' hot' : ''}"><span class="rs-k">${p.hot ? `<b class="rs-hotk">${p.k}</b>` : p.k}</span><span class="rs-v">${rollv(p.v, '0', p.u, p.hot ? 'shine rs-num' : 'rs-num')}</span></div>`).join('<span class="rs-plus" aria-hidden="true">&amp;</span>')}</div>
      ${indexBlock(L)}
      <p class="rs-sub">달마다 — 전년 같은 달 대비</p>
      <ul class="rs-months" aria-label="달마다 전년 같은 달 대비 증가율">${L.months.map(m => `
        <li><span class="rs-m">${m.m}</span><span class="rs-bars">${bar(m.s, 'sales', `매출 +${m.s.toFixed(1)}%`)}${bar(m.c, 'contrib', `공헌이익 +${m.c.toFixed(1)}%`)}</span></li>`).join('')}
      </ul>
      <p class="rs-legend" aria-hidden="true"><span class="sales">매출</span><span class="contrib">공헌이익</span></p>
      ${Array.isArray(L.read) && L.read.length ? `<div class="rs-read"><p class="rs-sub">이렇게 읽어요</p><ul>${L.read.map(t => `<li>${t}</li>`).join('')}</ul></div>` : ''}
      <p class="rs-note">${L.note}</p>`;
    const SD = S.saveDefs || {};
    $('#rsCards').innerHTML = S.cards.map(c => {
      const sd = c.save && SD[c.save];
      /* (2026-11-23) 「동일 매출 대비 지출」 카드 — 광고비 · 매출 증감을 짝 막대로(savePair). 동일 몰 카드는 예전 30.8억 → 41억 막대 자리를 이것으로 */
      const pair = sd && sd.spend != null ? savePair(sd) : c.from ? (() => { const a = num(c.from), b = num(c.v), m = Math.max(a, b) || 1;
        return `<span class="rs-mini" aria-hidden="true"><i class="was" style="--w:${(a / m * 100).toFixed(1)}%"></i><i class="now" style="--w:${(b / m * 100).toFixed(1)}%"></i></span>`; })() : '';
      const hint = t => sd ? String(t).replace(/(동일 (?:전환)?매출 대비 지출 [\d.]+% 절감)/, '<span class="sv-hint">$1</span>') : t;   // 마우스 / 초점 풀이가 있다는 표시(점선 밑줄) — 글자는 그대로
      c = { ...c, d: c.d && hint(c.d), s: c.s && hint(c.s) };
      const body = `<span class="rs-ck">${c.k}</span>
        <span class="rs-cv">${c.from ? `<s>${c.from}</s><span aria-hidden="true"> → </span>` : ''}${rollv(c.v, c.from ? String(c.from).replace(/[^\d.]/g, '') : '0', c.u)}</span>
        ${c.d ? `<span class="rs-cd">${c.d}</span>` : ''}${pair}${c.s ? `<span class="rs-cs">${c.s}</span>` : ''}`;
      const tone = (c.tone ? ` data-tone="${c.tone}"` : '') + (sd ? ` data-save="${c.save}"` : '');
      return `<li>${c.to ? `<a class="rs-card"${tone} href="${c.to}">${body}</a>` : `<div class="rs-card"${tone}${sd ? ' tabindex="0"' : ''}>${body}</div>`}</li>`;
    }).join('');
    // 처음 보일 때 — 막대가 0 에서 자라고(transform — 합성) 숫자가 굴러간다. 그 전에는 막대를 0 으로 접어 두어(rs-wait) 한 번 다 보였다 줄어드는 깜빡임이 없게
    const sec = host.closest('.results') || host;
    if (!reduceMotion) sec.classList.add('rs-wait');
    onFirstView($('#rsLead'), () => {
      sec.classList.remove('rs-wait'); sec.classList.add('rs-play');
      rollPrime($('#rsLead')); rollPrime($('#rsCards'));
      setTimeout(() => { rollNumbers($('#rsLead')); rollNumbers($('#rsCards')); }, reduceMotion ? 0 : 280);
    }, 0.2);
    $('#rsPrev').innerHTML = `<h3 class="rs-ph">이전 직장</h3><ul>${S.prev.map(p => `<li><b>${p.co}</b><span class="rs-when">${p.when}</span><span class="rs-pt">${p.t}</span></li>`).join('')}</ul>`;
  }

  /* ------------------------------------------------------------ 「동일 매출 대비 지출 X% 절감」 풀이 (2026-11-23)
     본인 「문맥, 기능상 시각화 추가로 찾아서 개선해줘」 — 이 파생 지표가 화면 15곳 넘게 나오는데 뜻 · 셈이 없어, 광고비가 늘어난 쿠팡 윙(+32.8%)도 「지출을 줄였다」로 읽혔다.
     data.js results.saveDefs(화면에 이미 나오는 값만) → ① 주요 성과 카드 짝 막대(savePair — rs-index 와 같은 문법: 작년 = 100 점선 · 둥근 막대 · 끝 값,
     광고비 = 빗금 테두리 · 매출 = 카드 색) ② 카드 · 주요 업무 숫자 칸([data-save])에 마우스를 올리거나 초점이 가면 같은 짝 막대 + 셈 + 풀이(#tip — role=status 라 읽기 프로그램도 읽음).
     글 노드는 건드리지 않아 인쇄 · PDF 글자는 그대로(짝 막대는 인쇄에 없는 #results 안) */
  const fmtPct = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%';
  function savePair(d, cls = '') {
    const a = 100 + d.spend, b = 100 + d.rev, top = Math.max(a, b, 100) / 0.86, w = v => (v / top * 100).toFixed(1);
    return `<span class="rs-pair2${cls}" style="--b:${w(100)}%" aria-hidden="true">
      <span class="rp-row sp"><span class="rp-k">광고비</span><span class="rp-track"><i style="--w:${w(a)}%"></i></span><b>${fmtPct(d.spend)}</b></span>
      <span class="rp-row rv"><span class="rp-k">${d.revK || '매출'}</span><span class="rp-track"><i style="--w:${w(b)}%"></i></span><b>${fmtPct(d.rev)}</b></span>
      <span class="rp-base"><span>작년 = 100</span></span></span>`;
  }
  function saveTip(d) {
    const rk = d.revK || '매출';
    let fig = '', calc = '', more = '';
    if (d.spend != null) {
      fig = savePair(d, ' in-tip');
      calc = `1 − (1 ${d.spend < 0 ? '−' : '+'} ${Math.abs(d.spend).toFixed(1)}%) ÷ (1 ${d.rev < 0 ? '−' : '+'} ${Math.abs(d.rev).toFixed(1)}%) ≈ <b>${d.save}%</b>`;
      if (d.spend > 0) more = ` 광고비 총액은 ${fmtPct(d.spend)} 늘었습니다.`;
    } else if (d.roas) {
      const [r0, r1] = d.roas, m = Math.max(r0, r1) / 0.86;
      fig = `<span class="rs-pair2 in-tip roas" aria-hidden="true"><span class="rp-row sp"><span class="rp-k">ROAS 전</span><span class="rp-track"><i style="--w:${(r0 / m * 100).toFixed(1)}%"></i></span><b>${r0}%</b></span><span class="rp-row rv"><span class="rp-k">ROAS 후</span><span class="rp-track"><i style="--w:${(r1 / m * 100).toFixed(1)}%"></i></span><b>${r1}%</b></span></span>`;
      calc = `ROAS = ${rk} ÷ 광고비 · 1 − ${r0} ÷ ${r1} ≈ <b>${d.save}%</b>`;
    } else {
      calc = `1 − (1 + 광고비 증감) ÷ (1 + ${rk} 증감) ≈ <b>${d.save}%</b>`;
    }
    return `<div class="t">동일 ${rk} 대비 지출 ${d.save}% 절감</div><div class="sv-scope">${d.scope}</div>${fig}<div class="sv-calc">${calc}</div>
      <div class="f">같은 ${rk}을 내는 데 든 광고비가 ${d.save}% 줄었다는 뜻입니다.${more}</div>`;
  }
  function wireSaveDefs() {
    const D = R.results && R.results.saveDefs; if (!D) return;
    for (const [k, d] of Object.entries(D)) {   // 점검 — 셈과 적힌 값이 어긋나면 알림(화면에는 안 씀)
      const c = d.roas ? (1 - d.roas[0] / d.roas[1]) * 100 : d.spend != null ? (1 - (1 + d.spend / 100) / (1 + d.rev / 100)) * 100 : null;
      if (c != null && Math.round(c * 10) / 10 !== d.save) console.warn('saveDefs 셈 불일치', k, c.toFixed(2), d.save);
    }
    let cur = null, y0 = 0;
    const close = () => { if (cur) { cur = null; hideTip(); } };
    const open = (n, x, y) => { const d = D[n.dataset.save]; if (!d) return; cur = n; y0 = scrollY; showTip(saveTip(d), x, y); };
    document.addEventListener('mouseover', e => { const n = e.target.closest && e.target.closest('[data-save]'); if (n && n !== cur) open(n, e.clientX, e.clientY); });
    document.addEventListener('mouseout', e => { if (cur && !(e.relatedTarget && cur.contains(e.relatedTarget)) && cur.contains(e.target)) close(); });
    // 키보드 초점 — Tab 이 칸을 화면 안으로 굴린 뒤에 연다(굴리기 전에 열면 위치가 어긋나고, 그 굴림이 아래 scroll 닫기에 걸렸다 — 교차 검증 11-23)
    document.addEventListener('focusin', e => { const n = e.target.closest && e.target.closest('[data-save]'); if (!n) return; requestAnimationFrame(() => { if (document.activeElement !== n) return; const r = n.getBoundingClientRect(); open(n, r.left, r.bottom - 6); }); });
    document.addEventListener('focusout', e => { if (cur && !(e.relatedTarget && cur.contains(e.relatedTarget))) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    document.addEventListener('pointerdown', e => { if (cur && !cur.contains(e.target)) close(); });   // 손가락 기기 — 바깥을 누르면 닫힘
    addEventListener('scroll', () => { if (cur && Math.abs(scrollY - y0) > 40) close(); }, { passive: true });   // 읽는 사람이 실제로 굴렸을 때만
    document.addEventListener('tm:nav', close);
  }

  /* ------------------------------------------------------------ projects */
  const linkOf = id => id === 'dashboard' ? '#dash' : '#p-' + id;
  /* (2026-11-23 PDF 줄바꿈) 숫자 칸 이름 끝의 괄호 풀이 「매출 (동일 매출 대비 지출 29.7% 절감)」 → 괄호를 span.fkn 으로 감싼다. 화면은 그대로(글자 · 띄어쓰기 같음),
     인쇄는 좁은 세 칸에서 「매출 (동일 / 매출 대비 지출 / 29.7% 절감)」처럼 괄호 중간에서 꺾이던 것을 괄호만 아래 작은 줄로(style.css 「PDF 줄바꿈」) */
  const fkNote = k => String(k).replace(/^([\s\S]*?\S)(\s*)(\([^()]+\))$/, '$1<span class="fkn">$2$3</span>');
  function renderProjects() {
    const host = $('#projects');
    /* (2026-11-22 둘째 본인 「주요 업무 우측 주요 데이터에 파란색 글자 등 텍스트 색깔 구분해 가독성」) 「어떻게」 줄의 괄호 풀이 — 숫자 · 태그가 없는
       짧은 괄호(「(랭킹 패널티)」 「(CPC)」)만 연한 글자 span.hp 로. 핵심어(줄 첫 <b>) · 숫자(<strong>) 색은 style.css 맨 아래 「주요 업무 글자색」 */
    const soft = x => String(x).replace(/\(([^()<>\d]{1,24})\)/g, '<span class="hp">($1)</span>');
    R.projects.filter(p => !p.featured).forEach(p => {
      const card = el('article', { class: 'proj' + (p.wide ? ' wide' : ''), id: 'p-' + p.id, 'aria-labelledby': 'pt-' + p.id });
      const facts = p.facts.map(f => `<li${f.save ? ` data-save="${f.save}" tabindex="0"` : ''}><span class="fv">${f.from ? `<span class="from">${f.from}</span><span class="ar">→</span>` : ''}<span class="to" data-roll-from="${f.from ? f.from.replace(/,/g, '') : ''}" data-roll-to="${f.v}">${f.v}</span><small class="fu">${f.u || ''}</small>${f.d ? `<span class="fd">${f.d}</span>` : ''}</span><span class="fk">${fkNote(f.k)}</span>${f.s ? `<span class="fs">${f.s}</span>` : ''}${R.config.showAbsolute && f.abs ? `<span class="abs">${f.abs}</span>` : ''}</li>`).join('');
      card.innerHTML = `
        <div class="player" data-scene="${p.motion}" ${p.video ? `data-video="${p.video}"` : ''}><div class="stage"></div></div>
        <div class="proj-body">
          <div class="proj-meta">${p.pill ? `<span class="pill ${p.pill.c}">${p.pill.t}</span>` : ''}${p.meta.map(x => `<span>${x}</span>`).join('<span aria-hidden="true">·</span>')}</div>
          <h3 id="pt-${p.id}">${p.title}</h3>
          <p class="hook">${p.hook}</p>
          <ul class="facts">${facts}</ul>
          <button type="button" class="how-tg" aria-expanded="false" aria-controls="how-${p.id}">어떻게 했는지 <b>${p.how.length}가지</b></button>
          <ul class="how" id="how-${p.id}">${p.how.map(x => `<li>${soft(x)}</li>`).join('')}</ul>
        </div>`;
      host.appendChild(card);
    });
    /* (2026-10-31) 휴대폰에서는 「어떻게」 목록을 접어 둔다(카드 열 개가 약 15화면 — 목록만 약 1,900px). 단추는 style.css 가 600px 이하에서만 보인다. PC · 인쇄는 늘 펼침 */
    host.addEventListener('click', e => {
      const b = e.target.closest('.how-tg'); if (!b) return;
      const open = b.closest('.proj').classList.toggle('how-open');
      b.setAttribute('aria-expanded', String(open));
    });
    $$('.player', host).forEach(pl => window.MOTION && window.MOTION.mount(pl, { scene: pl.dataset.scene, video: pl.dataset.video }));
    $$('.proj', host).forEach(c => onFirstView(c, () => rollNumbers(c), 0.3));
    renderWorkJump(host);
  }
  /* (2026-11-23 본인 「문맥, 기능상 시각화 추가로 찾아서 개선해줘」) 주요 업무 카드 10장 바로 가기 칩 줄 — 스크롤판이 기본이 된 뒤(11-23)
     카드 10장(휴대폰 약 15화면)에 원하는 카드로 바로 가는 길이 없었다(장 넘김의 GNB 항목 · 「3 / 10」이 하던 일). 순번 · 짧은 제목(shortTitle),
     「제안 · 실행 예정」 · 「진행 중」 카드는 카드와 같은 pill 꼬리표. 장 넘김(tabmode)은 숨김(GNB · 목차가 같은 일) · 인쇄 숨김 · 휴대폰은 한 줄 가로 넘김 */
  function renderWorkJump(host) {
    let nav = $('#workJump');
    if (!nav) { nav = el('nav', { class: 'work-jump hrow', id: 'workJump', 'aria-label': '주요 업무 바로 가기' }); host.parentNode.insertBefore(nav, host); }
    nav.innerHTML = R.projects.filter(p => !p.featured).map((p, i) => `<a class="wj" href="#p-${p.id}"><span class="wj-n">${String(i + 1).padStart(2, '0')}</span><span class="wj-t">${shortTitle(p.id)}</span>${p.pill && p.pill.c === 'wip' ? `<span class="pill wip">${p.pill.t}</span>` : ''}</a>`).join('');
    edgeFade(nav);
  }
  /* (2026-11-23) 가로로 넘기는 칩 줄(.hrow — 휴대폰 바로 가기 · 연결 줄) 양 끝 흐림 — 상단 메뉴 줄(.nav-l · .nav-end)과 같은 방식.
     가려진 쪽만 흐리게: 왼쪽으로 넘겼으면 .hs-l, 오른쪽 끝이면 .hs-end */
  function edgeFade(row) {
    if (!row || row.dataset.fade) return; row.dataset.fade = '1';
    const f = () => { const max = row.scrollWidth - row.clientWidth; row.classList.toggle('hs-x', max > 4); row.classList.toggle('hs-l', row.scrollLeft > 4); row.classList.toggle('hs-end', max <= 4 || row.scrollLeft >= max - 4); };
    row.addEventListener('scroll', f, { passive: true }); observeWidth(row, f); f();
  }
  /* (2026-11-23) 스크롤판에서 # 링크로 카드에 닿으면 그 카드를 한 번 깜빡여 어디에 왔는지 보여 준다(경력 「관련 사례」 · 간트 이동의 .flash 와 같은 모양).
     장 넘김(tabmode)은 topics.js 가 그 판 · 그 장으로 옮기고 스스로 강조하므로 건드리지 않는다 */
  document.addEventListener('click', e => {
    const a = e.target && e.target.closest ? e.target.closest('a[href^="#p-"], a[href^="#xd-"]') : null;
    if (!a || document.documentElement.classList.contains('tabmode')) return;
    const t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return;
    setTimeout(() => { t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); }, reduceMotion ? 0 : 350);
  });

  /* ------------------------------------------------------------ demo modal */
  /* (2026-12-23) 창 공통(대시보드 크게 보기 · 참고 자료 크게 보기) — 여는 동안 body 의 다른 자식을 inert 로 막아 Tab · 읽기 프로그램이 뒤 페이지로 새지 않게,
     뒤 스크롤도 잠근다(사라진 스크롤 막대 폭은 padding 으로 채워 본문 폭 그대로 — 차트가 다시 그려지지 않게). 닫을 때 inert 를 먼저 풀고 초점을 원래 단추로.
     장 넘김 판의 inert(topics.js)는 main 안쪽이라 겹치지 않는다. 원래 inert 이던 것은 건드리지 않는다 */
  let layer = null;   // { win, last, sealed, close, … }
  function openLayer(win, focusEl, close) {
    if (layer) return;
    const last = document.activeElement, B = document.body, gap = innerWidth - document.documentElement.clientWidth;
    layer = { win, last, close, ov: B.style.overflow, pr: B.style.paddingRight };
    win.hidden = false;
    if (gap > 0) B.style.paddingRight = gap + 'px';
    B.style.overflow = 'hidden';
    focusEl && focusEl.focus({ preventScroll: true });
    layer.sealed = Array.from(B.children).filter(n => n !== win && !n.inert && !/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(n.tagName));
    layer.sealed.forEach(n => { n.inert = true; });
  }
  function closeLayer(win) {
    if (!layer || layer.win !== win) return false;   // 이미 닫혔으면 아무 일도 하지 않는다
    const L = layer; layer = null;
    win.hidden = true;
    L.sealed.forEach(n => { n.inert = false; });
    document.body.style.overflow = L.ov; document.body.style.paddingRight = L.pr;
    if (L.last && L.last.focus && L.last !== document.body) L.last.focus({ preventScroll: true });
    return true;
  }
  document.addEventListener('keydown', e => {
    if (!layer) return;
    if (e.key === 'Escape') { layer.close(); return; }
    // 창의 빈 곳을 눌러 초점이 body 로 나가 있을 때 — 뒤에서 장이 넘어가거나(topics.js) 굴러가지 않게
    if (!layer.win.contains(e.target) && /^(Arrow|Page|Home$|End$| $)/.test(e.key)) e.preventDefault();
  }, true);
  const modal = $('#demoModal');
  function openDemo(src) {
    const f = $('#demoFrame'); if (f.getAttribute('src') !== src) f.setAttribute('src', src);
    $('#demoNewTab').setAttribute('href', src);
    openLayer(modal, $('[data-close].iconbtn', modal), closeDemo);
    window.MOTION && window.MOTION.pauseAll();
  }
  function closeDemo() { if (closeLayer(modal) && window.MOTION && MOTION.resumeVisible) MOTION.resumeVisible(); }   // 보고 있던 영상은 이어서
  modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeDemo(); });
  /* (2026-12-23) 데모 안을 한 번 누르면 키 입력이 iframe 으로 가 「닫기 Esc」가 듣지 않았다 → 데모 문서에서도 Esc 를 받는다.
     데모 자신의 창(보이는 dialog · 달력 전체 화면)이 열려 있거나 입력 칸 안이면 그 Esc 는 데모 몫(두 번째 Esc 에 닫힘).
     무엇이 열려 있었는지는 데모가 닫기 전에(capture), 닫기는 데모 처리 뒤에(bubble · preventDefault 안 했을 때). 로컬 파일로 열어 접근이 막히면 예전 그대로 */
  $('#demoFrame').addEventListener('load', () => {
    try {
      const w = $('#demoFrame').contentWindow, d = w.document; if (w.__psjEsc) return; w.__psjEsc = true;
      let busy = false;
      const shown = n => n.getClientRects().length > 0;
      w.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        const t = e.target;
        busy = !!(t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) || d.documentElement.classList.contains('calfull-lock') ||
          Array.from(d.querySelectorAll('[role="dialog"]:not(#updPanel), [aria-modal="true"]')).some(shown);
      }, true);
      w.addEventListener('keydown', e => { if (e.key === 'Escape' && !busy && !e.defaultPrevented) closeDemo(); });
    } catch (err) {}
  });

  /* ------------------------------------------------------------ pillars */
  function shortTitle(id) { const p = R.projects.find(x => x.id === id); return p ? p.title.split(' — ')[0].replace(/\s*\([^()]*\)\s*$/, '') : id; }   /* (2026-11-22) 제목이 「핵심어 (세부 / 세부)」 꼴 — 링크엔 괄호 앞까지 */
  function renderPillars() {
    $('#pillarGrid').innerHTML = R.pillars.map(p => `
      <article class="pillar">
        <div class="ptop"><span class="pe" aria-hidden="true">${p.e || ''}</span><span class="pk">${p.k}</span></div>
        <h3>${p.h}</h3>
        <p>${p.p}</p>
        <ul class="proof">${p.proof.map(([v, u, k]) => `<li><span class="pv">${v}<small>${u}</small></span><span class="pl">${k}</span></li>`).join('')}</ul>
        ${p.ev.length ? `<div class="ev">사례 ${p.ev.map(id => `<a href="${linkOf(id)}">${shortTitle(id)}</a>`).join('')}</div>` : '<div class="ev">사례 <a href="#career">경력 — 거성디지털 · 이화에스엠피</a></div>'}
      </article>`).join('');
    $('#toolRow').innerHTML = R.tools.map(([h, list]) => `<div class="toolgrp"><h4>${h}</h4><div class="tools">${list.map(t => t[0] === '*' ? `<span class="hot">${t.slice(1)}</span>` : `<span>${t}</span>`).join('')}</div></div>`).join('');
    // 부수적인 스킬은 버튼 뒤에 숨겨 두고, 누르면 연한 작은 칩으로 펼친다
    const more = R.toolsMore, box = $('#toolMore');
    if (more && more.length && box) {
      const cnt = more.reduce((n, [, l]) => n + l.length, 0);
      $('#toolRow .toolgrp:last-child').insertAdjacentHTML('beforeend', `<button class="morebtn" id="toolMoreBtn" type="button" aria-expanded="false" aria-controls="toolMore">더 보기 <span>+${cnt}</span><i aria-hidden="true">▾</i></button>`);
      box.innerHTML = more.map(([h, list]) => `<div class="toolgrp"><h4>${h}</h4><div class="tools">${list.map(t => `<span>${t}</span>`).join('')}</div></div>`).join('');
      $('#toolMoreBtn').addEventListener('click', e => {
        const open = box.hidden; box.hidden = !open;
        e.currentTarget.setAttribute('aria-expanded', String(open));
        e.currentTarget.firstChild.textContent = open ? '접기 ' : '더 보기 ';
      });
    }
  }

  /* ------------------------------------------------------------ career */
  function ym(v) { const [y, mo] = v.split('.').map(Number); return y + (mo - 1) / 12; }
  function renderCareer() {
    /* (2026-10-17) 현 직장 막대 끝 = 오늘이 속한 달 — 머리말 「N년 N개월」(paintPeriods, 오늘 기준)과 같은 셈.
       예전엔 데이터 기준일(asOf)까지만 그려 막대 합이 머리말보다 한 달 짧았다 */
    const td = new Date(), now = td.getFullYear() + td.getMonth() / 12;
    const jobs = R.jobs, exp = R.experience || [];
    const all = [...jobs.map(j => ({ ...j, kind: 'job' })), ...exp.map(e => ({ ...e, kind: 'exp' }))];
    const t0 = 2016, t1 = Math.ceil(now + 0.1);
    const host = $('#gantt');
    const draw = () => {
      // 좁은 화면(휴대폰)은 가로 스크롤 없이 한 화면에 — 회사 이름 칸과 오른쪽 여백을 줄이고 연도는 2년 간격
      const cw = PRINTING ? PRINT_W.gantt : host.clientWidth;   // 인쇄는 종이 폭으로(PRINT_W)
      const narrow = cw < 600;
      const W = narrow ? Math.max(300, cw - 20) : Math.max(640, cw - 36), rowH = 30, m = narrow ? { l: 92, r: 66, t: 22, b: 8 } : { l: 150, r: 84, t: 22, b: 8 };
      const rows = [...all].sort((a, b) => ym(b.from) - ym(a.from));
      const roles = [];
      const H = m.t + rows.length * rowH + m.b;
      const X = t => m.l + (t - t0) / (t1 - t0) * (W - m.l - m.r);
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}` });
      for (let y = t0; y <= t1; y++) {
        s('line', { x1: X(y), x2: X(y), y1: m.t - 6, y2: H - m.b, style: 'stroke:var(--grid)' }, svg);
        if (y < t1 && (!narrow || y % 2 === 0)) txt(svg, X(y) + 3, 12, String(y), 'tick', 'start');
      }
      rows.forEach((r, k) => {
        const y = m.t + k * rowH;
        const a = ym(r.from), b = r.to ? ym(r.to) + 1 / 12 : now + 1 / 12;
        const years = b - a; const yy = Math.floor(years + 1e-6), mm = Math.round((years - yy) * 12);
        const col = r.now ? 'var(--accent)' : r.kind === 'exp' ? 'var(--rule-2)' : 'var(--ink-2)';
        const bw = Math.max(4, X(b) - X(a));
        const row = s('g', { class: 'grow-row' + (r.now ? ' is-now' : ''), 'data-co': r.co }, svg);
        s('rect', { x: 0, y: y + 2, width: W, height: rowH - 4, rx: 6, class: 'g-hl', style: 'fill:var(--accent-soft);opacity:0' }, row);
        txt(row, 0, y + 17, r.gantt || r.co, 'g-lab', 'start', r.kind === 'exp' ? 'fill:var(--ink-3);font-weight:500' : null);
        s('rect', { x: X(a), y: y + 7, width: bw, height: 14, rx: 3, class: 'g-bar', style: `fill:${col};opacity:${r.now ? 1 : .85}` }, row);
        if (r.now) {
          // 현 직장: 막대 위로 빛줄기가 주기적으로 스친다
          const cid = 'gclip' + k;
          s('rect', { x: X(a), y: y + 7, width: bw, height: 14, rx: 3 }, s('clipPath', { id: cid }, s('defs', {}, svg)));
          s('rect', { x: X(a) - 30, y: y + 5, width: 22, height: 18, class: 'gsweep', 'clip-path': `url(#${cid})`, style: `--gw:${bw + 60}px;fill:#fff;opacity:.55` }, row);
        }
        const per = txt(row, X(b) + 6, y + 18, `${yy ? yy + '년 ' : ''}${mm ? mm + '개월' : ''}`.trim(), 'g-sub', 'start');
        if (!narrow && r.role) roles.push({ row, r, a: X(a), per, y });
      });
      host.replaceChildren(svg);
      /* (2026-11-23 본인 「문맥, 기능상 시각화 추가로 찾아서 개선해줘」) 직무 글자 — 절 제목 · 바로 아래 인용(「팀장에서 실무자로 돌아온 이유」)은 역할의 흐름을
         말하는데 간트에는 회사 · 기간만 있었다. data.js role 원문 그대로(줄이지 않음), 「팀장」만 굵게. 넓은 칸(화면 · 인쇄 655)에서만 — 휴대폰은 바로 아래 카드에 직무가 있다.
         자리는 잰 폭으로: 막대 앞(오른쪽 맞춤)에 들어가면 거기, 아니면 기간 글자 뒤, 그래도 넘치면 빼고 읽기 프로그램 이름에만 */
      roles.forEach(({ row, r, a, per, y }) => {
        const t = s('text', { class: 'g-role', y: y + 18 }, row);
        String(r.role).split(/(팀장)/).forEach(part => { if (!part) return; const sp = s('tspan', part === '팀장' ? { class: 'g-rk' } : {}, t); sp.textContent = part; });
        let len = 0; try { len = t.getComputedTextLength(); } catch (e) {}
        if (!len) len = String(r.role).length * 11;   // 그려지지 않은 상태(숨은 판 등) — 글자 수로 어림
        if (a - 8 - len >= m.l + 6) { t.setAttribute('x', a - 8); t.setAttribute('text-anchor', 'end'); }
        else {
          let pw = 0; try { pw = per.getComputedTextLength(); } catch (e) {}
          const x0 = Number(per.getAttribute('x')) + (pw || 60) + 10;
          if (x0 + len <= W - 4) { t.setAttribute('x', x0); t.setAttribute('text-anchor', 'start'); } else t.remove();
        }
        row.dataset.role = r.role;
      });
      roles.length = 0;
      host.scrollLeft = host.scrollWidth; // 좁은 화면에서는 최근 경력이 먼저 보이게
      // 타임라인 ↔ 경력 카드 서로 강조
      $$('.grow-row', svg).forEach(g => {
        g.addEventListener('mouseenter', () => linkCareer(g.dataset.co, true));
        g.addEventListener('mouseleave', () => linkCareer(g.dataset.co, false));
        // (2026-11-25) 키보드 초점도 마우스와 같은 강조(web-design-guidelines 점검)
        g.addEventListener('focus', () => linkCareer(g.dataset.co, true));
        g.addEventListener('blur', () => linkCareer(g.dataset.co, false));
        // 회사 이름(행)을 누르면 아래 해당 경력 카드로 이동
        const card = $$('#jobs .job').find(j => j.dataset.co === g.dataset.co);
        if (!card) return;
        g.classList.add('go'); g.setAttribute('role', 'link'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', `${g.dataset.co} 경력 보기${g.dataset.role ? ' — ' + g.dataset.role : ''}`);
        const go = () => {
          /* (2026-12-23) 장 넘김에서는 창이 스크롤되지 않아 눌러도 아무 일이 없었다 — topics.js 가 받는 # 링크로 넘긴다 */
          if (document.documentElement.classList.contains('tabmode')) {
            if (!card.id) card.id = 'job-' + ($$('#jobs .job').indexOf(card) + 1);
            const a = document.createElement('a'); a.href = '#' + card.id; a.hidden = true;
            document.body.appendChild(a); a.click(); a.remove(); return;
          }
          const mastH = $('.mast').offsetHeight;
          scrollTo({ top: card.getBoundingClientRect().top + scrollY - mastH - 12, behavior: reduceMotion ? 'auto' : 'smooth' });
          card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
        };
        g.addEventListener('click', go);
        g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      });
    };
    draw(); observeWidth(host, draw);
    addEventListener('beforeprint', () => { PRINTING = true; draw(); });
    addEventListener('afterprint', () => { PRINTING = false; draw(); });
    function linkCareer(co, on) {
      $$('#gantt .grow-row').forEach(g => { g.classList.toggle('dim', on && g.dataset.co !== co); g.classList.toggle('on', on && g.dataset.co === co); });
      $$('#jobs .job').forEach(j => { j.classList.toggle('linked', on && j.dataset.co === co); j.classList.toggle('dimmed', on && j.dataset.co !== co); });
    }
    $('#jobs').addEventListener('mouseover', e => { const j = e.target.closest('.job'); if (j) linkCareer(j.dataset.co, true); });
    $('#jobs').addEventListener('mouseleave', () => linkCareer('', false));
    $('#jobs').innerHTML = jobs.map(j => `
      <article class="job${j.now ? ' is-now' : ''}" data-co="${j.co}">
        <div class="job-side">
          ${j.now ? '<span class="now">재직 중</span>' : ''}
          <div class="co" role="heading" aria-level="3">${j.co}<small>${j.sub}</small></div>
          <div class="per">${j.from} – ${j.to || '현재'}</div>
          <div class="role">${j.role}</div>
        </div>
        <div class="job-main">
          <p class="scope">${j.scope}</p>
          <div class="groups">${[...j.groups].sort((a, b) => /^성과/.test(a.h) - /^성과/.test(b.h)) /* 성과(결과)는 항상 오른쪽 */
            .map(g => `<div class="${/^성과/.test(g.h) ? 'g-result' : ''}"><h4>${g.h}</h4><ul>${g.items.map(i => `<li>${i}</li>`).join('')}</ul></div>`).join('')}</div>
          ${j.see ? `<div class="see">관련 사례 ${j.see.map(id => `<a href="${linkOf(id)}">${shortTitle(id)}</a>`).join(' · ')}</div>` : ''}
        </div>
      </article>`).join('');
    draw(); // 경력 카드가 생긴 뒤 다시 그려야 회사 이름 → 카드 이동이 연결된다
    const CN = R.careerNote, cn = $('#careerNote');
    if (CN && cn) { cn.hidden = false; cn.innerHTML = `<span class="cq">${CN.q}</span><p class="ca">“${CN.a}”</p><p class="cp">${CN.p}</p>`; }
  }

  /* ------------------------------------------------------------ archive */
  function renderArchive() {
    const A = R.archive; if (!A || !A.items || !A.items.length) return;
    const sec = $('#archive'); sec.hidden = false;
    $('#archive-lede').textContent = A.lede;
    $('#archiveNote').textContent = A.note || '';
    const grid = $('#archiveGrid');
    A.items.forEach(it => {
      /* (2026-09-27) 목록 칸은 같은 이름의 JPEG 사본을 쓴다 — 크롬은 PDF 로 저장할 때 WebP 를 무손실로 풀어 넣어 한 장에 0.7MB 씩 커진다
         (JPEG 는 그대로 들어간다). 크게 보기는 원본 WebP. JPEG 사본이 없으면 원본으로 되돌린다 */
      const thumb = it.src.replace(/\.webp$/i, '.jpg');
      const f = el('figure', { class: 'arc' }, `
        <button type="button" aria-label="${it.title} 크게 보기"><img src="${thumb}" alt="${it.alt || it.title}" loading="lazy" decoding="async">${it.kind ? `<span class="kind">${it.kind}</span>` : ''}</button>
        <figcaption><b>${it.title}</b><span>${[it.co, it.year].filter(Boolean).join(' · ')}</span>${it.caption ? `<p>${it.caption}</p>` : ''}</figcaption>`);
      const img = f.querySelector('img');
      img.addEventListener('error', () => {
        if (thumb !== it.src && !img.dataset.fallback) { img.dataset.fallback = '1'; img.src = it.src; return; }
        f.remove(); if (!grid.children.length) sec.hidden = true;
      });
      f.querySelector('button').addEventListener('click', () => openLightbox(it));
      grid.appendChild(f);
    });
  }
  const lb = $('#lightbox');
  function openLightbox(it) { $('#lbImg').src = it.src; $('#lbImg').alt = it.alt || it.title; $('#lbCap').textContent = `${it.title}${it.caption ? ' — ' + it.caption : ''}`; openLayer(lb, lbX, closeLightbox); }
  /* (2026-12-23) 닫기 단추 · 초점 · 뒤 페이지 잠금 — 보이는 닫기 단추가 없었고, 초점이 뒤에 남아 → 키에 장이 넘어가고 휠에 본문이 굴러갔다. 단추는 여기서 만들어 옛 시안에서도 같다.
     누를 것이 하나뿐이라 Tab 은 닫기 단추에 머문다. 아무 데나 누르면 닫히는 것은 그대로 */
  const lbX = lb.appendChild(el('button', { type: 'button', class: 'iconbtn lb-x' }, '닫기 <kbd>Esc</kbd>'));
  function closeLightbox() { closeLayer(lb); }
  lb.addEventListener('click', closeLightbox);
  lb.addEventListener('keydown', e => { if (e.key === 'Tab') e.preventDefault(); });

  /* ------------------------------------------------------------ beliefs · facts */
  function renderRest() {
    /* (2026-11-23 본인 「문맥, 기능상 시각화 추가로 찾아서 개선해줘」) 근거 칩이 그 사례로 이어지게 — data.js beliefs[].to · scores.items[].ev[].to 가 있을 때만 링크.
       모양은 그대로(바탕 · 글자색), 「사례 →」 링크처럼 화살표 · 밑줄만. 장 넘김은 topics.js 가 # 링크를 받아 그 판 · 그 장으로 */
    $('#beliefList').innerHTML = R.beliefs.map(b => `<article class="belief"><span class="q" aria-hidden="true">“</span><div><h3>${b.h}</h3><p>${b.p}</p>${b.ev ? (b.to ? `<a class="bev ev-link" href="${b.to}">${b.ev}<span class="ev-ar" aria-hidden="true">→</span></a>` : `<span class="bev">${b.ev}</span>`) : ""}</div></article>`).join('');
    const F = R.facts;
    const sec = (h, list) => `<section><h3>${h}</h3><dl>${list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>`;
    $('#factGrid').innerHTML = (F.seeking && F.seeking.length ? sec('찾고 있는 자리', F.seeking) : '') + sec('자격', F.certs) + sec('학력 · 교육', F.edu) + sec('기타', F.etc);
    const fa = $('#f-asof'); if (fa) fa.textContent = R.config.asOf;
    // 바닥 줄(© · 메일 · 전화 · 이력서 PDF)은 paintContact() 가 그린다(2026-12-06 — 연락처 가리기 ↔ 보기로 다시 그리게)
  }

  /* ------------------------------------------------------------ 직무점수 */
  function renderScores() {
    const Sc = R.scores; if (!Sc) return;
    $('#scores-h').textContent = Sc.title; $('#scores-note').textContent = Sc.note;
    const C = 2 * Math.PI * 52;
    $('#scoreGrid').innerHTML = Sc.items.map(it => `
      <article class="score">
        <div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="rt"/><circle cx="60" cy="60" r="52" class="rv" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - it.v / 100)}"/></svg>
          <div class="rn"><span class="shine" data-roll-from="0" data-roll-to="${it.v}">${it.v}</span><small>점</small></div></div>
        <div class="sb"><h4>${it.k}</h4><p>${it.why}</p><ul>${it.ev.map(e => e && e.to ? `<li class="has-link"><a class="ev-link" href="${e.to}">${e.t}<span class="ev-ar" aria-hidden="true">→</span></a></li>` : `<li>${e && e.t ? e.t : e}</li>`).join('')}</ul></div>
      </article>`).join('');
    onFirstView($('#scoreGrid'), () => {
      $$('.score .rv').forEach((c, i) => c.animate?.([{ strokeDashoffset: C }, { strokeDashoffset: c.style.strokeDashoffset }], { duration: 1300, delay: i * 150, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
      rollNumbers($('#scoreGrid'));
    }, 0.3);
  }

  /* ------------------------------------------------------------ ticker */
  function renderTicker() {
    const T = R.ticker; if (!T || !T.length) return;
    const item = t => `<span class="tk-item"><span aria-hidden="true">${t[0]}</span>${t[1]} <b>${t[2]}</b></span>`;
    const once = T.map(item).join('<span class="tk-sep" aria-hidden="true">·</span>');
    $('#tkTrack').innerHTML = `<span class="tk-run">${once}<span class="tk-sep" aria-hidden="true">·</span></span><span class="tk-run" aria-hidden="true">${once}<span class="tk-sep">·</span></span>`;
    /* (2026-09-28) 띠 앞 날짜 = 데이터 기준일(R.config.asOf).
       예전(09-19)엔 「LIVE + 보는 날(오늘)」이었는데, 숫자가 실시간처럼 읽혀 기준일로 바꿨다 */
    paintLiveDate();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) paintLiveDate(); });
  }

  function paintLiveDate() {
    const el = $('#tkAsOf'); if (!el) return;
    const ymd = String(R.config.asOf || '').slice(2).replace(/-/g, '.');
    if (!ymd || el.textContent === ymd) return;
    el.textContent = ymd;
    const chip = el.closest('.tk-live');
    if (chip) chip.title = '대시보드 데이터 기준일 ' + R.config.asOf;
  }


  /* ------------------------------------------------------------ 기간 자동 계산
     "입사 후 N개월" · "N년 N개월" 을 손으로 고치지 않도록 오늘 날짜로 채운다.
     · 근속 = 입사월로부터 지난 개월(경과)
     · 성과 기간(span) = 입사월부터 데이터 마지막 달까지(양 끝 포함) — 오늘 날짜와 상관없음(2026-12-23, 성과 추이 제목)
     · 총 경력 = jobs 의 각 구간을 시작월·종료월 포함으로 더한 값 (experience 는 제외) */
  function ym2n(s) { if (!s) return null; const m = String(s).match(/([0-9]{4})[^0-9]([0-9]{1,2})/); return m ? (+m[1]) * 12 + (+m[2]) : null; }
  function fmtMonths(m) { const y = Math.floor(m / 12), r = m % 12; return r ? y + '년 ' + r + '개월' : y + '년'; }
  function paintPeriods() {
    const d = new Date(), today = d.getFullYear() * 12 + (d.getMonth() + 1);
    const cur = (R.jobs || []).find(j => j.now) || (R.jobs || [])[0];
    const tenure = cur ? Math.max(0, today - ym2n(cur.from)) : 0;
    let total = 0;
    (R.jobs || []).forEach(j => {
      const f = ym2n(j.from); if (f == null) return;
      const t = j.now || !j.to ? today : ym2n(j.to);
      if (t != null && t >= f) total += t - f + 1;
    });
    const txt = { tenure: tenure + '개월', span: (S.months.length - tenureIdx) + '개월', career: fmtMonths(total) };
    document.querySelectorAll('[data-auto]').forEach(el => { const v = txt[el.dataset.auto]; if (v) el.textContent = v; });
    if (total) R.profile.career = '경력 ' + txt.career;
  }

  /* ------------------------------------------------------------ 움직임 예산
     장식 애니메이션(숫자 반짝임 · 띠 쓸림 · 점 깜빡임 · 띠배너 흐름)은 (2026-11-26 부터) 한 번만 돌고 쉰다
     (본인 「장식 애니메이션은 한 번만 돌고 멈추게 — 최종적으로 자연스러운 관점으로」 · style.css 맨 끝 「장식 애니메이션은 한 번만」).
       · 화면 밖에서는 시작 전 그대로 멈춰 두었다가 화면에 들어올 때 그 한 번을 보여 주고
       · 다른 탭을 보고 있으면 멈춘다.
     이름은 예전 그대로 LOOPERS — 이제 끝없이 도는 것은 없다(fx-audit 「endless」가 0 인지 본다). */
  const LOOPERS = '.shine, .pulse, .job.is-now, .job-side .now, .gsweep, .gi-sweep, .mp-group.g-live i, .tk-track';
  function wireAnimBudget() {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('anim-idle', !e.isIntersecting)), { rootMargin: '150px 0px' });
      $$(LOOPERS).forEach(n => io.observe(n));
      // 장 넘김 판 끝 「다음 주제」 띠의 화살표 — topics.js 가 켤 때 만든다. 그 띠에 닿았을 때 두 번 밀어 보인다
      document.addEventListener('tm:ready', () => $$('.tm-end-a svg').forEach(n => io.observe(n)));
    }
    const hold = () => document.documentElement.classList.toggle('anim-hold', document.hidden);
    document.addEventListener('visibilitychange', hold); hold();
    // 띠배너가 한 바퀴를 마치면(처음 자리 — 둘째 묶음이 첫 자리에 온 모습과 같다) 움직임을 떼고 손으로 옆으로 밀어 볼 수 있게
    const tk = $('.ticker');
    if (tk) tk.addEventListener('animationend', e => { if (e.target.classList.contains('tk-track')) tk.classList.add('tk-done'); });
  }
  /* (2026-11-26) 다시 보기 — 한 번 돌고 쉰 장식은 그 카드에 마우스를 올리면 처음부터 한 번 더(끝난 것만 · 도는 중이면 그대로).
     CSS :hover 에서 애니메이션 이름을 바꾸는 방식은 마우스를 뗄 때 원래 이름으로 돌아가며 한 번 더 돌아서 쓰지 않는다.
     fx.js 의 테두리 빛(fxBeam) · 흐르는 글자(fxFlow), 장 넘김 첫 방문 카드의 안내 그림(pg…)도 여기서.
     마우스만 · 동작 줄이기면 애니메이션이 없어 아무것도 안 한다. 숫자 반짝임처럼 기다림(delay)이 있는 것은 기다림을 건너뛴다 */
  const REPLAY_HOSTS = '.mp, .hk .kpi, .rs-lead, .score, .gcard, .job, .grow-row, .fx-beam, .thesis, .pg-ways li';
  const REPLAY_NAMES = /^(shine|twinkle|jobsweep|nowpulse|gsweep|gisweep|fxBeam|fxFlow|pg[A-Z]\w*)$/;
  function wireReplay() {
    if (!Element.prototype.getAnimations) return;
    document.addEventListener('pointerover', e => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const host = e.target.closest && e.target.closest(REPLAY_HOSTS);
      if (!host || (e.relatedTarget && host.contains(e.relatedTarget))) return;   // 카드 안에서 움직인 것은 빼고, 밖에서 들어올 때만
      host.getAnimations({ subtree: true }).forEach(a => {
        if (a.playState !== 'finished' || !REPLAY_NAMES.test(a.animationName || '')) return;
        try { a.currentTime = a.effect.getTiming().delay || 0; a.play(); } catch (err) {}
      });
    }, { passive: true });
  }
  /* (2026-11-26) 본문 바로가기(index.html 맨 앞 .skip) — 키보드 첫 Tab 에 보이고, 누르면 상단 메뉴를 건너뛰어 본문(<main>)으로 초점.
     주소에 #main 을 남기지 않는다 — 장 넘김(topics.js) · 방문 분석(track.js)이 #영문 주소를 주제 · 절 이름으로 읽는다.
     스크롤판은 맨 위(첫 화면)로, 장 넘김은 지금 장 그대로 — 다음 Tab 은 지금 장의 첫 링크(다른 장은 inert 라 건너뜀) */
  function wireSkip() {
    const a = $('.skip'), main = $('main'); if (!a || !main) return;
    a.addEventListener('click', e => {
      e.preventDefault();
      if (!document.documentElement.classList.contains('tabmode')) scrollTo({ top: 0, behavior: 'auto' });
      // 초점을 받을 동안만 tabindex — 늘 달아 두면 본문 아무 데나 마우스로 누를 때마다 <main> 이 초점을 가져간다
      main.setAttribute('tabindex', '-1'); main.focus({ preventScroll: true });
      main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true });
    });
  }
  /* (2026-12-23) 장 넘김 — 넘긴 뒤 읽기 프로그램에 「성과 추이, 전체 30장 중 6장」. 연달아 넘기면 마지막 장만. topics.js 는 프리랜서판과 바이트 공유라 그 이벤트(tm:nav)만 듣는다 */
  function wireDeckSay() {
    let t = 0;
    document.addEventListener('tm:nav', () => {
      clearTimeout(t);
      t = setTimeout(() => { const i = window.TopicsDeck && TopicsDeck.info && TopicsDeck.info(); if (i) say(`${i.label}, 전체 ${i.total}장 중 ${i.at + 1}장`); }, 900);
    });
    document.addEventListener('tm:stop', () => { clearTimeout(t); say(''); });
  }
  /* ------------------------------------------------------------ chrome */
  function wireChrome() {
    const root = document.documentElement; const label = $('#themeLabel');
    const names = { system: '자동', light: '라이트', dark: '다크' };
    const cur = () => root.getAttribute('data-theme') || 'system';
    /* (2026-12-21 axe label-content-name-mismatch · WCAG 2.5.3) 접근성 이름에 보이는 글자(「다크」 등)를 넣는다 — 예전 고정 이름 「화면 테마 바꾸기」에는 없었다 */
    const nameBtn = t => { const b = $('#themeBtn'); if (b) b.setAttribute('aria-label', `화면 테마 바꾸기 — 지금 ${names[t]}`); };
    label.textContent = names[cur()]; nameBtn(cur());
    /* (2026-11-28 본인 「다크 모드를 기본 화면으로 하고 밝기를 직접 조정」 → 「셋 다 적용」) 테마 단추 = 작은 창 — 테마(다크 · 라이트 · 자동) + 다크 바탕 밝기 4단계.
       예전엔 누를 때마다 자동 → 라이트 → 다크로 돌았다. 단추를 더하지 않아 상단 바 · 장 넘김 GNB 배치는 그대로.
       저장 psj-theme = dark · light · system(없으면 다크 — 머리 스크립트), psj-dim = 0 · 2 · 3(1 기본은 지움). 밝기는 html[data-dim](style.css 「다크 바탕 밝기 4단계」).
       테마를 바꿀 때는 예전처럼 고른 칸에서 원이 퍼지고(fx.js themeSwap), 밝기는 바로. 창 안 키는 창에서 멈춰 장 넘김 방향키 · Space 와 겹치지 않는다 */
    const DIM = ['어둡게', '기본', '밝게', '더 밝게'], PAPER = ['#05080d', '#0a1019', '#131b27', '#1b2431'];
    const sysDark = matchMedia('(prefers-color-scheme: dark)');
    const dimOf = () => { const v = +(root.getAttribute('data-dim') || 1); return v >= 0 && v <= 3 ? v : 1; };
    const darkNow = () => cur() === 'dark' || (cur() === 'system' && sysDark.matches);
    const store = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e2) {} };
    const tBtn = $('#themeBtn');
    const pop = document.createElement('div');
    pop.className = 'theme-pop'; pop.id = 'themePop'; pop.hidden = true;
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '화면 테마 · 바탕 밝기');
    pop.innerHTML = '<p class="tp-h" id="tpThemeH">화면 테마</p>'
      + '<div class="tp-seg" role="group" aria-labelledby="tpThemeH">' + ['dark', 'light', 'system'].map(t => `<button type="button" data-t="${t}" aria-pressed="false">${names[t]}</button>`).join('') + '</div>'
      + '<p class="tp-h"><label for="tpDim">바탕 밝기</label><small id="tpDimNote">다크 화면</small></p>'
      + '<input type="range" id="tpDim" min="0" max="3" step="1">'
      + '<div class="tp-ticks" aria-hidden="true">' + DIM.map(n => `<span>${n}</span>`).join('') + '</div>';
    document.body.appendChild(pop);
    const range = $('#tpDim', pop), note = $('#tpDimNote', pop);
    tBtn.setAttribute('aria-haspopup', 'dialog'); tBtn.setAttribute('aria-expanded', 'false'); tBtn.setAttribute('aria-controls', 'themePop');
    const syncMeta = () => { const t = cur(), pc = PAPER[dimOf()]; $$('meta[name="theme-color"]').forEach(m => { m.content = t === 'light' ? '#f3f5f9' : (t === 'dark' || /dark/.test(m.media)) ? pc : '#f3f5f9'; }); };
    const sync = () => {
      const t = cur(), d = dimOf(), dk = darkNow();
      label.textContent = names[t]; nameBtn(t);
      $$('[data-t]', pop).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === t)));
      range.value = d; range.disabled = !dk; range.setAttribute('aria-valuetext', DIM[d]);
      note.textContent = dk ? DIM[d] : '다크에서만';
      pop.classList.toggle('tp-light', !dk);
      $$('.tp-ticks span', pop).forEach((s, i) => s.classList.toggle('on', i === d));
      syncMeta();
    };
    const place = () => {
      const r = tBtn.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight, m = 8;
      let left, top;
      if (root.classList.contains('tm-wide')) { const g = tBtn.closest('.mast'); left = (g ? g.getBoundingClientRect().right : r.right) + m; top = r.bottom - ph; }   // 장 넘김 넓은 화면 — 왼쪽 GNB 바깥, 단추 높이에 맞춰
      else { left = r.right - pw; top = r.bottom + m; if (top + ph > innerHeight - m) top = r.top - ph - m; }
      pop.style.left = Math.round(Math.min(Math.max(m, left), innerWidth - pw - m)) + 'px';
      pop.style.top = Math.round(Math.min(Math.max(m, top), innerHeight - ph - m)) + 'px';
    };
    const openPop = () => { sync(); pop.hidden = false; tBtn.setAttribute('aria-expanded', 'true'); place(); const on = $('[data-t][aria-pressed="true"]', pop); (on || $('[data-t]', pop)).focus({ preventScroll: true }); };
    const closePop = refocus => { if (pop.hidden) return; pop.hidden = true; tBtn.setAttribute('aria-expanded', 'false'); if (refocus) tBtn.focus({ preventScroll: true }); };
    tBtn.addEventListener('click', () => { pop.hidden ? openPop() : closePop(); });
    pop.addEventListener('click', e => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      const next = b.dataset.t; if (next === cur()) return;
      const apply = () => {
        if (next === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', next);
        store('psj-theme', next);   // 「자동」도 적는다 — 안 적으면 다음에 다크로 시작한다
        sync();
        window.MOTION && window.MOTION.redrawAll();
      };
      // (2026-11-23) 고른 칸에서 원이 퍼지며 바뀐다(assets/fx.js themeSwap — View Transitions 가 없거나 효과를 끄면 바로 바뀜)
      if (window.FX && window.FX.themeSwap) window.FX.themeSwap(apply, b); else apply();
    });
    /* (2026-12-23) 뒤로 가기로 되살아난 화면(bfcache)은 머리 스크립트가 다시 돌지 않는다 — EN 에서 바꾼 테마 · 밝기를 다시 읽는다 */
    addEventListener('pageshow', e => {
      if (!e.persisted) return;
      let t = null, d = null; try { t = localStorage.getItem('psj-theme'); d = localStorage.getItem('psj-dim'); } catch (err) { return; }
      if (t === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t === 'light' ? 'light' : 'dark');
      if (/^[023]$/.test(d || '')) root.setAttribute('data-dim', d); else root.removeAttribute('data-dim');
      sync();
    });
    range.addEventListener('input', () => {
      const v = +range.value;
      if (v === 1) root.removeAttribute('data-dim'); else root.setAttribute('data-dim', String(v));
      store('psj-dim', v === 1 ? null : String(v));
      sync();
    });
    pop.addEventListener('keydown', e => { if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); });   // 장 넘김 키(← → Space)와 겹치지 않게
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { e.stopPropagation(); closePop(true); } }, true);
    // 바깥 누름 → 닫기. 테마 전환 0.7초(fx-vt — 화면이 사진으로 덮여 무엇을 눌러도 html 로 잡힘) 동안은 닫지 않는다(연달아 고를 때 창이 닫히던 것)
    document.addEventListener('pointerdown', e => { if (!pop.hidden && !root.classList.contains('fx-vt') && !pop.contains(e.target) && !tBtn.contains(e.target)) closePop(); }, true);
    pop.addEventListener('focusout', e => { if (!pop.hidden && e.relatedTarget && !pop.contains(e.relatedTarget) && e.relatedTarget !== tBtn) closePop(); });
    addEventListener('resize', () => closePop());
    document.addEventListener('tm:nav', () => closePop());
    document.addEventListener('tm:mode', () => closePop());
    (sysDark.addEventListener ? sysDark.addEventListener('change', sync) : sysDark.addListener(sync));
    sync();
    /* (2026-09-26) 인쇄 전 지연 로딩 이미지(참고 자료 · 대시보드 썸네일)를 먼저 받는다.
       맨 위에서 바로 「PDF」를 누르면 아직 안 받은 이미지가 빈 회색 칸으로 찍히던 것 방지.
       다 받았으면 바로, 아니면 최대 2.5초 기다렸다가 인쇄 창을 연다 */
    const loadLazy = () => {
      const imgs = $$('img[loading="lazy"]');
      imgs.forEach(i => { i.loading = 'eager'; });
      return Promise.all(imgs.filter(i => !i.complete).map(i => new Promise(r => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); })));
    };
    /* (2026-11-05) 저장되는 PDF 파일 이름 — 크롬은 문서 제목을 기본 파일 이름으로 쓴다. 「전체 PDF」 · 「요약 PDF」가 같은 이름(「박성준 · Growth Report 2026」)으로
       저장돼 받는 쪽에서 구분이 안 되던 것 → 인쇄하는 동안만 「박성준_포트폴리오_전체(요약)_YYYYMM」으로 바꾸고 끝나면 되돌린다(Ctrl+P 도 beforeprint 로 같다) */
    const baseTitle = document.title;
    const printTitle = () => {
      const d = new Date(), ymd = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0');
      document.title = `박성준_포트폴리오_${document.body.classList.contains('print-short') ? '요약' : '전체'}${SHARE ? '_연락처제외' : ''}_${ymd}`;
    };
    addEventListener('beforeprint', printTitle);
    addEventListener('afterprint', () => { document.title = baseTitle; });
    const printAll = done => {
      const go = () => { printTitle(); window.print(); if (done) setTimeout(done, 1500); };   // done: afterprint 가 오지 않는 브라우저 대비
      const pend = loadLazy();
      if (!$$('img').some(i => !i.complete)) return go();
      document.documentElement.classList.add('is-preparing');
      Promise.race([pend, new Promise(r => setTimeout(r, 2500))]).then(() => { document.documentElement.classList.remove('is-preparing'); go(); });
    };
    addEventListener('beforeprint', loadLazy);   // Ctrl+P 로 바로 인쇄할 때도 가능한 만큼 받아 둔다
    /* (2026-12-07) 본판 index.html 의 「요약 · 전체 PDF」는 이제 미리 만든 가로 PDF 로 가는 링크(<a>)라 인쇄 창을 열지 않는다 — 아래 인쇄 동작은
       단추(<button>)가 남은 옛 시안(topics.html · toggle.html)에서만 붙는다. Ctrl+P 인쇄(세로 A4 · style.css @media print)는 그대로 */
    const pb = $('#printBtn');
    if (pb && pb.tagName === 'BUTTON') pb.addEventListener('click', () => printAll());
    /* (2026-09-20) 요약 인쇄 — 전체 리포트는 A4 22장이라 메일로 보내기 무겁다.
       누르면 첫 화면 · 결정적 수치 · 역량 · 경력 · 연락처만 남겨 11장으로 줄인다.
       (2026-09-26) 첫 화면 3분할 · 인쇄 정리 후 전체 18장 · 요약 7장 */
    const sb = $('#shortBtn');
    /* (2026-09-26) 누르면 요약 모드만 켜지고 화면에는 변화가 없어 고장 난 것처럼 보였다 —
       이제 누르면 바로 요약본으로 인쇄 창을 띄우고, 끝나면 전체로 되돌린다. */
    if (sb && sb.tagName === 'BUTTON') sb.addEventListener('click', () => {
      document.body.classList.add('print-short');
      const off = () => { document.body.classList.remove('print-short'); removeEventListener('afterprint', off); };
      addEventListener('afterprint', off);
      printAll(off);
    });
    document.addEventListener('click', async e => {
      const b = e.target.closest('.chip.brief'); if (!b) return;
      const span = b.querySelector('span'), v = briefText(); let ok = false;
      try { await navigator.clipboard.writeText(v); ok = true; } catch (err) { ok = copyOld(v); }
      const t = ok ? '복사했습니다' : '복사가 막혔습니다';
      span.textContent = t; say(ok ? '추천 요약을 복사했습니다' : t);
      clearTimeout(b._t); b._t = setTimeout(() => { span.textContent = '추천 요약 복사'; }, 1800);
    });
    document.addEventListener('click', async e => {
      const b = e.target.closest('[data-copy]'); if (!b) return;
      /* (2026-12-23) 처음 글자는 한 번만 기억(빠르게 두 번 누르면 「복사됨」으로 굳었다). 클립보드가 막힌 앱 안 브라우저는 옛 방식으로 한 번 더, 그래도 안 되면 주소를 보여 준 채 둔다 */
      const span = b.querySelector('span'), old = b.dataset.label || (b.dataset.label = span.textContent), v = b.dataset.copy;
      clearTimeout(b._t);
      let ok = false;
      try { await navigator.clipboard.writeText(v); ok = true; } catch (err) { ok = copyOld(v); }
      clearTimeout(b._t);
      span.textContent = ok ? '복사됨' : v; b.classList.toggle('shown', !ok);
      say(ok ? '이메일 주소를 복사했습니다' : `복사가 막혀 있습니다. 주소는 ${v}`);
      if (ok) b._t = setTimeout(() => { span.textContent = old; }, 1600);
    });
    const copyOld = v => {
      const a = document.activeElement, t = el('textarea', { readonly: '', 'aria-hidden': 'true', style: 'position:fixed;left:-999px;top:0;opacity:0' });
      t.value = v; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (err) {}
      t.remove(); if (a && a.focus) a.focus({ preventScroll: true });
      return ok;
    };
    const links = $$('.mast nav a'); const secs = links.map(a => $(a.getAttribute('href')));
    const mast = $('.mast');
    // 메뉴 이동: 고정 헤더 높이(좁은 화면에서는 두 줄)를 빼고 섹션 제목이 바로 보이는 위치로
    /* (2026-09-26) 넓은 화면인데 메뉴가 두 줄로 접히면(글자 폭이 넓은 맑은 고딕 등) 첫 화면이 그만큼 밀린다 —
       그때만 이름 옆 꼬리표를 숨기고 버튼 여백을 줄여 한 줄로 되돌린다 */
    const setMastH = () => {
      mast.classList.remove('tight', 'tight2');
      /* (2026-12-06) 그래도 두 줄이면 「연락처 가리기」 글자까지 뺀다(.tight2 — 아이콘만, style.css 맨 끝). 장 넘김 넓은 화면(세로 GNB)은 늘 붙지만 거기선 원래 아이콘만 */
      if (innerWidth > 1100 && mast.offsetHeight > 64) { mast.classList.add('tight'); if (mast.offsetHeight > 64) mast.classList.add('tight2'); }
      const v = mast.offsetHeight + 'px', rs = document.documentElement.style;
      if (rs.getPropertyValue('--mast-h') !== v) { rs.setProperty('--mast-h', v); dispatchEvent(new Event('psj-masth')); }
    };
    /* (2026-11-21) 창을 줄여 장 넘김(넓은 화면 — 상단 바가 왼쪽 세로 막대) → 세로 흐름으로 바뀌는 순간에는 막대 높이(창 높이)를 재서
       --mast-h 가 700px 로 남았다 → 대시보드 절 높이(창 높이 − 상단 바)가 최소 380px 로 눌림. topics.js 가 배치를 바꾼 다음 프레임에 한 번 더 잰다 */
    setMastH(); addEventListener('resize', () => { setMastH(); requestAnimationFrame(() => requestAnimationFrame(setMastH)); });
    /* (2026-11-22) 장 넘김 중 창 크기를 바꾸면 세로 막대 높이(650px)를 재 두고, 그대로 「스크롤로 보기」로 바꾸면(창 크기 그대로라 resize 없음)
       --mast-h 가 남아 대시보드 절이 380px 최소로 잡혀 데모가 판 폭 가득 커지고 절이 아래로 늘었다 — 상단 바 크기가 바뀔 때마다 다시 잰다(rAF 로 미뤄 고리 경고 없음) */
    if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(setMastH)).observe(mast);
    /* (2026-10-31) 상단 바 접기 · 오른쪽 목차 레일 — 본인 「GNB 를 화면을 내리면 우측으로」
       · 아래로 내리면 상단 바를 위로 접고(휴대폰 두 줄 약 92px = 390×664 화면의 14%), 위로 조금 올리면 다시 내린다. 접혀도 아래 진행 막대(2px)는 남는다
       · PC(861px 이상 · 높이 501px 이상)는 첫 화면을 지나면 오른쪽 끝에 세로 목차(섹션 점 · 지금 섹션 이름)가 나온다(style.css .rail)
       · 첫 화면 근처 · 상단 바에 키보드 초점이 있을 때는 접지 않는다 */
    const railMQ = matchMedia('(min-width: 861px) and (min-height: 501px)');
    const th = () => innerHeight * (railMQ.matches ? 0.8 : 0.6);   // 이보다 위(첫 화면)에서는 접지 않고 레일도 숨긴다
    const rail = el('nav', { class: 'rail', 'aria-label': '섹션 목차' },
      links.map(a => `<a href="${a.getAttribute('href')}"><span class="rl">${a.textContent.trim()}</span><i aria-hidden="true"></i></a>`).join(''));
    document.body.appendChild(rail);
    const rlinks = $$('a', rail);
    /* (2026-11-05) 맨 위로 단추 — 본인 「최상단 이동 버튼을 우측 하단에 작고 톤앤매너 맞게 · 모바일 최적화도」(style.css .totop).
       PC 는 첫 화면을 지나면 계속 보이고, 상단 바가 접히는 폭(휴대폰)은 읽는 동안 본문을 가리지 않게 위로 올릴 때 · 페이지 끝에서만(아래 hideBar) */
    const toTop = el('button', { class: 'totop', type: 'button', 'aria-label': '맨 위로', title: '맨 위로' }, ICON.top);
    document.body.appendChild(toTop);
    toTop.addEventListener('click', e => {
      scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      try { history.replaceState(null, '', '#top'); } catch (err) {}
      if (!e.detail) $('.mast .id').focus({ preventScroll: true });   // 키보드로 눌렀으면 초점도 맨 위(이름)로
    });
    /* (2026-12-14 본인 「스크롤로 보기에서도 위 GNB 가 밑으로 드래그했을 때 안 줄여지게 하고 접었다 피는 버튼으로」) 상단 바는 내려도 저절로 접히지 않는다.
       첫 화면을 지나면 상단 바 오른쪽 아래에 걸린 작은 탭(.mast-fold)이 나오고, 누르면 접기 · 펴기(고른 상태는 localStorage psj-mast-fold 에 — 새로 열어도 유지).
       접어도 첫 화면 근처로 올라오면 펼쳐 보인다(위쪽에 빈 띠가 남지 않게). 장 넘김(.tabmode)에서는 이 탭을 숨긴다 — 넓은 장 넘김은 왼쪽 메뉴 접기(wireGnbFold) */
    let mastFold = false;
    try { mastFold = localStorage.getItem('psj-mast-fold') === '1'; } catch (err) {}
    const foldBtn = el('button', { class: 'mast-fold', type: 'button', 'data-fold': 'mast' }, '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span>');
    mast.appendChild(foldBtn);
    const paintFold = () => {
      foldBtn.setAttribute('aria-expanded', String(!mastFold));
      foldBtn.setAttribute('aria-label', mastFold ? '상단 메뉴 펴기' : '상단 메뉴 접기');
      foldBtn.title = mastFold ? '상단 메뉴 펴기' : '상단 메뉴 접기';
      foldBtn.lastChild.textContent = mastFold ? '메뉴' : '접기';
    };
    paintFold();
    /* (2026-12-14 본인 「장으로 보기 할 때 좌측 GNB 접었다 필 수 있으면 좋겠어」) 넓은 장 넘김(html.tm-wide)의 왼쪽 메뉴 접기 · 펴기.
       접으면 html.gnb-folded — style.css 가 --gnb-w 를 0 으로 바꿔 장(main)이 화면 폭 전체가 되고, 메뉴는 왼쪽 밖으로 밀려난다. 장 폭이 바뀌므로
       resize 신호를 한 번 보내 topics.js 가 장을 다시 나눈다(topics.js 는 프리랜서판과 바이트 공유라 손대지 않음). 고른 상태는 localStorage psj-gnb-fold.
       접힌 동안 넘기기는 휠 · 방향키 · 끌기 · 가장자리 화살표 그대로, 왼쪽 위 탭(.gnb-fold)으로 다시 편다. 좁은 장 넘김 · 스크롤판에서는 탭이 없다 */
    let gnbFold = false;
    try { gnbFold = localStorage.getItem('psj-gnb-fold') === '1'; } catch (err) {}
    const gnbBtn = el('button', { class: 'gnb-fold', type: 'button', 'data-fold': 'gnb' }, '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 4l-4 4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span>메뉴</span>');
    document.body.appendChild(gnbBtn);
    const paintGnb = () => {
      root.classList.toggle('gnb-folded', gnbFold);
      gnbBtn.setAttribute('aria-expanded', String(!gnbFold));
      gnbBtn.setAttribute('aria-label', gnbFold ? '왼쪽 메뉴 펴기' : '왼쪽 메뉴 접기');
      gnbBtn.title = gnbFold ? '왼쪽 메뉴 펴기' : '왼쪽 메뉴 접기';
    };
    paintGnb();
    gnbBtn.addEventListener('click', () => {
      gnbFold = !gnbFold;
      try { gnbFold ? localStorage.setItem('psj-gnb-fold', '1') : localStorage.removeItem('psj-gnb-fold'); } catch (err) {}
      paintGnb();
      if (root.classList.contains('tm-wide')) requestAnimationFrame(() => dispatchEvent(new Event('resize')));   // 장 폭이 바뀜 → 다시 나누기
    });
    // 섹션으로 갈 때 — 상단 바를 접어 둔 채 첫 화면 아래로 가면 바 높이를 빼지 않는다(빼면 섹션 위에 빈 띠가 남는다)
    const goY = t => {
      const raw = t.getBoundingClientRect().top + scrollY - 8;
      const hides = mastFold && raw >= th();
      return Math.max(0, hides ? raw : raw - mast.offsetHeight);
    };
    links.concat(rlinks).forEach(a => a.addEventListener('click', e => {
      const t = $(a.getAttribute('href')); if (!t) return;
      e.preventDefault();
      const y = a.getAttribute('href') === '#top' ? 0 : goY(t);
      scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
      try { history.replaceState(null, '', a.getAttribute('href')); } catch (err) {}
      /* (2026-12-23) 키보드로 골랐으면(e.detail 0) 초점도 그 절로 — 메뉴에 남아 다음 Tab 이 본문이 아니라 다음 메뉴로 갔다. tabindex 는 초점이 있는 동안만(wireSkip 과 같은 방식) */
      if (e.detail) return;
      if (a.getAttribute('href') === '#top') { $('.mast .id').focus({ preventScroll: true }); return; }
      t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
      t.addEventListener('blur', () => t.removeAttribute('tabindex'), { once: true });
    }));
    // 왼쪽 위 이름(박성준 · 그로스 마케터)을 누르면 맨 위로
    $('.mast .id').addEventListener('click', e => {
      e.preventDefault(); scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      try { history.replaceState(null, '', '#top'); } catch (err) {}
    });
    let lastC = -2, flashT = 0;
    const spy = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      mast.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
      const y = scrollY + 120; let c = -1;
      secs.forEach((sec, i) => { if (sec && sec.offsetTop <= y) c = i; });
      // 휴대폰 메뉴는 옆으로 넘치므로, 지금 구간의 탭이 메뉴 가운데에 보이게 밀어 준다(2026-10-26 · PC 는 넘치지 않아 그대로)
      if (c !== lastC) {
        lastC = c;
        // (2026-12-23) 지금 절 표시는 절이 바뀔 때만 — 굴릴 때마다 다시 써서 상단 바 스타일을 매번 계산했다
        links.forEach((a, i) => a.setAttribute('aria-current', String(i === c)));
        rlinks.forEach((a, i) => { a.setAttribute('aria-current', String(i === c)); a.classList.toggle('past', i < c); });
        rail.style.setProperty('--rp', c > 0 ? (c / (rlinks.length - 1)).toFixed(3) : 0);
        // 레일 — 섹션이 바뀌면 그 이름을 1.6초 보여 준다(평소엔 점만, 마우스를 올리면 전체 이름)
        rail.classList.add('flash'); clearTimeout(flashT); flashT = setTimeout(() => rail.classList.remove('flash'), 1600);
        const a = links[c], nav = a && a.parentElement;
        if (a && innerWidth <= 620 && nav.scrollWidth > nav.clientWidth + 1) nav.scrollTo({ left: nav.scrollLeft + a.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - a.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    };
    addEventListener('scroll', spy, { passive: true }); spy();
    // 상단 바 접기 · 레일 보이기(위 「상단 바 접기 · 오른쪽 목차 레일」). 마우스로 메뉴를 누른 뒤 남는 초점으로는 접기를 막지 않는다(키보드 초점만)
    const kb = n => { try { return n.matches(':focus-visible'); } catch (err) { return true; } };
    const hideBar = () => {
      const y = scrollY, past = y >= th(), f = document.activeElement;
      root.classList.toggle('rail-on', railMQ.matches && past);
      root.classList.toggle('mast-fold-on', past);   // 접기 탭은 첫 화면을 지나서만
      root.classList.toggle('mast-off', mastFold && past && !(mast.contains(f) && kb(f) && f !== foldBtn));   // 키보드로 메뉴에 들어오면 잠깐 펼쳐 보임
      const atEnd = y + innerHeight >= document.documentElement.scrollHeight - 120;
      toTop.classList.toggle('on', past && (railMQ.matches || atEnd || !root.classList.contains('mast-off') || f === toTop));
    };
    foldBtn.addEventListener('click', () => {
      mastFold = !mastFold;
      try { mastFold ? localStorage.setItem('psj-mast-fold', '1') : localStorage.removeItem('psj-mast-fold'); } catch (err) {}
      paintFold(); hideBar();
    });
    addEventListener('scroll', hideBar, { passive: true }); addEventListener('resize', hideBar); hideBar();
    mast.addEventListener('focusin', hideBar); mast.addEventListener('focusout', () => setTimeout(hideBar, 0));
    /* (2026-12-14 본인 「페이지 내릴 때 헤드값은 고정되는 식으로 가독성 올릴 순 없나?」) 절 제목 고정 띠 — 스크롤판에서 절 머리(꼬리표 · 제목)가 화면 위로 지나가면
       상단 바 바로 아래(접어 두었으면 맨 위)에 그 절의 「꼬리표 · 제목」 얇은 띠가 붙어 따라온다. 화면에 고정된 띠 하나라 배치 · 장 수 · 인쇄가 그대로이고,
       장 넘김 · 인쇄 · 첫 화면 · 핵심 요약에서는 숨긴다(style.css 「절 제목 고정 띠」). 같은 제목이 본문에 있으므로 읽기 프로그램에는 숨김(aria-hidden) — 누르면 그 절 머리로 */
    const stick = el('div', { class: 'sec-stick', 'aria-hidden': 'true' }, '<div class="shell"><button type="button" tabindex="-1"><span class="ss-tag"></span><b class="ss-h"></b></button></div>');
    document.body.appendChild(stick);
    const heads = $$('main > section').map(s => ({ s, h: s.querySelector('.sec-h, .growth-h') })).filter(x => x.h && x.h.querySelector('h2'));
    const ssTxt = n => { if (!n) return ''; const c = n.cloneNode(true); c.querySelectorAll('[aria-hidden]').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
    let ssCur = null, ssRaf = 0;
    const ssPaint = () => {
      ssRaf = 0;
      if (root.classList.contains('tabmode')) { stick.classList.remove('on'); return; }
      const top = root.classList.contains('mast-off') ? 2 : mast.offsetHeight, line = top + 40;
      let cur = null;
      for (const x of heads) { if (x.s.hidden) continue; const r = x.s.getBoundingClientRect(); if (r.top <= line && r.bottom > line + 48) cur = x; }
      // 글자는 그릴 때마다 다시 읽는다 — 꼬리표는 fx.js 해독 효과(최대 0.9초)가 도는 동안 영문 · 숫자가 임의 글자라, 절이 바뀐 1초 뒤 한 번 더 그려 끝난 글자로 맞춘다
      if (cur !== ssCur) { ssCur = cur; if (cur) setTimeout(ssQ, 1000); }
      if (cur) {
        const tg = ssTxt(cur.h.querySelector('.tag')), hh = ssTxt(cur.h.querySelector('h2')), a = $('.ss-tag', stick), b = $('.ss-h', stick);
        if (a.textContent !== tg) a.textContent = tg;
        if (b.textContent !== hh) b.textContent = hh;
      }
      stick.classList.toggle('on', !!cur && cur.h.getBoundingClientRect().bottom < top);
    };
    const ssQ = () => { if (!ssRaf) ssRaf = requestAnimationFrame(ssPaint); };
    addEventListener('scroll', ssQ, { passive: true }); addEventListener('resize', ssQ);
    ['tm:ready', 'tm:mode', 'tm:stop'].forEach(t => document.addEventListener(t, ssQ));
    foldBtn.addEventListener('click', () => setTimeout(ssQ, 30));
    $('button', stick).addEventListener('click', () => { if (ssCur) scrollTo({ top: goY(ssCur.h), behavior: reduceMotion ? 'auto' : 'smooth' }); });
    ssQ();
    // 휴대폰 메뉴 줄 양 끝 흐림 — 왼쪽으로 넘겼으면 왼쪽 끝도, 끝까지 넘겼으면 오른쪽은 흐리지 않는다(style.css .nav-l · .nav-end, 2026-10-26)
    const nav = $('.mast nav');
    const edge = () => { const max = nav.scrollWidth - nav.clientWidth; nav.classList.toggle('nav-l', nav.scrollLeft > 4); nav.classList.toggle('nav-end', nav.scrollLeft >= max - 4); };
    nav.addEventListener('scroll', edge, { passive: true }); addEventListener('resize', edge); edge();
  }

  /* ------------------------------------------------------------ 카드 머리 줄 구분점 (2026-10-26)
     좁은 화면에서 proj-meta 가 꺾이면 줄 끝이나 줄 머리에 「·」 만 남던 것 — 그 점만 숨긴다.
     창 폭 · 글꼴이 바뀌면 다시 보고, 인쇄할 때는 모두 되살린다(인쇄 폭은 화면과 달라서) */
  function tidyMeta() {
    const seps = $$('.proj-meta > span[aria-hidden="true"]');
    seps.forEach(s => { s.style.display = ''; s.style.visibility = ''; });
    seps.forEach(s => {
      const p = s.previousElementSibling, n = s.nextElementSibling;
      if (p && s.offsetTop > p.offsetTop + 6) s.style.display = 'none';
      else if (n && n.offsetTop > s.offsetTop + 6) s.style.visibility = 'hidden';
    });
  }
  function wireMeta() {
    let raf = 0;
    const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(tidyMeta); };
    tidyMeta(); addEventListener('resize', again);
    document.fonts?.ready.then(again);
    addEventListener('beforeprint', () => $$('.proj-meta > span[aria-hidden="true"]').forEach(s => { s.style.display = ''; s.style.visibility = ''; }));
    addEventListener('afterprint', again);
  }

  /* ------------------------------------------------------------ 스크롤 등장 · 카드 빛 번짐 (2026-11-15 본인 「어트랙션 · 애니메이션 전반 보강 — 고급스러운 웹사이트 수준」)
     · 첫 화면 아래의 절 제목 · 카드 · 패널이 화면에 들어올 때 아래에서 떠오른다. 함께 들어온 것끼리는 위 → 아래 · 왼쪽 → 오른쪽 차례로(80ms 씩, 최대 480ms)
     · 시작할 때 이미 화면 안에 있는 것은 건드리지 않는다(깜빡임 없음). 클래스는 스크립트가 붙이므로 스크립트가 꺼지면 처음부터 다 보인다
     · 등장이 끝나면 클래스를 뗀다 — 카드마다 있던 hover 전환(transition)이 원래대로 돈다. 처음 로드 때 돌던 등장 애니메이션(gcard boardin 등)은 .reveal-done 으로 다시 돌지 않게
     · 동작 줄이기 · IntersectionObserver 없음 · 주제별 보기(topics.html — html.tabmode, 판마다 따로 등장)에서는 쓰지 않는다. 인쇄 직전엔 모두 보이게(style.css 인쇄 규칙도 같음)
     · 빛 번짐: 마우스(정밀 포인터 · hover 가능)일 때만 카드 위에 커서를 따라 강조색 빛(style.css .spot-on) */
  const REVEAL = ['.sec-h > *', '.growth-h > *', '.summary .sum-l', '.summary .sum-r', '.dash-wrap', '.perf > .panel', '.phases > li',
    '.gcards > *', '.gextra', '.projects > .proj', '.pillars > *', '.toolrow', '.gantt', '.cnote', '.jobs > *', '.archive > *', '.arc-note',
    '.beliefs > *', '.contact.big', '.scorebox', '.factgrid > *'];   // 꼬리말(.foot)은 빼 둔다 — 큰 창에서 관찰 영역에 못 들어와 투명하게 남았다
  function wireReveal() {
    const root = document.documentElement;
    if (reduceMotion || root.classList.contains('tabmode') || !('IntersectionObserver' in window)) return;
    const vh = innerHeight, vw = innerWidth;
    const nodes = $$(REVEAL.join(',')).filter(n => {
      if (n.hidden || n.closest('[hidden]')) return false;
      const r = n.getBoundingClientRect();
      return r.width > 0 && (r.top >= vh - 8 || r.bottom <= 0 || r.left >= vw || r.right <= 0);
    });
    if (!nodes.length) return;
    nodes.forEach(n => { if (getComputedStyle(n).animationName !== 'none') n.dataset.revealAnim = '1'; n.classList.add('reveal'); });
    const finish = n => { n.classList.remove('reveal', 'reveal-in'); n.style.removeProperty('--reveal-d'); if (n.dataset.revealAnim) n.classList.add('reveal-done'); io.unobserve(n); };
    const io = new IntersectionObserver(es => {
      const ins = es.filter(e => e.isIntersecting).map(e => e.target);
      ins.sort((a, b) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return Math.abs(ra.top - rb.top) > 24 ? ra.top - rb.top : ra.left - rb.left; });
      ins.forEach((n, i) => {
        if (n._reveal) return; n._reveal = 1;
        const d = Math.min(i, 6) * 80;
        n.style.setProperty('--reveal-d', d + 'ms'); n.classList.add('reveal-in');
        setTimeout(() => finish(n), d + (n.classList.contains('arc') ? 1500 : 1150));
      });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.06 });   // 아래 여백은 px — % 면 창이 높을수록 커져 페이지 맨 끝 칸이 영역에 못 들어왔다
    nodes.forEach(n => io.observe(n));
    // 문서 끝에 닿았는데 화면 안에 아직 안 뜬 것이 있으면 바로 띄운다(마지막 안전장치)
    addEventListener('scroll', () => {
      if (innerHeight + scrollY < document.documentElement.scrollHeight - 4) return;
      $$('.reveal:not(.reveal-in)').forEach(n => { const r = n.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0 && !n._reveal) { n._reveal = 1; n.classList.add('reveal-in'); setTimeout(() => finish(n), 1150); } });
    }, { passive: true });
    addEventListener('beforeprint', () => $$('.reveal').forEach(finish));
  }
  /* (2026-11-16) 스크롤 ↔ 장 넘김(안 A) — 본판 상단 「장으로 보기」(#deckBtn): 누르는 순간 화면 위쪽에 걸친 카드 · 절 id 를
     주제별 보기(topics.html) 주소에 붙여 같은 자리에서 열리게. 장 넘김 쪽 「스크롤로 보기」도 거꾸로 같은 일을 한다(topics.js anchorId) */
  function wireDeckBtn() {
    const a = $('#deckBtn'); if (!a || document.documentElement.classList.contains('tabmode')) return;
    a.addEventListener('click', () => {
      const y = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mast-h')) || 60) + 30;
      const hit = n => { const r = n.getBoundingClientRect(); return r.top <= y && r.bottom > y; };
      const t = $$('.proj[id], .xd[id]').find(hit) || $$('main > section[id]').find(hit);
      a.setAttribute('href', (a.getAttribute('href') || 'topics.html').split('#')[0] + (t ? '#' + t.id : ''));
    });
  }

  function wireSpot() {
    if (reduceMotion || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const SEL = '.proj, .gcard, .pillar, .belief, .job, .score, .phases > li, .arc, .mp, .hk .kpi, .factgrid > section, .dash-side';
    let cur = null, raf = 0, px = 0, py = 0;
    const paint = () => { raf = 0; if (!cur) return; const r = cur.getBoundingClientRect(); cur.style.setProperty('--mx', (px - r.left).toFixed(0) + 'px'); cur.style.setProperty('--my', (py - r.top).toFixed(0) + 'px'); };
    const set = t => { if (t === cur) return; if (cur) cur.classList.remove('spot-on'); cur = t; if (cur) cur.classList.add('spot-on'); };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX; py = e.clientY; set(e.target.closest ? e.target.closest(SEL) : null);
      if (cur && !raf) raf = requestAnimationFrame(paint);
    }, { passive: true });
    document.addEventListener('pointerleave', () => set(null));
    addEventListener('scroll', () => { if (cur && !raf) raf = requestAnimationFrame(paint); }, { passive: true });
  }

  /* (2026-11-20 넷째, 본인 「첫 화면 상단 고정을 가운데 정렬로 소폭」) 넓은 화면 첫 화면 2단 격자에서 오른쪽 묶음(「핵심 과업」 머리 + 네 칸)을
     왼쪽(소개 + 핵심 성과) 높이의 가운데로 — 두 단 높이 차이의 절반만큼 머리 줄을 내린다(style.css --hr-shift). 오른쪽 틀(.hero-r)은
     display: contents 라 CSS 만으로는 두 조각을 한 덩어리로 가운데 놓을 수 없다. 높이는 offsetHeight(내림 값과 무관)로 재서 되먹임이 없다 */
  function centerHeroRight() {
    const shell = $('.hero .shell'), hl = $('.hero-l'), hk = $('.hero-r > .hkey'), mh = $('.hero-r > .mb-h'), mb = $('#mboard');
    if (!shell || !hl || !hk || !mh || !mb) return;
    const wideQ = matchMedia('screen and (min-width: 1101px)');
    let last = -1;
    const fit = () => {
      let s = 0;
      if (wideQ.matches) {
        const gap = parseFloat(getComputedStyle(shell).rowGap) || 0;
        const L = hl.offsetHeight + gap + hk.offsetHeight, R = mh.offsetHeight + gap + mb.offsetHeight;
        s = Math.max(0, Math.round((L - R) / 2));
      }
      if (s !== last) { last = s; shell.style.setProperty('--hr-shift', s + 'px'); }
    };
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => requestAnimationFrame(fit)); [hl, hk, mh, mb].forEach(n => ro.observe(n)); }
    wideQ.addEventListener ? wideQ.addEventListener('change', fit) : wideQ.addListener(fit);
    fit();
  }

  /* (2026-11-23 본인 「스크롤이 메인 페이지로 노출되게」) 스크롤판 첫 화면 한 장 맞춤 — 11-20 에 핵심 성과를 왼쪽 아래로 옮긴 2단 첫 화면은
     장 넘김(왼쪽 GNB · 띠배너 없음 · 배율 --tm-z0)에 맞춰 다듬어져, 스크롤판(상단 바 55 + 띠배너 40px)에서는 1463×800 에서 핵심 성과 끝이 845px 로 창 밖이었다.
     넓은 화면(≥1101px) 스크롤판에서만 첫 화면 격자를 남는 높이에 맞게 줄인다(style.css 「스크롤판 첫 화면 맞춤」 — zoom: var(--hero-z), 0.8 까지).
     장 넘김(html.tabmode) · 인쇄에는 CSS 가 걸리지 않는다. 재는 동안만 --hero-z 를 1 로 */
  function fitHeroScroll() {
    const sh = $('.hero .shell'); if (!sh) return;
    const root = document.documentElement, wideQ = matchMedia('screen and (min-width: 1101px)');
    let raf = 0;
    const fit = () => {
      raf = 0;
      let z = 1;
      if (wideQ.matches && !root.classList.contains('tabmode')) {
        sh.style.setProperty('--hero-z', '1');
        const top = sh.getBoundingClientRect().top + scrollY, need = sh.offsetHeight;
        if (need > 0) z = Math.max(0.8, Math.min(1, (innerHeight - top - 10) / need));
        z = Math.floor(z * 100) / 100;
      }
      sh.style.setProperty('--hero-z', z >= 0.99 ? '1' : z.toFixed(2));
    };
    const soon = () => { if (!raf) raf = requestAnimationFrame(fit); };
    addEventListener('resize', soon);
    addEventListener('load', () => { soon(); setTimeout(soon, 600); setTimeout(soon, 1600); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
    document.addEventListener('tm:stop', soon);
    document.addEventListener('psj:view', soon);
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(soon); [$('.hero-l'), $('.hero-r > .hkey')].forEach(n => n && ro.observe(n)); }
    fit();
  }

  /* (2026-11-23) 인쇄 순서 — 11-20 ~ 11-22 공개 PDF(전체 16 · 요약 7장)는 장 넘김에서 찍혀 「핵심 요약」이 원칙 뒤 · 연락처 앞에 들어갔다(topics.js contact 주제 FLOW).
     스크롤판(이제 기본) 순서 그대로 찍으면 첫 화면 바로 뒤에 와 요약 PDF 가 8장(2쪽 반쯤 빔 · 마지막 장 거의 빔)이 됐다 → 인쇄하는 동안만 같은 자리로 옮겼다가 되돌린다.
     장 넘김에서 인쇄할 때는 topics.js 가 이미 그 순서로 쌓는다 */
  function printOrder() {
    const s = $('#summary'), c = $('#contact');
    if (!s || !c) return;
    let home = null;
    addEventListener('beforeprint', () => {
      if (home || document.documentElement.classList.contains('tabmode')) return;
      home = { p: s.parentNode, n: s.nextSibling };
      c.parentNode.insertBefore(s, c);
    });
    const back = () => {
      if (!home) return;
      const n = home.n && home.n.parentNode === home.p ? home.n : null;
      home.p.insertBefore(s, n || home.p.querySelector('#results') || null); home = null;
    };
    addEventListener('afterprint', back);
    // afterprint 가 오지 않는 브라우저 대비 — 인쇄 미디어가 끝나면 되돌린다
    const pm = matchMedia('print');
    if (pm.addEventListener) pm.addEventListener('change', e => { if (!e.matches) back(); });
  }

  /* (2026-11-23 본인 「포트폴리오 PDF 줄바꿈 개선 — 전체적으로 너무 안 맞는다」) 인쇄 줄바꿈 묶음 — 인쇄하는 동안만 공백 몇 군데를 줄바꿈 없는 공백(U+00A0)으로:
     「38.0% → 16.5%」가 화살표에서 · 「1,893% (+467%p)」가 괄호 앞에서 갈라지지 않게, 구분점 「·」이 줄 머리에 오지 않게, 짧은 괄호 풀이(12자 이하)는 통째로 넘어가게.
     숫자 칸 이름(.facts) 안 괄호는 칸이 좁아 통째로 묶으면 넘쳐 빼고 CSS(text-wrap: balance)로 고르게. 고아 줄(마지막 줄 한 낱말)은 style.css 맨 아래 「PDF 줄바꿈」 블록의 text-wrap: pretty.
     장 넘김에서 인쇄하면 topics.js 가 화면용 묶음(glue)을 푼 뒤 이것을 부른다(window.__printGlue) — 두 묶음이 같은 글자를 서로 덮어쓰지 않게. CLAUDE.md 5-1 「PDF 줄바꿈」 */
  const WRAP_SKIP = 'svg, script, style, textarea, .player .stage, [data-roll-to], .mast, .rail, .modal, .lightbox, .tip';
  /* (2026-12-23) 스크롤판도 「38.0% → 16.5%」가 화살표에서, 「(+…」가 괄호 앞에서 갈라지지 않게 — 화살표 앞뒤 · 「(+숫자」 앞 공백만 U+00A0. 부팅 때 한 번 · 되돌리지 않는다:
     인쇄 묶음(printWrap) · 장 넘김 묶음(topics.js glue) 규칙의 일부라 그대로 켜 둬도 PDF · 장 수가 같다. 구분점 「·」은 넣지 않는다(줄이 늘어남) */
  function glueScreen() {
    const w = document.createTreeWalker($('main'), NodeFilter.SHOW_TEXT, { acceptNode: t => (t.parentElement && !t.parentElement.closest(WRAP_SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    for (let t; (t = w.nextNode());) {
      const s = t.nodeValue, g = s.replace(/ (?=→)/g, '\u00a0').replace(/→ /g, '→\u00a0').replace(/(\S) (?=\([+\-−]?\d)/g, '$1\u00a0');
      if (g !== s) t.nodeValue = g;
    }
  }
  function printWrap() {
    const NB = '\u00a0', done = new Map();
    const SKIP = WRAP_SKIP;
    let on = false;
    const glueOn = v => {
      if (v === on) return; on = v;
      if (!v) { unsplit(); done.forEach(([s, g], t) => { if (t.nodeValue === g) t.nodeValue = s; }); done.clear(); return; }
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: t => (t.parentElement && !t.parentElement.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
      for (let t; (t = w.nextNode());) {
        const s = t.nodeValue; if (s.indexOf(' ') < 0) continue;
        let g = s.replace(/ (?=→)/g, NB).replace(/→ /g, '→' + NB)   // 화살표 앞뒤
          .replace(/(\S) (?=\([+\-−]?\d)/g, '$1' + NB)              // 「1,893% (+467%p)」
          .replace(/ (?=·)/g, t.parentElement.closest('.kpi') ? ' ' : NB);   // 구분점이 줄 머리에 오지 않게 — 핵심 성과 칸은 좁아 「30.8억 → 41억 (+33.1%) ·」가 칸을 넘쳐 억지로 꺾여 뺀다
        if (!t.parentElement.closest('.facts')) g = g.replace(/\(([^()]{1,12})\)/g, m => m.replace(/ /g, NB));   // 짧은 괄호 풀이 통째로
        // 굵은 숫자 바로 뒤 「 (+33.1%)」 — 글 덩어리가 달라 위 규칙이 못 본다(「<b>41억</b> (+33.1%)」)
        const pv = t.previousSibling;
        if (pv && pv.nodeType === 1 && /^(B|STRONG|EM)$/.test(pv.tagName) && /\S$/.test(pv.textContent)) g = g.replace(/^ (?=\([+\-−]?\d)/, NB);
        if (g !== s) { done.set(t, [s, g]); t.nodeValue = g; }
      }
      /* 띄어쓰기 없이 붙은 조사 · 기호 — 「1,384%로」 「국가데이터처)보다」 「2배+」 「응답(답변율」이 낱말 가운데서 꺾였다(keep-all 이어도 % · ) · + · ( 앞뒤는 끊길 수 있다).
         그 낱말만 인쇄하는 동안 span.pw-nw(white-space: nowrap)로 감싼다. 낱말 잇기 문자(U+2060)는 PDF 글자에 섞여 나와(187곳 — 붙여 넣기 · 채용 시스템 검색이 깨짐) 쓰지 않는다.
         좁은 숫자 칸(.facts)의 「이화에스엠피(스포틀러)」 같은 긴 낱말은 감싸면 칸을 넘쳐 여는 괄호 규칙에서 뺀다 */
      const NW = /[%\d)][가-힣+]|[가-힣]\+/, NWP = /[가-힣]\(|[가-힣]·[가-힣]/, list = [];   // (2026-12-06) 띄어쓰기 없는 「유입·결제」 「네이버·쿠팡·컬리」도 — 맑은 고딕에서 「·」 앞에서 꺾였다(참고 자료 6열 그림 설명). 좁은 숫자 칸(.facts)은 빼는 쪽(NWP)   // 숫자 + 한글(「1.5명분」)도 넣는다 — 빼 보니(span 316 → 75개) 숫자 칸 꺾임 · 괄호 갈라짐이 1곳씩 늘었다(keep-all 이어도 숫자와 한글 사이는 꺾일 수 있다, 11-23 실측)
      const w2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: t => (t.parentElement && !t.parentElement.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
      for (let t; (t = w2.nextNode());) list.push(t);
      list.forEach(t => {
        const cell = !!t.parentElement.closest('.facts'), need = k => NW.test(k) || (!cell && NWP.test(k));
        /* 굵은 숫자 바로 뒤에 붙은 조사 — 「<b>1,191~1,384%</b>로」는 글 덩어리가 둘이라 위 규칙이 못 본다(text-wrap: pretty 가 바로 그 틈에서 꺾었다) → 둘을 함께 감싼다 */
        const prev = t.previousSibling, m0 = /^[가-힣+]\S*/.exec(t.nodeValue);
        if (!cell && m0 && prev && prev.nodeType === 1 && /^(B|STRONG|EM)$/.test(prev.tagName) && !prev.matches(SKIP) && !prev.querySelector('[data-roll-to]') && /[%\d)]$/.test(prev.textContent)) {
          const wrap = document.createElement('span'); wrap.className = 'pw-nw'; prev.before(wrap); wrap.append(prev, document.createTextNode(m0[0]));
          t.nodeValue = t.nodeValue.slice(m0[0].length); joined.push([wrap, prev, t, m0[0]]);
        }
        const toks = t.nodeValue.split(' ');
        if (!toks.some(need)) return;
        const nodes = []; let buf = '';
        toks.forEach((k, i) => {
          const sp = i < toks.length - 1 ? ' ' : '';
          if (!need(k)) { buf += k + sp; return; }
          if (buf) { nodes.push(document.createTextNode(buf)); buf = ''; }
          const s = document.createElement('span'); s.className = 'pw-nw'; s.textContent = k; nodes.push(s); buf = sp;
        });
        if (buf) nodes.push(document.createTextNode(buf));
        t.before(...nodes); t.remove(); split.push([t, nodes]);
      });
    };
    const split = [], joined = [];
    const unsplit = () => {
      split.forEach(([t, nodes]) => { if (nodes[0].parentNode) { nodes[0].before(t); nodes.forEach(n => n.remove()); } }); split.length = 0;
      joined.forEach(([wrap, prev, t, m]) => { if (wrap.parentNode) { wrap.before(prev); wrap.remove(); t.nodeValue = m + t.nodeValue; } }); joined.length = 0;
    };
    window.__printGlue = glueOn;
    addEventListener('beforeprint', () => { if (!(window.TopicsDeck && window.TopicsDeck.active)) glueOn(true); });
    addEventListener('afterprint', () => glueOn(false));
    const pm = matchMedia('print');
    if (pm.addEventListener) pm.addEventListener('change', e => { if (!e.matches) glueOn(false); });
  }

  /* ------------------------------------------------------------ boot */
  applyAngle();
  paintPeriods();
  renderTicker();
  renderHero();
  renderBoard();
  rollBoard();
  centerHeroRight();
  fitHeroScroll();
  printOrder();
  renderGrowth();
  renderShowcase();
  renderResults();
  renderMoreDash();
  renderPerf();
  renderProjects();
  renderPillars();
  renderCareer();
  renderArchive();
  renderRest();
  renderScores();
  wireSaveDefs();
  wireChrome();
  wireShareBtn();
  wireAnimBudget();
  wireReplay();
  wireSkip();
  wireMeta();
  wireReveal();
  wireSpot();
  wireDeckBtn();
  wireDeckSay();
  /* (2026-12-14 본인 「위아랫 줄 줄바꿈 어느 정도 맞도록」) 줄바꿈(<br>)으로 두 문장을 이은 카드 hook 은 balance 가 문장마다 걸리지 않아(크롬은 강제 줄바꿈이 낀 덩어리를 고르지 않음)
     둘째 문장 끝 「…, 주력 광고비는 그대로.」 가 짧게 떨어졌다 → <br> 사이를 블록 조각(.tw-seg)으로 나눠 조각마다 balance(style.css 「줄바꿈 맞춤」). 글자 · 줄 수 그대로 */
  $$('main .hook, main .lede').forEach(p => {
    if (!p.querySelector(':scope > br') || p.querySelector('.tw-seg')) return;
    const parts = p.innerHTML.split(/<br\s*\/?>/i);
    if (parts.length < 2 || parts.some(s => /<\/?(?:div|p|ul|li)\b/i.test(s))) return;
    p.innerHTML = parts.map(s => `<span class="tw-seg">${s}</span>`).join('');
  });
  glueScreen();
  printWrap();   // 인쇄 줄바꿈 묶음 — 다른 beforeprint(차트 다시 그리기 · 요약 옮기기 · 등장 끝내기) 뒤에 돌게 맨 끝에 건다
  onFirstView($('#kpis'), () => setTimeout(() => rollNumbers($('#kpis')), reduceMotion ? 0 : 200), 0.2);
  onFirstView($('#perfChart'), () => drawPerf(true), 0.2);
  // (2026-12-03 T-52) 부팅 가림 떼기 — 다 그린 뒤 두 프레임째 그림 직전. 첫 프레임에 ResizeObserver 가 건 맞춤(fitHeroScroll · centerHeroRight 의 rAF)이
  // 같은 프레임에 먼저 적용되게 — 한 프레임만 기다리면 1280×720 에서 첫 화면 배율이 보인 뒤에 바뀌어 0.004 밀렸다. index.html 머리 스크립트 · style.css 맨 끝 「부팅 가림」
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('booting')));
})();
