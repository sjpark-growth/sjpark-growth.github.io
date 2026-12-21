/* 3D 공간 구도 시험판 둘째 판 — space3d.html 전용 (2026-12-21). index.html 은 이 파일을 읽지 않는다.
   본인 「3D 고급 웹페이지처럼 — 지난번 내용이 너무 B급」 → 첫 판(12-14 네온 격자 바닥 · 빛 기둥 · 글자 판 사다리꼴 젖힘 · 첫 화면 상시 기울임)을 걷어내고:
   ① 뒤 공간 = 조명을 받는 「데이터 도시」(WebGL) — 기둥 높이는 series.js 의 실제 22개월 지표(25.1–26.10, 이미 화면 차트에 공개된 비율 · 지수).
      입사(25.07) 자리 바닥에 강조색 빛줄, 입사 뒤 기둥은 윗면에 강조색. 윤나는 바닥(반사) · 안개 · 역광 · 바닥 그늘(AO) · 디더 · 비네트.
      스크롤 = 시간: 카메라가 달 방향으로 지나가며 기둥이 차례로 솟고, 판 사이 「창」마다 다른 구도가 오며, 맨 끝은 도시 전체를 내려다봄.
   ② 절 = 떠 있는 판 — 읽는 동안 늘 반듯(글자를 기울이지 않음). 화면 위로 떠나는 판은 살짝 작아지며 안개 속으로 물러나고, 아래에서 오는 판은 물러난 데서 다가온다(scale · 안개만).
   ③ 판 사이 = 창(간격 20vh) — 그 사이로 도시가 보인다. ?s3=tight 는 간격을 예전처럼 좁게.
   모두 덧그림(transform · 캔버스). 쉴 때는 그리지 않는다(카메라가 멎으면 루프 멈춤 — 끝없이 도는 것 없음).
   동작 줄이기 = 도시 전체 한 장 · 판 그대로. 장 넘김(tabmode) · 인쇄 · ?fx=0 은 원래 화면. 라이브러리 · 외부 요청 없음. */
