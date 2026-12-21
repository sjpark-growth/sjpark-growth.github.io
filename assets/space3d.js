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
    // 덧캔버스(.s3-fly)와 같은 화면비 — 스크롤 막대를 뺀 폭(innerWidth 는 막대까지 넣어 두 캔버스가 1% 어긋났다)
    const w = Math.max(1, Math.round(R.clientWidth * dpr)), h = Math.max(1, Math.round(R.clientHeight * dpr));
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
    return { m: o, f, r, u, P: new Float32Array(P) };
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
    if (FLY.on) flyFrame({ e: cam.e, r: vp.r, u: vp.u, f: vp.f, q: mQuat(vp.r[0], vp.r[1], vp.r[2], vp.u[0], vp.u[1], vp.u[2], -vp.f[0], -vp.f[1], -vp.f[2]) }, vp.P);
    place(vp.m);
    api.frames++;
  }
  // 바닥 눈금 글자 자리 — 기둥 줄 앞쪽(카메라 쪽) 가장자리, 그 달이 솟은 뒤에만
  function place(m) {
    if (!tags) return;
    const vw = R.clientWidth, vh = R.clientHeight, zs = cam.e[2] >= 0 ? 1 : -1, z = zs * (CITY.hz + 0.75);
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

  /* ---------------- ③ 화면 속 물체 — 핵심 성과 4칸 · 주요 업무 카드 10장 (12-21 넷째) ----------------
     본인 「뒷 배경만 3D 말고 시안에서 보이는 화면이나 오브젝트를 3D 형태로 움직이게 — 이미지로 바꾸든 해서」 → 「1과 3 진행」.
     화면의 칸을 그 자리 그대로 그림으로 떠서(raster — 글자는 낱말 자리 · 글꼴 그대로, 배경 · 테두리 · 캔버스 · 아이콘) 두께 · 빛이 있는 판으로 만든다.
     읽는 상태는 늘 원래 글(DOM) — 판은 움직이는 동안만. 끝 자리에서 원래 칸과 픽셀이 겹치게 놓고 맞바꾼다(살짝 섞어 넘김).
       · 핵심 성과 4칸: 첫 화면을 떠나 아래 창(무대)으로 날아가, 도시 앞에 선 받침 기둥 위에 앉는다 — 기둥 높이 = 그 칸의 공개 증가율.
       · 주요 업무 카드: 그로스 아래 창(무대)에 카드 10장이 부채꼴로 떠 있다가, 앞의 두 장이 빠져나와 주요 업무 칸에 내려앉는다. 나머지는 화면 아래에서 한 장씩 놓인다.
     다 스크롤에 묶임(되감기 됨 · 저절로 도는 것 없음). 날아가는 판 = 위 덧캔버스(.s3-fly), 도시에 놓인 판 = 뒤 캔버스(기둥과 깊이 비교).
     동작 줄이기 · 장으로 보기 · 인쇄 · WebGL 없음에서는 아무것도 안 함(원래 칸 그대로). */
  const FLY = { on: false, cv: null, g: null, ro: null, rw: null, kp: [], cd: [], A: null, B: null, drew: false, dpr: 1, q: [], busy: false, theme: '', n: 0 };
  const cl01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const eio = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const eout = x => 1 - Math.pow(1 - cl01(x), 3);
  const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] };
  // 사원수 [x y z w]
  const qI = () => [0, 0, 0, 1];
  const qAx = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
  const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  function qSlerp(a, b, t) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], c = b;
    if (d < 0) { d = -d; c = b.map(x => -x); }
    if (d > 0.9995) { const r = a.map((x, i) => x + (c[i] - x) * t), l = Math.hypot(...r); return r.map(x => x / l); }
    const th = Math.acos(d), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
    return a.map((x, i) => x * wa + c[i] * wb);
  }
  const qMat = q => { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]; };
  const qRot = (q, v) => { const m = qMat(q); return [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]]; };
  function mQuat(a00, a01, a02, a10, a11, a12, a20, a21, a22) {   // 행 우선 3×3 → 사원수
    const t = a00 + a11 + a22; let s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(a21 - a12) / s, (a02 - a20) / s, (a10 - a01) / s, 0.25 * s]; }
    if (a00 > a11 && a00 > a22) { s = Math.sqrt(1 + a00 - a11 - a22) * 2; return [0.25 * s, (a01 + a10) / s, (a02 + a20) / s, (a21 - a12) / s]; }
    if (a11 > a22) { s = Math.sqrt(1 + a11 - a00 - a22) * 2; return [(a01 + a10) / s, 0.25 * s, (a12 + a21) / s, (a02 - a20) / s]; }
    s = Math.sqrt(1 + a22 - a00 - a11) * 2; return [(a02 + a20) / s, (a12 + a21) / s, 0.25 * s, (a10 - a01) / s];
  }
  const yawTo = (from, to) => Math.atan2(to[0] - from[0], to[2] - from[2]);

  /* 칸을 그림으로 — el 을 W×H 캔버스에(가로 · 세로 배율이 달라도 됨). 글자는 낱말마다 실제 자리 · 글꼴로, 폭이 다르면 그 자리에 맞춰 늘이고 줄임 */
  function C4(s) {
    if (!s || s === 'transparent') return null; let m;
    const A = x => x == null ? 1 : /%$/.test(x) ? parseFloat(x) / 100 : +x;
    if ((m = s.match(/^color\(srgb\s+([-\d.e]+)\s+([-\d.e]+)\s+([-\d.e]+)(?:\s*\/\s*([\d.e]+%?))?\)/))) return [m[1] * 255, m[2] * 255, m[3] * 255, A(m[4])];
    if ((m = s.match(/^rgba?\(([^)]+)\)/))) { const p = m[1].split(/[\s,/]+/).filter(Boolean); return [+p[0], +p[1], +p[2], A(p[3])]; }
    return null;
  }
  const css4 = c => 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + c[3] + ')';
  const STRETCH = p => { const v = parseFloat(p) || 100; return v <= 56 ? 'ultra-condensed' : v <= 68 ? 'extra-condensed' : v <= 81 ? 'condensed' : v <= 94 ? 'semi-condensed' : v <= 106 ? 'normal' : v <= 118 ? 'semi-expanded' : 'expanded'; };
  async function raster(el, W, H) {
    const svgs = new Map();
    await Promise.all(Array.from(el.querySelectorAll('svg')).map(async s => {
      const b = s.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return;
      const col = getComputedStyle(s).color, c = s.cloneNode(true);
      c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', b.width); c.setAttribute('height', b.height); c.setAttribute('color', col);
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c).replace(/currentColor/g, col));
      try { await im.decode(); svgs.set(s, im); } catch (e) { /* 아이콘 하나 빠짐 */ }
    }));
    const r0 = el.getBoundingClientRect(); if (r0.width < 2 || r0.height < 2) return null;
    const cv = D.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), sx = W / r0.width, sy = H / r0.height;
    x.setTransform(sx, 0, 0, sy, -r0.left * sx, -r0.top * sy);
    const rg = D.createRange();
    const radii = (cs, b) => ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'].map(k => {
      const v = cs[k] || '0'; const n = parseFloat(v) || 0; return Math.min(/%/.test(v) ? n / 100 * Math.min(b.width, b.height) : n, b.width / 2, b.height / 2); });
    const rr = (b, rd, inset) => { const i = inset || 0; x.beginPath(); if (x.roundRect) x.roundRect(b.left + i, b.top + i, b.width - 2 * i, b.height - 2 * i, rd.map(v => Math.max(0, v - i))); else x.rect(b.left + i, b.top + i, b.width - 2 * i, b.height - 2 * i); };
    function text(t, cs, a) {
      const s = t.data; if (!/\S/.test(s)) return;
      let c = C4(cs.webkitTextFillColor); if (!c || c[3] === 0) c = C4(cs.color);
      if ((!c || c[3] === 0) && /text/.test(cs.backgroundClip + cs.webkitBackgroundClip)) { const m = cs.backgroundImage.match(/rgba?\([^)]+\)|color\([^)]+\)/); c = m ? C4(m[0]) : null; }
      if (!c || c[3] === 0) return;
      x.globalAlpha = a; x.fillStyle = css4(c);
      x.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      try { x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; x.fontStretch = STRETCH(cs.fontStretch); } catch (e) { /* 옛 브라우저 */ }
      x.textBaseline = 'alphabetic';
      const up = cs.textTransform === 'uppercase';
      const tok = (w, b) => {
        if (up) w = w.toUpperCase();
        const mt = x.measureText(w), asc = mt.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.88, des = mt.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.24;
        const y = b.top + (b.height - (asc + des)) / 2 + asc, k = mt.width > 0 ? b.width / mt.width : 1;
        if (Math.abs(k - 1) > 0.015 && k > 0.6 && k < 1.6) { x.save(); x.translate(b.left, y); x.scale(k, 1); x.fillText(w, 0, 0); x.restore(); } else x.fillText(w, b.left, y);
      };
      const re = /\S+/g; let m;
      while ((m = re.exec(s))) {
        rg.setStart(t, m.index); rg.setEnd(t, m.index + m[0].length);
        const rs = rg.getClientRects();
        if (rs.length === 1) tok(m[0], rs[0]);
        else if (rs.length > 1) for (let i = 0; i < m[0].length; i++) { rg.setStart(t, m.index + i); rg.setEnd(t, m.index + i + 1); const q = rg.getClientRects()[0]; if (q && q.width) tok(m[0][i], q); }
      }
    }
    (function paint(n, a, root) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || (n.classList && n.classList.contains('s3-fog'))) return;
      if (!root) a *= +cs.opacity; if (a < 0.02) return;
      const hidden = cs.visibility === 'hidden';
      const b = n.getBoundingClientRect(), rects = cs.display === 'inline' ? Array.from(n.getClientRects()) : [b], rd = radii(cs, b);
      if (!hidden) {
        x.globalAlpha = a;
        const bg = C4(cs.backgroundColor);
        if (bg && bg[3] > 0) { x.fillStyle = css4(bg); rects.forEach(q => { rr(q, cs.display === 'inline' ? [2, 2, 2, 2] : rd); x.fill(); }); }
        const bi = cs.backgroundImage;
        if (bi && bi !== 'none' && !/text/.test(cs.backgroundClip)) {   // 형광펜 밑줄(아래 몇 %만 칠한 그라데이션)
          const m = bi.match(/^linear-gradient\((?:to bottom,\s*|180deg,\s*)?(?:transparent|rgba\(0, 0, 0, 0\))\s+([\d.]+)%,\s*(.+?)\s+([\d.]+)%\)$/);
          const c = m && C4(m[2]);
          if (c) { x.fillStyle = css4(c); rects.forEach(q => x.fillRect(q.left, q.top + q.height * m[1] / 100, q.width, q.height * (1 - m[1] / 100))); }
        }
        const bw = ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(cs['border' + k + 'Width']) || 0), bc = ['Top', 'Right', 'Bottom', 'Left'].map(k => C4(cs['border' + k + 'Color']));
        if (bw[0] > 0 && bw.every(w => w === bw[0]) && bc[0] && bc[0][3] > 0 && bc.every(c => c && c[3] === bc[0][3] && c[0] === bc[0][0])) {
          x.lineWidth = bw[0]; x.strokeStyle = css4(bc[0]); rr(b, rd, bw[0] / 2); x.stroke();
        } else bw.forEach((w, i) => { const c = bc[i]; if (!(w > 0 && c && c[3] > 0)) return; x.fillStyle = css4(c);
          if (i === 0) x.fillRect(b.left, b.top, b.width, w); else if (i === 1) x.fillRect(b.right - w, b.top, w, b.height);
          else if (i === 2) x.fillRect(b.left, b.bottom - w, b.width, w); else x.fillRect(b.left, b.top, w, b.height); });
        try {
          if (n.tagName === 'CANVAS' && n.width) x.drawImage(n, b.left, b.top, b.width, b.height);
          else if (n.tagName === 'IMG' && n.complete && n.naturalWidth) {
            const fit = cs.objectFit, iw = n.naturalWidth, ih = n.naturalHeight;
            if (fit === 'cover') { const k = Math.max(b.width / iw, b.height / ih), w = b.width / k, h = b.height / k; x.drawImage(n, (iw - w) / 2, (ih - h) / 2, w, h, b.left, b.top, b.width, b.height); }
            else x.drawImage(n, b.left, b.top, b.width, b.height);
          } else if (n.tagName === 'svg') { const im = svgs.get(n); if (im) x.drawImage(im, b.left, b.top, b.width, b.height); return; }
        } catch (e) { /* 그릴 수 없는 그림 */ }
      }
      const clip = root || (cs.overflowX !== 'visible' && cs.overflowX !== 'clip' ? true : cs.overflowX === 'clip');
      if (clip) { x.save(); rr(b, rd); x.clip(); }
      for (const ch of n.childNodes) { if (ch.nodeType === 1) paint(ch, a, false); else if (ch.nodeType === 3 && !hidden) text(ch, cs, a); }
      if (clip) x.restore();
    })(el, 1, true);
    return cv;
  }

  /* 둥근 판(앞면 z=0 · 뒤로 두께 t) — 정점마다 [x y z | nx ny nz | u v | 면: 1 앞 · .5 옆 · 0 뒤] */
  function prism(w, h, r, t) {
    r = Math.max(0, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3)); const S = r > 0 ? 6 : 1, pts = [];
    [[w / 2 - r, h / 2 - r, 0], [-(w / 2 - r), h / 2 - r, 90], [-(w / 2 - r), -(h / 2 - r), 180], [w / 2 - r, -(h / 2 - r), 270]].forEach(([cx, cy, a0]) => {
      for (let i = 0; i <= S; i++) { const a = (a0 + 90 * i / S) * Math.PI / 180; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
    });
    const v = [], P = (X, Y, Z, nx, ny, nz, f) => v.push(X, Y, Z, nx, ny, nz, X / w + 0.5, 0.5 - Y / h, f);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      P(0, 0, 0, 0, 0, 1, 1); P(a[0], a[1], 0, 0, 0, 1, 1); P(b[0], b[1], 0, 0, 0, 1, 1);
      P(0, 0, -t, 0, 0, -1, 0); P(b[0], b[1], -t, 0, 0, -1, 0); P(a[0], a[1], -t, 0, 0, -1, 0);
      P(a[0], a[1], 0, a[2], a[3], 0, 0.5); P(a[0], a[1], -t, a[2], a[3], 0, 0.5); P(b[0], b[1], -t, b[2], b[3], 0, 0.5);
      P(a[0], a[1], 0, a[2], a[3], 0, 0.5); P(b[0], b[1], -t, b[2], b[3], 0, 0.5); P(b[0], b[1], 0, b[2], b[3], 0, 0.5);
    }
    return new Float32Array(v);
  }
  // 판 셰이더 — 바로 보면(기울기 0 · 세계 빛 0) 앞면 색 = 그림 그대로(원래 칸과 같은 픽셀). 기울수록 빛 · 반짝임 · 옆면 테
  const BOX_VS = 'attribute vec3 aP,aN;attribute vec2 aU;attribute float aF;uniform mat4 uP,uMV;uniform mat3 uNR;varying vec3 vV,vN;varying vec2 vU;varying float vF;\n' +
    'void main(){vec4 v=uMV*vec4(aP,1.);vV=v.xyz;vN=uNR*aN;vU=aU;vF=aF;gl_Position=uP*v;}';
  const BOX_FS = 'precision mediump float;uniform sampler2D uT;uniform float uTK,uA,uW,uFog,uFogK;uniform vec3 uFront,uEdge,uBack,uL,uFogC;varying vec3 vV,vN;varying vec2 vU;varying float vF;\n' +
    'void main(){vec3 n=normalize(vN);vec3 c;float fr=step(.75,vF);\n' +
    'if(fr>.5){vec4 t=texture2D(uT,vU);c=mix(uFront,t.rgb+uFront*(1.-t.a),uTK);}else c=vF>.25?uEdge:uBack;\n' +
    'float tilt=1.-clamp(n.z,0.,1.);float lk=clamp(tilt*2.2+uW*.65,0.,1.);float dif=max(dot(n,uL),0.);\n' +
    'c=mix(c,c*(.72+.42*dif+.08*n.y),lk);vec3 vd=normalize(-vV);vec3 h=normalize(uL+vd);\n' +
    'c+=vec3(pow(max(dot(n,h),0.),60.))*.26*clamp(tilt*3.+uW*.4,0.,1.)*fr;\n' +
    'c+=vec3(.6)*pow(1.-max(dot(n,vd),0.),3.)*.08*(1.-fr);\n' +
    'c=mix(c,uFogC,(1.-exp(-length(vV)*uFog))*uFogK);gl_FragColor=vec4(c*uA,uA);}';
  // 그림자 — 둥근 네모의 부드러운 가장자리(px 또는 세계 단위 그대로)
  const SH_VS = 'attribute vec2 aQ;uniform mat4 uP,uMV;uniform mediump vec2 uHalf;uniform mediump float uB;varying vec2 vP;void main(){vP=aQ*(uHalf+uB*1.5);gl_Position=uP*uMV*vec4(vP,0.,1.);}';
  const SH_FS = 'precision mediump float;uniform vec2 uHalf;uniform float uB,uR,uA;varying vec2 vP;\n' +
    'void main(){vec2 q=abs(vP)-uHalf+uR;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uR;gl_FragColor=vec4(0.,0.,0.,(1.-smoothstep(-uB,uB,d))*uA);}';
  function mkR(g) {
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) { console.warn('space3d fly', g.getShaderInfoLog(o)); return null; } return o; };
    const prog = (vs, fs) => { const a = sh(g.VERTEX_SHADER, vs), b = sh(g.FRAGMENT_SHADER, fs); if (!a || !b) return null;
      const p = g.createProgram(); g.attachShader(p, a); g.attachShader(p, b); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.warn('space3d fly link', g.getProgramInfoLog(p)); return null; }
      const c = {}; p.u = n => (n in c ? c[n] : (c[n] = g.getUniformLocation(p, n))); return p; };
    const pb = prog(BOX_VS, BOX_FS), ps = prog(SH_VS, SH_FS); if (!pb || !ps) return null;
    const qb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, qb); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), g.STATIC_DRAW);
    const geo = new Map();
    const geom = (w, h, r, t) => { const k = [w, h, r, t].map(v => v.toFixed(3)).join(); let o = geo.get(k);
      if (!o) { const a = prism(w, h, r, t), b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW); o = { b, n: a.length / 9 }; geo.set(k, o); if (geo.size > 64) { const f = geo.keys().next().value; g.deleteBuffer(geo.get(f).b); geo.delete(f); } }
      return o; };
    const tex = (cv, mip) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, cv); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      if (mip) { g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); } else g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      return t; };
    return { g, pb, ps, qb, geom, tex };
  }
  // 물체 하나의 보기 공간 행렬(앞 = 화면 쪽 +z) — 위치 p · 회전 q · 배율 s(x y z)
  const mvOf = (p, q, sx, sy, sz) => { const m = qMat(q); return new Float32Array([m[0] * sx, m[1] * sx, m[2] * sx, 0, m[3] * sy, m[4] * sy, m[5] * sy, 0, m[6] * sz, m[7] * sz, m[8] * sz, 0, p[0], p[1], p[2], 1]); };
  /* 그리기 — list: { k: 'box' | 'shd', ... } · clip: [위 y, 아래 y](화면 px, 그 밖은 안 그림) */
  function render(Rr, list, P, cw, ch, sc) {
    const g = Rr.g;
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    let cur = null;
    const clip = c => { if (!c) { g.disable(g.SCISSOR_TEST); return; } const y0 = Math.max(0, c[0]), y1 = Math.min(ch / sc, c[1]);
      g.enable(g.SCISSOR_TEST); g.scissor(0, Math.round(ch - y1 * sc), cw, Math.max(0, Math.round((y1 - y0) * sc))); };
    for (const o of list) {
      if (o.k === 'shd') {
        if (cur !== 'shd') { cur = 'shd'; g.useProgram(Rr.ps); g.uniformMatrix4fv(Rr.ps.u('uP'), false, P); g.bindBuffer(g.ARRAY_BUFFER, Rr.qb);
          for (let i = 0; i < 8; i++) g.disableVertexAttribArray(i);
          const a = g.getAttribLocation(Rr.ps, 'aQ'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
          g.disable(g.CULL_FACE); g.depthMask(false); }
        clip(o.clip); g.enable(g.DEPTH_TEST); if (o.noDepth) g.disable(g.DEPTH_TEST);
        const k = o.sc || 1; g.uniformMatrix4fv(Rr.ps.u('uMV'), false, mvOf(o.p, o.q, k, k, k)); g.uniform2f(Rr.ps.u('uHalf'), o.hw, o.hh);
        g.uniform1f(Rr.ps.u('uB'), Math.max(0.0005, o.b)); g.uniform1f(Rr.ps.u('uR'), Math.min(o.r, o.hw, o.hh)); g.uniform1f(Rr.ps.u('uA'), o.a);
        g.drawArrays(g.TRIANGLES, 0, 6);
      } else {
        const pb = Rr.pb;
        if (cur !== 'box') { cur = 'box'; g.useProgram(pb); g.uniformMatrix4fv(pb.u('uP'), false, P); g.enable(g.CULL_FACE); g.cullFace(g.BACK); g.frontFace(g.CCW); g.depthMask(true); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); }
        clip(o.clip);
        const G = Rr.geom(o.w, o.h, o.r, o.t);
        g.bindBuffer(g.ARRAY_BUFFER, G.b);
        for (let i = 0; i < 8; i++) g.disableVertexAttribArray(i);
        [['aP', 3, 0], ['aN', 3, 12], ['aU', 2, 24], ['aF', 1, 32]].forEach(([n, s, off]) => { const a = g.getAttribLocation(pb, n); if (a >= 0) { g.enableVertexAttribArray(a); g.vertexAttribPointer(a, s, g.FLOAT, false, 36, off); } });
        g.uniformMatrix4fv(pb.u('uMV'), false, mvOf(o.p, o.q, o.s, o.s, o.s * (o.sz == null ? 1 : o.sz)));
        g.uniformMatrix3fv(pb.u('uNR'), false, new Float32Array(qMat(o.q)));
        g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, o.tex || null); g.uniform1i(pb.u('uT'), 0); g.uniform1f(pb.u('uTK'), o.tex ? 1 : 0);
        g.uniform1f(pb.u('uA'), o.a); g.uniform1f(pb.u('uW'), o.wl || 0); g.uniform1f(pb.u('uFog'), cols.fog * 0.6); g.uniform1f(pb.u('uFogK'), o.fog || 0);
        g.uniform3fv(pb.u('uFront'), o.c.front); g.uniform3fv(pb.u('uEdge'), o.c.edge); g.uniform3fv(pb.u('uBack'), o.c.back);
        g.uniform3fv(pb.u('uL'), o.L); g.uniform3fv(pb.u('uFogC'), FLY.fogC);
        g.drawArrays(g.TRIANGLES, 0, G.n);
      }
    }
    for (let i = 0; i < 8; i++) g.disableVertexAttribArray(i);
    g.disable(g.SCISSOR_TEST); g.depthMask(true);
  }

  /* 준비 — 덧캔버스 · 두 캔버스의 그리개 · 물체 목록 */
  function flyInit() {
    if (!gl || RM()) return;
    const kpis = Array.from(D.querySelectorAll('#kpis > .kpi')), cards = Array.from(D.querySelectorAll('#projects > .proj'));
    if (!kpis.length && !cards.length) return;
    FLY.rw = mkR(gl); if (!FLY.rw) return;
    FLY.cv = D.createElement('canvas'); FLY.cv.className = 's3-fly'; FLY.cv.setAttribute('aria-hidden', 'true');
    D.body.appendChild(FLY.cv);
    try { FLY.g = FLY.cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, stencil: false, preserveDrawingBuffer: TEST }); } catch (e) { FLY.g = null; }
    FLY.ro = FLY.g && mkR(FLY.g);
    if (!FLY.ro) { FLY.cv.remove(); FLY.cv = null; return; }
    FLY.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); flyReset(); FLY.on = false; });
    FLY.kp = kpis.map((el, i) => ({ el, i, kind: 'k' }));
    FLY.cd = cards.map((el, i) => ({ el, i, kind: 'c' }));
    // 카드는 원래 「스크롤 등장」 · 숫자 굴림 대신 이 효과로(둘이 겹치면 내려앉는 순간 그림과 글이 달라 보인다)
    cards.forEach(c => { c._reveal = 1; c.classList.remove('reveal', 'reveal-in'); c.querySelectorAll('[data-roll-to]').forEach(n => { n.dataset.rolled = '1'; }); });
    // 무대 창 둘 — 첫 화면 아래 · 주요 업무 위(판 사이를 넓혀 물체가 놓일 자리)
    if (secs[0]) secs[0].classList.add('s3-stage');
    const wk = D.getElementById('work'), wi = secs.indexOf(wk);
    if (wi > 0) secs[wi - 1].classList.add('s3-stage');
    FLY.on = true;
    D.addEventListener('focusin', () => kick());
    W.addEventListener('beforeprint', () => { FLY.print = true; flyReset(); });
    W.addEventListener('afterprint', () => { FLY.print = false; });
    api.fly = () => ({ on: FLY.on, kp: FLY.kp.map(o => +(o.p || 0).toFixed(2)), cd: FLY.cd.map(o => +(o.v || 0).toFixed(2)), drawn: FLY.n, queue: FLY.q.length,
      snaps: FLY.kp.concat(FLY.cd).map(o => (o.cv ? 'k' : '') + (o.full ? 'f' : '') + (o.dk ? 'd' : '')).join(' ') });
  }
  function flyReset() {   // 원래 칸 다 보이게 · 덧캔버스 비움
    FLY.kp.concat(FLY.cd).forEach(o => { if (o.el.style.opacity) o.el.style.opacity = ''; });
    if (FLY.g && FLY.drew) { FLY.g.clearColor(0, 0, 0, 0); FLY.g.clear(FLY.g.COLOR_BUFFER_BIT); FLY.drew = false; }
  }
  const docTop = el => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
  function flyLayout() {
    if (!FLY.on) return;
    const vh = R.clientHeight;
    const cs = getComputedStyle(R), sR = n => rgb(cs.getPropertyValue(n));
    FLY.acc = sR('--accent'); FLY.surf = sR('--surface'); FLY.ink = sR('--ink');
    // 안개 색(뒤 캔버스 하늘 끝과 같게 — fin() 의 톤 · 감마를 그대로)
    FLY.fogC = cols ? cols.skyH.map(c => { let v = c * cols.exp; v = v / (1 + v * 0.18); return Math.pow(Math.max(v, 0), 0.4545); }) : [0.5, 0.5, 0.5];
    // 첫 화면 칸 크기가 바뀌었으면 그림을 다시 뜬다
    // 크기는 배치 크기(offset) — 판이 물러나며 작아지는(scale) 동안 재면 그림을 계속 버렸다
    FLY.kp.concat(FLY.cd).forEach(o => { const w = o.el.offsetWidth, h = o.el.offsetHeight; if (o.w0 && (Math.abs(w - o.w0) > 2 || Math.abs(h - o.h0) > 2)) drop(o); o.w0 = w; o.h0 = h; });
    // 핵심 성과 칸 증가율(공개 숫자 그대로 — 「A → B」가 있으면 B ÷ A − 1, 없으면 % 값)
    FLY.kp.forEach(o => {
      const t = (o.el.querySelector('.d') || o.el).textContent.replace(/,/g, ''), m = t.match(/([\d.]+)\s*[^\d\s→]*\s*→\s*([\d.]+)/);
      const vEl = o.el.querySelector('[data-roll-to]'), v = vEl ? parseFloat(vEl.dataset.rollTo.replace(/[^\d.]/g, '')) : NaN, u = (o.el.querySelector('.v small') || {}).textContent || '';
      const gr = m ? +m[2] / +m[1] - 1 : /%$/.test(u.trim()) && u.trim() === '%' ? v / 100 : 0.3;
      o.grow = Math.max(0.08, Math.min(1.2, isFinite(gr) ? gr : 0.3));
    });
    // A — 첫 화면 아래 창: 핵심 성과 받침
    const h0 = secs[0], h1 = secs[1];
    FLY.A = null;
    if (h0 && h1 && FLY.kp.length) {
      const bot = docTop(h0) + h0.offsetHeight, top1 = docTop(h1), c = (bot + top1) / 2;
      const s0 = Math.max(0, bot - vh), s1 = Math.max(s0 + 160, c - vh / 2);
      const sh = shotAt(journeyU(s1)), e = sh.e, f = norm(v3.sub(sh.t, e)), fh = norm([f[0], 0, f[2]]), rt = [-fh[2], 0, fh[0]];
      // 좁은 화면(세로로 긴 휴대폰)은 2 × 2 — 한 줄이면 화면 밖으로 넘쳤다. 화면 폭에 맞춰 판 크기 · 간격을 정함
      const asp = R.clientWidth / Math.max(1, vh), DA = asp < 0.9 ? 9 : 11.5, visW = 2 * DA * Math.tan(FOV / 2) * asp;
      let G = [e[0] + fh[0] * DA, 0, e[2] + fh[2] * DA];
      if (Math.abs(G[2]) < CITY.hz + 1.6 && G[0] > -1.5 && G[0] < M + 0.5) G = v3.add(G, v3.mul(fh, -(CITY.hz + 1.6 - Math.abs(G[2]))));   // 도시 안이면 앞으로
      const n = FLY.kp.length, two = asp < 0.9 && n > 2, cols = two ? Math.ceil(n / 2) : n;
      const GAP = Math.min(2.4, visW * 0.86 / cols), TW = Math.min(1.95, GAP * 0.84);
      FLY.kp.forEach((o, i) => {
        const ci = two ? i % cols : i, ri = two ? Math.floor(i / cols) : 0;
        const base = v3.add(v3.add(G, v3.mul(rt, (ci - (cols - 1) / 2) * GAP)), v3.mul(fh, ri * 1.9)), yaw = yawTo(base, e);
        const ks = TW / Math.max(1, o.w0), th = o.h0 * ks;
        o.hp = 0.45 + o.grow * 2.4;
        o.wp = { p: [base[0], o.hp + th / 2 + 0.03, base[2]], q: qMul(qAx(0, 1, 0, yaw), qAx(1, 0, 0, -0.07)), s: ks };
        o.ped = { p: [base[0], 0, base[2]], q: qMul(qAx(0, 1, 0, yaw), qAx(1, 0, 0, -Math.PI / 2)), w: TW * 0.62, d: 0.34 };
      });
      FLY.A = { s0, s1, next: h1 };
    }
    // B — 주요 업무 위 창: 카드 묶음(카메라 앞에 떠 있음 — 창마다 카메라가 크게 돌아 세계에 두면 기둥 뒤로 숨었다)
    const wk = D.getElementById('work'), wi = secs.indexOf(wk);
    FLY.B = wi > 0 && FLY.cd.length ? { g0: secs[wi - 1], work: wk } : null;
  }
  function drop(o) {   // 그림 · 텍스처 버림
    ['tko', 'tkw', 'tfo', 'tdo', 'tdw'].forEach(k => { if (o[k]) { const g = k.endsWith('w') ? gl : FLY.g; if (g) g.deleteTexture(o[k]); o[k] = null; } });
    o.cv = o.full = o.dk = null;
  }
  // 숫자 굴림이 끝난 칸만 뜬다(중간 숫자가 그림에 남지 않게)
  const rolled = el => Array.from(el.querySelectorAll('[data-roll-to]')).every(n => n.textContent.trim().startsWith(n.dataset.rollTo.trim()));
  const pot = n => { let p = 64; while (p < n && p < 1024) p *= 2; return p; };
  function want(o, kind) {   // 그림 뜨기 줄 세우기(한가할 때 하나씩)
    if (o.bad || (kind === 'k' && o.cv) || (kind === 'f' && o.full) || (kind === 'd' && o.dk)) return;
    if (kind === 'k' && !rolled(o.el)) { if (!o.rt) o.rt = setTimeout(() => { o.rt = 0; kick(); }, 300); return; }
    const key = kind + o.i + o.kind;
    if (FLY.q.some(x => x.key === key)) return;
    FLY.q.push({ o, kind, key });
    pump();
  }
  function pump() {
    if (FLY.busy || !FLY.q.length) return;
    FLY.busy = true;
    const go = async () => {
      const { o, kind } = FLY.q.shift();
      try {
        const r = o.el.getBoundingClientRect();
        if (r.width > 2 && r.height > 2) {
          const dp = Math.min(W.devicePixelRatio || 1, 2);
          if (kind === 'k' && !o.cv) {
            const s = Math.min(2, dp * 1.25); o.cv = await raster(o.el, Math.round(r.width * s), Math.round(r.height * s)); o.col = boxCol(o.el);
          } else if (kind === 'f' && !o.full) {
            let s = Math.min(dp, 1.5); s = Math.min(s, 2048 / r.width, 2048 / r.height);
            o.full = await raster(o.el, Math.round(r.width * s), Math.round(r.height * s)); o.col = boxCol(o.el);
          } else if (kind === 'd' && !o.dk) {
            o.dk = await raster(o.el, pot(r.width * 0.8), pot(r.height * 0.8)); o.col = o.col || boxCol(o.el);
          }
        }
      } catch (e) { console.warn('space3d raster', e); o.bad = true; }
      FLY.busy = false; kick(); if (FLY.q.length) pump();
    };
    (W.requestIdleCallback || (f => setTimeout(f, 16)))(() => go(), { timeout: 120 });
  }
  function boxCol(el) {   // 판 앞 · 옆 · 뒤 색(0–1) — 앞은 그 칸 바탕, 옆은 바탕에서 글자색 쪽으로 조금
    let c = C4(getComputedStyle(el).backgroundColor);
    const f = c && c[3] > 0.5 ? c.slice(0, 3).map(v => v / 255) : FLY.surf;
    return { front: f, edge: mixc(f, FLY.ink, 0.2), back: mul(f, 0.86) };
  }
  // 칸 텍스처(그리개마다 한 벌) — 없으면 만들어 둠
  function texOf(o, Rr, key, cv, mip) { if (!cv) return null; if (!o[key]) o[key] = Rr.tex(cv, mip); return o[key]; }

  /* 이번 프레임 — V: 보기 기준(e r u f q), P: 원근 */
  function flyFrame(V, P) {
    if (!FLY.on) return;
    const out = [], back = [];   // 덧캔버스 · 뒤 캔버스
    const vw = R.clientWidth, vh = R.clientHeight, d0 = 10, k0 = 2 * d0 * Math.tan(FOV / 2) / vh;
    const Lst = norm([-0.3, 0.55, 0.78]), Lw = [v3.dot(V.r, cols.L), v3.dot(V.u, cols.L), -v3.dot(V.f, cols.L)];
    const toV = p => { const d = v3.sub(p, V.e); return [v3.dot(V.r, d), v3.dot(V.u, d), -v3.dot(V.f, d)]; };
    const px = (cx, cy) => [(cx - vw / 2) * k0, (vh / 2 - cy) * k0, -d0];
    const show = (el, a) => { const s = a >= 0.999 ? '' : a.toFixed(3); if (el.style.opacity !== s) el.style.opacity = s; };
    const lerpL = t => norm(v3.lerp(Lst, Lw, t));
    const off = RM() || deck() || FLY.print;
    if (off) { flyReset(); return; }
    FLY.n = 0;
    const pedC = api.dark ? { front: FLY.acc, edge: mixc(mul(FLY.surf, 1.5), FLY.acc, 0.1), back: FLY.surf } : { front: FLY.acc, edge: [0.93, 0.94, 0.96], back: [0.82, 0.84, 0.88] };

    /* 핵심 성과 — 첫 화면에서 떠나 창 A 의 받침 위로 */
    const A = FLY.A;
    if (A) {
      const pK = cl01((scrollY - A.s0) / (A.s1 - A.s0)), n = FLY.kp.length, nt = A.next.getBoundingClientRect().top, hb = secs[0].getBoundingClientRect().bottom;
      FLY.kp.forEach((o, i) => {
        const p = cl01((pK - i * 0.07) / (1 - 0.07 * (n - 1)));
        o.p = p;
        if (p <= 0 || o.bad || o.el.contains(D.activeElement)) { show(o.el, 1); if (p <= 0 && pK > 0) want(o, 'k'); return; }
        if (!o.cv) { show(o.el, 1); want(o, 'k'); return; }
        const g = sm((p - 0.42) / 0.58), hp = o.hp * g, ped = o.ped;
        const bandA = [hb, nt];   // 창 A — 여기서는 또렷한 덧캔버스 판을 위에 한 벌 더(뒤 캔버스는 화질을 낮춰 그려 글자가 뭉갰다)
        if (hp > 0.02) {
          back.push({ k: 'shd', p: toV([ped.p[0], 0.004, ped.p[2]]), q: qMul(V.q, ped.q), hw: ped.w * 0.9, hh: ped.d * 1.6, b: 0.32, r: 0.2, a: 0.34 * g });
          const pb = { k: 'box', p: toV([ped.p[0], hp, ped.p[2]]), q: qMul(V.q, ped.q), w: ped.w, h: ped.d, r: 0.04, t: 1, s: 1, sz: hp, c: pedC, a: 1, wl: 1, fog: 1, L: Lw };
          back.push(pb); out.push(Object.assign({}, pb, { clip: bandA }));
        }
        const wp = o.wp, endP = toV([wp.p[0], wp.p[1] - o.hp + hp, wp.p[2]]), endQ = qMul(V.q, wp.q);
        const w = o.w0, h = o.h0, T = Math.max(4, (w + h) * 0.012);
        if (p >= 1) { show(o.el, 0);
          const tb = { k: 'box', p: endP, q: endQ, w, h, r: 10, t: T, s: wp.s, c: o.col, a: 1, wl: 1, fog: 1, L: Lw };
          back.push(Object.assign({ tex: texOf(o, FLY.rw, 'tkw', o.cv, false) }, tb)); out.push(Object.assign({ tex: texOf(o, FLY.ro, 'tko', o.cv, false), clip: bandA }, tb)); FLY.n++; return; }
        const r = o.el.getBoundingClientRect(), st = px(r.left + r.width / 2, r.top + r.height / 2), k1 = k0 * r.width / Math.max(1, w);
        const a = eio(p), ar = eout(p * 1.1), arc = Math.sin(Math.PI * a);
        const pos = v3.lerp(st, endP, a);
        pos[1] += arc * 1.2; pos[2] += 2.6 * Math.sin(Math.PI * Math.min(1, a * 1.3)) * (1 - a);
        const q = qMul(qSlerp(qI(), endQ, ar), qMul(qAx(1, 0, 0, -0.6 * arc), qAx(0, 1, 0, (i % 2 ? 1 : -1) * 0.38 * arc)));
        const s = k1 + (wp.s - k1) * a;
        show(o.el, 1 - sm(p / 0.05));
        // 첫 화면 위에 드리운 그림자(떠오르는 동안만)
        const lift = Math.sin(Math.PI * Math.min(1, p * 2.2));
        if (lift > 0.01) out.push({ k: 'shd', p: px(r.left + r.width / 2, r.top + r.height / 2 + 10 + 26 * lift), q: qI(), hw: r.width / 2, hh: r.height / 2, b: 10 + 30 * lift, r: 10, a: 0.4 * lift * (1 - sm((p - 0.3) / 0.3)), clip: [-1e4, nt], noDepth: true, sc: k0 });
        out.push({ k: 'box', p: pos, q, w, h, r: 10, t: T, s, sz: sm(p / 0.12), c: o.col, tex: texOf(o, FLY.ro, 'tko', o.cv, false), a: 1, wl: sm(p), fog: sm((p - 0.3) / 0.7), L: lerpL(sm(p)), clip: [-1e4, nt] });
        FLY.n++;
      });
    }

    /* 주요 업무 카드 — 창 B 의 부채꼴 묶음 → 칸에 내려앉음 */
    const B = FLY.B, wTop = B ? B.work.getBoundingClientRect().top : 0, gb = B ? B.g0.getBoundingClientRect().bottom : 0, bandC = (gb + wTop) / 2;
    // 묶음 — 창 B 가운데에 떠서, 창이 올라오는 동안 부채꼴로 펴지고 천천히 돈다(스크롤에 묶임)
    const deckH = Math.min(340, Math.max(120, (wTop - gb) * 0.6));
    const deckPose = (o, sp) => {
      const nC = FLY.cd.length, j = o.i, fan = 0.105 * Math.min(1, vw / vh * 0.9);
      const s = k0 * deckH / Math.max(o.h0 || 1, (o.w0 || 1) * 0.62), th = ((nC - 1) / 2 - j) * fan * sp, R0 = deckH * 0.95 * k0;
      const tw = bandC / vh - 0.5, base = qMul(qAx(0, 1, 0, -0.5 * tw + mouse.x * 0.06), qAx(1, 0, 0, -0.2 + mouse.y * 0.04));
      const loc = [-Math.sin(th) * R0, -R0 + Math.cos(th) * R0, -j * 0.1];
      return { p: v3.add(px(vw / 2, bandC + deckH * 0.04), qRot(base, loc)), q: qMul(base, qAx(0, 0, 1, th)), s };
    };
    let spread = 0, deckOn = false;
    if (B) {
      deckOn = wTop > -10 && gb < vh + 10 && wTop - gb > 60;
      spread = sm((vh * 1.02 - bandC) / (vh * 0.55));
      if (bandC < vh * 3 && bandC > -vh) FLY.cd.forEach(o => want(o, 'd'));
    }
    FLY.cd.forEach((o, i) => {
      const r = o.el.getBoundingClientRect(), pr = o.el.parentElement.getBoundingClientRect(), col = r.left > pr.left + pr.width * 0.3 ? 1 : 0;
      const v = (vh * 0.98 - r.top - col * 0.06 * vh) / (vh * 0.5);
      o.v = v;
      const ow = o.el.offsetWidth, oh = o.el.offsetHeight, vs = r.width / Math.max(1, ow);
      if (Math.abs(ow - (o.w0 || 0)) > 2 || Math.abs(oh - (o.h0 || 0)) > 2) { if (o.w0) drop(o); o.w0 = ow; o.h0 = oh; }
      const fromDeck = !!B && i < 2 && o.dk;
      // 묶음 안(아직 안 놓인 카드)
      if (v <= 0 && deckOn && o.dk && !o.bad) {
        const dp = deckPose(o, spread);
        out.push({ k: 'box', p: dp.p, q: dp.q, w: o.w0, h: o.h0, r: 14, t: Math.max(6, (o.w0 + o.h0) * 0.008), s: dp.s, c: o.col, tex: texOf(o, FLY.ro, 'tdo', o.dk, true), a: 1, wl: 1, fog: 0, L: Lw, clip: [gb, wTop] });
        FLY.n++;
      }
      if (v > -0.45 && v < 1.2) want(o, 'f');
      else if (o.full && (v > 2 || v < -1.6)) { if (o.tfo) { FLY.g.deleteTexture(o.tfo); o.tfo = null; } o.full = null; }
      if (v >= 1 || o.bad || o.el.contains(D.activeElement)) { show(o.el, 1); return; }
      if (v <= 0) { show(o.el, (o.full || o.dk) ? 0 : 1); return; }
      const tex = o.full ? texOf(o, FLY.ro, 'tfo', o.full, false) : fromDeck ? texOf(o, FLY.ro, 'tdo', o.dk, true) : null;
      if (!tex) { show(o.el, 1); return; }
      const end = px(r.left + r.width / 2, r.top + r.height / 2);
      let st, sq, ss;
      if (fromDeck && B) { const dp = deckPose(o, spread); st = dp.p; sq = dp.q; ss = dp.s; }
      else { st = v3.add(end, [(col ? 1 : -1) * 0.1 * vw * k0, -0.5 * vh * k0, d0 * 0.26]); sq = qMul(qAx(0, 1, 0, (col ? -1 : 1) * 0.26), qMul(qAx(1, 0, 0, -1.0), qAx(0, 0, 1, (col ? 1 : -1) * 0.09))); ss = k0 * vs; }
      // 묶음에서 나오는 두 장은 천천히 들렸다 내려앉고(eio), 아래에서 오는 카드는 빨리 들어와 감속하며 놓인다(eout — 빈 자리가 오래 보이지 않게)
      const a = fromDeck ? eio(cl01(v)) : eout(v), ar = eout(v * (fromDeck ? 1.08 : 1.25)), arc = Math.sin(Math.PI * a);
      const pos = v3.lerp(st, end, a); pos[2] += (fromDeck ? 1.6 : 0.7) * arc;
      const q = qSlerp(sq, qI(), ar), s = ss + (k0 * vs - ss) * a;
      const dA = sm((v - 0.86) / 0.14);
      show(o.el, dA);
      const T = Math.max(6, (o.w0 + o.h0) * 0.008);
      // 주요 업무 판 위에 드리운 그림자 — 높이 떠 있을수록 크고 흐리게
      const L = cl01((pos[2] + d0) / (d0 * 0.3));
      out.push({ k: 'shd', p: px(r.left + r.width / 2, r.top + r.height / 2 + 10 + 54 * L), q: qI(), hw: r.width / 2 * (1 + 0.04 * L), hh: r.height / 2, b: 12 + 46 * L, r: 14,
        a: 0.5 * (1 - dA) * sm(a / 0.3), clip: [wTop, 1e5], noDepth: true, sc: k0 });
      out.push({ k: 'box', p: pos, q, w: o.w0, h: o.h0, r: 14, t: T, s, sz: 1 - sm((v - 0.55) / 0.45), c: o.col, tex, a: 1 - dA, wl: fromDeck ? 1 - a : 0, fog: 0, L: fromDeck ? lerpL(1 - a) : Lst });
      FLY.n++;
    });
    // 뒤 캔버스(도시 다음) — 그림자 먼저
    back.sort((x, y) => (x.k === 'shd' ? 0 : 1) - (y.k === 'shd' ? 0 : 1));
    if (back.length) render(FLY.rw, back, P, cv.width, cv.height, cv.height / vh);
    // 덧캔버스
    const og = FLY.g;
    if (!og) return;
    const dpr2 = Math.min(W.devicePixelRatio || 1, 2) * (vw <= 760 ? 0.85 : 1), cw = Math.max(1, Math.round(vw * dpr2)), ch = Math.max(1, Math.round(vh * dpr2));
    if (FLY.cv.width !== cw || FLY.cv.height !== ch) { FLY.cv.width = cw; FLY.cv.height = ch; }
    if (!out.length) { if (FLY.drew) { og.viewport(0, 0, cw, ch); og.clearColor(0, 0, 0, 0); og.clear(og.COLOR_BUFFER_BIT); FLY.drew = false; } return; }
    og.viewport(0, 0, cw, ch); og.clearColor(0, 0, 0, 0); og.clearDepth(1); og.depthMask(true); og.clear(og.COLOR_BUFFER_BIT | og.DEPTH_BUFFER_BIT);
    out.sort((x, y) => (x.k === 'shd' ? 0 : 1) - (y.k === 'shd' ? 0 : 1));
    render(FLY.ro, out, P, cw, ch, ch / vh);
    FLY.drew = true;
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
  function relayout() { stackDirty = true; journeyDirty = true; collect(); size(); camTarget(); flyLayout(); kick(); }

  function start() {
    world();
    flyInit();            // 무대 창(.s3-stage)을 먼저 넓혀야 카메라 여정이 맞다
    journeyDirty = true;
    camTarget();
    flyLayout();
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
    const retheme = () => { if (gl) { recolor(); if (FLY.on) { FLY.kp.concat(FLY.cd).forEach(drop); flyLayout(); } kick(); } };
    new MutationObserver(retheme).observe(R, { attributes: true, attributeFilter: ['data-theme', 'data-dim'] });
    W.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
    RMQ.addEventListener('change', relayout);
    D.addEventListener('tm:ready', () => { settle = 0; secs.forEach(clear); flyReset(); setTimeout(() => { secs.forEach(clear); flyReset(); }, 300); });
    D.addEventListener('tm:mode', () => { stackDirty = true; kick(); });
    D.addEventListener('tm:stop', () => setTimeout(relayout, 60));
    W.addEventListener('afterprint', relayout);
    api.info = () => ({ mode, world: api.world, dark: api.dark, frames: api.frames, stacked: api.stacked || 0, columns: api.columns || 0, q: qLv,
      cam: { e: cam.e.map(v => +v.toFixed(2)), t: cam.t.map(v => +v.toFixed(2)), rev: +cam.rev.toFixed(2) }, u: +journeyU(scrollY).toFixed(3), intro: !!intro, running: !!raf, fly: api.fly ? api.fly() : null });
    kick();
  }
  // app.js 가 절을 다 그린 뒤(같은 이벤트 차례)
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', () => requestAnimationFrame(start));
  else requestAnimationFrame(start);
})();
