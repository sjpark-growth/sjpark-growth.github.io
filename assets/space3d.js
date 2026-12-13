/* 3D 공간 구도 시험판 — space3d.html 전용 (2026-12-14). index.html 은 이 파일을 읽지 않는다.
   본인 「차트를 3D 로 만들라는 게 아니라 웹페이지 구도나 전체적인 시각 효과 포함해 자체를 3D 구도로」.
   ① 뒤 배경 = WebGL 3D 공간(바닥 격자 · 지평선 빛 · 떠 있는 빛 알갱이) — 스크롤하면 카메라가 그 공간을 앞으로 나아간다
   ② 절 = 공간에 떠 있는 판 — 화면 가운데(읽는 띠)에서는 반듯, 위아래로 벗어나면 큰 원통 안쪽처럼 뒤로 젖혀진다(눈 = 화면 가운데)
   ③ 첫 화면 = 깊이가 다른 층(소개 · 핵심 과업 · 핵심 성과) — 마우스로 살짝 돌아보고, 처음 한 번 날아 들어온다
   모두 덧그림(transform · 캔버스) — 글자 배치 · 인쇄 그대로. 루프는 움직임이 멎으면 멈춘다(끝없이 도는 것 없음).
   동작 줄이기 = 멈춘 한 장 · 판 반듯 · 첫 화면 층 없음. 장 넘김(tabmode)에서는 모두 끈다. ?fx=0 이면 원래 화면.
   안: ?s3=on(기본) · deep(더 깊게) · world(배경 + 판만, 젖힘 없음) · flat(원래 화면) */