(() => {
  'use strict';
  const D = document, R = D.documentElement, W = window;
  const Q = new URLSearchParams(location.search);
  const TEST = Q.has('s3test');
  let fxOff = Q.get('fx') === '0';
  try { if (sessionStorage.getItem('psj-fx') === '0' || localStorage.getItem('psj-fx') === '0') fxOff = true; } catch (e) { /* 저장소 없음 */ }
  const MODES = { on: '3D 공간', tight: '판 간격 좁게', flat: '원래 화면' };
  let mode = Q.get('s3') in MODES ? Q.get('s3') : 'on';
  if (fxOff) mode = 'flat';
  const RMQ = W.matchMedia('(prefers-reduced-motion: reduce)');
  const FINE = W.matchMedia('(hover: hover) and (pointer: fine)');
  const api = { mode, frames: 0, world: false, lost: false };
  W.SPACE3D = api;

  testbar();
  if (mode === 'flat') return;
  R.classList.add('s3-on', 's3-' + mode);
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
    b.innerHTML = '<b>3D 시험</b>' + Object.keys(MODES).map(k => {
      const p = new URLSearchParams(keep); if (k !== 'on') p.set('s3', k);
      const qs = p.toString();
      return '<a href="' + (qs ? '?' + qs : location.pathname.split('/').pop() || './') + '"' + (k === mode ? ' aria-current="true"' : '') + '>' + MODES[k] + '</a>';
    }).join('') + '<small>배경 기둥 = 25.1–26.10 월별 지표</small>';
    b.title = '배경 기둥 = 25.1–26.10 월별 지표';
    const put = () => { D.body.appendChild(b); setTimeout(() => b.classList.add('s3-mini'), 5000); };   // 5초 뒤 작게 — 첫 화면 카드를 덮지 않게
    D.body ? put() : D.addEventListener('DOMContentLoaded', put);
  }

  /* ---------------- ② 절 = 떠 있는 판 — 떠날 때 물러나고, 올 때 다가온다(기울이지 않음) ---------------- */
  let secs = [];
  const collect = () => { const old = secs; secs = Array.from(main.querySelectorAll(':scope > section:not([hidden])'));
    old.forEach(s => { if (!secs.includes(s)) clear(s); });
    secs.forEach(s => { if (!s.s3fog) { const f = D.createElement('div'); f.className = 's3-fog'; f.setAttribute('aria-hidden', 'true'); s.appendChild(f); s.s3fog = f; } }); };
  collect();
  function clear(el) {
    if (el.style.transform) { el.style.transform = ''; el.style.transformOrigin = ''; }
    el.style.willChange = '';
    if (el.s3fog && el.s3fog.style.opacity) el.s3fog.style.opacity = '';
  }
  let settle = 0;      // 첫 화면 내려앉기 남은 정도(1 → 0)
  function stack() {
    if (RM() || deck()) { secs.forEach(clear); return; }
    const H = W.innerHeight;
    let n = 0;
    for (const s of secs) {
      if (s.parentElement !== main) { clear(s); continue; }
      if (settle > 0 && s === secs[0]) {
        const k = settle * settle;
        s.style.willChange = 'transform'; s.style.transformOrigin = '50% 40%';
        s.style.transform = 'translateY(' + (k * H * 0.02).toFixed(1) + 'px) scale(' + (1 - 0.05 * k).toFixed(4) + ')';
        n++; continue;
      }
      const r = s.getBoundingClientRect();
      if (r.bottom < -H * 0.2 || r.top > H * 1.2) { clear(s); continue; }
      let e = 0, top = false;
      if (r.bottom < H * 0.42) { e = sm((H * 0.42 - r.bottom) / (H * 0.5)); top = true; }        // 위로 떠남
      else if (r.top > H * 0.72) e = sm((r.top - H * 0.72) / (H * 0.36)) * 0.8;               // 아래에서 옴
      if (e < 0.004) { clear(s); continue; }
      s.style.willChange = 'transform';
      // 보이는 쪽 끝을 축으로 — 떠나는 판은 아래 끝, 오는 판은 위 끝이 제자리
      s.style.transformOrigin = top ? '50% 100%' : '50% 0';
      s.style.transform = 'translateY(' + (top ? e * H * 0.035 : 0).toFixed(1) + 'px) scale(' + (1 - 0.045 * e).toFixed(4) + ')';
      const f = s.s3fog;
      if (f) { f.style.setProperty('--s3-fd', top ? '0deg' : '180deg'); f.style.opacity = (e * 0.7).toFixed(3); }
      n++;
    }
    api.stacked = n;
  }

  /* ---------------- ① 뒤 배경 = 데이터 도시(WebGL) ---------------- */
  // 기둥 줄 — 실제 공개 시계열(비율 · 지수, 절대 금액 없음). 가운데 줄이 통합 ROAS. 줄마다 자기 최댓값으로 나눠 높이만 씀
  const S = W.SERIES;
  const M = S && S.months ? S.months.length : 22;
  const TEN = S && S.tenureStart ? Math.max(0, S.months.indexOf(S.tenureStart)) : 6;
  const inv = a => a.map(v => 100 - v);
  const ROWS = S ? [
    [S.index && S.index.spend, 2.4], [S.roas.naver, 3.2], [S.roas.cp1, 4.2], [S.roas.total, 5.4],
    [S.index && S.index.revenue, 4.4], [S.roas.cp3, 3.0], [S.brand && inv(S.brand.total), 2.2]
  ].filter(r => Array.isArray(r[0]) && r[0].length === M) : [];
  if (!ROWS.length) { let sd = 7; for (let j = 0; j < 7; j++) ROWS.push([Array.from({ length: M }, (_, i) => 60 + i * 2 + ((sd = (sd * 9301 + 49297) % 233280) / 233280) * 30), 2.2 + 3.2 * (1 - Math.abs(j - 3) / 3)]); }
  const NR = ROWS.length, CX = 1.0, CZ = 1.2, HW = 0.31;      // 칸 · 기둥 반폭
  const Z0 = -(NR - 1) / 2 * CZ, XT = TEN - 0.5;               // 입사 빛줄 자리
  const CITY = { cx: (M - 1) / 2, cz: 0, hx: (M - 1) / 2 + HW, hz: (NR - 1) / 2 * CZ + HW };

  // 판 사이 창마다 하나씩 오는 구도 — 앞(눈) · 볼 곳. 마지막은 도시 전체를 내려다봄
  const SHOTS = [
    { e: [-12, 2.6, 19], t: [7, 2.6, -1] },           // 첫 화면 — 아직 낮은 25년 초 기둥 너머로 솟는 도시(12-21 셋째: 멀리 · 낮게 — 판 둘레로 보이게)
    { e: [-3, 5.0, 16], t: [8, 1.2, 0] },             // 입사 빛줄이 보이는 자리
    { e: [1.5, 2.0, 15.5], t: [12, 2.2, -1] },        // 낮게 — 기둥 높이에서 길게(12-21 셋째: 앞 기둥이 화면 끝에서 잘려 조금 멀리)
    { e: [9, 9.5, 16], t: [12, 0.8, 0] },             // 높이 올라 비스듬히
    { e: [20, 3.8, -24], t: [12, 1.8, 0] },           // 반대편 — 달빛을 받는 쪽
    { e: [28, 3.8, -9], t: [15, 1.8, 0] },            // 26년 끝 너머에서 지나온 길을 돌아봄
    { e: [31, 5.5, 10], t: [14, 2.0, 0] },            // 다시 이쪽으로
    { e: [CITY.cx, 19, 25], t: [CITY.cx, 0.6, 0] }    // 전체
  ];
  const cam = { e: SHOTS[0].e.slice(), t: SHOTS[0].t.slice(), rev: 6.5 }, camT = { e: cam.e.slice(), t: cam.t.slice(), rev: cam.rev };
  const mouse = { x: 0, y: 0 };
  // 바닥 시간 눈금 — 첫 달 · 입사 · 마지막 달(글자는 화면 좌표로 옮겨 그림. 화면에 보이는 숫자는 달 이름뿐)
  const TAGS = [{ i: 0 }, { i: TEN, s: '입사', k: 'ten' }, { i: M - 1 }];
  let tags = null;
  let gl = null, cv = null, pSky = null, pCol = null, cbuf = null, qbuf = null, htex = null, NV = 0, cols = null, dpr = 1;
  let journey = [[0, 0], [1, 1]], journeyDirty = true;
  const FOV = 34 * Math.PI / 180;     // 망원 쪽 — 건축 사진처럼 원근이 눌려 차분하다(넓은 화각은 장난감처럼 보였다)

  function world() {
    cv = D.createElement('canvas'); cv.className = 's3-world'; cv.setAttribute('aria-hidden', 'true');
    D.body.insertBefore(cv, D.body.firstChild);
    tags = D.createElement('div'); tags.className = 's3-tags'; tags.setAttribute('aria-hidden', 'true');
    const mm = i => { const m = (S && S.months && S.months[i]) || ''; return m ? m.slice(2, 4) + '.' + m.slice(5, 7) : ''; };
    TAGS.forEach(t => { const el = D.createElement('span'); el.className = 's3-tag' + (t.k ? ' s3-tag-' + t.k : ''); el.innerHTML = '<b>' + mm(t.i) + '</b>' + (t.s ? '<i>' + t.s + '</i>' : ''); t.el = el; tags.appendChild(el); });
    cv.after(tags);
    try {
      gl = cv.getContext('webgl', { alpha: false, antialias: true, depth: true, stencil: false, preserveDrawingBuffer: TEST, powerPreference: 'low-power' });
    } catch (e) { gl = null; }
    if (!gl) { fail(); return; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); api.lost = true; api.world = false; R.classList.add('s3-noworld'); });
    cv.addEventListener('webglcontextrestored', () => { api.lost = false; R.classList.remove('s3-noworld'); build(); camTarget(); kick(); });
    build();
  }

  // 두 셰이더가 같이 쓰는 하늘 · 마무리(톤 · 디더 · 비네트) · 기둥 높이 찾기 · 해 그림자(해 쪽으로 광선을 쏘아 기둥에 걸리면 그늘)
  const G = (x, d) => x.toFixed(d == null ? 3 : d);
  const COMMON =
    'uniform vec3 uSkyZ,uSkyH,uKey,uL,uAcc,uGnd;uniform float uSun,uVig,uExp,uRevF,uShK;uniform vec2 uR;uniform sampler2D uH;\n' +
    'vec3 sky(vec3 d){float h=max(d.y,0.);vec3 c=mix(uSkyH,uSkyZ,pow(h,.45));float s=max(dot(d,uL),0.);' +
    'c+=mix(uSkyH,uKey,.5)*(pow(s,5.)*.06+pow(s,48.)*.14)*uSun;c=mix(c,uGnd,smoothstep(0.,-.3,d.y));return c;}\n' +
    'vec3 fin(vec3 c){c*=uExp;c=c/(1.+c*.18);c=pow(max(c,0.),vec3(.4545));' +
    'vec2 q=gl_FragCoord.xy/uR-.5;c*=1.-uVig*pow(length(q*vec2(1.1,1.)),2.4);' +
    'float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);return c+(n-.5)*.02;}\n' +
    // 그 자리를 덮는 기둥: x = 높이(없으면 0), y = 발자국 안쪽 거리
    'vec2 colAt(vec2 xz){vec2 c=vec2(xz.x/' + G(CX) + ',(xz.y-(' + G(Z0) + '))/' + G(CZ) + ');vec2 ci=floor(c+.5);' +
    'if(ci.x<0.||ci.x>' + G(M - 1, 1) + '||ci.y<0.||ci.y>' + G(NR - 1, 1) + ')return vec2(0.,-1.);' +
    'vec2 f=abs(c-ci)*vec2(' + G(CX) + ',' + G(CZ) + ');float m=' + G(HW) + '-max(f.x,f.y);' +
    'float h=texture2D(uH,(ci+.5)/vec2(' + G(M, 1) + ',' + G(NR, 1) + ')).r*8.;float g=smoothstep(ci.x-.4,ci.x+1.6,uRevF);return vec2(h*g,m);}\n' +
    'float shade(vec3 p){if(uShK<.5)return 1.;float s=1.,t=.04;for(int i=0;i<44;i++){vec3 q=p+uL*t;if(q.y>6.2)break;' +
    'vec2 c=colAt(q.xz);if(c.y>0.&&q.y<c.x&&c.x>.02)s=min(s,1.-smoothstep(0.,.012+t*.035,c.y));if(s<.01)break;t+=.05+t*.07;}return s;}\n';

  function build() {
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    const prec = 'precision ' + (hp && hp.precision > 0 ? 'highp' : 'mediump') + ' float;\n';
    // 하늘 + 바닥(광선과 바닥 평면이 만나는 곳을 그 자리에서 셈) — 해 그림자 · 기둥 발치 그늘 · 입사 빛줄 · 윤기 · 안개
    const VQ = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const FQ = prec + COMMON +
      'uniform vec3 uE,uF,uRt,uUp,uFl;uniform float uT,uAs,uFog,uTen,uGloss;\n' +
      'void main(){vec2 p=(gl_FragCoord.xy/uR)*2.-1.;vec3 d=normalize(uF+p.x*uT*uAs*uRt+p.y*uT*uUp);vec3 col;\n' +
      'if(d.y<-.0004){float t=-uE.y/d.y;vec3 h=uE+d*t;\n' +
      'vec2 c=colAt(h.xz);float ao=c.y<0.&&c.y>-.3?mix(mix(1.,.45,smoothstep(.02,.5,c.x)),1.,smoothstep(0.,.3,-c.y)):1.;' +
      // 이웃 칸 기둥 발치 — 칸 경계 근처만 어둡게(솟은 달만)
      'float sh=shade(h+vec3(0.,.002,0.));\n' +
      'vec3 fl=uFl*ao*(.55+.45*sh)+uKey*uFl*1.6*uL.y*sh*uShK;\n' +
      'vec2 bd=abs(h.xz-vec2(' + G(CITY.cx) + ',0.))-vec2(' + G(CITY.hx) + ',' + G(CITY.hz) + ');float sdC=length(max(bd,0.))+min(max(bd.x,bd.y),0.);' +
      'float grow=clamp((uRevF-' + G(TEN, 1) + ')/' + G(M - TEN, 1) + ',0.,1.);fl+=uAcc*exp(-max(sdC,0.)*.55)*.05*grow*uTen;\n' +
      'float lx=abs(h.x-' + G(XT, 2) + ');float lz=1.-smoothstep(' + G(CITY.hz) + ',' + G(CITY.hz + 2.2) + ',abs(h.z));' +
      'fl+=uAcc*(exp(-lx*16.)*.85+exp(-lx*2.4)*.10)*lz*uTen;\n' +
      'vec3 rd=reflect(d,vec3(0.,1.,0.));float fr=.03+.97*pow(1.-abs(d.y),5.);' +
      'fl=mix(fl,sky(rd),fr*uGloss);fl+=uKey*pow(max(dot(rd,uL),0.),40.)*.12*uGloss*sh;\n' +
      'col=mix(fl,sky(d),1.-exp(-t*uFog));}else col=sky(d);\n' +
      'gl_FragColor=vec4(fin(col),1.);}';
    // 기둥 — 한 묶음(반사 때는 아래로 뒤집어 한 번 더). 높이는 그 달이 솟은 정도만큼
    const VC = 'attribute vec4 aC;attribute vec3 aL,aN;attribute vec2 aK;uniform mat4 uVP;uniform float uRev,uMir;\n' +
      'varying vec3 vW,vN,vL;varying vec4 vD;\n' +
      'void main(){float g=smoothstep(aC.z-.4,aC.z+1.6,uRev);float h=aC.w*g;' +
      'vec3 w=vec3(aC.x+aL.x,aL.y*h,aC.y+aL.z);vL=vec3(aL.x,aL.y*h,aL.z);vD=vec4(h,aK.x,aK.y,g);vN=aN;' +
      'if(uMir>.5){w.y=-w.y;vN.y=-vN.y;}vW=w;gl_Position=uVP*vec4(w,1.);}';
    const HWs = G(HW);
    const FC = prec + COMMON +
      'uniform vec3 uE,uBase,uCap0;uniform float uFog,uMirF,uRefl,uAccK,uDim,uCapM;varying vec3 vW,vN,vL;varying vec4 vD;\n' +
      'void main(){if(vD.w<.012)discard;vec3 n=normalize(vN);vec3 v=normalize(uE-vW);float h=vD.x,k=vD.y,val=vD.z,gw=vD.w;\n' +
      'float top=step(.5,n.y);vec3 P=vW;if(uMirF>.5)P.y=-P.y;\n' +
      'float e=min(' + HWs + '-abs(vL.x),' + HWs + '-abs(vL.z));\n' +
      'float ao=mix(.3,1.,smoothstep(0.,1.8,vL.y));vec3 hemi=mix(uGnd*1.3,uSkyZ+uSkyH*.35,n.y*.5+.5);\n' +
      'float dl=max(dot(n,uL),0.);if(dl>0.)dl*=shade(P+n*.004);\n' +
      'vec3 c=uBase*(hemi*ao+uKey*dl)*(1.-uDim*(1.-gw));\n' +
      // 윗면 = 데이터 빛: 입사 뒤는 강조색이 그 달 값만큼, 입사 전은 옅은 회색. 옆면 위쪽으로 빛이 조금 번짐
      'vec3 cap=mix(uCap0,uAcc*(.55+2.4*val*val),k)*(.12+.88*gw*gw);float glow=top*(1.-exp(-e*60.)*.4);' +
      'float spill=(1.-top)*exp(-(h-vL.y)*5.)*.22;c+=cap*(glow+spill)*uAccK;\n' +
      // 낮(밝은 바탕)은 더하면 흰색에 묻힌다 — 윗면을 강조색으로 칠함(입사 뒤 · 값이 클수록 진하게)
      'c=mix(c,uAcc*(.5+.4*val)*(.75+.4*dl),top*k*gw*uCapM*(.55+.45*val));\n' +
      'float fres=pow(1.-max(dot(n,v),0.),4.);c+=uSkyH*fres*.12*(1.-top);\n' +
      'c+=uKey*exp(-e*70.)*top*.18*gw;\n' +
      'float dist=length(vW-uE);c=mix(c,sky(normalize(vW-uE)),1.-exp(-dist*uFog));\n' +
      'vec3 o=fin(c);if(uMirF>.5){float a=uRefl*exp(vW.y*1.1);gl_FragColor=vec4(o*a,a);}else gl_FragColor=vec4(o,1.);}';
    pSky = link(VQ, FQ); pCol = link(VC, FC);
    if (!pSky || !pCol) { fail(); return; }
    qbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    // 기둥 묶음 — 옆면 4 + 윗면(밑면 없음), 정점마다 [cx cz 달 높이 | lx ly lz | nx ny nz | 입사 뒤]
    const v = [];
    const F5 = [
      [[0, 0, 1], [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]],
      [[0, 0, -1], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]]],
      [[1, 0, 0], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]]],
      [[-1, 0, 0], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]],
      [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]]
    ];
    const hts = new Uint8Array(M * NR * 4);
    ROWS.forEach(([a, hmax], j) => {
      const mx = Math.max(...a), mn = Math.min(...a);
      a.forEach((val, i) => {
        const r = val / mx, h = 0.35 + r * hmax, cx = i * CX, cz = Z0 + j * CZ, k = i >= TEN ? 1 : 0;
        const vv = (val - mn) / Math.max(1e-6, mx - mn);              // 그 줄 안에서 값 순위(윗면 빛 세기)
        hts[(j * M + i) * 4] = Math.round(Math.min(1, h / 8) * 255);
        for (const [n, q] of F5) for (const ix of [0, 1, 2, 0, 2, 3]) {
          const c = q[ix];
          v.push(cx, cz, i, h, c[0] * HW, c[1], c[2] * HW, n[0], n[1], n[2], k, vv);
        }
      });
    });
    NV = v.length / 12;
    // 높이 지도(그림자용) — 달 × 줄, 가까운 값 그대로
    htex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, htex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, M, NR, 0, gl.RGBA, gl.UNSIGNED_BYTE, hts);
    cbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    api.world = true; api.columns = NR * M;
    recolor(); size();
  }
  function link(vs, fs) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn('space3d shader', gl.getShaderInfoLog(o)); return null; } return o; };
    const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs); if (!v || !f) return null;
    const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const cache = {}; p.u = n => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n)));
    return p;
  }
  function fail() { api.world = false; gl = null; R.classList.add('s3-noworld'); if (cv) cv.remove(); if (tags) tags.remove(); }
  const rgb = (() => {
    const c = D.createElement('canvas').getContext('2d');
    return s => {
      c.fillStyle = '#000'; c.fillStyle = (s || '').trim() || '#000'; const v = c.fillStyle;
      if (v[0] === '#') return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16) / 255);
      const m = v.match(/[\d.]+/g) || [0, 0, 0]; return m.slice(0, 3).map(n => +n / 255);
    };
  })();
  const lin = a => a.map(x => Math.pow(x, 2.2));
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const mul = (a, k) => a.map(v => v * k);
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  function recolor() {
    const cs = getComputedStyle(R), g = n => lin(rgb(cs.getPropertyValue(n)));
    const paper = g('--paper'), surf = g('--surface'), acc = g('--accent'), ink = g('--ink'), a2 = g('--fx-a2');
    const L = 0.2126 * paper[0] + 0.7152 * paper[1] + 0.0722 * paper[2];
    const dark = L < 0.2;
    const W1 = [1, 1, 1];
    cols = dark ? {     // 밤 — 도시 뒤 낮은 달빛(긴 그림자가 이쪽으로), 기둥은 짙은 돌 · 윗면만 데이터 빛
      skyZ: mul(paper, 0.5), skyH: mixc(mul(paper, 2.4), a2, 0.06), gnd: mul(paper, 0.55), fl: mul(paper, 1.5),
      base: mixc(mul(surf, 0.95), a2, 0.02), key: mixc(W1, a2, 0.25), acc: mixc(a2, W1, 0.2), cap0: mul(mixc(surf, W1, 0.1), 1.6),
      L: norm([-0.42, 0.36, -0.83]), sun: 1, vig: 0.55, exp: 1.3, fog: 0.022, ten: 0.9, gloss: 0.6, refl: 0.38, accK: 1, dim: 0.65, capM: 0
    } : {               // 낮 — 하얀 작업실 조명, 기둥은 흰 건축 모형 · 윗면만 강조색
      skyZ: mixc(paper, a2, 0.25), skyH: W1, gnd: mul(paper, 0.86), fl: mul(paper, 1.02),
      base: [0.86, 0.88, 0.92], key: [0.62, 0.62, 0.6], acc: mixc(acc, lin(rgb('#1f7ae0')), 0.6), cap0: mul(paper, 0.8),   // 강조색을 하늘 쪽으로 — 밝게 칠하면 남보라로 떴다
      L: norm([-0.5, 0.62, 0.6]), sun: 0.25, vig: 0.12, exp: 1.0, fog: 0.016, ten: 0.5, gloss: 0.28, refl: 0.12, accK: 0.3, dim: 0, capM: 0.85
    };
    api.dark = dark;
  }
  const QS = [1, 0.8, 0.62, 0.48];
  let qLv = 0; try { qLv = Math.min(3, +sessionStorage.getItem('psj-s3q') || 0); } catch (e) { /* 저장소 없음 */ }
  const qBuf = [];
  function qNote(dt) {   // 평균 32ms(약 31fps) 넘게 밀리면 한 단계 낮춤(올리지는 않음) — 이 탭에서 기억
    qBuf.push(dt); const sum = qBuf.reduce((a, b) => a + b, 0);
    if (qBuf.length < 24 && !(qBuf.length >= 4 && sum > 1)) return;   // 24 프레임 또는 1초(아주 느린 기기는 기다리지 않게)
    const avg = sum / qBuf.length; qBuf.length = 0;
    if (avg > 0.032 && qLv < 3) { qLv++; try { sessionStorage.setItem('psj-s3q', qLv); } catch (e) { /* 저장소 없음 */ } size(); }
  }
  function size() {
    if (!gl) return;
    const small = R.clientWidth <= 760;
    dpr = Math.min(W.devicePixelRatio || 1, 2) * (small ? 0.6 : 0.75) * QS[qLv];
    const w = Math.max(1, Math.round(innerWidth * dpr)), h = Math.max(1, Math.round(innerHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }

  /* 행렬 — 열 우선(GL) */
  function viewProj(e, t, asp) {
    const f = norm([t[0] - e[0], t[1] - e[1], t[2] - e[2]]);
    const r = norm([-f[2], 0, f[0]]);   // 오른쪽 = 앞 × 위(0,1,0)
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const n = 0.1, fr = 120, ty = 1 / Math.tan(FOV / 2);
    const P = [ty / asp, 0, 0, 0, 0, ty, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0];
    const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0,
      -(r[0] * e[0] + r[1] * e[1] + r[2] * e[2]), -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]), (f[0] * e[0] + f[1] * e[1] + f[2] * e[2]), 1];
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let rr = 0; rr < 4; rr++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + rr] * V[c * 4 + k]; o[c * 4 + rr] = s; }
    return { m: o, f, r, u };
  }
  function common(p) {
    gl.uniform3fv(p.u('uSkyZ'), cols.skyZ); gl.uniform3fv(p.u('uSkyH'), cols.skyH); gl.uniform3fv(p.u('uKey'), cols.key);
    gl.uniform3fv(p.u('uL'), cols.L); gl.uniform3fv(p.u('uAcc'), cols.acc); gl.uniform3fv(p.u('uGnd'), cols.gnd);
    gl.uniform1f(p.u('uSun'), cols.sun); gl.uniform1f(p.u('uVig'), cols.vig); gl.uniform1f(p.u('uExp'), cols.exp);
    gl.uniform2f(p.u('uR'), cv.width, cv.height); gl.uniform3fv(p.u('uE'), cam.e); gl.uniform1f(p.u('uFog'), cols.fog);
    gl.uniform1f(p.u('uRevF'), cam.rev); gl.uniform1f(p.u('uShK'), qLv < 3 ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, htex); gl.uniform1i(p.u('uH'), 0);
  }
  function draw() {
    if (!gl || api.lost || deck()) return;
    const w = cv.width, h = cv.height, asp = w / h;
    const vp = viewProj(cam.e, cam.t, asp);
    gl.viewport(0, 0, w, h);
    gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    // 하늘 + 바닥
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(pSky); common(pSky);
    gl.bindBuffer(gl.ARRAY_BUFFER, qbuf);
    const lp = gl.getAttribLocation(pSky, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(pSky.u('uF'), vp.f); gl.uniform3fv(pSky.u('uRt'), vp.r); gl.uniform3fv(pSky.u('uUp'), vp.u);
    gl.uniform1f(pSky.u('uT'), Math.tan(FOV / 2)); gl.uniform1f(pSky.u('uAs'), asp);
    gl.uniform3fv(pSky.u('uFl'), cols.fl); gl.uniform1f(pSky.u('uTen'), cols.ten); gl.uniform1f(pSky.u('uGloss'), cols.gloss);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(lp);
    // 기둥 — 먼저 바닥에 비친 것(뒤집어 · 옅게), 그다음 실물
    gl.useProgram(pCol); common(pCol);
    gl.bindBuffer(gl.ARRAY_BUFFER, cbuf);
    const at = n => gl.getAttribLocation(pCol, n);
    const aC = at('aC'), aL = at('aL'), aN = at('aN'), aK = at('aK');
    [aC, aL, aN, aK].forEach(x => gl.enableVertexAttribArray(x));
    gl.vertexAttribPointer(aC, 4, gl.FLOAT, false, 48, 0); gl.vertexAttribPointer(aL, 3, gl.FLOAT, false, 48, 16);
    gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 48, 28); gl.vertexAttribPointer(aK, 2, gl.FLOAT, false, 48, 40);
    gl.uniformMatrix4fv(pCol.u('uVP'), false, vp.m); gl.uniform1f(pCol.u('uRev'), cam.rev);
    gl.uniform3fv(pCol.u('uBase'), cols.base); gl.uniform3fv(pCol.u('uCap0'), cols.cap0); gl.uniform1f(pCol.u('uRefl'), cols.refl); gl.uniform1f(pCol.u('uAccK'), cols.accK);
    gl.uniform1f(pCol.u('uDim'), cols.dim); gl.uniform1f(pCol.u('uCapM'), cols.capM);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.frontFace(gl.CW); gl.uniform1f(pCol.u('uMir'), 1); gl.uniform1f(pCol.u('uMirF'), 1); gl.drawArrays(gl.TRIANGLES, 0, NV);
    gl.disable(gl.BLEND);
    gl.frontFace(gl.CCW); gl.uniform1f(pCol.u('uMir'), 0); gl.uniform1f(pCol.u('uMirF'), 0); gl.drawArrays(gl.TRIANGLES, 0, NV);
    [aC, aL, aN, aK].forEach(x => gl.disableVertexAttribArray(x));
    place(vp.m);
    api.frames++;
  }
  // 바닥 눈금 글자 자리 — 기둥 줄 앞쪽(카메라 쪽) 가장자리, 그 달이 솟은 뒤에만
  function place(m) {
    if (!tags) return;
    const vw = innerWidth, vh = innerHeight, zs = cam.e[2] >= 0 ? 1 : -1, z = zs * (CITY.hz + 0.75);
    for (const t of TAGS) {
      const x = (t.k === 'ten' ? XT : t.i * CX), y = 0;
      const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], w = m[3] * x + m[7] * y + m[11] * z + m[15];
      const up = sm((cam.rev - t.i - 0.2) / 1.2);
      let o = 0, sx = 0, sy = 0;
      if (w > 0.5) {
        sx = (cx / w * 0.5 + 0.5) * vw; sy = (0.5 - cy / w * 0.5) * vh;
        const edge = Math.min(sx, vw - sx, sy, vh - sy);
        o = up * sm(edge / 60) * sm((40 - w) / 14);     // 화면 끝 · 아주 먼 곳에서는 사라짐
      }
      t.o = o; t.sx = sx; t.sy = sy;
    }
    // 뒤에서 비스듬히 볼 때 글자끼리 붙으면 입사 쪽만 남김
    const ten = TAGS[1];
    for (const t of TAGS) {
      if (t !== ten && ten.o > 0.05) t.o *= sm((Math.hypot(t.sx - ten.sx, t.sy - ten.sy) - 50) / 40);
      const op = t.o.toFixed(2);
      if (t.el.style.opacity !== op) t.el.style.opacity = op;
      if (t.o > 0) t.el.style.transform = 'translate3d(' + t.sx.toFixed(1) + 'px,' + t.sy.toFixed(1) + 'px,0)';
    }
  }

  /* 카메라 — 판 사이 창이 화면 가운데 올 때 그 창의 구도가 오게(창 자리를 여정 눈금으로) */
  function buildJourney() {
    journeyDirty = false;
    const max = Math.max(1, R.scrollHeight - innerHeight), H = innerHeight, pts = [[0, 0]];
    const gaps = [];
    secs.forEach((s, i) => { if (i && s.parentElement === main) { const r = s.getBoundingClientRect(); gaps.push(r.top + scrollY - H / 2); } });
    const n = gaps.length;
    gaps.forEach((y, i) => { const u = (i + 1) / (n + 1); if (y > pts[pts.length - 1][0] + 1 && y < max - 1) pts.push([y, u]); });
    pts.push([max, 1]);
    journey = pts;
  }
  function journeyU(y) {
    const J = journey;
    for (let i = 1; i < J.length; i++) if (y <= J[i][0]) { const a = J[i - 1], b = J[i]; return a[1] + (b[1] - a[1]) * ((y - a[0]) / Math.max(1, b[0] - a[0])); }
    return 1;
  }
  const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
  function shotAt(u) {
    const n = SHOTS.length - 1, x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), t = sm(x - i) * 0.5 + (x - i) * 0.5;
    const g = k => SHOTS[Math.max(0, Math.min(n, k))];
    const P = key => [0, 1, 2].map(c => cr(g(i - 1)[key][c], g(i)[key][c], g(i + 1)[key][c], g(i + 2)[key][c], t));
    return { e: P('e'), t: P('t') };
  }
  function camTarget() {
    if (journeyDirty) buildJourney();
    if (RM()) { const s = SHOTS[SHOTS.length - 1]; camT.e = s.e.slice(); camT.t = s.t.slice(); camT.rev = M + 2; return; }
    const u = journeyU(scrollY), s = shotAt(u);
    s.e[0] += mouse.x * 0.45; s.e[1] += mouse.y * 0.25;
    camT.e = s.e; camT.t = s.t;
    camT.rev = 6.5 + (M + 2 - 6.5) * sm(u / 0.86);
  }
  let intro = 0; const INTRO = 1900, from = { e: null, t: null, rev: 0 };
  const ease = p => 1 - Math.pow(1 - p, 3);
  function worldStep(dt) {
    if (!gl || api.lost || deck()) return false;
    let more = false;
    if (intro) {
      const p = Math.min(1, (performance.now() - intro) / INTRO), e = ease(p);
      for (let c = 0; c < 3; c++) { cam.e[c] = from.e[c] + (camT.e[c] - from.e[c]) * e; cam.t[c] = from.t[c] + (camT.t[c] - from.t[c]) * e; }
      cam.rev = from.rev + (camT.rev - from.rev) * sm(p * 1.15);
      const st = 1 - sm(Math.max(0, (p - 0.12) / 0.8));
      if (st !== settle) { settle = st; stack(); }
      if (p >= 1) intro = 0; else more = true;
    } else {
      const k = RM() ? 1 : 1 - Math.exp(-dt / 0.22);
      const go = (a, b, eps) => { for (let c = 0; c < a.length; c++) { const d = b[c] - a[c]; if (Math.abs(d) > eps) { a[c] += d * k; more = true; } else a[c] = b[c]; } };
      go(cam.e, camT.e, 0.002); go(cam.t, camT.t, 0.002);
      const d = camT.rev - cam.rev; if (Math.abs(d) > 0.01) { cam.rev += d * k; more = true; } else cam.rev = camT.rev;
    }
    draw();
    return more && !RM();
  }

  /* ---------------- 한 프레임 · 깨우기 ---------------- */
  let raf = 0, last = 0, stackDirty = true;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0;
    const raw = last ? (t - last) / 1000 : 0, dt = raw ? Math.min(0.05, raw) : 1 / 60; last = t;
    if (stackDirty) { stackDirty = false; stack(); }
    const b = worldStep(dt);
    if (b && raw && raw < 0.3) qNote(raw);   // 느린 프레임도 센다(예전엔 50ms 넘는 프레임을 빼 정작 느린 기기에서 화질이 안 내려갔다) · 쉬다 깬 첫 프레임은 뺌
    if (b) kick(); else last = 0;
  }
  function onScroll() { stackDirty = true; camTarget(); kick(); }
  function relayout() { stackDirty = true; journeyDirty = true; collect(); size(); camTarget(); kick(); }

  function start() {
    world();
    camTarget();
    if (!RM() && gl && scrollY < 40) {   // 처음 한 번 — 높은 데서 내려오며 25년 초 기둥이 솟는다(약 1.9초, 막는 것 없음)
      intro = performance.now();
      from.e = [-16, 9, 22]; from.t = [6, 0.5, -1]; from.rev = -1;
      cam.e = from.e.slice(); cam.t = from.t.slice(); cam.rev = from.rev;
      settle = 1; stack();
    } else { cam.e = camT.e.slice(); cam.t = camT.t.slice(); cam.rev = camT.rev; }
    W.addEventListener('scroll', onScroll, { passive: true });
    W.addEventListener('resize', relayout);
    if ('ResizeObserver' in W) { let rt = 0; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(relayout, 120); }); ro.observe(main); }
    W.addEventListener('pointermove', e => {
      if (!FINE.matches || RM() || e.pointerType !== 'mouse') return;
      mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = -(e.clientY / innerHeight * 2 - 1);
      camTarget(); kick();
    }, { passive: true });
    D.documentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = 0; camTarget(); kick(); });
    const retheme = () => { if (gl) { recolor(); kick(); } };
    new MutationObserver(retheme).observe(R, { attributes: true, attributeFilter: ['data-theme', 'data-dim'] });
    W.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
    RMQ.addEventListener('change', relayout);
    D.addEventListener('tm:ready', () => { settle = 0; secs.forEach(clear); setTimeout(() => secs.forEach(clear), 300); });
    D.addEventListener('tm:mode', () => { stackDirty = true; kick(); });
    D.addEventListener('tm:stop', () => setTimeout(relayout, 60));
    W.addEventListener('afterprint', relayout);
    api.info = () => ({ mode, world: api.world, dark: api.dark, frames: api.frames, stacked: api.stacked || 0, columns: api.columns || 0, q: qLv,
      cam: { e: cam.e.map(v => +v.toFixed(2)), t: cam.t.map(v => +v.toFixed(2)), rev: +cam.rev.toFixed(2) }, u: +journeyU(scrollY).toFixed(3), intro: !!intro, running: !!raf });
    kick();
  }
  // app.js 가 절을 다 그린 뒤(같은 이벤트 차례)
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', () => requestAnimationFrame(start));
  else requestAnimationFrame(start);
})();
