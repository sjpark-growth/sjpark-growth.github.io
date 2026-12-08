/* =========================================================================
   FX — 모션 · 시각 효과 도구 상자 (2026-11-23 본인 「웹디자인 스킬 · 툴 보강 — 모션 그래픽 · 삐까뻔쩍한 것들로 퀄리티를 확」)
   CLAUDE.md 5-8 · 작업 규칙 .claude/skills/web-motion/SKILL.md · 점검 .claude/skills/web-motion/scripts/fx-audit.js

   효과는 모두 「덧그림」이다 — 배치(크기 · 위치 · 줄바꿈)를 바꾸지 않고 transform · opacity · 캔버스 · 가상 요소만 쓴다.
   그래서 첫 화면 한 장 맞춤 · 장 넘김 장 나눔 · PDF 장 수(16 · 7)가 그대로다(fx-audit 가 ?fx=0 과 위치를 비교한다).

     aurora   첫 화면 뒤 흐르는 빛(WebGL — 「핵심 과업」 칸 둘레를 돌고 소개 글자 쪽은 옅게) + 마우스를 따라 켜지는 점 격자. 5초 안에 잦아들어 멈춘 한 장, 마우스가 깨운다
     spot     첫 화면 밖 페이지 바탕 전체에서 마우스 둘레 점 격자가 켜지고 옅은 빛이 따라온다(첫 화면 빛의 마우스 효과를 넓힘 · 마우스만 · 2026-11-28)
     tilt     카드가 마우스 쪽으로 살짝 기운다(성과 리포트 칸 · 주요 성과 카드 · 그로스 · 역량 · 원칙 · 점수)
     magnet   단추가 마우스 쪽으로 몇 px 끌려온다(상단 메뉴 · 도구 단추 · 표 단추)
     cursor   마우스 커서를 사이트 글자색 화살표 그림으로(CSS — 브라우저가 그려 늦거나 멈추지 않음 · 손 모양 없음 · 2026-11-28 — 예전 따라오는 고리 · 점 표시는 걷어냄)
     scramble 절 꼬리표(Performance · Projects …)의 영문 · 숫자가 화면에 들어올 때 한 번 해독되듯 맞춰진다(고정폭 글꼴이라 폭 그대로)
     beam     테두리를 따라 도는 빛(LIVE DEMO 칸 · 주요 성과 머리 카드 · 프로필 사진) — 화면에 들어올 때 한 바퀴(2.6초 — 2026-11-26 전엔 두 바퀴 4.8초) 뒤 사라짐, 마우스를 올리면 다시
     grad     첫 화면 문장 강조(「광고 밖까지」)에 한 번 흐르는 그라데이션 글자(2.8초 — 2026-11-26 전엔 4.5초 · 문장에 마우스를 올리면 다시). 색은 사이트 강조색 계열만(보라 없음)
     theme    테마 단추를 누르면 단추 자리에서 원이 퍼지며 바뀐다(View Transitions — 없으면 바로 바뀜)
     deck     (장 넘김) 주제가 바뀌는 넘김에 띠가 차례로 무대를 덮었다 걷히며 다음 주제 번호 · 이름이 지나간다(「촤라락」), 같은 주제 안 다음 장은
              트랙이 살짝 물러났다 돌아온다. ?tx=layer(기본) · slice · 0 — 2026-12-09 초안

   끄는 법: 주소 ?fx=0 (이 탭만 — sessionStorage) · localStorage psj-fx=0 (이 브라우저) · 한 가지만 끄려면 FX_CONF 의 그 이름을 false.
   동작 줄이기 · 인쇄 · 다른 탭 · 화면 밖이면 루프를 멈춘다(aurora 는 동작 줄이기에서 멈춘 한 장만 그린다). 외부 요청 없음.
   이 파일은 app.js 앞에 읽는다(인쇄 직전 처리가 app.js 의 인쇄 줄바꿈보다 먼저 돌아야 해서) — 실제 시작은 DOMContentLoaded(그때는 app.js 가 다 그린 뒤).
   ========================================================================= */