(() => {
  'use strict';
  const D = document, R = D.documentElement, W = window;
  const Q = new URLSearchParams(location.search);
  const TEST = Q.has('s3test');
  let fxOff = Q.get('fx') === '0';
  try { if (sessionStorage.getItem('psj-fx') === '0' || localStorage.getItem('psj-fx') === '0') fxOff = true; } catch (e) { /* 저장소 없음 */ }
  const MODES = { on: '3D 공간', deep: '더 깊게', world: '배경 + 판만', flat: '원래 화면' };
  let mode = Q.get('s3') in MODES ? Q.get('s3') : 'on';
  if (fxOff) mode = 'flat';
  const RMQ = W.matchMedia('(prefers-reduced-motion: reduce)');
  const FINE = W.matchMedia('(hover: hover) and (pointer: fine)');
  const api = { mode, frames: 0, world: false, lost: false };
  W.SPACE3D = api;

  testbar();
  if (mode === 'flat') return;
  R.classList.add('s3-on', 's3-' + mode);
  const DRUM = mode === 'on' || mode === 'deep';
  const RM = () => RMQ.matches;
  const deck = () => R.classList.contains('tabmode');
  const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const main = D.getElementById('main');
  if (!main) return;

  /* ---------------- 시험 막대 ---------------- */
  function testbar() {
    const b = D.createElement('nav');
    b.className = 's3-bar'; b.setAttribute('aria-label', '3D 시험 안 고르기');
    const keep = new URLSearchParams(location.search); keep.delete('s3');
    b.innerHTML = '<b>3D 공간 시험</b>' + Object.keys(MODES).map(k => {
      const p = new URLSearchParams(keep); if (k !== 'on') p.set('s3', k);
      const qs = p.toString();
      return '<a href="' + (qs ? '?' + qs : location.pathname.split('/').pop() || './') + '"' + (k === mode ? ' aria-current="true"' : '') + '>' + MODES[k] + '</a>';
    }).join('');
    const put = () => D.body.appendChild(b);
    D.body ? put() : D.addEventListener('DOMContentLoaded', put);
  }

  /* ---------------- ② 절 = 떠 있는 판 · 원통 안쪽처럼 젖힘 ---------------- */
  let secs = [];
  // 다시 모을 때 빠진 절(장 넘김이 판 안으로 옮긴 절)은 젖힘을 지운다 — 안 지우면 장 안에 젖힌 채 남는다
  const collect = () => { const old = secs; secs = Array.from(main.querySelectorAll(':scope > section:not([hidden])'));
    old.forEach(s => { if (!secs.includes(s)) { clear(s); s.style.willChange = ''; } });
    secs.forEach(s => { if (!s.s3fog) { const f = D.createElement('div'); f.className = 's3-fog'; f.setAttribute('aria-hidden', 'true'); s.appendChild(f); s.s3fog = f; } }); };
  collect();
  function clear(el) { if (el.style.transform) { el.style.transform = ''; el.style.transformOrigin = ''; } if (el.s3fog && el.s3fog.style.opacity) el.s3fog.style.opacity = ''; }
  // 젖힌 판의 먼 쪽(경첩에서 멀어질수록) 공간 색 안개 — 깊이 단서. 경첩 쪽은 맑음
  function fog(s, e, below, len) {
    const f = s.s3fog; if (!f) return;
    f.style.setProperty('--s3-fd', below ? '180deg' : '0deg');
    f.style.setProperty('--s3-fl', Math.round(len) + 'px');
    f.style.opacity = (e * (mode === 'deep' ? 0.8 : 0.62)).toFixed(3);
  }
  function drum() {
    if (!DRUM || RM() || deck()) { secs.forEach(s => { clear(s); s.style.willChange = ''; }); return; }
    const H = W.innerHeight, Wd = R.clientWidth, small = Wd <= 760;
    const A = (mode === 'deep' ? 44 : 32) * (small ? 0.6 : 1);
    const ZR = (mode === 'deep' ? 170 : 90) * (small ? 0.4 : 1);
    const P = Math.round(Math.max(900, H * 1.25));
    const c = H / 2, band = H * 0.1, span = H * 0.38;
    let n = 0;
    for (const s of secs) {
      // 장 넘김이 절을 판 안으로 옮기는 사이에 남지 않게 — main 바로 아래 절만
      if (s.parentElement !== main) { clear(s); s.style.willChange = ''; continue; }
      const op = s.offsetParent; if (!op) { clear(s); continue; }
      const or = op.getBoundingClientRect();
      const T = or.top + op.clientTop + s.offsetTop, Hs = s.offsetHeight, B = T + Hs;
      const near = B > -H * 0.8 && T < H * 1.8;
      s.style.willChange = near ? 'transform' : '';
      if (!near) { clear(s); continue; }
      let e = 0, th = 0, hy = 0;
      if (T > c + band) { e = sm((T - c - band) / span); th = -A * e; hy = T - c; }
      else if (B < c - band) { e = sm((c - band - B) / span); th = A * e; hy = B - c; }
      if (e < 0.003) { clear(s); continue; }
      fog(s, e, T > c, H * 0.75);
      const ox = Wd / 2 - (or.left + op.clientLeft + s.offsetLeft);
      s.style.transformOrigin = ox.toFixed(1) + 'px ' + (c - T).toFixed(1) + 'px';
      s.style.transform = 'perspective(' + P + 'px) translateZ(' + (-ZR * e).toFixed(1) + 'px) translateY(' + hy.toFixed(1) +
        'px) rotateX(' + th.toFixed(2) + 'deg) translateY(' + (-hy).toFixed(1) + 'px)';
      n++;
    }
    api.tilted = n;
  }

  /* ---------------- ②-2 카드 일어서기 — 긴 절 안에서도 카드가 화면 아래에서 바닥에 누운 채 들어와 일어선다 ----------------
     (Shopify Editions 깊이 겹 패널 · Codrops 3D 회전 스크롤 식). 개별 rotate 속성 + 부모 perspective — 원래 등장 효과(transform)와 안 부딪힘.
     카드 기울기 효과(fx.js TILT 가 rotate 를 쓰는 칸)는 대상에서 뺀다. 절이 젖혀져 있는 동안은 카드는 반듯(두 번 젖히지 않음) */
  const CARD_Q = '#work .proj, #xdash .xd, #career .job';
  let cards = [], conts = [], cardsDirty = true;
  function clearCard(k) { if (k.el.style.rotate) { k.el.style.rotate = ''; k.el.style.transformOrigin = ''; } k.el.style.willChange = ''; }
  function measureCards() {
    cardsDirty = false;
    cards.forEach(clearCard); conts.forEach(c => { c.el.style.perspective = ''; c.el.style.perspectiveOrigin = ''; });
    secs.forEach(s => { s.style.transform = ''; }); drumDirty = true;
    const cm = new Map();
    cards = Array.from(main.querySelectorAll(CARD_Q)).map(el => {
      const pe = el.parentElement; if (!cm.has(pe)) cm.set(pe, { el: pe, sec: el.closest('#main > section') });
      return { el, c: cm.get(pe) };
    });
    conts = Array.from(cm.values());
    conts.forEach(c => { c.top = c.el.getBoundingClientRect().top; });
    cards.forEach(k => { const r = k.el.getBoundingClientRect(); k.rel = r.top - k.c.top; k.h = r.height; });
  }
  function cardStep() {
    if (!DRUM || RM() || deck()) { cards.forEach(clearCard); return; }
    if (cardsDirty) measureCards();
    const H = W.innerHeight, small = R.clientWidth <= 760;
    const A = (mode === 'deep' ? 30 : 22) * (small ? 0.55 : 1), P = Math.round(Math.max(900, H * 1.3));
    for (const c of conts) {
      const off = !c.sec || c.sec.parentElement !== main || !!c.sec.style.transform;
      const r = off ? null : c.el.getBoundingClientRect();
      let any = false;
      for (const k of cards) {
        if (k.c !== c) continue;
        if (off) { clearCard(k); continue; }
        const T = r.top + k.rel, B = T + k.h;
        if (B < -H * 0.3 || T > H * 1.3) { clearCard(k); continue; }
        k.el.style.willChange = 'transform';
        let e = 0, th = 0, o = '50% 0';
        if (T > H * 0.62) { e = sm((T - H * 0.62) / (H * 0.38)); th = -A * e; }
        else if (B < H * 0.24) { e = sm((H * 0.24 - B) / (H * 0.3)); th = A * 0.7 * e; o = '50% 100%'; }
        if (e < 0.003) { if (k.el.style.rotate) { k.el.style.rotate = ''; k.el.style.transformOrigin = ''; } continue; }
        k.el.style.transformOrigin = o; k.el.style.rotate = 'x ' + th.toFixed(2) + 'deg'; any = true;
      }
      if (any) { c.el.style.perspective = P + 'px'; c.el.style.perspectiveOrigin = '50% ' + (H / 2 - r.top).toFixed(1) + 'px'; }
      else if (c.el.style.perspective) { c.el.style.perspective = ''; c.el.style.perspectiveOrigin = ''; }
    }
  }

  /* ---------------- ③ 첫 화면 = 깊이가 다른 층 ---------------- */
  const hero = main.querySelector(':scope > .hero');
  const LAYERS = [['.hero-l', 14], ['.mb-h', 22], ['.mboard', -30], ['.hkey', 40]];
  const HP = 1700;
  let layers = [], heroDirty = true;
  const REST = { rx: 2.2, ry: -3.6, z: 0 };
  const orb = { ...REST }, orbT = { ...REST };
  let intro = 0;                     // 날아 들어오기 시작 시각(0 = 없음)
  const INTRO = 1400, ease = p => 1 - Math.pow(1 - p, 3);
  const from = { cam: null, orb: null };
  const heroOK = () => DRUM && hero && !RM() && !deck() && R.clientWidth > 760;
  function measureHero() {
    heroDirty = false; layers = [];
    if (!heroOK()) return;
    const ht = hero.style.transform; hero.style.transform = '';
    const els = LAYERS.map(([q, z]) => [hero.querySelector(q), z]).filter(([el]) => el);
    els.forEach(([el]) => { el.style.transform = ''; });
    const h = hero.getBoundingClientRect(), cx = h.left + h.width / 2, cy = h.top + h.height / 2;
    for (const [el, z] of els) {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      layers.push({ el, z, ox: (cx - r.left) / r.width * 100, oy: (cy - r.top) / r.height * 100 });
      el.classList.add('s3-l');
    }
    hero.style.transform = ht;
  }
  function paintHero() {
    for (const l of layers) {
      const z = l.z + orb.z, k = (HP - l.z) / HP;   // 쉴 때는 원래 크기(깊이로 커지는 몫을 되돌림) — 돌 때만 층이 어긋나 보인다
      l.el.style.transformOrigin = l.ox.toFixed(2) + '% ' + l.oy.toFixed(2) + '%';
      l.el.style.transform = 'perspective(' + HP + 'px) rotateX(' + orb.rx.toFixed(3) + 'deg) rotateY(' + orb.ry.toFixed(3) +
        'deg) translateZ(' + z.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')';
    }
  }
  function clearHero() { for (const l of layers) { l.el.style.transform = ''; l.el.style.transformOrigin = ''; l.el.classList.remove('s3-l'); } layers = []; }
  function heroStep(dt) {
    if (!heroOK()) { if (layers.length) clearHero(); return false; }
    if (heroDirty) measureHero();
    if (!layers.length) return false;
    let more = false;
    if (intro && from.orb) {
      const p = Math.min(1, (performance.now() - intro) / INTRO), e = ease(p);
      for (const key in orb) orb[key] = from.orb[key] + (orbT[key] - from.orb[key]) * e;
      more = p < 1;
      if (!more && !gl) intro = 0;     // 배경이 없으면 여기서 끝냄(배경이 있으면 worldStep 이 끝냄)
    } else {
      const k = 1 - Math.exp(-dt / 0.2);
      for (const key of ['rx', 'ry', 'z']) {
        const d = orbT[key] - orb[key];
        if (Math.abs(d) > (key === 'z' ? 0.3 : 0.01)) { orb[key] += d * k; more = true; } else orb[key] = orbT[key];
      }
    }
    paintHero();
    return more;
  }

  /* ---------------- ① 뒤 배경 = WebGL 3D 공간 ---------------- */
  const cam = { x: 0, y: 1.35, z: 0, yaw: 0, pit: -0.1 }, camT = { ...cam };
  const mouse = { x: 0, y: 0 };
  let gl = null, cv = null, prog = null, pprog = null, gprog = null, pbuf = null, gbuf = null, NP = 0, NG = 0, cols = null, dpr = 1;
  let gates = [], gatesDirty = true;   // 절마다 지나가는 빛의 관문 — { z, k(색 번호) }
  const F = Math.tan(0.62);           // 세로 화각의 반(약 71°)
  const PATH = 64;                    // 페이지 끝까지 스크롤하면 나아가는 거리
  function world() {
    cv = D.createElement('canvas'); cv.className = 's3-world'; cv.setAttribute('aria-hidden', 'true');
    D.body.insertBefore(cv, D.body.firstChild);
    try {
      gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: TEST, powerPreference: 'low-power' });
    } catch (e) { gl = null; }
    if (!gl) { fail(); return; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); api.lost = true; api.world = false; R.classList.add('s3-noworld'); });
    cv.addEventListener('webglcontextrestored', () => {   // 되찾으면 셰이더 · 버퍼를 새로 만들고 배경을 다시 보인다(교차 검증 12-14)
      api.lost = false; R.classList.remove('s3-noworld'); build(); gatesDirty = true; camTarget(); kick();
    });
    build();
  }
  function build() {
    const deriv = !!gl.getExtension('OES_standard_derivatives');
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    const prec = hp && hp.precision > 0 ? 'highp' : 'mediump';
    const VQ = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const FQ = (deriv ? '#extension GL_OES_standard_derivatives : enable\n#define DERIV 1\n' : '') +
      'precision ' + prec + ' float;\n' +
      'uniform vec2 uR;uniform vec3 uC;uniform vec2 uA;uniform float uF;uniform vec3 uBg,uLn,uGw;uniform float uGa;\n' +
      'void main(){vec2 p=(gl_FragCoord.xy*2.-uR)/uR.y;vec3 d=normalize(vec3(p*uF,-1.));' +
      'float cp=cos(uA.y),sp=sin(uA.y);d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);' +
      'float cy=cos(uA.x),sy=sin(uA.x);d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);' +
      'float hz=exp(-abs(d.y)*8.);vec3 sky=mix(uBg,uGw,hz*.30+max(d.y,0.)*.04);vec3 col=sky;' +
      'if(d.y<-.0005){float t=uC.y/-d.y;vec3 h=uC+d*t;vec2 g=h.xz*.5;\n' +
      '#ifdef DERIV\nvec2 w=fwidth(g);\n#else\nvec2 w=vec2(t*.0035);\n#endif\n' +
      'vec2 a=abs(fract(g-.5)-.5)/max(w,1e-4);float l1=1.-min(min(a.x,a.y),1.);' +
      'vec2 g5=g*.2,w5=w*.2;vec2 a5=abs(fract(g5-.5)-.5)/max(w5*1.6,1e-4);float l5=1.-min(min(a5.x,a5.y),1.);' +
      'float fade=1.-smoothstep(.18,.55,max(w.x,w.y));float fog=exp(-t*.055);float lane=exp(-abs(h.x)*.28);' +
      'vec3 fl=mix(uBg,uGw,lane*.10);fl=mix(fl,uLn,clamp(l1*.5*fade+l5*.95,0.,1.)*uGa*(.5+.5*lane));col=mix(sky,fl,fog);}' +
      'gl_FragColor=vec4(col,1.);}';
    const VP = 'attribute vec3 aP;attribute vec2 aS;uniform vec3 uC;uniform vec2 uA;uniform float uF,uAs,uPx;varying float vA,vK;\n' +
      'void main(){vec3 q=aP-uC;q.z=mod(q.z-2.,' + PATH.toFixed(1) + '*1.25)-' + PATH.toFixed(1) + '*1.25+2.;' +
      'float cy=cos(uA.x),sy=sin(uA.x);q=vec3(q.x*cy+q.z*sy,q.y,-q.x*sy+q.z*cy);' +
      'float cp=cos(uA.y),sp=sin(uA.y);q=vec3(q.x,q.y*cp+q.z*sp,-q.y*sp+q.z*cp);float z=-q.z;vK=aS.y;' +
      'if(z<.06){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vA=0.;return;}' +
      'gl_Position=vec4(q.x/(z*uF)/uAs,q.y/(z*uF),0.,1.);gl_PointSize=clamp(aS.x*uPx/z,1.,36.);' +
      'vA=exp(-z*.05)*smoothstep(.06,1.2,z);}';
    const FP = 'precision mediump float;varying float vA,vK;uniform vec3 uK1,uK2,uK3;uniform float uPa;\n' +
      'void main(){vec2 c=gl_PointCoord*2.-1.;float r=dot(c,c);if(r>1.)discard;float a=(1.-r);a*=a*vA*uPa;' +
      'vec3 k=vK<.5?uK1:(vK<1.5?uK2:uK3);gl_FragColor=vec4(k*a,a);}';
    // 관문 = 빛 기둥 둘 + 윗보 + 바닥 문턱(카메라 쪽을 보는 판) — 클립 공간 w = 깊이라 카메라 뒤는 GPU 가 자름
    const VG = 'attribute vec3 aP;attribute vec3 aU;uniform vec3 uC;uniform vec2 uA;uniform float uF,uAs;varying vec3 vU;varying float vZ;\n' +
      'void main(){vec3 q=aP-uC;float cy=cos(uA.x),sy=sin(uA.x);q=vec3(q.x*cy+q.z*sy,q.y,-q.x*sy+q.z*cy);' +
      'float cp=cos(uA.y),sp=sin(uA.y);q=vec3(q.x,q.y*cp+q.z*sp,-q.y*sp+q.z*cp);float z=-q.z;vU=aU;vZ=z;' +
      'gl_Position=vec4(q.x/(uF*uAs),q.y/uF,z-.2,z);}';
    const FG = 'precision mediump float;varying vec3 vU;varying float vZ;uniform vec3 uK1,uK2,uK3;uniform float uGg;\n' +
      'void main(){float d=vU.x;float a=(exp(-d*d*30.)+exp(-d*d*3.2)*.32)*exp(-vZ*.04)*smoothstep(.6,3.2,vZ)*uGg;' +
      'vec3 k=vU.z<.5?uK1:(vU.z<1.5?uK2:uK3);gl_FragColor=vec4(k*a,a);}';
    prog = link(VQ, FQ); pprog = link(VP, FP); gprog = link(VG, FG);
    if (!prog || !pprog || !gprog) { fail(); return; }
    gbuf = gl.createBuffer();
    prog.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, prog.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    // 빛 알갱이 — 고정 씨앗(새로 열어도 같은 자리)
    let seed = 20261214; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const small = R.clientWidth <= 760;
    NP = small ? 260 : 520;
    const a = new Float32Array(NP * 5), L = PATH * 1.25;
    for (let i = 0; i < NP; i++) {
      let x = (rnd() - 0.5) * 24; if (Math.abs(x) < 1.2) x += x < 0 ? -1.2 : 1.2;
      a.set([x, 0.12 + Math.pow(rnd(), 1.6) * 6.5, -rnd() * L, 0.035 + rnd() * 0.06, Math.floor(rnd() * 3)], i * 5);
    }
    pbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    api.world = true;
    recolor(); size();
  }
  function link(vs, fs) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn('space3d shader', gl.getShaderInfoLog(o)); return null; } return o; };
    const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs); if (!v || !f) return null;
    const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    p.u = n => gl.getUniformLocation(p, n);
    return p;
  }
  function fail() { api.world = false; gl = null; R.classList.add('s3-noworld'); if (cv) cv.remove(); }
  const rgb = (() => {
    const c = D.createElement('canvas').getContext('2d');
    return s => {
      c.fillStyle = '#000'; c.fillStyle = (s || '').trim() || '#000'; const v = c.fillStyle;
      if (v[0] === '#') return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16) / 255);
      const m = v.match(/[\d.]+/g) || [0, 0, 0]; return m.slice(0, 3).map(n => +n / 255);
    };
  })();
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  function recolor() {
    const cs = getComputedStyle(R), g = n => rgb(cs.getPropertyValue(n));
    const paper = g('--paper'), acc = g('--accent');
    const lum = 0.2126 * paper[0] + 0.7152 * paper[1] + 0.0722 * paper[2];
    const dark = lum < 0.4;
    const a1 = g('--fx-a1'), a2 = g('--fx-a2'), a3 = g('--fx-a3');
    cols = dark ? {
      bg: paper.map(v => v * 0.55), ln: mixc(acc, [1, 1, 1], 0.18), gw: mixc(acc, a2, 0.5), ga: 0.62, pa: 0.95, gg: 0.9,
      k1: mixc(acc, [1, 1, 1], 0.25), k2: a2, k3: a3
    } : {
      bg: mixc(paper.map(v => v * 0.955), acc, 0.05), ln: acc, gw: mixc(acc, [1, 1, 1], 0.45), ga: 0.34, pa: 0.7, gg: 0.55,
      k1: acc, k2: a2, k3: a3
    };
  }
  const QS = [1, 0.78, 0.6, 0.45];
  let qLv = 0; try { qLv = Math.min(3, +sessionStorage.getItem('psj-s3q') || 0); } catch (e) { /* 저장소 없음 */ }
  const qBuf = [];
  function qNote(dt) {   // ZERO · Brice 식 — 평균 32ms(약 31fps) 넘게 밀리면 한 단계 낮춤(올리지는 않음)
    qBuf.push(dt); if (qBuf.length < 24) return;
    const avg = qBuf.reduce((a, b) => a + b, 0) / qBuf.length; qBuf.length = 0;
    if (avg > 0.032 && qLv < 3) { qLv++; try { sessionStorage.setItem('psj-s3q', qLv); } catch (e) { /* 저장소 없음 */ } size(); }
  }
  function size() {
    if (!gl) return;
    const small = R.clientWidth <= 760;
    dpr = Math.min(W.devicePixelRatio || 1, 2) * (small ? 0.55 : 0.7) * QS[qLv];
    const w = Math.max(1, Math.round(innerWidth * dpr)), h = Math.max(1, Math.round(innerHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  function draw() {
    if (!gl || api.lost || deck()) return;
    const w = cv.width, h = cv.height;
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, prog.buf);
    const lp = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(prog.u('uR'), w, h); gl.uniform3f(prog.u('uC'), cam.x, cam.y, cam.z); gl.uniform2f(prog.u('uA'), cam.yaw, cam.pit);
    gl.uniform1f(prog.u('uF'), F); gl.uniform3fv(prog.u('uBg'), cols.bg); gl.uniform3fv(prog.u('uLn'), cols.ln);
    gl.uniform3fv(prog.u('uGw'), station()); gl.uniform1f(prog.u('uGa'), cols.ga);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(lp);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(pprog); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf);
    const aP = gl.getAttribLocation(pprog, 'aP'), aS = gl.getAttribLocation(pprog, 'aS');
    gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(aS); gl.vertexAttribPointer(aS, 2, gl.FLOAT, false, 20, 12);
    gl.uniform3f(pprog.u('uC'), cam.x, cam.y, cam.z); gl.uniform2f(pprog.u('uA'), cam.yaw, cam.pit);
    gl.uniform1f(pprog.u('uF'), F); gl.uniform1f(pprog.u('uAs'), w / h); gl.uniform1f(pprog.u('uPx'), h / (2 * F));
    gl.uniform3fv(pprog.u('uK1'), cols.k1); gl.uniform3fv(pprog.u('uK2'), cols.k2); gl.uniform3fv(pprog.u('uK3'), cols.k3);
    gl.uniform1f(pprog.u('uPa'), cols.pa);
    gl.drawArrays(gl.POINTS, 0, NP);
    gl.disableVertexAttribArray(aP); gl.disableVertexAttribArray(aS);
    if (NG) {
      gl.useProgram(gprog); gl.bindBuffer(gl.ARRAY_BUFFER, gbuf);
      const gP = gl.getAttribLocation(gprog, 'aP'), gU = gl.getAttribLocation(gprog, 'aU');
      gl.enableVertexAttribArray(gP); gl.vertexAttribPointer(gP, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(gU); gl.vertexAttribPointer(gU, 3, gl.FLOAT, false, 24, 12);
      gl.uniform3f(gprog.u('uC'), cam.x, cam.y, cam.z); gl.uniform2f(gprog.u('uA'), cam.yaw, cam.pit);
      gl.uniform1f(gprog.u('uF'), F); gl.uniform1f(gprog.u('uAs'), w / h);
      gl.uniform3fv(gprog.u('uK1'), cols.k1); gl.uniform3fv(gprog.u('uK2'), cols.k2); gl.uniform3fv(gprog.u('uK3'), cols.k3);
      gl.uniform1f(gprog.u('uGg'), cols.gg);
      gl.drawArrays(gl.TRIANGLES, 0, NG);
      gl.disableVertexAttribArray(gP); gl.disableVertexAttribArray(gU);
    }
    api.frames++;
  }
  // 관문 자리 = 그 절 위 끝이 화면 55% 에 올 때의 카메라 깊이(조금 더 앞) — 절이 바뀔 때 관문을 지난다
  function buildGates() {
    gatesDirty = false; if (!gl || api.lost) return;
    const max = Math.max(1, R.scrollHeight - innerHeight), H = innerHeight;
    gates = [{ z: -7.5, k: 1, w: 9.6, h: 7.4 }];   // 첫 문 = 첫 화면 전체를 두르는 큰 틀(기둥이 내용 바깥에)
    secs.forEach((s, i) => {
      if (!i || s.parentElement !== main) return;
      const op = s.offsetParent; if (!op) return;
      const top = op.getBoundingClientRect().top + op.clientTop + s.offsetTop + scrollY;
      const pr = Math.min(1, Math.max(0, (top - H * 0.55) / max));
      gates.push({ z: -pr * PATH - 0.8, k: i % 3 });
    });
    gates.sort((g1, g2) => g2.z - g1.z);   // 가까운 문부터(station 이 차례를 가정 — 첫 문이 둘째 절 문보다 멀 수 있다, 교차 검증 12-14)
    const t = 0.32, v = [];
    const quad = (a, b, c, d, k) => { // a b c d = [x,y,z,u]
      for (const q of [a, b, c, a, c, d]) v.push(q[0], q[1], q[2], q[3], 0, k);
    };
    for (const g of gates) {
      const z = g.z, k = g.k, Wg = g.w || 3.4, Hh = g.h || 3.9;
      for (const x of [-Wg, Wg]) quad([x - t, 0, z, -1], [x + t, 0, z, 1], [x + t, Hh, z, 1], [x - t, Hh, z, -1], k);
      quad([-Wg - t, Hh - t, z, -1], [Wg + t, Hh - t, z, -1], [Wg + t, Hh + t, z, 1], [-Wg - t, Hh + t, z, 1], k);
      quad([-Wg, 0.004, z + t, -1], [Wg, 0.004, z + t, -1], [Wg, 0.004, z - t, 1], [-Wg, 0.004, z - t, 1], k);
    }
    NG = v.length / 6;
    gl.bindBuffer(gl.ARRAY_BUFFER, gbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    api.gates = gates.length;
  }
  function station() {
    if (!gates.length) return cols.gw;
    const st = [cols.k1, cols.k2, cols.k3];
    let i = -1; while (i + 1 < gates.length && cam.z < gates[i + 1].z) i++;
    const a = i < 0 ? cols.gw : st[gates[i].k];
    const b = i + 1 < gates.length ? st[gates[i + 1].k] : a;
    const z0 = i < 0 ? 0 : gates[i].z, z1 = i + 1 < gates.length ? gates[i + 1].z : z0 - 1;
    const t = sm((z0 - cam.z) / Math.max(0.001, z0 - z1) * 1.6 - 0.6);
    return mixc(cols.gw, mixc(a, b, t), 0.55);
  }
  function camTarget() {
    const max = Math.max(1, R.scrollHeight - innerHeight), pr = Math.min(1, Math.max(0, scrollY / max));
    const T = Math.PI * 2;
    camT.z = -pr * PATH;
    camT.x = Math.sin(pr * T) * 0.9;
    camT.y = 1.35 + Math.sin(pr * T * 1.5) * 0.32;
    camT.yaw = Math.sin(pr * T + 0.6) * 0.1 + mouse.x * 0.07;
    const hp = 1 - sm(scrollY / (innerHeight * 0.9));
    camT.pit = -0.1 + 0.26 * hp + mouse.y * 0.035;
    camT.y += 0.5 * hp;
  }
  function worldStep(dt) {
    if (!gl || api.lost || deck()) return false;
    let more = false;
    if (intro && from.cam) {
      const p = Math.min(1, (performance.now() - intro) / INTRO), e = ease(p);
      for (const key in cam) cam[key] = from.cam[key] + (camT[key] - from.cam[key]) * e;
      if (p >= 1) intro = 0; else more = true;
    } else {
      const k = RM() ? 1 : 1 - Math.exp(-dt / 0.17);
      for (const key in cam) {
        const d = camT[key] - cam[key];
        if (Math.abs(d) > (key === 'yaw' || key === 'pit' ? 0.0006 : 0.004)) { cam[key] += d * k; more = true; } else cam[key] = camT[key];
      }
    }
    draw();
    return more && !RM();
  }

  /* ---------------- 한 프레임 · 깨우기 ---------------- */
  let raf = 0, last = 0, drumDirty = true;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60; last = t;
    if (drumDirty) { drumDirty = false; drum(); cardStep(); }
    if (gatesDirty) buildGates();
    const a = heroStep(dt), b = worldStep(dt);
    if (b && dt < 0.05 && last) qNote(dt);
    if (a || b) kick(); else last = 0;
  }
  function onScroll() { drumDirty = true; camTarget(); kick(); }
  function relayout() { heroDirty = true; drumDirty = true; gatesDirty = true; cardsDirty = true; collect(); size(); camTarget(); kick(); }

  // 절 제목 — 처음 화면에 들어올 때 바닥에 누운 데서 일어선다(개별 rotate 속성 · 원래 등장 효과의 transform 과 안 부딪힘)
  function heads() {
    if (RM() || !('IntersectionObserver' in W)) return;
    const hs = secs.map(s => s.querySelector('h2')).filter(Boolean);
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting || deck()) return;
      io.unobserve(en.target);
      en.target.animate([{ rotate: 'x -84deg' }, { rotate: 'x 7deg', offset: 0.7 }, { rotate: 'x 0deg' }],
        { duration: 950, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }), { threshold: 0.6 });
    hs.forEach(h => { if (h.getBoundingClientRect().top > innerHeight) { h.classList.add('s3-h'); io.observe(h); } });
  }
  function start() {
    world();
    heads();
    camTarget();
    if (!RM() && scrollY < 40) {   // 처음 한 번 — 뒤에서 날아 들어옴(약 1.3초, 막는 것 없음)
      intro = performance.now();
      from.cam = { ...camT, z: camT.z + 7, y: 2.6, pit: -0.32, yaw: -0.18 };
      from.orb = { rx: 10, ry: -16, z: -190 };
      Object.assign(cam, from.cam); Object.assign(orb, from.orb);
    } else Object.assign(cam, camT);
    W.addEventListener('scroll', onScroll, { passive: true });
    W.addEventListener('resize', relayout);
    if ('ResizeObserver' in W) { const ro = new ResizeObserver(relayout); ro.observe(main); }
    W.addEventListener('pointermove', e => {
      if (!FINE.matches || RM() || e.pointerType !== 'mouse') return;
      mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = -(e.clientY / innerHeight * 2 - 1);
      if (hero && layers.length) {
        const r = hero.getBoundingClientRect(), inH = e.clientY >= r.top && e.clientY <= r.bottom && e.clientX >= r.left && e.clientX <= r.right;
        orbT.ry = REST.ry + (inH ? ((e.clientX - r.left) / r.width - 0.5) * 2 * 6 : 0);
        orbT.rx = REST.rx + (inH ? -((e.clientY - r.top) / r.height - 0.5) * 2 * 4 : 0);
      }
      camTarget(); kick();
    }, { passive: true });
    D.documentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = 0; orbT.rx = REST.rx; orbT.ry = REST.ry; camTarget(); kick(); });
    const retheme = () => { if (gl) { recolor(); kick(); } };
    new MutationObserver(retheme).observe(R, { attributes: true, attributeFilter: ['data-theme', 'data-dim'] });
    W.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
    RMQ.addEventListener('change', relayout);
    const unDeck = () => { secs.forEach(s => { clear(s); s.style.willChange = ''; }); clearHero(); };
    D.addEventListener('tm:ready', () => { unDeck(); cards.forEach(clearCard); conts.forEach(c => { c.el.style.perspective = ''; }); setTimeout(unDeck, 300); drumDirty = true; kick(); });
    D.addEventListener('tm:mode', () => { drumDirty = true; kick(); });
    D.addEventListener('tm:stop', () => setTimeout(relayout, 60));
    W.addEventListener('afterprint', relayout);
    api.info = () => ({ mode, world: api.world, frames: api.frames, tilted: api.tilted || 0, cards: cards.filter(k => k.el.style.rotate).length, gates: gates.length, q: qLv, layers: layers.length, cam: { ...cam }, intro: !!intro, running: !!raf });
    kick();
  }
  // app.js 가 절을 다 그린 뒤(같은 이벤트 차례) — 첫 화면 크기가 정해진 다음 잰다
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', () => requestAnimationFrame(start));
  else requestAnimationFrame(start);
})();