(function () {
  'use strict';
  const root = document.documentElement;
  const CONF = Object.assign({ aurora: true, tilt: true, magnet: true, cursor: true, spot: true, scramble: true, beam: true, grad: true, theme: true, deck: true }, window.FX_CONF || {});

  /* ---------------------------------------------------------- 켜고 끄기 */
  let off = false;
  try {
    const m = /[?&]fx=([^&#]*)/.exec(location.search);
    if (m) { if (m[1] === '0') sessionStorage.setItem('psj-fx', '0'); else sessionStorage.removeItem('psj-fx'); }
    off = sessionStorage.getItem('psj-fx') === '0' || localStorage.getItem('psj-fx') === '0';
  } catch (e) { off = /[?&]fx=0(?:&|#|$)/.test(location.search); }

  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const FINE = matchMedia('(hover: hover) and (pointer: fine)');
  const loops = new Set();                 // 지금 돌고 있는 rAF 루프 이름(점검용 — FX.info().loops)
  const mods = [];                         // 켜진 효과 이름
  let printing = false;
  const holds = [];                        // 인쇄 · 장 넘김 전환 직전에 부르는 정리 함수
  const hold = () => holds.forEach(f => { try { f(); } catch (e) {} });
  let vtSeq = 0;                           // 테마 전환 차례 — 건너뛰어진 앞 전환이 새 전환의 표시(fx-vt · 원 자리)를 떼지 않게

  const FX = window.FX = {
    on: !off,
    info: () => ({ on: !off, mods: mods.slice(), loops: loops.size, loopNames: [...loops], reduce: RM.matches, fine: FINE.matches, aurora: FX._aurora ? FX._aurora() : null, tx: FX._tx ? FX._tx() : null }),
    // app.js 테마 단추가 부른다 — 켜져 있으면 단추 자리에서 원이 퍼지며 바뀐다
    // (2026-12-05 T-50) 원 퍼짐은 CSS 애니메이션(style.css FX 블록 fxVtIn — 원 자리는 --fx-vt-x · y · r)이 그린다. 예전 WAAPI(root.animate ·
    // pseudoElement '::view-transition-new(root)')는 그 애니메이션이 도는 중에 전환이 건너뛰어지면(앞 전환이 끝나기 전 · 끝날 무렵에 다시 골라
    // 새 전환이 앞 전환을 건너뜀 — 테마 창에서 0.9초 안쪽으로 연달아) Chrome 렌더러가 영구히 멈췄다(헤드리스 · 실제 Chrome 158 모두 — 할일 T-50)
    themeSwap(apply, from) {
      if (off || !CONF.theme || !document.startViewTransition || RM.matches || printing) { apply(); return; }
      const r = from ? from.getBoundingClientRect() : { left: innerWidth / 2, top: 0, width: 0, height: 0 };
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const R = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
      const my = ++vtSeq, rs = root.style;
      rs.setProperty('--fx-vt-x', Math.round(x) + 'px'); rs.setProperty('--fx-vt-y', Math.round(y) + 'px'); rs.setProperty('--fx-vt-r', R + 'px');
      root.classList.add('fx-vt');
      let t;
      try { t = document.startViewTransition(apply); } catch (e) { root.classList.remove('fx-vt'); apply(); return; }
      t.ready.catch(() => {});
      t.finished.catch(() => {}).then(() => {
        if (my !== vtSeq) return;   // 더 새 전환이 돌고 있다 — 그 전환이 끝날 때 뗀다
        root.classList.remove('fx-vt'); ['--fx-vt-x', '--fx-vt-y', '--fx-vt-r'].forEach(k => rs.removeProperty(k));
      });
    },
  };
  if (off) { root.classList.add('fx-off'); return; }
  root.classList.add('fx-on');

  /* 인쇄 직전 — app.js 의 인쇄 처리(줄바꿈 묶음 등)보다 먼저 돈다(이 파일이 먼저 읽혀 먼저 등록) */
  addEventListener('beforeprint', () => { printing = true; hold(); });
  addEventListener('afterprint', () => { printing = false; });
  // 「장으로 보기 / 스크롤로 보기」 — 절을 옮기기 전에 글자 효과를 끝낸다(장 넘김이 절 머리를 복사한다)
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#modeBtn')) hold(); }, true);

  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const tabmode = () => root.classList.contains('tabmode');
  // 「첫 화면 빛 구역」인가 — 첫 화면 빛(aurora)의 마우스 효과가 켜지고 화면 전체 마우스 빛(spot)은 꺼지는 곳. 기본은 .hero 안,
  // 넓은 화면 장 넘김에서는 aurora 가 무대를 넓힌 장 전체(아래 fit — 2026-11-29)로 바꿔 끼운다. 두 효과가 같은 경계를 쓴다
  let heroAt = t => !!(t && t.closest && t.closest('.hero'));
  const lerp = (a, b, k) => a + (b - a) * k;

  /* CSS 색(이름 · hex · rgb · color-mix 무엇이든) → [r, g, b] 0~1 */
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
  function rgb(v) {
    if (!probe.isConnected) document.body.appendChild(probe);
    probe.style.color = ''; probe.style.color = v;
    const m = /rgba?\(([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(getComputedStyle(probe).color) || [0, 0, 0, 0];
    return [m[1] / 255, m[2] / 255, m[3] / 255];
  }
  const tok = n => getComputedStyle(root).getPropertyValue(n).trim();

  /* 테마가 바뀌면 알린다 (data-theme 바뀜 · 시스템 테마 바뀜) */
  const themeSubs = [];
  const onTheme = f => themeSubs.push(f);
  new MutationObserver(() => themeSubs.forEach(f => f())).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  const sysDark = matchMedia('(prefers-color-scheme: dark)');
  (sysDark.addEventListener ? sysDark.addEventListener('change', () => themeSubs.forEach(f => f())) : sysDark.addListener(() => themeSubs.forEach(f => f())));

  /* =========================================================== aurora */
  // 셰이더 색 = 빛 덩어리 넷(b1~b4)의 가중 평균. 넷이 모두 멀면(가중치 합 w → 0) 색이 검정으로 떨어지므로 그곳은 투명하게(a *= smoothstep(0, .003, w)) —
  // 안 하면 「핵심 과업」 칸 둘레 테두리 빛(halo)이 라이트 테마에서 회색 얼룩이 된다(2026-11-29 교차 검증, CLAUDE.md 5-8)
  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const FS = `precision mediump float;
varying vec2 v;
uniform vec2 R; uniform float T; uniform vec3 M; uniform vec4 F; uniform vec4 P[3];
uniform vec3 C1; uniform vec3 C2; uniform vec3 C3; uniform vec2 A;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int k=0;k<4;k++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
float inside(vec4 r,vec2 u){vec2 lo=smoothstep(r.xy-.045,r.xy+.03,u)*(1.-smoothstep(r.zw-.03,r.zw+.045,u));return lo.x*lo.y;}
void main(){
  float asp=R.x/R.y; vec2 p=vec2(v.x*asp,v.y); float t=T*.05;
  vec2 c=vec2(F.x*asp,F.y); vec2 e=vec2(F.z*asp,F.w);
  float s=max(.16,min(e.x,e.y)*.62);
  vec2 q=vec2(fbm(p*1.5+vec2(0.,t)),fbm(p*1.5+vec2(5.2,-t)));
  float f=fbm(p*1.15+1.9*q+vec2(t*.8,-t*.5));
  vec2 o1=c+e*vec2(1.05*cos(T*.13),1.08*sin(T*.11));
  vec2 o2=c+e*vec2(1.1*cos(T*.09+2.1),1.05*sin(T*.15+1.));
  vec2 o3=c+e*vec2(1.08*sin(T*.07+4.),1.1*cos(T*.12+3.));
  vec2 o4=c+e*vec2(.95*cos(T*.05+5.),-1.1*sin(T*.08+.5));
  float b1=exp(-dot(p-o1,p-o1)/(s*s)),b2=exp(-dot(p-o2,p-o2)/(s*s*.8)),b3=exp(-dot(p-o3,p-o3)/(s*s*.7)),b4=exp(-dot(p-o4,p-o4)/(s*s*.9));
  vec2 d=max(abs(p-c)-e,0.); float halo=exp(-dot(d,d)/(s*s*.35));
  float w=b1+b2+b3+b4*.8+1e-4;
  vec3 col=(C1*b1+C2*b2+C3*b3+C1*b4*.8)/w;
  col=mix(col,C3,smoothstep(.45,.9,f)*.35);
  float a=clamp(w*.85+halo*.45,0.,1.)*(.6+.55*smoothstep(.28,.82,f));
  a*=smoothstep(0.,.003,w);
  vec2 mp=vec2(M.x*asp,M.y); float ml=exp(-dot(p-mp,p-mp)/.05)*M.z;
  col=mix(col,C2,ml*.45); a=max(a,ml*.65);
  float pr=max(inside(P[0],v),max(inside(P[1],v),inside(P[2],v)));
  a*=mix(1.,A.y,pr);
  a*=smoothstep(1.,.86,v.y)*smoothstep(0.,.05,v.y);
  a=clamp(a*A.x,0.,1.);
  gl_FragColor=vec4(col*a,a);
}`;
  // display: contents 로 풀린 틀(휴대폰 첫 화면 .hero-l)은 자식들을 합친 사각형
  function rectOf(n) {
    const r = n.getBoundingClientRect(); if (r.width && r.height) return r;
    let L = Infinity, T = Infinity, Rr = -Infinity, B = -Infinity;
    Array.from(n.children).forEach(c => { const q = c.getBoundingClientRect(); if (!q.width || !q.height) return; L = Math.min(L, q.left); T = Math.min(T, q.top); Rr = Math.max(Rr, q.right); B = Math.max(B, q.bottom); });
    return L < Infinity ? { left: L, top: T, right: Rr, bottom: B, width: Rr - L, height: B - T } : null;
  }
  function aurora(host) {
    const stage = document.createElement('div'); stage.className = 'fx-stage'; stage.setAttribute('aria-hidden', 'true');
    const cv = document.createElement('canvas'); cv.className = 'fx-aurora';
    const grid = document.createElement('i'); grid.className = 'fx-grid';
    stage.append(cv, grid); host.prepend(stage); host.classList.add('fx-host');
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    let prog = null, U = {}, pre = null;
    // 컴파일 · 링크를 걸기만 한다(결과는 build 가 본다 — 상태를 묻는 순간 끝날 때까지 기다리므로)
    const mk = () => {
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const o = { p: gl.createProgram() }; gl.attachShader(o.p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(o.p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(o.p);
      return o;
    };
    const build = () => {
      const o = pre || mk(); pre = null;
      if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) return false;   // 셰이더 컴파일이 실패해도 링크가 실패한다
      prog = o.p; gl.useProgram(prog);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['R', 'T', 'M', 'F', 'P', 'C1', 'C2', 'C3', 'A'].forEach(k => { U[k] = gl.getUniformLocation(prog, k === 'P' ? 'P[0]' : k); });
      return true;
    };
    const init = () => {
    if (!gl || !build()) { stage.classList.add('fx-nogl'); mods.push('aurora(css)'); return; }
    mods.push('aurora');

    const S = { w: 0, h: 0, focus: [.7, .5, .2, .35], prot: new Float32Array(12), mouse: [.5, .5, 0], mt: [.5, .5, 0], col: null, alpha: [.9, .4], t0: 0, intro: 0, vis: false, last: 0,
      tacc: 14, speed: 1, wake: 0, prev: 0, rest: false };
    // 쉬기(2026-11-23 — WCAG 2.2.2 「5초 넘게 저절로 움직이는 것은 멈출 수 있어야」 · 배터리): 마지막으로 깨운 뒤 REST_AFTER 가 지나면
    // 흐름이 2.5초 동안 느려져 멈춘 한 장이 되고 루프도 끈다. 첫 화면 위 마우스 움직임 · 테마 바꿈 · 탭 돌아옴 · 화면에 다시 들어옴이 깨운다
    const REST_AFTER = 1500;                           // 1.5초 + 잦아듦 2.5초 = 4초 안에 멈춤(web-design-guidelines 「5초 넘는 자동 움직임」 · 2026-11-26 본인 「로딩이 길어졌다」 — 첫 화면이 더 빨리 자리 잡게 2.5 → 1.5초)
    // 캔버스 해상도 = CSS 크기 × 0.5 (흐린 빛이라 충분 · GPU 부담 ¼). 그래픽 카드 없이 CPU 로 그리는 브라우저(SwiftShader · llvmpipe —
    // 드라이버가 막힌 회사 PC 등)는 처음부터 0.25 · 20fps. 그려 보고 프레임이 밀리면(1초 평균 28ms 넘음) 한 단계씩 더 낮춘다(0.5 → 0.35 → 0.25 → 멈춘 한 장)
    let soft = false;
    try { const x = gl.getExtension('WEBGL_debug_renderer_info'); soft = /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); } catch (e) {}
    const LV = [[.5, FINE.matches ? 40 : 30], [.35, 30], [.25, 20]];
    let lv = soft ? 2 : 0, SCALE = LV[lv][0], FPS = LV[lv][1], still = false;
    const perf = { n: 0, sum: 0, prev: 0 };
    const slower = () => {
      if (lv >= LV.length - 1) { still = true; loops.delete('aurora'); return; }   // 가장 낮은 단계도 무거우면 멈춘 한 장으로
      lv++; SCALE = LV[lv][0]; FPS = LV[lv][1]; S.w = 0; place();
    };
    const colors = () => {
      S.col = [rgb(tok('--fx-a1')), rgb(tok('--fx-a2')), rgb(tok('--fx-a3'))];
      S.alpha = [parseFloat(tok('--fx-a-max')) || .9, parseFloat(tok('--fx-a-text')) || .4];
      if (RM.matches) draw(performance.now());
    };
    // (2026-11-29 본인 「장으로 볼 때 첫 페이지 흐린 광원 효과 우측이 짤린다」) 넓은 화면 장 넘김(html.tm-wide)은 .tm-inner 가 장 안쪽 여백(--px · --py)을 두고
    // 첫 화면(.hero)을 그 안에 넣어, 무대(.hero 크기)가 여백 띠에서 잘렸다 — 1463×800 은 「핵심 과업」 칸 오른쪽 끝과 무대 오른쪽 끝이 같은 1420px 라
    // 빛이 칼로 자른 듯 끊기고 오른쪽 43px · 위아래 27px 가 비었다. 그래서 무대를 그 장(.tm-inner 테두리 상자 — 여러 단이라 .hero 가 든 단 한 칸) 전체로 넓힌다.
    // 덧그림(absolute · 장 상자 안)이라 장 나눔 · 배치는 그대로. 절 배율(zoom)이 걸리면 화면 px ÷ 배율 = 무대 안 px. 스크롤판 · 좁은 화면 장 넘김은 inset 0(원래대로)
    let zone = null;   // 무대가 덮는 장(.tm-inner — 넓은 화면 장 넘김일 때만) — 마우스 구역(heroAt)이 이 안의 무대 상자까지 넓어진다
    heroAt = (t, x, y) => {
      if (!t || !t.closest) return false;
      if (t.closest('.fx-host')) return true;
      if (!zone || !(zone.contains(t) || t.closest('.tm-edge'))) return false;   // 장 가장자리 넘김 화살표(.tm-edge)는 장 밖 요소지만 무대 위에 뜬다
      const r = stage.getBoundingClientRect(); return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
    };
    const fit = () => {
      let ins = '';
      const inner = root.classList.contains('tm-wide') && host.closest('.tm-inner');
      if (inner && stage.clientWidth) {
        const pr = inner.getBoundingClientRect(), hb = host.getBoundingClientRect(), z = stage.getBoundingClientRect().width / stage.clientWidth;
        if (pr.width && pr.height && z > 0) {
          const L = pr.left + Math.max(0, Math.floor((hb.left - pr.left + 1) / pr.width)) * pr.width;   // .hero 가 든 단(장)의 왼쪽 끝
          const o = v => (-Math.max(0, v) / z).toFixed(1) + 'px';
          ins = [o(hb.top - pr.top), o(L + pr.width - hb.right), o(pr.bottom - hb.bottom), o(hb.left - L)].join(' ');
        }
      }
      if (stage.style.inset !== ins) stage.style.inset = ins;
      zone = ins ? inner : null;
      if (tabmode() && cv.style.transform) cv.style.transform = '';   // 스크롤판 시차(아래 scroll)로 밀어 둔 캔버스 — 장 넘김에서는 scroll 처리가 건너뛰어 그대로 남았다
    };
    const place = () => {
      fit();
      const hr = stage.getBoundingClientRect(); if (!hr.width || !hr.height) return;
      const w = Math.max(2, Math.round(cv.clientWidth * SCALE)), h = Math.max(2, Math.round(cv.clientHeight * SCALE));
      if (w !== S.w || h !== S.h) { S.w = cv.width = w; S.h = cv.height = h; gl.viewport(0, 0, w, h); }
      const uv = (r) => [(r.left - hr.left) / hr.width, (r.top - hr.top) / hr.height, (r.right - hr.left) / hr.width, (r.bottom - hr.top) / hr.height];
      // 빛은 「핵심 과업」 칸 둘레를 돈다(칸이 가운데를 가리므로 테두리 · 칸 사이로 새어 나온다)
      const fb = host.querySelector('#mboard') || host.querySelector('.hero-r');
      if (fb) { const u = uv(fb.getBoundingClientRect()); S.focus = [(u[0] + u[2]) / 2, (u[1] + u[3]) / 2, Math.max(.04, (u[2] - u[0]) / 2), Math.max(.06, (u[3] - u[1]) / 2)]; }
      // 바탕 위에 바로 놓인 글자(소개 · 「핵심 성과」 · 「핵심 과업」 머리)는 빛을 옅게 — 글자 대비(4.5:1)를 지킨다. 카드 안 글자는 카드 바탕 위라 상관없음
      S.prot.fill(0);
      [host.querySelector('.hero-l'), host.querySelector('.hkey-h'), host.querySelector('.mb-h')].forEach((n, i) => { const r = n && rectOf(n); if (r) S.prot.set(uv(r), i * 4); });
      const g = (fb || host).getBoundingClientRect();
      stage.style.setProperty('--fx-fx', ((g.left + g.width / 2 - hr.left) / hr.width * 100).toFixed(1) + '%');
      stage.style.setProperty('--fx-fy', ((g.top + g.height / 2 - hr.top) / hr.height * 100).toFixed(1) + '%');
      if (RM.matches || !S.vis || S.rest || still) draw(performance.now());   // 캔버스 크기를 바꾸면 지워지므로 쉬는 중에도 한 장 다시 — 성능이 모자라 멈춘 한 장(still)도(2026-11-29 교차 검증: 창 크기 · 보기 전환 뒤 빛이 사라졌다)
    };
    function draw(now) {
      if (!S.col || gl.isContextLost()) return;
      const dt = S.prev ? Math.min(.1, (now - S.prev) / 1000) : 0; S.prev = now;
      S.speed = RM.matches ? 0 : now - S.wake > REST_AFTER ? Math.max(0, S.speed - dt / 2.5) : Math.min(1, S.speed + dt / .8);
      S.tacc += dt * S.speed * S.speed;                  // 속도를 제곱으로 — 멈출 때 부드럽게 잦아든다
      const T = S.tacc;
      S.intro = RM.matches ? 1 : Math.min(1, S.intro + .025);
      for (let i = 0; i < 3; i++) S.mouse[i] = lerp(S.mouse[i], S.mt[i], .08);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.R, S.w, S.h); gl.uniform1f(U.T, T);
      gl.uniform3f(U.M, S.mouse[0], S.mouse[1], S.mouse[2]);
      gl.uniform4f(U.F, S.focus[0], S.focus[1], S.focus[2], S.focus[3]);
      gl.uniform4fv(U.P, S.prot);
      gl.uniform3fv(U.C1, S.col[0]); gl.uniform3fv(U.C2, S.col[1]); gl.uniform3fv(U.C3, S.col[2]);
      const ease = 1 - Math.pow(1 - S.intro, 3);
      gl.uniform2f(U.A, S.alpha[0] * ease, S.alpha[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    let raf = 0;
    const want = () => S.vis && !document.hidden && !RM.matches && !printing && !still;
    const frame = now => {
      raf = 0;
      if (!want()) { loops.delete('aurora'); perf.prev = 0; return; }
      if (perf.prev && now - S.t0 > 2500) { const g = now - perf.prev; if (g < 250) { perf.sum += g; perf.n++; } }   // 첫 2.5초(페이지 그리기 · 차트 등장)는 재지 않는다
      perf.prev = now;
      if (perf.n >= 45) { const avg = perf.sum / perf.n; perf.n = perf.sum = 0; if (avg > 28) slower(); }
      if (now - S.last >= 1000 / FPS - 2) { S.last = now; draw(now); }
      if (S.speed <= 0 && S.mouse[2] < .01 && S.intro >= 1) { S.rest = true; S.prev = 0; loops.delete('aurora'); return; }   // 멈춘 한 장 — 루프 끔
      if (!still) raf = requestAnimationFrame(frame);
    };
    const run = () => { if (want() && !raf && !S.rest) { loops.add('aurora'); raf = requestAnimationFrame(frame); } };
    const wake = () => { S.wake = performance.now(); if (S.rest) { S.rest = false; S.prev = 0; } run(); };
    S.t0 = S.wake = performance.now();
    FX._aurora = () => ({ soft, level: lv, scale: SCALE, fps: FPS, still, rest: S.rest, speed: +S.speed.toFixed(2), size: [S.w, S.h] });
    colors(); place();
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { S.vis = es[es.length - 1].isIntersecting; if (S.vis) { place(); wake(); } }, { rootMargin: '80px 0px' }).observe(host);
    else { S.vis = true; run(); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
    afterPrint(run);
    if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(place)).observe(host);
    addEventListener('resize', () => requestAnimationFrame(place));
    ['tm:mode', 'tm:ready', 'tm:stop'].forEach(ev => document.addEventListener(ev, () => setTimeout(place, 60)));   // 장 넘김 켜고 끄기 · 넓은/좁은 배치 바뀜 — 무대 넓이(fit)도 다시
    onTheme(() => requestAnimationFrame(() => { colors(); if (S.rest || still) draw(performance.now()); wake(); }));   // still 은 루프가 다시 돌지 않으므로 새 색으로 한 장
    RM.addEventListener && RM.addEventListener('change', () => { colors(); place(); wake(); });
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); stage.classList.add('fx-nogl'); });
    cv.addEventListener('webglcontextrestored', () => { stage.classList.remove('fx-nogl'); if (build()) { colors(); place(); wake(); } });
    // 마우스 — 빛이 따라오고 점 격자가 켜진다(마우스만). 구역은 heroAt(.hero 안 · 넓은 화면 장 넘김은 넓힌 무대 전체) — 예전엔 .hero 에만 달아,
    // 무대를 넓힌 띠(장 안쪽 여백)에서는 이 효과가 꺼지고 화면 전체 마우스 빛(spot)이 빛 캔버스 아래에서 흐리게 켜졌다(2026-11-29)
    if (FINE.matches) {
      let gr = 0, gx = 0, gy = 0, inside = false;
      const leave = () => { inside = false; if (gr) { cancelAnimationFrame(gr); gr = 0; } S.mt[2] = 0; stage.classList.remove('fx-lit'); if (!S.rest) run(); };   // 대기 중인 켜기 예약도 지움(떠난 뒤 다시 켜지지 않게)
      addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        if (!heroAt(e.target, e.clientX, e.clientY)) { if (inside) leave(); return; }
        inside = true;
        const r = stage.getBoundingClientRect();
        S.mt = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, 1];
        if (performance.now() - S.wake > 400) wake();
        gx = e.clientX - r.left; gy = e.clientY - r.top;
        if (!gr) gr = requestAnimationFrame(() => { gr = 0; stage.style.setProperty('--fx-gx', gx.toFixed(0) + 'px'); stage.style.setProperty('--fx-gy', gy.toFixed(0) + 'px'); stage.classList.add('fx-lit'); });
      }, { passive: true });
      document.addEventListener('mouseout', e => { if (inside && !e.relatedTarget) leave(); });   // 창 밖으로
    }
    // 스크롤 — 첫 화면이 올라가는 동안 빛은 조금 느리게(시차)
    let sr = 0;
    addEventListener('scroll', () => {
      if (sr || tabmode() || RM.matches) return;
      sr = requestAnimationFrame(() => { sr = 0; const y = Math.max(0, Math.min(scrollY, stage.offsetHeight)); cv.style.transform = y ? `translate3d(0, ${(y * .32).toFixed(1)}px, 0)` : ''; });
    }, { passive: true });
    };
    // (2026-11-26 본인 「로딩도 길어졌다」) 셰이더 준비를 메인 스레드 밖에서 — KHR_parallel_shader_compile 이 있으면 컴파일 · 링크를 걸어 두고
    // 끝났는지만 프레임마다 본다(윈도 그래픽 드라이버는 첫 컴파일이 수십~수백 ms 라 그동안 첫 화면이 멈췄다). 없으면 예전처럼 바로
    const par = gl && gl.getExtension('KHR_parallel_shader_compile');
    if (!par) { init(); return; }
    pre = mk();
    let tries = 0;
    const poll = () => { if (gl.isContextLost() || gl.getProgramParameter(pre.p, par.COMPLETION_STATUS_KHR) || ++tries > 90) init(); else requestAnimationFrame(poll); };
    requestAnimationFrame(poll);
  }

  /* =========================================================== tilt · magnet — 마우스 쪽으로 기울기 · 끌려오기 */
  const TILT = '.mboard > .mp, a.rs-card, .gcard, .pillar, .belief, .score';
  const MAG = '.mast nav a, .mast .iconbtn, .tbtn, .btn, .mb-more, .seg button';
  function pointerFx() {
    const items = new Map();    // 요소 → { kind, x, y, tx, ty }
    let raf = 0, px = 0, py = 0, curT = null, curM = null;
    const persp = new Set();
    if (CONF.tilt) { $$(TILT).forEach(n => n.parentElement && persp.add(n.parentElement)); persp.forEach(p => p.classList.add('fx-persp')); mods.push('tilt'); }
    if (CONF.magnet) mods.push('magnet');
    const get = (n, kind) => { let s = items.get(n); if (!s) { s = { kind, x: 0, y: 0, tx: 0, ty: 0 }; items.set(n, s); } return s; };
    const aim = () => {
      if (curT) {
        const r = curT.getBoundingClientRect(), s = get(curT, 't');
        const nx = Math.max(-.5, Math.min(.5, (px - r.left) / r.width - .5)), ny = Math.max(-.5, Math.min(.5, (py - r.top) / r.height - .5));
        const max = r.width > 440 ? 3.2 : 5.5;
        s.tx = nx * 2 * max; s.ty = ny * 2 * max;
      }
      if (curM) {
        const r = curM.getBoundingClientRect(), s = get(curM, 'm');
        const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
        s.tx = Math.max(-6, Math.min(6, dx * .22)); s.ty = Math.max(-4, Math.min(4, dy * .3));
      }
    };
    const paint = () => {
      raf = 0; aim();
      let busy = false;
      items.forEach((s, n) => {
        s.x = lerp(s.x, s.tx, .16); s.y = lerp(s.y, s.ty, .16);
        const idle = Math.abs(s.x) < .02 && Math.abs(s.y) < .02 && !s.tx && !s.ty;
        if (idle) { n.style.removeProperty(s.kind === 't' ? 'rotate' : 'translate'); n.classList.remove('fx-tilting'); items.delete(n); return; }
        busy = true;
        if (s.kind === 't') {
          const ang = Math.hypot(s.x, s.y);
          n.style.rotate = ang < .01 ? '' : `${(-s.y / ang).toFixed(3)} ${(s.x / ang).toFixed(3)} 0 ${ang.toFixed(2)}deg`;
          n.classList.add('fx-tilting');
        } else n.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`;
      });
      if (busy) { raf = requestAnimationFrame(paint); loops.add('pointer'); } else loops.delete('pointer');
    };
    const kick = () => { if (!raf) { raf = requestAnimationFrame(paint); loops.add('pointer'); } };
    const release = n => { const s = n && items.get(n); if (s) { s.tx = 0; s.ty = 0; } };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || printing) return;
      px = e.clientX; py = e.clientY;
      const t = e.target.closest ? e.target : null;
      const dragging = document.querySelector('main.tm-dragging');
      const nt = CONF.tilt && t && !dragging ? t.closest(TILT) : null;
      const nm = CONF.magnet && t && !dragging ? t.closest(MAG) : null;
      if (nt !== curT) { release(curT); curT = nt; }
      if (nm !== curM) { release(curM); curM = nm; }
      if (curT || curM || items.size) kick();
    }, { passive: true });
    const leave = () => { release(curT); release(curM); curT = curM = null; kick(); };
    document.addEventListener('pointerleave', leave);
    addEventListener('blur', leave);
    addEventListener('scroll', () => { if (curT) kick(); }, { passive: true });
    holds.push(() => { items.forEach((s, n) => { n.style.removeProperty('rotate'); n.style.removeProperty('translate'); n.classList.remove('fx-tilting'); }); items.clear(); curT = curM = null; });
  }

  /* =========================================================== cursor — 맞춤 화살표(사이트 글자색 커서 그림)
     (2026-11-28 본인 「커서 파란 점 너무 별로」 → 미리보기 넷 중 「맞춤 화살표로」) 커서 모양은 style.css 맨 끝 「맞춤 화살표」 CSS 가 그린다 —
     여기서는 html.fx-cur 만 붙인다. 브라우저가 그리는 커서라 늦게 따라오거나 바쁠 때 멈추지 않고, 루프 · 이벤트가 없다.
     예전 판(11-23 따라오는 고리 → 11-28 점 표시)은 걷어냈다: transform 위치에 scale 이 곱해져 차트 · 링크 위에서 튐(016f806 · 07cf8d6 에서 고침),
     기본 커서와 둘이 겹침, 기본 커서를 숨기면 메인 스레드가 막힐 때 같이 멈춤. 다시 따라오는 장식을 만들지 않는다(web-motion 스킬 「하지 말 것」).
     움직이지 않는 그림이라 동작 줄이기에서도 쓴다(start 의 동작 줄이기 return 앞). 손가락 기기는 CSS 미디어가 거른다. */
  function cursor() { root.classList.add('fx-cur'); mods.push('cursor'); }

  /* =========================================================== spot — 화면 전체 마우스 빛(점 격자 + 옅은 빛)
     (2026-11-28 본인 「마우스 오버 효과가 첫 화면 외에도 화면 전체적으로」) 첫 화면 빛(aurora)의 「마우스 둘레 점 격자 켜짐 · 빛이 따라옴」을
     페이지 전체로 넓힌다. 글자 · 숫자 · 카드는 덮지 않는다 — 늘 바탕 위 · 내용 아래에 깐다:
       ① 페이지 층: body 첫 자식 fixed(z-index −1 — body 가 isolation 으로 쌓임 맥락). 바탕이 투명한 절 · 장 넘김에서 보인다.
       ② 절 층: 바탕색이 있는 절(스크롤판 — 핵심 요약 · 대시보드 · 성과 추이 · 그로스 · 주요 업무 · 경력 · 원칙)은 그 바탕이 ①을 가려서,
          절 안에 같은 층을 하나 더(절 = position relative · isolation, 층 = absolute inset 0 · 넘침 자름 · z-index −1). 장 넘김에서는 절 바탕이 투명이라 숨김(CSS).
     ①② 모두 같은 화면 좌표 · 같은 22px 점 격자로 놓아 절 경계에서 끊김 없이 이어진다. 움직임은 translate 만(합성 — 다시 그리기 없음):
     바깥 440px 원(가장자리 흐림 마스크 · 옅은 빛)을 마우스 자리로, 안쪽 점 무늬는 (화면 위치 mod 22)만큼 되밀어 점이 화면 격자에 고정된 채 둘레만 켜진다.
     첫 화면 빛 구역(heroAt — .hero 위, 넓은 화면 장 넘김은 넓힌 무대 전체)에서는 숨김(첫 화면 빛이 따로 함) · 데모 창 iframe 안 · 창 밖 · 다른 탭 · 인쇄에서 숨김. 마우스만(FINE) · 동작 줄이기에서는 만들지 않음(start). */
  function spot() {
    const R = 220, G = 22;
    const mk = () => { const el = document.createElement('div'); el.className = 'fx-spot'; el.setAttribute('aria-hidden', 'true'); el.appendChild(document.createElement('i')); return el; };
    const base = mk(); document.body.prepend(base);
    const clear = v => v === 'transparent' || v.replace(/\s/g, '').endsWith(',0)');
    const SKIP = new Set(['SCRIPT', 'TEMPLATE', 'STYLE']);
    const hosts = [];
    if (!tabmode()) $$('main > *').forEach(n => {            // 스크롤판(처음 열 때 늘 스크롤판)에서 바탕이 칠해진 절만
      if (n.classList.contains('hero') || SKIP.has(n.tagName)) return;
      const c = getComputedStyle(n);
      if (c.backgroundImage === 'none' && clear(c.backgroundColor)) return;
      const st = document.createElement('div'); st.className = 'fx-spot-stage'; st.setAttribute('aria-hidden', 'true');
      const sp = mk(); st.appendChild(sp); n.appendChild(st); n.classList.add('fx-spot-host');
      hosts.push({ n, sp, near: true });
    });
    root.classList.add('fx-spot-on'); mods.push('spot');
    let x = 0, y = 0, raf = 0, on = false;
    const mod = v => ((v % G) + G) % G;
    const put = (sp, px, py, P, Q) => { sp.style.translate = `${px}px ${py}px`; sp.firstChild.style.translate = `${-mod(P)}px ${-mod(Q)}px`; };
    const paint = () => {
      raf = 0; if (!on) return;
      const P = Math.round(x - R), Q = Math.round(y - R);
      put(base, P, Q, P, Q);
      const flat = !tabmode();
      for (const h of hosts) {
        const r = flat ? h.n.getBoundingClientRect() : null;
        const near = !!r && x > r.left - R && x < r.right + R && y > r.top - R && y < r.bottom + R;
        if (near) put(h.sp, P - r.left, Q - r.top, P, Q);
        else if (h.near) h.sp.style.translate = '-9999px -9999px';   // 멀면 한 번 치워 두고 더 안 건드림(절 층은 절 밖이 잘려 보이지 않는다)
        h.near = near;
      }
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const show = v => { if (v !== on) { on = v; root.classList.toggle('fx-spot-lit', v); } if (v) ask(); };
    const onPtr = e => {
      if (e.pointerType !== 'mouse' || printing) { show(false); return; }
      x = e.clientX; y = e.clientY;
      const t = e.target;
      show(!!(t && t.closest) && !heroAt(t, x, y) && !t.closest('iframe'));   // 첫 화면 빛 구역(heroAt)에서는 첫 화면 빛이 맡는다
    };
    addEventListener('pointermove', onPtr, { passive: true });
    addEventListener('pointerover', onPtr, { passive: true });       // 스크롤 · 장 넘김으로 아래가 바뀔 때(첫 화면에 들어오고 나감)
    addEventListener('scroll', () => { if (on && hosts.length) ask(); }, { passive: true });   // 마우스는 그대로 · 절이 움직임
    document.addEventListener('tm:mode', () => { if (on) ask(); });
    document.addEventListener('mouseout', e => { const r = e.relatedTarget; if (!r || r.tagName === 'IFRAME') show(false); });
    addEventListener('blur', () => show(false));
    document.addEventListener('visibilitychange', () => { if (document.hidden) show(false); });
    holds.push(() => show(false));
    FX._spot = () => ({ on, hosts: hosts.map(h => (h.n.id || h.n.className.split(' ')[0]) + (h.near ? '*' : '')) });
  }

  /* =========================================================== scramble — 꼬리표 해독 */
  const SCR = '.sec-h .tag, .growth-h .tag';
  const GLYPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+/<>';
  function scramble() {
    const live = new Set();
    mods.push('scramble');
    const done = job => { if (!live.has(job)) return; live.delete(job); cancelAnimationFrame(job.raf); job.nodes.forEach((t, i) => { if (t.data !== job.src[i]) t.data = job.src[i]; }); if (!live.size) loops.delete('scramble'); };
    holds.push(() => live.forEach(done));
    const run = el => {
      if (tabmode() || printing || RM.matches) return;
      const nodes = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) if (/[A-Za-z0-9]/.test(w.currentNode.data)) nodes.push(w.currentNode);
      if (!nodes.length) return;
      const job = { nodes, src: nodes.map(t => t.data), raf: 0, t0: performance.now() };
      const total = job.src.reduce((a, s) => a + s.length, 0), DUR = Math.min(900, 380 + total * 14);
      live.add(job); loops.add('scramble');
      const tick = now => {
        const k = (now - job.t0) / DUR;
        if (k >= 1) { done(job); return; }
        let at = 0;
        job.nodes.forEach((t, i) => {
          const s = job.src[i]; let out = '';
          for (let j = 0; j < s.length; j++, at++) {
            const c = s[j];
            out += (/[A-Za-z0-9]/.test(c) && at / total > k * 1.15 - .1) ? GLYPH[(Math.random() * GLYPH.length) | 0] : c;
          }
          if (t.data !== out) t.data = out;
        });
        job.raf = requestAnimationFrame(tick);
      };
      job.raf = requestAnimationFrame(tick);
    };
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); setTimeout(() => run(e.target), 120); } }), { threshold: .9 });
    const vh = innerHeight;
    $$(SCR).forEach(n => { const r = n.getBoundingClientRect(); if (r.top >= vh - 4 || r.bottom <= 0) io.observe(n); });
  }

  /* =========================================================== beam · grad — CSS 가 그리고, 여기서는 표시 · 움직임 예산만 */
  const BEAM = '.mp-dash, .rs-lead, .hero .portrait';
  const LOOP_CSS = [];
  function beam() {
    $$(BEAM).forEach(n => { n.classList.add('fx-beam', 'fx-idle'); LOOP_CSS.push(n); });   // 화면에 처음 들어올 때 돈다(그 전엔 멈춤)
    if (LOOP_CSS.length) mods.push('beam');
  }
  function grad() {
    $$('.thesis em').forEach(em => {
      if (em.querySelector('.fx-grad')) return;
      const s = document.createElement('span'); s.className = 'fx-grad fx-idle';
      while (em.firstChild) s.appendChild(em.firstChild);
      em.appendChild(s); LOOP_CSS.push(s);
    });
    mods.push('grad');
  }
  // 끝없이 도는 CSS 효과 — 화면 밖이면 멈춘다(.fx-idle — 효과 층(::after · 글자 바탕)만 멈춘다. app.js 의 .anim-idle 을 쓰면
  // 카드 자신의 등장 애니메이션(boardin · rise)까지 멈춰 화면 밖 카드가 투명한 채 굳었다 — 휴대폰 LIVE DEMO 칸). 다른 탭 .anim-hold 는 CSS
  function budget() {
    if (!('IntersectionObserver' in window) || !LOOP_CSS.length) return;
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('fx-idle', !e.isIntersecting)), { rootMargin: '150px 0px' });
    LOOP_CSS.forEach(n => io.observe(n));
  }

  /* =========================================================== deck — 장 넘김 「촤라락」 (2026-12-09 초안 · 본인 「페이지 넘길 때 막 비싼 웹사이트들처럼 애니메이션 효과 촤라락 하면서 넘어가는 방식」)
     topics.js go() 가 넘길 때마다 TopicsDeck.tx(info) 를 묻는다 — 여기서 돌려준 ms 동안 트랙을 그대로 두었다가(덮개가 무대를 다 덮은 순간) 바로 옮긴다(swap).
     · 주제가 바뀌는 넘김(단추 · 키 · 휠 · GNB · 목차 · 뒤로 가기 — 손으로 끄는 넘김은 topics.js 가 묻지 않음): 띠가 넘기는 방향에서 차례로 덮었다 걷힌다.
         layer(기본) 세 겹 — 카드색 → 코발트 → 먹색 차례로 덮고, 맨 위 먹색 띠에 다음 주제 「05 성과 추이 · PERFORMANCE」 가 띠보다 조금 느리게(시차) 지나간다.
                     걷힐 때는 거꾸로(먹색 → 코발트 → 카드색) — 마지막에 드러나는 띠가 카드색(--surface)이라 새 장이 거의 이음매 없이 나타난다
         slice      가로 조각 다섯 줄이 위에서부터 차례로 덮었다 같은 차례로 걷힌다 — 덮인 동안 가운데에 주제 이름
     · 같은 주제 안 다음 장(넓은 화면): 미끄러지는 동안 트랙이 살짝 물러났다(scale .965) 돌아온다 — 덮지 않음
     · 덮는 중에 또 넘기면 덮은 순간 가장 새 자리로(남은 ms 를 돌려줌), 걷히는 중이면 예전처럼 미끄러진다(덮개가 지나가며 가림)
     움직이는 것은 띠의 translate · 트랙의 scale · 글자 translate · opacity 뿐(WAAPI — 진짜 요소라 합성된다. SKILL 「하지 말 것」의 View Transition 의사 요소 WAAPI 와 다르다).
     동작 줄이기: 안 함(topics.js 도 묻지 않음) · 인쇄 · 「스크롤로 보기」: holds 에서 멈추고 숨김(덮개는 무대와 함께 사라짐) · 끝없이 도는 것 없음 · 길이 0.71초(slice 0.76초 · 예전 미끄러짐 0.74초) */
  function deckTx() {
    let mode = 'layer';
    try {
      const m = /[?&]tx=([a-z0-9]+)/.exec(location.search);
      if (m) sessionStorage.setItem('psj-tx', m[1]);
      mode = sessionStorage.getItem('psj-tx') || mode;
    } catch (e) {}
    const D = window.TopicsDeck;
    if (!D || !/^(layer|slice|cube|depth)$/.test(mode)) { mods.push('deck-off'); return; }
    /* (2026-12-09 3D 시안 · 본인 「화면 자체를 3D 웹페이지처럼 구상할 수 있는지」) cube · depth — 띠 대신 무대(.tm-stage)째 3D 로 움직인다.
       cube  주제가 바뀌면 무대가 정육면체의 한 면처럼 옆으로 돌아 들어가고(옆면으로 선 순간 트랙을 바꿔 끼움) 다음 면이 반대쪽에서 돌아 나온다.
             같은 주제 안 다음 장은 미끄러지는 동안 무대가 살짝 비껴 돈다(rotateY 7° · 회전목마).
       depth 주제가 바뀌면 지금 장이 카메라 쪽으로 다가오며 사라지고(앞으로 나아감) 다음 장이 멀리서 다가온다 — 이전으로는 거꾸로.
       읽는 동안은 평면이다(3D 는 옮겨 가는 0.8초만 — 기울어진 글자는 흐려 보여 읽기를 방해한다 · SKILL 「글자 위 시차 금지」).
       「장으로 보기」 전환 덮개는 layer 모양 그대로(그래서 fx-tx-layer 도 붙인다 — 띠 모양 규칙만 걸림). */
    const TD = mode === 'cube' || mode === 'depth';
    root.classList.add('fx-tx', 'fx-tx-' + mode);
    if (TD) root.classList.add('fx-tx-3d', 'fx-tx-layer');
    mods.push('deck-' + mode);
    const SLICE = mode === 'slice';
    const N = SLICE ? 5 : 3;
    // 길이 — 처음 판(들어옴 280 · 차례 45 · 다 덮인 채 쉼 20 · 나감 300 · 느린 출발 곡선)은 화면 기록에서 다 덮인 채 약 0.25초 멈춰 보여 줄였다
    const E = SLICE ? 240 : 260;          // 띠 하나가 들어오는 길이(ms)
    const X = SLICE ? 240 : 280;          // 띠 하나가 나가는 길이
    const S = SLICE ? 30 : 40;            // 띠 사이 차례
    const C = (N - 1) * S + E;            // 다 덮인 때 — topics.js 가 이때(+8ms) 트랙을 옮긴다
    const X0 = C + (SLICE ? 40 : 10);     // 걷히기 시작(트랙 옮기기가 늦어도 보이지 않게 여유 — layer 는 아래 겹 둘이 80ms 더 덮고 있다)
    const T = X0 + (N - 1) * S + X;       // 끝(layer 710 · slice 760ms)
    const EASE_IN = 'cubic-bezier(.5,0,.15,1)';   // 들어올 때 — 너무 느리게 출발하면 누른 뒤 한 박자 늦어 보인다
    const EASE_OUT = 'cubic-bezier(.62,0,.3,1)';  // 나갈 때
    let box = null, strips = [], lab = null, anims = [], coverAt = 0, endAt = 0, endT = 0, dipA = null, runId = 0;

    function build(stage) {
      box = document.createElement('div'); box.className = 'fx-tx-box'; box.setAttribute('aria-hidden', 'true');
      strips = [];
      for (let k = 0; k < N; k++) { const s = document.createElement('i'); s.className = 'fx-tx-s'; s.style.setProperty('--k', k); box.appendChild(s); strips.push(s); }
      lab = document.createElement('div'); lab.className = 'fx-tx-l';
      lab.innerHTML = '<b></b><span><strong></strong><small></small></span>';
      (SLICE ? box : strips[N - 1]).appendChild(lab);
      stage.appendChild(box);
    }
    function setLabel(info) {
      lab.querySelector('b').textContent = info.n || '';
      lab.querySelector('strong').textContent = info.label || '';
      lab.querySelector('small').textContent = String(info.en || '').split(/\s*[·|/]\s*/)[0];
    }
    const at = ms => Math.min(1, Math.max(0, ms / T));
    function stripKf(k, d) {
      const t0 = k * S, t1 = t0 + E;
      const x0 = X0 + (SLICE ? k : N - 1 - k) * S, x1 = x0 + X;   // layer 는 위 겹부터 걷힌다(겹이 거꾸로 드러남), slice 는 들어온 차례대로
      const off = `${d * 101}% 0`, gone = `${-d * 101}% 0`;
      const kf = [];
      if (t0 > 0) kf.push({ offset: 0, translate: off });
      kf.push({ offset: at(t0), translate: off, easing: EASE_IN }, { offset: at(t1), translate: '0 0' },
        { offset: at(x0), translate: '0 0', easing: EASE_OUT }, { offset: at(x1), translate: gone });
      if (x1 < T) kf.push({ offset: 1, translate: gone });
      return kf;
    }
    function labKf(d) {
      if (SLICE) return [   // 덮인 동안 가운데에서 떠올랐다가 걷히기 직전에 사라진다
        { offset: 0, opacity: 0, translate: '0 14px' },
        { offset: at(C - 140), opacity: 0, translate: '0 14px', easing: 'cubic-bezier(.22,1,.36,1)' },
        { offset: at(C), opacity: 1, translate: '0 0' },
        { offset: at(X0 - 10), opacity: 1, translate: '0 0', easing: 'ease-in' },
        { offset: at(X0 + 70), opacity: 0, translate: '0 -8px' },
        { offset: 1, opacity: 0, translate: '0 -8px' },
      ];
      // layer — 맨 위 띠 안에서 띠와 반대로 조금 움직여(시차) 화면에서는 띠보다 느리게 지나간다
      const t0 = (N - 1) * S;
      return [
        { offset: 0, opacity: 0, translate: `${-d * 22}vw 0` },
        { offset: at(t0), opacity: 0, translate: `${-d * 22}vw 0`, easing: EASE_IN },
        { offset: at(t0 + E), opacity: 1, translate: '0 0' },
        { offset: at(X0), opacity: 1, translate: '0 0', easing: EASE_OUT },
        { offset: at(X0 + X), opacity: 1, translate: `${d * 22}vw 0` },
        { offset: 1, opacity: 1, translate: `${d * 22}vw 0` },
      ];
    }
    let st3 = null;                        // 3D 로 움직이고 있는 무대
    function unstage() {
      if (!st3) return;
      st3.style.removeProperty('backface-visibility');
      if (st3.parentNode) st3.parentNode.classList.remove('fx-3d-run');
      st3 = null;
    }
    function finish() {
      runId++; clearTimeout(endT);
      anims.forEach(a => { try { a.cancel(); } catch (e) {} }); anims = [];
      if (box) box.classList.remove('on');
      unstage();
      coverAt = endAt = 0;
    }
    // 3D — 길이와 바꿔 끼우는 때(비율). 바꿔 끼우는 때 앞뒤로 무대가 옆면으로 서 있거나(cube) 투명한(depth) 틈을 두어 topics.js 의 swap 이 조금 늦어도 안 보이게
    const T3 = mode === 'cube' ? 860 : 780;
    const SW = mode === 'cube' ? 0.44 : 0.45, GAP = 0.06;
    function run3d(info) {
      finish();
      const st = info.stage, d = info.dir < 0 ? -1 : 1, my = runId;
      const W = st.clientWidth || innerWidth, P = Math.round(Math.max(1100, W * 2.6));
      const pz = v => `perspective(${P}px) translateZ(${Math.round(v)}px)`;
      let kf;
      if (mode === 'cube') {
        // 무대 가운데 뒤(폭의 절반)를 축으로 돈다 = 정육면체 — 축은 translateZ(−h) rotateY translateZ(h) 로 옮긴다.
        // (처음 판은 transform-origin 의 z 로 축을 뺐는데, perspective() 가 그 축을 눈 기준으로 삼아 0° 에서도 면이 1.24배로 부풀었다 — 화면 기록)
        // 도는 동안 카메라가 물러나(폭의 32%) 다가오는 모서리가 크게 부풀지 않게
        st.style.backfaceVisibility = 'hidden';
        const back = -W * 0.32, h = Math.round(W / 2);
        const cb = (z, r) => `${pz(z)} translateZ(${-h}px) rotateY(${r}deg) translateZ(${h}px)`;
        kf = [
          { offset: 0, transform: cb(0, 0), easing: 'cubic-bezier(.55,0,.75,.2)' },
          { offset: SW, transform: cb(back, -d * 90) },
          { offset: SW, transform: cb(back, d * 90) },
          { offset: SW + GAP, transform: cb(back, d * 90), easing: 'cubic-bezier(.2,.75,.3,1)' },
          { offset: 1, transform: cb(0, 0) },
        ];
      } else {
        // 앞으로(d=1): 지금 장이 다가오며(+28%) 사라지고 다음 장이 멀리서(−60%) 다가온다. 뒤로는 거꾸로
        const near = W * 0.28, far = -W * 0.6;
        kf = [
          { offset: 0, transform: pz(0), opacity: 1, easing: 'cubic-bezier(.5,0,.75,.15)' },
          { offset: SW, transform: pz(d > 0 ? near : far), opacity: 0 },
          { offset: SW, transform: pz(d > 0 ? far : near), opacity: 0 },
          { offset: SW + GAP, transform: pz(d > 0 ? far : near), opacity: 0, easing: 'cubic-bezier(.16,.84,.3,1)' },
          { offset: 1, transform: pz(0), opacity: 1 },
        ];
      }
      st3 = st;
      if (st.parentNode) st.parentNode.classList.add('fx-3d-run');
      anims = [st.animate(kf, { duration: T3 })];   // fill 없음 — 끝나면 transform 이 남지 않는다(무대 안 fixed 요소의 기준이 바뀌지 않게)
      const now = performance.now(); coverAt = now + T3 * SW; endAt = now + T3;
      endT = setTimeout(() => { if (my === runId) finish(); }, T3 + 40);
    }
    function swing(stage, d) {   // cube — 같은 주제 안 다음 장: 미끄러지는 동안 무대가 살짝 비껴 돈다
      if (dipA) { try { dipA.cancel(); } catch (e) {} }
      const W = stage.clientWidth || innerWidth, P = Math.round(Math.max(1100, W * 2.6)), ez = 'cubic-bezier(.4,0,.2,1)';
      const f = (r, z) => ({ transform: `perspective(${P}px) translateZ(${Math.round(z)}px) rotateY(${r}deg)` });
      try { dipA = stage.animate([Object.assign(f(0, 0), { easing: ez }), Object.assign(f(-d * 7, -W * 0.05), { offset: 0.42, easing: ez }), f(0, 0)], { duration: 740 }); } catch (e) { dipA = null; }
    }
    function run(info) {
      if (!box || box.parentNode !== info.stage) { if (box) box.remove(); build(info.stage); }
      finish();
      const d = info.dir < 0 ? -1 : 1, my = runId;
      box.style.setProperty('--d', d); box.dataset.d = String(d);
      setLabel(info);
      box.classList.add('on');
      const opt = { duration: T, easing: 'linear', fill: 'both' };
      anims = strips.map((s, k) => s.animate(stripKf(k, d), opt));
      anims.push(lab.animate(labKf(d), opt));
      const now = performance.now(); coverAt = now + C; endAt = now + T;
      endT = setTimeout(() => { if (my === runId) finish(); }, T + 40);
    }
    function dip(track) {
      if (dipA) { try { dipA.cancel(); } catch (e) {} }
      const ez = 'cubic-bezier(.4,0,.2,1)';
      try { dipA = track.animate([{ scale: 1, easing: ez }, { scale: 0.965, offset: 0.42, easing: ez }, { scale: 1 }], { duration: 740 }); } catch (e) { dipA = null; }
    }
    D.tx = info => {
      if (printing || RM.matches || !tabmode() || !info || !info.stage) return 0;
      const now = performance.now();
      // 아직 덮는 중 — 덮은 순간 가장 새 자리로. 같은 주제 안 다음 장이어도 여기서 기다린다(0 을 돌려주면 앞 넘김의 swap 이 취소되고 덮는 도중에 트랙이 미끄러졌다 — 교차 검증 12-09)
      if (now < coverAt - 4) { if (!TD) setLabel(info); return Math.ceil(coverAt - now) + 8; }
      if (!info.topic) {
        if (info.wide && info.track) { if (mode === 'cube' && now >= endAt) swing(info.stage, info.dir < 0 ? -1 : 1); else if (!TD || now >= endAt) dip(info.track); }
        return 0;
      }
      if (now < endAt) return 0;                                                            // 걷히는 중 — 예전처럼 미끄러짐
      if (TD) { run3d(info); return Math.round(T3 * SW) + 8; }
      run(info);
      return C + 8;
    };
    /* 「장으로 보기」 전환(스크롤 → 장, 2026-12-09 밤 — 본인 「알아서」) — 넓은 화면은 판을 나누느라 1~2초 멈춘다(헤드리스 1463×800 약 1.3~1.9초 · 단추 「바꾸는 중…」).
       누르는 순간 같은 덮개가 화면 전체(상단 바까지 — 위 막대가 왼쪽 GNB 로 바뀌는 모습도 가림)를 덮고, 장 넘김이 다 놓이면(tm:ready + 두 프레임 + 60ms) 걷힌다.
       무거운 전환(mode-toggle.js)은 덮개가 **다 덮여 멈춘 뒤에** 시작한다 — 클릭을 여기서 잡아 두었다가 덮인 뒤 단추를 다시 누른다(passOn).
       처음엔 덮는 도중에 무거운 일이 시작돼, 메인 스레드가 1.3초 막혔다 풀리는 순간 Chrome 이 덮개 애니메이션을 처음부터 다시 틀어 덮개가 0.2초 사라졌다
       (12-09 밤 화면 기록 1335 ~ 1531ms — 시작 시각이 정해지기 전에 막힘). 다 덮인 멈춘 그림이면 막혀도 그대로다.
       장 → 스크롤(0.1초 안)은 덮지 않는다. 판이 안 켜지면 6초에 걷는다. 보기 바꿈 집계는 psj:view(mode-toggle) 한 번이라 다시 누름은 두 번 세이지 않는다 */
    const EF = SLICE ? 220 : 240, SF = SLICE ? 26 : 35;   // 전환 덮개는 조금 빠르게 — 다 덮인 뒤에야 전환이 시작되므로(layer 310 · slice 324ms)
    let full = null, fullAnims = [], fullT = 0, fullOut = null, passing = false;
    function dropFull() { clearTimeout(fullT); fullAnims.forEach(a => { try { a.cancel(); } catch (e) {} }); fullAnims = []; if (full) full.remove(); full = null; fullOut = null; }
    function passOn(b) { passing = true; try { b.click(); } finally { passing = false; } }
    function fullIn() {
      dropFull();
      full = document.createElement('div'); full.className = 'fx-tx-box fx-tx-full on'; full.setAttribute('aria-hidden', 'true');
      full.style.setProperty('--d', 1); full.dataset.d = '1';
      const ss = [];
      for (let k = 0; k < N; k++) { const s = document.createElement('i'); s.className = 'fx-tx-s'; s.style.setProperty('--k', k); full.appendChild(s); ss.push(s); }
      const l = document.createElement('div'); l.className = 'fx-tx-l';
      l.innerHTML = '<span><strong>장으로 보기</strong><small>Page view</small></span>';
      (SLICE ? full : ss[N - 1]).appendChild(l);
      document.body.appendChild(full);
      const t0 = performance.now();
      fullAnims = ss.map((s, k) => s.animate([{ translate: '101% 0', easing: EASE_IN }, { translate: '0 0' }], { duration: EF, delay: k * SF, fill: 'both' }));
      fullAnims.push(l.animate(SLICE ? [{ opacity: 0, translate: '0 14px', easing: 'cubic-bezier(.22,1,.36,1)' }, { opacity: 1, translate: '0 0' }]
        : [{ opacity: 0, translate: '-22vw 0', easing: EASE_IN }, { opacity: 1, translate: '0 0' }], { duration: EF, delay: SLICE ? (N - 1) * SF + EF - 140 : (N - 1) * SF, fill: 'both' }));
      let gone = false;
      fullOut = () => {
        if (gone || !full) return; gone = true; clearTimeout(fullT);
        const wait = Math.max(0, (N - 1) * SF + EF + 60 - (performance.now() - t0));   // 다 덮이기 전이면 덮인 뒤에
        fullT = setTimeout(() => {
          if (!full) return;
          const old = fullAnims;
          fullAnims = ss.map((s, k) => s.animate([{ translate: '0 0', easing: EASE_OUT }, { translate: '-101% 0' }], { duration: X, delay: (SLICE ? k : N - 1 - k) * S, fill: 'both' }));
          fullAnims.push(l.animate(SLICE ? [{ opacity: 1 }, { opacity: 0 }] : [{ translate: '0 0', easing: EASE_OUT }, { translate: '22vw 0' }], { duration: SLICE ? 90 : X, fill: 'both' }));
          old.forEach(a => { try { a.cancel(); } catch (e) {} });
          fullT = setTimeout(dropFull, (N - 1) * S + X + 40);
        }, wait);
      };
    }
    document.addEventListener('click', e => {
      const b = e.target.closest ? e.target.closest('#modeBtn') : null;
      if (!b || passing || D.active || printing || RM.matches) return;
      e.stopImmediatePropagation(); e.preventDefault();
      if (full) return;   // 덮는 중 · 바꾸는 중에 또 누름 — 이미 넘겨 둠(holds 가 이때는 덮개를 안 지운다)
      try { fullIn(); } catch (err) { dropFull(); passOn(b); return; }
      const my = full;
      let fired = false;
      const fire = () => {
        if (fired || full !== my) return; fired = true; passOn(b);
        clearTimeout(fullT); fullT = setTimeout(() => fullOut && fullOut(), 6000);   // 판이 안 켜져도 걷는다(느린 기기에서 판 나누기가 길어도 그 전에 걷히지 않게 넉넉히)
      };
      // 다 덮인 그림이 한 번 그려진 뒤(두 프레임) 진짜 전환. 1.5초 안에 다 덮이지 않으면(숨은 탭 · 그리기 멈춤) 그냥 넘긴다 — 누름이 사라지지 않게(교차 검증 12-09)
      Promise.all(fullAnims.slice(0, N).map(a => a.finished)).catch(() => {}).then(() => requestAnimationFrame(() => requestAnimationFrame(fire)));
      fullT = setTimeout(fire, 1500);
    }, true);
    document.addEventListener('tm:ready', () => {
      if (!fullOut) return;
      const go = fullOut;
      // 첫 장이 그려진 뒤 — tm:ready 바로 다음이 새 배치의 첫 그리기(헤드리스 1463 약 0.9초 막힘)라 첫 프레임은 그 뒤에 온다. 두 프레임 + 60ms
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(go, 60)));
    });

    // 전환 덮개는 인쇄 · 장 → 스크롤 때만 지운다 — 덮개 뒤 다시 누름(passing)이나 덮는 중 또 누름(파일 앞쪽 #modeBtn 캡처 리스너의 hold() 가 이 리스너보다 먼저 불림)에서 지우면
    // 덮개가 사라졌다 처음부터 다시 덮였다(교차 검증 12-09)
    holds.push(() => { finish(); if (!passing && (printing || D.active)) dropFull(); if (dipA) { try { dipA.cancel(); } catch (e) {} dipA = null; } });
    document.addEventListener('tm:stop', () => { finish(); if (box) box.remove(); box = null; });
    FX._tx = () => ({ mode, cover: C, total: T, busy: performance.now() < endAt, full: !!full });
  }

  const afterPrintSubs = [];
  function afterPrint(f) { afterPrintSubs.push(f); }
  addEventListener('afterprint', () => afterPrintSubs.forEach(f => f()));

  /* =========================================================== 시작 */
  function start() {
    const hero = document.querySelector('.hero');
    try { if (CONF.grad) grad(); } catch (e) { console.warn('fx grad', e); }
    try { if (CONF.beam) beam(); } catch (e) { console.warn('fx beam', e); }
    budget();
    // 빛(WebGL)은 첫 화면이 그려진 뒤 한가할 때 — 예전엔 DOMContentLoaded 에서 바로 만들어 첫 그리기가 그만큼 늦었다(2026-11-26)
    const later = f => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(f, 120));
    if (CONF.aurora && hero) later(() => { try { aurora(hero); } catch (e) { console.warn('fx aurora', e); } });
    if (CONF.cursor) cursor();                               // 맞춤 화살표 — 그림이라 동작 줄이기에서도
    if (RM.matches) { mods.push('reduced'); return; }       // 움직임 효과는 여기까지 — 동작 줄이기면 멈춘 빛 · 정적 그라데이션만
    try { if (FINE.matches && (CONF.tilt || CONF.magnet)) pointerFx(); } catch (e) { console.warn('fx pointer', e); }
    try { if (FINE.matches && CONF.spot) spot(); } catch (e) { console.warn('fx spot', e); }
    try { if (CONF.scramble) scramble(); } catch (e) { console.warn('fx scramble', e); }
    try { if (CONF.deck) deckTx(); } catch (e) { console.warn('fx deck', e); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
