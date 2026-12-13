/* 첫 화면 3D 데이터 오브제 — 시험판 (2026-12-13, 본인 「① 첫 화면 오브제」 · 「테스트 페이지 계속 만들고 디벨롭해」)
   hero3d.html 에서만 읽는다(본판 index.html 은 안 읽음). 라이브러리 없이 WebGL1 — 외부 요청 0.
   숫자는 series.js(공개 시계열 · 비율만)에서만 읽는다 — 이 파일에 숫자를 손으로 적지 않는다.

   안(주소 ?v=):
     1 = 「통합 ROAS」 칸의 차트만 3D 막대로
     2 = 1 + 칸을 누르면 「3D 크게 보기」(채널별 줄 — 끌어서 돌리기)   ← 기본
     3 = 데이터 칸 세 개(통합 ROAS · 브랜드 의존도 · 매체 믹스) 모두 3D + 크게 보기
     0 = 끔(원래 2D — 비교용)
   지키는 것(CLAUDE.md · web-motion): 배치 불변(칸 위에 겹친 캔버스) · 인쇄는 원래 2D · 동작 줄이기면 멈춘 한 장 ·
   그리기 루프는 자라기 · 마우스 따라가기가 끝나면 멈춤(끝없이 도는 것 없음) · ?fx=0 이면 원래 2D · WebGL 이 없으면 원래 2D. */
(function () {
  'use strict';
  const S = window.SERIES, root = document.documentElement;
  if (!S || !S.months) return;
  const q = new URLSearchParams(location.search);
  const V = /^[0-3]$/.test(q.get('v') || '') ? +q.get('v') : 2;
  if (V === 0 || (window.FX && window.FX.on === false)) {
    // 끈 판에도 안 고르기 막대는 둔다(되돌아갈 수 있게)
    const only = () => { const b = document.createElement('nav'); b.className = 'h3d-testbar'; b.setAttribute('aria-label', '3D 시험판 안 고르기'); const k = new URLSearchParams(location.search);
      b.innerHTML = '<b>3D 시험</b>' + [['1', '칸 1개'], ['2', '칸 + 크게'], ['3', '칸 3개'], ['0', '2D 원래']].map(([v, n]) => { k.set('v', v); return `<a href="?${k.toString()}${location.hash}"${String(V) === v && V === 0 ? ' aria-current="page"' : ''}>${n}</a>`; }).join('');
      document.body.appendChild(b); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', only); else only();
    return;
  }
  const TEST = q.has('h3dtest');   // 자동 점검용(그린 픽셀을 읽을 수 있게) — 보통 방문에는 꺼짐
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const FINE = matchMedia('(hover: hover) and (pointer: fine)');
  const N = S.months.length, T0 = S.months.indexOf(S.tenureStart), LAST = N - 1;
  const mLab = m => `${+m.slice(2, 4)}.${+m.slice(5)}`;                       // '2025-07' → '25.7'
  const ymT = i => `${S.months[i].slice(0, 4)}년 ${+S.months[i].slice(5)}월${i < T0 ? ' · 입사 전' : ''}`;
  const nf = (v, d = 0) => (+v).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
  // 개선 폭 = 화면에 적힌 두 반올림 값의 차(CLAUDE.md 3절 — 1,332 − 962 = +370%p 처럼 읽는 사람이 바로 빼 보는 값)
  const rnd = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
  const pp = (a, b, d = 0) => { const x = +(rnd(b, d) - rnd(a, d)).toFixed(d); return `${x >= 0 ? '+' : '−'}${nf(Math.abs(x), d)}%p`; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------------------------------------------------------------- 색 (테마 토큰을 그대로 읽는다) */
  function css(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }
  function rgb(str) {
    const s = (str || '').trim();
    let m = /^#([0-9a-f]{3,8})$/i.exec(s);
    if (m) { let h = m[1]; if (h.length <= 4) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); }
    m = /rgba?\(([^)]+)\)/.exec(s);
    if (m) { const p = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat); return [p[0] / 255, p[1] / 255, p[2] / 255]; }
    return [0.5, 0.5, 0.5];
  }
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  function theme() {
    const t = {};
    [['accent', '--accent'], ['accentInk', '--accent-ink'], ['before', '--before'], ['hi', '--hi-end'], ['surface', '--surface'], ['paper', '--paper'],
      ['ink', '--ink'], ['ink3', '--ink-3'], ['rule', '--rule-2'], ['good', '--good'], ['c1p', '--c-1p'], ['c3p', '--c-3p'], ['cnv', '--c-nv'], ['csm', '--c-sm']]
      .forEach(([k, v]) => { t[k] = rgb(css(v)); });
    const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    t.dark = lum(t.surface) < 0.4;
    return t;
  }

  /* ---------------------------------------------------------------- 행렬 (열 우선 4×4) */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2), d = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * d, -1, 0, 0, 2 * f * n * d, 0]; }
  function lookAt(e, c) { const z = norm(sub(e, c)), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; }
  function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function proj(m, p) { const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [x / w, y / w, w]; }

  /* ---------------------------------------------------------------- 셰이더 */
  const VS_BAR = `attribute vec3 aP; attribute vec3 aN; attribute vec3 aC; attribute vec2 aM;
uniform mat4 uM; uniform float uT; uniform float uHov; uniform float uOn; uniform float uSpan;
varying vec3 vC; varying vec3 vN; varying float vY; varying float vS;
void main(){
  float g = clamp((uT - aM.y) / 0.85, 0.0, 1.0); g = 1.0 - pow(1.0 - g, 3.0);
  vec3 p = aP; p.y *= g;
  vS = uOn > 0.5 ? (abs(aM.x - uHov) < 0.5 ? 1.0 : 0.0) : 0.5;
  vC = aC; vN = aN; vY = p.y / max(uSpan, 0.001);
  gl_Position = uM * vec4(p, 1.0);
}`;
  const FS_BAR = `precision mediump float;
uniform vec3 uL; uniform vec3 uBg; uniform float uDark;
varying vec3 vC; varying vec3 vN; varying float vY; varying float vS;
void main(){
  vec3 n = normalize(vN);
  float lam = max(dot(n, normalize(uL)), 0.0);
  vec3 c = vC * (0.6 + 0.42 * lam);
  c += step(0.5, n.y) * mix(vec3(0.06), vec3(0.10), uDark);
  c *= 0.88 + 0.12 * clamp(vY, 0.0, 1.0);
  if (vS > 0.9) c = mix(c, vec3(1.0), 0.08 + 0.1 * uDark);
  if (vS < 0.1) c = mix(c, uBg, 0.62);
  gl_FragColor = vec4(c, 1.0);
}`;
  const VS_FLAT = `attribute vec3 aP; attribute vec4 aC; uniform mat4 uM; varying vec4 vC;
void main(){ vC = aC; gl_Position = uM * vec4(aP, 1.0); }`;
  const FS_FLAT = `precision mediump float; varying vec4 vC; void main(){ gl_FragColor = vec4(vC.rgb * vC.a, vC.a); }`;

  function program(gl, vs, fs) {
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const loc = {}; const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES), nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < na; i++) { const a = gl.getActiveAttrib(p, i); loc[a.name] = gl.getAttribLocation(p, a.name); }
    for (let i = 0; i < nu; i++) { const u = gl.getActiveUniform(p, i); loc[u.name] = gl.getUniformLocation(p, u.name); }
    return { p, loc };
  }

  /* ---------------------------------------------------------------- 도형 */
  // 막대 하나 = 상자 6면 · 삼각형 12개. 꼭짓점: 위치 3 · 법선 3 · 색 3 · (번호, 늦춤) 2
  const FACES = [
    [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
    [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
    [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]],
    [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
    [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
    [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  ];
  function barVerts(bars) {
    const out = new Float32Array(bars.length * 36 * 11); let o = 0;
    bars.forEach(b => {
      const X = [b.x - b.w / 2, b.x + b.w / 2], Y = [b.y0, b.y1], Z = [b.z - b.d / 2, b.z + b.d / 2];
      FACES.forEach(([n, q]) => {
        [0, 1, 2, 0, 2, 3].forEach(k => {
          const c = q[k];
          out[o++] = X[c[0]]; out[o++] = Y[c[1]]; out[o++] = Z[c[2]];
          out[o++] = n[0]; out[o++] = n[1]; out[o++] = n[2];
          out[o++] = b.col[0]; out[o++] = b.col[1]; out[o++] = b.col[2];
          out[o++] = b.idx; out[o++] = b.delay;
        });
      });
    });
    return out;
  }
  // 평면(가로 판) · 선 — 위치 3 · 색 4
  function flatVerts(planes, lines) {
    const tri = [], ln = [];
    const put = (arr, p, c, a) => arr.push(p[0], p[1], p[2], c[0], c[1], c[2], a);
    planes.forEach(p => {
      const a = [p.x0, p.y, p.z0], b = [p.x1, p.y, p.z0], c = [p.x1, p.y, p.z1], d = [p.x0, p.y, p.z1];
      [a, b, c, a, c, d].forEach(v => put(tri, v, p.col, p.alpha));
      if (p.edge) {
        // 앞 가장자리는 점선(입사 전 평균처럼 「기준」이라는 뜻 — 2D 차트의 점선과 같게), 나머지는 실선
        const dash = p.dash || 0;
        const seg = (u, v, dashed) => {
          if (!dashed) { put(ln, u, p.col, p.edge); put(ln, v, p.col, p.edge); return; }
          const L = Math.hypot(v[0] - u[0], v[2] - u[2]), n = Math.max(1, Math.round(L / dash));
          for (let i = 0; i < n; i += 2) {
            const t0 = i / n, t1 = Math.min(1, (i + 1) / n);
            put(ln, [u[0] + (v[0] - u[0]) * t0, u[1], u[2] + (v[2] - u[2]) * t0], p.col, p.edge);
            put(ln, [u[0] + (v[0] - u[0]) * t1, u[1], u[2] + (v[2] - u[2]) * t1], p.col, p.edge);
          }
        };
        seg(d, c, !!dash); seg(a, b, !!dash); seg(b, c, false); seg(a, d, false);
      }
    });
    lines.forEach(l => { put(ln, l.a, l.col, l.alpha); put(ln, l.b, l.col, l.alpha); });
    return { tri: new Float32Array(tri), ln: new Float32Array(ln) };
  }

  /* ---------------------------------------------------------------- 장면 하나 = 캔버스 하나
     host 안에 캔버스 · 글자 층을 깔고, build(테마) 가 돌려준 막대 · 판 · 선 · 글자를 그린다.
     opt: { build, view:{yaw,pitch}, pad:{l,r,t,b}(px), orbit(끌어서 돌리기), parallax(마우스 따라 살짝 기울기 — 이 요소 위 마우스),
            refit(돌릴 때마다 화면에 맞추기), pick(bar) → 말풍선 html, onPick(bar|null), label(접근성 이름) } */
  function Scene(host, opt) {
    const cv = document.createElement('canvas'); cv.className = 'h3d-cv'; cv.setAttribute('aria-hidden', 'true');
    const labs = document.createElement('div'); labs.className = 'h3d-labs'; labs.setAttribute('aria-hidden', 'true');
    host.append(cv, labs);
    const gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power', preserveDrawingBuffer: TEST });
    if (!gl) { cv.remove(); labs.remove(); throw new Error('no webgl'); }
    const PB = program(gl, VS_BAR, FS_BAR), PF = program(gl, VS_FLAT, FS_FLAT);
    const bufB = gl.createBuffer(), bufT = gl.createBuffer(), bufL = gl.createBuffer();
    let th = theme(), data = null, nB = 0, nT = 0, nL = 0, W = 1, H = 1, dpr = 1;
    let yaw = opt.view.yaw, pitch = opt.view.pitch, tYaw = yaw, tPitch = pitch, baseYaw = yaw, basePitch = pitch;
    let fit = null, fitT = null, M = null, hov = -1, raf = 0, t0 = 0, tNow = RM.matches ? 99 : 0, alive = true, dirty = true, inView = !('IntersectionObserver' in window);
    let tween = null;   // 정해진 각도로 돌아가는 중(보기 단추 · 처음 들어올 때 한 번 돌아 자리 잡기)
    const intro = opt.intro || null;

    function rebuild() {
      th = theme(); data = opt.build(th, { w: W, h: H }); data.key = opt.shapeKey ? opt.shapeKey(W, H) : '';
      gl.bindBuffer(gl.ARRAY_BUFFER, bufB); gl.bufferData(gl.ARRAY_BUFFER, barVerts(data.bars), gl.STATIC_DRAW); nB = data.bars.length * 36;
      const f = flatVerts(data.planes || [], data.lines || []);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufT); gl.bufferData(gl.ARRAY_BUFFER, f.tri, gl.STATIC_DRAW); nT = f.tri.length / 7;
      gl.bindBuffer(gl.ARRAY_BUFFER, bufL); gl.bufferData(gl.ARRAY_BUFFER, f.ln, gl.STATIC_DRAW); nL = f.ln.length / 7;
      labs.replaceChildren(...(data.labels || []).map(l => { const e = document.createElement('span'); e.className = 'h3d-lab ' + (l.cls || ''); e.innerHTML = l.html; l.el = e; return e; }));
      (data.labels || []).forEach(l => { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; });
      // 화면 맞춤에 쓸 점 — 막대 꼭짓점(다 자란 높이) · 판 모서리 · 글자 자리
      const pts = [];
      data.bars.forEach(b => { for (const x of [b.x - b.w / 2, b.x + b.w / 2]) for (const y of [b.y0, b.y1]) for (const z of [b.z - b.d / 2, b.z + b.d / 2]) pts.push([x, y, z]); });
      (data.planes || []).forEach(p => pts.push([p.x0, p.y, p.z0], [p.x1, p.y, p.z1], [p.x0, p.y, p.z1], [p.x1, p.y, p.z0]));
      (data.labels || []).forEach(l => { if (l.fit !== false) pts.push(l.p); });
      data.pts = pts;
      let lo = Infinity, hi = -Infinity; pts.forEach(p => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
      data.span = hi - lo || 1;
      fit = null; dirty = true;
    }

    function camera(yw, pt) {
      const c = data.center, R = data.radius * (opt.dist || 3.2);
      const e = [c[0] + R * Math.cos(pt) * Math.sin(yw), c[1] + R * Math.sin(pt), c[2] + R * Math.cos(pt) * Math.cos(yw)];
      return mul(persp(opt.fov || 0.42, W / H, R * 0.1, R * 4), lookAt(e, c));
    }
    // 화면 맞춤 — 원근 투영 뒤 2D 로만 늘이고 옮긴다(글자 여백 px 를 남기고 가운데로)
    function fitFor(PV) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      data.pts.forEach(p => { const v = proj(PV, p); x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); });
      const pad = opt.pad, pl = 2 * pad.l / W, pr = 2 * pad.r / W, pt = 2 * pad.t / H, pb = 2 * pad.b / H;
      const aw = 2 - pl - pr, ah = 2 - pt - pb, s = Math.min(aw / (x1 - x0 || 1), ah / (y1 - y0 || 1));
      return { s, tx: -1 + pl + (aw - s * (x1 - x0)) / 2 - s * x0, ty: -1 + pb + (ah - s * (y1 - y0)) / 2 - s * y0 };
    }
    function matrix() {
      const PV = camera(yaw, pitch);
      if (!fit || opt.refit) {
        const f = fitFor(opt.refit ? PV : camera(baseYaw, basePitch));
        // 돌리는 동안 크기가 출렁이지 않게 천천히 따라간다
        fitT = f; fit = fit && opt.refit ? { s: fit.s + (f.s - fit.s) * 0.25, tx: fit.tx + (f.tx - fit.tx) * 0.25, ty: fit.ty + (f.ty - fit.ty) * 0.25 } : f;
      }
      const F = [fit.s, 0, 0, 0, 0, fit.s, 0, 0, 0, 0, 1, 0, fit.tx, fit.ty, 0, 1];
      return mul(F, PV);
    }
    function toPx(v) { return [(v[0] * 0.5 + 0.5) * W, (0.5 - v[1] * 0.5) * H]; }

    function draw() {
      if (!alive) return;
      M = matrix();
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // 바닥 · 판(반투명, 깊이 안 씀) → 막대 → 판 한 번 더(막대 위로 지나가는 부분) → 선
      const flat = (buf, n, mode) => {
        if (!n) return;
        gl.useProgram(PF.p); gl.uniformMatrix4fv(PF.loc.uM, false, M);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(PF.loc.aP); gl.vertexAttribPointer(PF.loc.aP, 3, gl.FLOAT, false, 28, 0);
        gl.enableVertexAttribArray(PF.loc.aC); gl.vertexAttribPointer(PF.loc.aC, 4, gl.FLOAT, false, 28, 12);
        gl.drawArrays(mode, 0, n);
        gl.disableVertexAttribArray(PF.loc.aP); gl.disableVertexAttribArray(PF.loc.aC);
      };
      gl.useProgram(PB.p);
      gl.uniformMatrix4fv(PB.loc.uM, false, M);
      gl.uniform1f(PB.loc.uT, tNow); gl.uniform1f(PB.loc.uHov, hov); gl.uniform1f(PB.loc.uOn, hov >= 0 ? 1 : 0);
      gl.uniform1f(PB.loc.uSpan, data.span);
      gl.uniform3fv(PB.loc.uL, [0.45, 0.9, 0.62]); gl.uniform3fv(PB.loc.uBg, th.surface); gl.uniform1f(PB.loc.uDark, th.dark ? 1 : 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufB);
      [['aP', 3, 0], ['aN', 3, 12], ['aC', 3, 24], ['aM', 2, 36]].forEach(([n, k, off]) => { gl.enableVertexAttribArray(PB.loc[n]); gl.vertexAttribPointer(PB.loc[n], k, gl.FLOAT, false, 44, off); });
      gl.depthMask(true); gl.drawArrays(gl.TRIANGLES, 0, nB);
      ['aP', 'aN', 'aC', 'aM'].forEach(n => gl.disableVertexAttribArray(PB.loc[n]));
      gl.depthMask(false); flat(bufT, nT, gl.TRIANGLES); flat(bufL, nL, gl.LINES); gl.depthMask(true);
      // 글자 — 투영한 자리에, 기준점(anchor)만큼 비켜 놓고 · 겹치면 덜 중요한 글자를 숨긴다(돌려도 글자끼리 포개지지 않게)
      const placed = [];
      (data.labels || []).slice().sort((a, b) => (b.prio || 1) - (a.prio || 1)).forEach(l => {
        const g = l.grow == null ? 1 : clamp((tNow - l.grow) / 0.6, 0, 1);
        const v = proj(M, l.p), [px, py] = toPx(v), w = l.w, h = l.h;
        const [dx, dy] = ANCH[l.anchor || 'c'](w, h);
        const x = clamp(px + dx, -2, W - w + 2), y = py + dy;
        let hide = v[2] <= 0 || y < -h || y > H + 4;
        if (!hide && g > 0) hide = placed.some(r => x < r[2] + 3 && x + w > r[0] - 3 && y < r[3] + 1 && y + h > r[1] - 1);
        if (!hide && g > 0) placed.push([x, y, x + w, y + h]);
        l.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        l.el.style.opacity = hide ? 0 : g;
      });
      dirty = false;
    }

    function busy() { return !RM.matches && (tNow < data.until || Math.abs(tYaw - yaw) > 1e-4 || Math.abs(tPitch - pitch) > 1e-4 || tween || (opt.refit && fit && fitT && Math.abs(fit.s - fitT.s) > 1e-4)); }
    function frame(ts) {
      raf = 0;
      if (!alive) return;
      if (!inView || document.hidden) return;   // 화면 밖이면 시계도 멈춘 채로(들어오면 그때부터 자란다)
      if (!t0) { t0 = ts; if (intro && !RM.matches) { tween = { t: ts, dur: intro.dur, y0: baseYaw + intro.yaw, y1: baseYaw, p0: basePitch + intro.pitch, p1: basePitch }; yaw = tween.y0; pitch = tween.p0; } }
      if (!RM.matches) tNow = (ts - t0) / 1000;
      if (tween) {
        if (!tween.t) tween.t = ts;
        const k = clamp((ts - tween.t) / (tween.dur || 700), 0, 1), e = k < 1 ? 1 - Math.pow(1 - k, 3) : 1;
        tYaw = yaw = tween.y0 + (tween.y1 - tween.y0) * e; tPitch = pitch = tween.p0 + (tween.p1 - tween.p0) * e;
        if (k >= 1) tween = null;
      } else { yaw += (tYaw - yaw) * 0.12; pitch += (tPitch - pitch) * 0.12; }
      draw();
      if (inView && !document.hidden && busy()) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }

    function size() {
      const r = host.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      if (w === W && h === H && cv.width === Math.round(w * dpr)) return;
      W = w; H = h; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      // 칸 비율이 크게 바뀌면(태블릿처럼 가로로 긴 칸) 막대 높이 · 시점을 그 비율에 맞춰 다시 짓는다 — 2D 차트가 칸을 채우는 것과 같게
      if (opt.shapeKey && opt.shapeKey(W, H) !== data.key) rebuild();
      if (opt.viewFor) { const v = opt.viewFor(W, H); if (v.yaw !== baseYaw || v.pitch !== basePitch) { baseYaw = v.yaw; basePitch = v.pitch; if (!tween) { yaw = tYaw = baseYaw; pitch = tPitch = basePitch; } } }
      fit = null; draw(); kick();
    }

    // 고르기 — 막대마다 다 자란 상자를 화면에 투영해, 마우스가 든 것 중 가로 가운데가 가장 가까운 막대
    function pickAt(px, py) {
      if (!M || !data) return null;
      let best = null, bd = Infinity;
      const groups = data.pickGroups;
      groups.forEach(g => {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        g.box.forEach(p => { const [x, y] = toPx(proj(M, p)); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
        const pad = Math.max(2, (x1 - x0) * 0.15);
        if (px < x0 - pad || px > x1 + pad || py < y0 - 4 || py > y1 + 4) return;
        const d = Math.abs(px - (x0 + x1) / 2) + (g.depthBias || 0);
        if (d < bd) { bd = d; best = g; }
      });
      return best;
    }
    const tip = document.createElement('div'); tip.className = 'tip h3d-tip'; tip.setAttribute('aria-hidden', 'true'); document.body.appendChild(tip);
    function showTip(html, x, y) {
      tip.innerHTML = html; tip.classList.add('on');
      const r = tip.getBoundingClientRect(); let lx = x + 16, ly = y + 16;
      if (lx + r.width > innerWidth - 8) lx = x - r.width - 12; if (ly + r.height > innerHeight - 8) ly = y - r.height - 12;
      tip.style.left = Math.max(8, lx) + 'px'; tip.style.top = Math.max(8, ly) + 'px';
    }
    function hideTip() { tip.classList.remove('on'); }
    function setHover(g, ev) {
      const id = g ? g.idx : -1;
      if (id !== hov) { hov = id; if (opt.onPick) opt.onPick(g); if (RM.matches || !raf) draw(); }
      if (g && ev) showTip(opt.pick(g), ev.clientX, ev.clientY); else hideTip();
    }

    let drag = null;
    cv.addEventListener('pointermove', ev => {
      if (drag) {
        const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; drag.x = ev.clientX; drag.y = ev.clientY;
        if (Math.abs(dx) + Math.abs(dy) > 0) drag.moved = true;
        tween = null; tYaw = clamp(tYaw - dx * 0.006, -1.35, 1.35); tPitch = clamp(tPitch + dy * 0.005, 0.04, 1.3);
        yaw = tYaw; pitch = tPitch; hideTip(); kick(); return;
      }
      const r = cv.getBoundingClientRect(); setHover(pickAt(ev.clientX - r.left, ev.clientY - r.top), ev);
    });
    cv.addEventListener('pointerleave', () => { if (!drag) setHover(null); });
    if (opt.orbit) {
      cv.addEventListener('pointerdown', ev => { if (ev.button !== 0) return; drag = { x: ev.clientX, y: ev.clientY, moved: false }; cv.setPointerCapture(ev.pointerId); cv.classList.add('h3d-grab'); });
      const end = ev => { if (!drag) return; drag = null; cv.classList.remove('h3d-grab'); try { cv.releasePointerCapture(ev.pointerId); } catch (e) {} };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    }
    if (opt.onClick) cv.addEventListener('click', ev => opt.onClick(ev));

    // 마우스 따라 살짝 기울기 — 그 칸(또는 첫 화면) 위에서만, 손을 떼면 제자리로 · 멈추면 루프도 멈춤
    // 바깥(이 장면 밖) 리스너는 on() 으로 — destroy 때 모두 뗀다(크게 보기를 여닫을 때 쌓이지 않게)
    const offs = [];
    const on = (tg, type, fn) => { if (!tg || !tg.addEventListener) return; tg.addEventListener(type, fn); offs.push(() => tg.removeEventListener(type, fn)); };
    if (opt.parallax && FINE.matches && !RM.matches) {
      const ph = opt.parallax;
      on(ph, 'pointermove', ev => {
        const r = ph.getBoundingClientRect(), nx = clamp((ev.clientX - r.left) / r.width * 2 - 1, -1, 1), ny = clamp((ev.clientY - r.top) / r.height * 2 - 1, -1, 1);
        tYaw = baseYaw + nx * 0.16; tPitch = basePitch - ny * 0.06; kick();
      });
      on(ph, 'pointerleave', () => { tYaw = baseYaw; tPitch = basePitch; kick(); });
    }

    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => size()) : null; if (ro) ro.observe(host); else on(window, 'resize', size);
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) kick(); }) : null; if (io) io.observe(host);
    on(document, 'visibilitychange', () => { if (!document.hidden) kick(); });
    const retheme = () => { if (!alive) return; rebuild(); draw(); };
    const mo = new MutationObserver(() => requestAnimationFrame(retheme)); mo.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-dim'] });
    on(matchMedia('(prefers-color-scheme: dark)'), 'change', retheme);
    on(RM, 'change', () => { if (!alive) return; tNow = 99; draw(); });
    cv.addEventListener('webglcontextlost', ev => { ev.preventDefault(); alive = false; if (opt.onLost) opt.onLost(); });

    rebuild(); size(); draw(); kick();

    return {
      cv,
      replay() { if (RM.matches) return; t0 = 0; tNow = 0; kick(); },
      view(yw, pt, animate) { baseYaw = yw; basePitch = pt; fit = opt.refit ? fit : null; if (animate && !RM.matches) { tween = { t: 0, y0: yaw, y1: yw, p0: pitch, p1: pt }; } else { yaw = tYaw = yw; pitch = tPitch = pt; draw(); } kick(); },
      nudge(dy, dp) { tween = null; tYaw = clamp(tYaw + dy, -1.35, 1.35); tPitch = clamp(tPitch + dp, 0.04, 1.3); if (RM.matches) { yaw = tYaw; pitch = tPitch; draw(); } kick(); },
      size, draw: () => draw(),
      destroy() { const was = alive; alive = false; if (raf) cancelAnimationFrame(raf); ro && ro.disconnect(); io && io.disconnect(); mo.disconnect(); offs.splice(0).forEach(f => f()); tip.remove(); const lose = was && gl.getExtension('WEBGL_lose_context'); cv.remove(); labs.remove(); if (lose) lose.loseContext(); },
    };
  }

  /* ---------------------------------------------------------------- 데이터 → 막대
     x = 달(0 … 21), z = 줄(채널), y = 값 × 배율. 입사 전 달은 회색(또는 채널 색을 바탕 쪽으로 옅게),
     입사 뒤 달은 강조색에서 끝 색(--hi-end)으로 갈수록 진하게(2D 차트의 「개선 구간은 점점 밝고 굵게」와 같게) */
  const BW = 0.64, ROWGAP = 2.0;
  // 글자 기준점 — 점에서 글자 상자 왼쪽 위까지(px)
  const ANCH = { c: (w, h) => [-w / 2, -h / 2], b: (w, h) => [-w / 2, -h - 5], t: (w) => [-w / 2, 5], tl: () => [-4, 5], tr: (w) => [-w + 4, 5],
    l: (w, h) => [7, -h / 2], r: (w, h) => [-w - 7, -h / 2], bl: (w, h) => [-2, -h - 4], br: (w, h) => [-w + 2, -h - 4] };
  // 2D 차트와 같은 규칙 — 입사 뒤 막대는 강조색을 바탕 위에 .5 → 1 로 점점 진하게(채널 줄은 채널 색), 입사 전은 회색
  function afterCol(t, i, base) { const f = (i - T0) / Math.max(1, LAST - T0); return mix(t.surface, base || t.accent, 0.55 + 0.45 * f); }
  // 막대 상자 꼭짓점 8개(고르기 · 화면 맞춤용)
  function corners(x, z, h, d) { const o = []; for (const a of [x - BW / 2, x + BW / 2]) for (const y of [0, h]) for (const c of [z - d / 2, z + d / 2]) o.push([a, y, c]); return o; }
  function beforeCol(t, base) { return base ? mix(t.surface, base, 0.36) : mix(t.surface, t.before, t.dark ? 0.8 : 0.7); }
  const delayOf = (i, row = 0) => 0.1 + i * 0.045 + row * 0.12;
  function tick(p, html, cls, anchor) { return { p, html, cls: 'h-tick ' + (cls || ''), anchor: anchor || 'c', prio: 5 }; }

  // 한 줄(시계열 하나) — opts: { vals, scale, row, base(입사 전 평균), baseLab, col(채널 색 | null), stack:[{vals,col}], plane2:{from,to,val,lab} }
  function rowGeom(t, o, out) {
    const z = -(o.row || 0) * ROWGAP, row = o.row || 0, D = o.d || BW;
    for (let i = 0; i < N; i++) {
      const after = i >= T0, idx = o.idxBase + i;
      if (o.stack) {
        let acc = 0;
        o.stack.forEach(s => {
          const v = s.vals[i] || 0, c = after ? s.col : beforeCol(t, s.col);
          if (v > 0.05) out.bars.push({ x: i, z, w: BW, d: D, y0: acc * o.scale, y1: (acc + v) * o.scale - 0.004, col: c, idx, delay: delayOf(i, row) });
          acc += v;
        });
        out.pickGroups.push({ idx, i, row, box: corners(i, z, acc * o.scale, D), depthBias: row * 0.5 });
      } else {
        const v = o.vals[i]; if (v == null) continue;
        const c = after ? afterCol(t, i, o.col) : beforeCol(t, o.col);
        out.bars.push({ x: i, z, w: BW, d: D, y0: 0, y1: v * o.scale, col: c, idx, delay: delayOf(i, row) });
        out.pickGroups.push({ idx, i, row, box: corners(i, z, v * o.scale, D), depthBias: row * 0.5 });
      }
    }
    const zf = z + D / 2 + 0.18, zb = z - D / 2 - 0.18;
    out.zf = zf;
    // 바닥 — 입사 전 구간은 옅은 띠(2D 차트의 band-b 와 같은 뜻)
    out.planes.push({ x0: -0.6, x1: T0 - 0.5, z0: zb, z1: zf, y: -0.002, col: t.ink, alpha: t.dark ? 0.06 : 0.035 });
    out.planes.push({ x0: T0 - 0.5, x1: LAST + 0.6, z0: zb, z1: zf, y: -0.002, col: t.accent, alpha: t.dark ? 0.07 : 0.04 });
    out.lines.push({ a: [-0.6, 0, zf], b: [LAST + 0.6, 0, zf], col: t.rule, alpha: 0.9 });
    // 입사 경계선(바닥을 가로지름) — 2D 차트의 세로 강조선
    out.lines.push({ a: [T0 - 0.5, 0, zb], b: [T0 - 0.5, 0, zf], col: t.accent, alpha: 1 });
    if (o.base != null) {
      const y = o.base * o.scale, col = o.col || t.before;
      out.planes.push({ x0: -0.6, x1: LAST + 0.6, z0: zb, z1: zf, y, col, alpha: t.dark ? 0.2 : 0.15, edge: 0.85, dash: 0.32 });
      if (o.baseLab) out.labels.push({ p: [LAST + 0.6, y, zf], html: o.baseLab, cls: 'h-tick h-base', anchor: o.baseAnchor || 'tr', prio: 2, grow: 0 });
    }
    if (o.plane2) {
      const p = o.plane2, y = p.val * o.scale;
      out.planes.push({ x0: p.from - 0.5, x1: p.to + 0.5, z0: zb, z1: zf, y, col: t.good, alpha: t.dark ? 0.22 : 0.16, edge: 1 });
      out.labels.push({ p: [p.from - 0.5, y, zf], html: p.lab, cls: 'h-tick h-good', anchor: p.anchor || 'bl', prio: 3, grow: delayOf(p.to, row) + 0.5 });
    }
    return z;
  }

  /* ---------------------------------------------------------------- 칸(첫 화면 「핵심 과업」)마다 장면 */
  const H1a = S.months.indexOf('2026-01'), H1b = S.months.indexOf('2026-06');
  // 칸 크기: 높이 배율(최댓값 ≈ 막대 TSC 칸) · 두께 — 칸은 가로 1.5 : 세로 1 이라 막대를 높고 두껍게(덩어리로 보이게)
  const TSC = 12, TD = 1.1;
  const WIDE = (w, h) => w / h > 2.4;   // 태블릿 · 넓은 화면 아래 줄처럼 가로로 긴 칸
  const MAXOF = (...arrs) => Math.max(...arrs.flat().filter(v => v != null));
  const tsc = dim => clamp(24 / Math.max(1.2, (dim && dim.h > 1 ? dim.w / dim.h : 1.5)), 5.5, TSC);
  const TILE = {
    roas: {
      label: '통합 ROAS 월별 3D 막대',
      build(t, dim) {
        const out = { bars: [], planes: [], lines: [], labels: [], pickGroups: [] }, B = S.periods.B.roas.total, sc = tsc(dim) / (MAXOF(S.roas.total) * 1.03);
        rowGeom(t, { vals: S.roas.total, scale: sc, row: 0, idxBase: 0, d: TD, base: B, baseLab: `입사 전<br>${nf(B)}%`, baseAnchor: 'l',
          plane2: { from: H1a, to: H1b, val: S.periods.H1.roas.total, lab: `26 상반기 ${nf(S.periods.H1.roas.total)}%` } }, out);
        const lv = S.roas.total[LAST];
        out.labels.push({ p: [LAST, lv * sc, 0], html: `<b>${nf(lv)}%</b>`, cls: 'h-end', anchor: 'b', prio: 1, grow: delayOf(LAST) + 0.6 });
        floorTicks(out, out.zf);
        return finish(out);
      },
      pick: g => `<div class="t">${ymT(g.i)}</div><div class="r"><span>통합 ROAS</span><b>${nf(S.roas.total[g.i])}%</b></div><div class="f">입사 전 6개월 ${nf(S.periods.B.roas.total)}% 대비 ${pp(S.periods.B.roas.total, S.roas.total[g.i])}</div>`,
      big: 'roas',
    },
    brand: {
      label: '브랜드 키워드 의존도 월별 3D 막대',
      build(t, dim) {
        const out = { bars: [], planes: [], lines: [], labels: [], pickGroups: [] }, B = S.periods.B.brand.total, sc = tsc(dim) / (MAXOF(S.brand.total) * 1.05);
        rowGeom(t, { vals: S.brand.total, scale: sc, row: 0, idxBase: 0, d: TD, base: B, baseLab: `입사 전<br>${nf(B, 1)}%`, baseAnchor: 'l' }, out);
        const lv = S.brand.total[LAST];
        out.labels.push({ p: [LAST, lv * sc, 0], html: `<b>${nf(lv, 1)}%</b>`, cls: 'h-end', anchor: 'b', prio: 4, grow: delayOf(LAST) + 0.6 });
        floorTicks(out, out.zf);
        return finish(out);
      },
      pick: g => `<div class="t">${ymT(g.i)}</div><div class="r"><span>브랜드 키워드 의존도</span><b>${nf(S.brand.total[g.i], 1)}%</b></div><div class="f">입사 전 평균 ${nf(S.periods.B.brand.total, 1)}%</div>`,
      big: 'brand',
    },
    mix: {
      label: '매체별 광고비 비중 월별 3D 기둥',
      build(t, dim) {
        const out = { bars: [], planes: [], lines: [], labels: [], pickGroups: [] }, sc = tsc(dim) / 100;
        rowGeom(t, { stack: mixStack(t), scale: sc, row: 0, idxBase: 0, d: TD }, out);
        out.labels.push({ p: [T0, S.mix.cp1[T0] * sc, TD / 2], html: `1P ${nf(S.mix.cp1[T0])}%`, cls: 'h-mixl', anchor: 'r', prio: 3, grow: delayOf(T0) + 0.6 });
        out.labels.push({ p: [LAST + 0.4, S.mix.cp1[LAST] * sc, TD / 2], html: `<b>${nf(S.mix.cp1[LAST])}%</b>`, cls: 'h-mixl', anchor: 'l', prio: 4, grow: delayOf(LAST) + 0.6 });
        floorTicks(out, out.zf);
        return finish(out);
      },
      pick: g => `<div class="t">${ymT(g.i)}</div>${MIXKEYS.map(([k, n, c]) => `<div class="r"><span><i style="background:${CVAR[c]}"></i>${n}</span><b>${nf(S.mix[k][g.i], 1)}%</b></div>`).join('')}`,
      big: 'mix',
    },
  };
  const MIXKEYS = [['cp1', '쿠팡 1P', 'c1p'], ['cp3', '쿠팡 윙', 'c3p'], ['naver', '네이버', 'cnv'], ['small4', '소액 4채널', 'csm']];
  const CVAR = { c1p: 'var(--c-1p)', c3p: 'var(--c-3p)', cnv: 'var(--c-nv)', csm: 'var(--c-sm)' };
  // 소액은 2D 차트처럼 옅게(바탕 쪽으로) — 1P · 윙 · 네이버가 주인공
  const mixStack = t => MIXKEYS.map(([k, , c]) => ({ vals: S.mix[k], col: k === 'small4' ? mix(t[c], t.surface, 0.45) : t[c] }));
  function floorTicks(out, zf) {
    out.labels.push(tick([0, 0, zf], mLab(S.months[0]), '', 'tl'));
    out.labels.push(tick([T0 - 0.5, 0, zf], '입사', 'h-strong', 't'));
    out.labels.push(tick([LAST, 0, zf], mLab(S.months[LAST]), '', 'tr'));
  }
  function finish(out) {
    out.until = Math.max(...out.bars.map(b => b.delay)) + 1.2;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    out.bars.forEach(b => { x0 = Math.min(x0, b.x - b.w / 2); x1 = Math.max(x1, b.x + b.w / 2); y0 = Math.min(y0, b.y0); y1 = Math.max(y1, b.y1); z0 = Math.min(z0, b.z - b.d / 2); z1 = Math.max(z1, b.z + b.d / 2); });
    out.center = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    out.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
    return out;
  }

  /* ---------------------------------------------------------------- 크게 보기(채널별 줄)
     통합 ROAS → 통합 · 쿠팡 1P · 쿠팡 윙 · 네이버 / 브랜드 의존도 → 통합 · 1P · 윙 · 쇼핑검색 · 파워링크 / 매체 믹스 → 한 줄 쌓기 */
  const BIG = {
    roas: {
      title: '채널별 월 ROAS 3D', tag: '3D · ROAS BY CHANNEL',
      sub: '막대 높이 = 그 달 ROAS(전환매출 ÷ 광고비). 반투명 판 = 채널마다 입사 전 6개월 평균. 옅은 막대 = 입사 전(25.1–6).',
      rows: [['total', '통합', null], ['cp1', '쿠팡 1P', 'c1p'], ['cp3', '쿠팡 윙', 'c3p'], ['naver', '네이버', 'cnv']],
      depth: ['naver', 'cp3', 'total', 'cp1'],   // 앞 → 뒤(낮은 줄이 앞이라 가리지 않게)
      src: k => S.roas[k], d: 0, unit: '%', height: 7,
      base: k => S.periods.B.roas[k],
      // 범례는 첫 화면 칸과 같은 기간(입사 전 6개월 → 26년 상반기)
      legend: k => [S.periods.B.roas[k], S.periods.H1.roas[k]], legendSpan: '입사 전 6개월 → 26년 상반기',
    },
    brand: {
      title: '채널별 브랜드 키워드 의존도 3D', tag: '3D · BRAND DEPENDENCE',
      sub: '막대 높이 = 검색 광고비 중 브랜드 키워드 비중(낮을수록 새 고객 검색어에 더 씀). 반투명 판 = 채널마다 입사 전 6개월 평균.',
      rows: [['total', '통합', null], ['cp1', '쿠팡 1P', 'c1p'], ['cp3', '쿠팡 윙', 'c3p'], ['nsa', '네이버 쇼핑검색', 'cnv'], ['npl', '네이버 파워링크', 'cnv']],
      depth: ['cp1', 'cp3', 'total', 'nsa', 'npl'],
      src: k => S.brand[k], d: 1, unit: '%', height: 7,
      base: k => S.periods.B.brand[k],
      legend: k => [S.periods.B.brand[k], S.periods.MTD.brand[k]], legendSpan: `입사 전 6개월 → ${mLab(S.months[LAST])}`,
    },
    mix: {
      title: '매체 믹스 · 월별 광고비 비중 3D', tag: '3D · MEDIA MIX',
      sub: '기둥 하나 = 그 달 광고비 100%. 아래부터 쿠팡 1P · 쿠팡 윙 · 네이버 · 소액 4채널. 옅은 기둥 = 입사 전.',
      stack: true, scale: 8 / 100, d: 1, unit: '%', bw: 2.2,
      legend: k => [S.mix[k][T0], S.mix[k][LAST]], legendSpan: `입사 첫 달(${mLab(S.tenureStart)}) → ${mLab(S.months[LAST])}`,
    },
  };
  function bigBuild(kind) {
    const B = BIG[kind];
    return t => {
      const out = { bars: [], planes: [], lines: [], labels: [], pickGroups: [] };
      if (B.stack) {
        rowGeom(t, { stack: mixStack(t), scale: B.scale, row: 0, idxBase: 0, d: B.bw }, out);
        out.labels.push({ p: [T0, S.mix.cp1[T0] * B.scale, B.bw / 2], html: `1P ${nf(S.mix.cp1[T0])}%`, cls: 'h-mixl', anchor: 'r', prio: 3, grow: delayOf(T0) + 0.6 });
        out.labels.push({ p: [LAST + 0.4, S.mix.cp1[LAST] * B.scale, B.bw / 2], html: `1P <b>${nf(S.mix.cp1[LAST])}%</b>`, cls: 'h-mixl', anchor: 'l', prio: 4, grow: delayOf(LAST) + 0.6 });
        floorTicks(out, out.zf);
      } else {
        let front = null;
        const scale = B.height / (MAXOF(...B.rows.map(([k]) => B.src(k))) * 1.03);   // 가장 큰 값이 높이 B.height 칸 — 채널끼리 같은 배율(줄 사이 비교 가능)
        B.rows.forEach(([k, name, c], ri) => {
          const base = B.base(k), r = B.depth.indexOf(k);
          const z = rowGeom(t, { vals: B.src(k), scale, row: r, idxBase: ri * 100, col: c ? t[c] : null, base, baseLab: `${nf(base, B.d)}%`, baseAnchor: 'l' }, out);
          if (r === 0) front = out.zf;
          out.labels.push({ p: [-0.9, 0, z], html: name, cls: 'h-row', anchor: 'r', grow: 0, prio: 6 });
        });
        floorTicks(out, front);
        out.labels.push(tick([S.months.indexOf('2026-01'), 0, front], '26.1', '', 't'));
      }
      return finish(out);
    };
  }
  function bigPick(kind) {
    const B = BIG[kind];
    if (B.stack) return TILE.mix.pick;
    return g => {
      const [k, name] = B.rows[Math.floor(g.idx / 100)], v = B.src(k)[g.i], b = B.base(k);
      return `<div class="t">${ymT(g.i)}</div><div class="r"><span>${name}</span><b>${nf(v, B.d)}${B.unit}</b></div><div class="f">입사 전 6개월 ${nf(b, B.d)}% 대비 ${pp(b, v, B.d)}</div>`;
    };
  }

  let dlg = null, bigScene = null, opener = null;
  const NARROW = () => innerWidth < 700;
  const VIEWS0 = [['비스듬히', 0.44, 0.36], ['정면', 0.0, 0.08], ['위에서', 0.12, 1.2]];
  const views = () => NARROW() ? [['비스듬히', 1.2, 0.5], VIEWS0[1], VIEWS0[2]] : VIEWS0;
  function openBig(kind, from) {
    opener = from || document.activeElement;
    const B = BIG[kind];
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'h3d-dlg';
      dlg.setAttribute('aria-labelledby', 'h3dTitle');
      // 뒤 페이지(장 넘김 topics.js · 방향키 · Space)로 키가 새지 않게 — Esc 닫기는 dialog 기본 동작이라 그대로 된다
      dlg.addEventListener('keydown', ev => ev.stopPropagation());
      dlg.addEventListener('close', () => { if (bigScene) { bigScene.destroy(); bigScene = null; } if (opener && opener.focus) opener.focus({ preventScroll: true }); });
      dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); });   // 바깥(뒤 막) 누르면 닫힘
      document.body.appendChild(dlg);
    }
    const rows = B.stack ? MIXKEYS.map(([k, n, c]) => [k, n, c]) : B.rows;
    const colVar = c => c ? CVAR[c] : 'var(--accent)';
    dlg.innerHTML = `<div class="h3d-in">
      <div class="h3d-dhead">
        <div><span class="h3d-tag">${B.tag}</span><h2 id="h3dTitle">${B.title}</h2><p>${B.sub}</p></div>
        <button type="button" class="h3d-x" aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="h3d-stage" role="application" tabindex="0" aria-label="${B.title}. 끌거나 방향키로 돌려 볼 수 있습니다"></div>
      <div class="h3d-foot">
        <div class="h3d-views" role="group" aria-label="보는 각도">${views().map(([n], i) => `<button type="button" data-v="${i}" aria-pressed="${i === 0}">${n}</button>`).join('')}</div>
        <ul class="h3d-legend" aria-label="${B.legendSpan}">${rows.map(([k, n, c]) => { const [a, b] = B.legend(k); return `<li><i style="background:${colVar(c)}"></i><span>${n}</span><b>${nf(a, B.d)}% → ${nf(b, B.d)}%</b><em>(${pp(a, b, B.d)})</em></li>`; }).join('')}<li class="h3d-span">${B.legendSpan}</li></ul>
        <p class="h3d-hint">끌어서 · 방향키로 돌리기 · Esc 로 닫기</p>
      </div></div>`;
    dlg.querySelector('.h3d-x').addEventListener('click', () => dlg.close());
    dlg.showModal();
    const stage = dlg.querySelector('.h3d-stage');
    try {
      bigScene = Scene(stage, { build: bigBuild(kind), view: { yaw: views()[0][1], pitch: views()[0][2] }, dist: 4.5, fov: 0.3, pad: NARROW() ? { l: 58, r: 40, t: 16, b: 20 } : { l: 92, r: 56, t: 24, b: 30 }, orbit: true, refit: true, pick: bigPick(kind),
        onLost: () => { if (bigScene) bigScene.destroy(); bigScene = null; stage.innerHTML = '<p class="h3d-fail">그래픽 연결이 끊겨 3D 를 그릴 수 없습니다. 창을 닫았다 다시 열어 주세요.</p>'; } });
    } catch (e) { stage.innerHTML = '<p class="h3d-fail">이 브라우저에서는 3D 를 그릴 수 없습니다.</p>'; return; }
    dlg.querySelectorAll('.h3d-views button').forEach(b => b.addEventListener('click', () => {
      dlg.querySelectorAll('.h3d-views button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const v = views()[+b.dataset.v]; bigScene.view(v[1], v[2], true);
    }));
    stage.addEventListener('keydown', ev => {
      const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[ev.key];
      if (k) { ev.preventDefault(); ev.stopPropagation(); bigScene.nudge(k[0], k[1]); }
      if (ev.key === 'Home') { ev.preventDefault(); bigScene.view(views()[0][1], views()[0][2], true); }
    });
    track('h3d_big_' + kind);
  }
  function track(name) { try { if (window.PSJTrack && PSJTrack.ui) PSJTrack.ui(name); } catch (e) {} }

  /* ---------------------------------------------------------------- 칸에 붙이기
     차트 칸(.mp-chart) 자리에 캔버스 층을 겹친다 — 2D 차트(svg)는 그대로 두고 화면에서만 투명하게(인쇄 · 읽기 프로그램은 2D 그대로) */
  function mount(card) {
    const id = card.dataset.id, cfg = TILE[id], box = card.querySelector('.mp-chart');
    if (!cfg || !box || card._h3d) return;
    const wrap = document.createElement('div'); wrap.className = 'h3d-wrap';
    card.appendChild(wrap);
    const place = () => {
      // 칸 안 차트 자리(offsetParent = .mp — position: relative) — 위로 6px 더 써서 끝 라벨 자리를 둔다
      wrap.style.left = box.offsetLeft + 'px'; wrap.style.top = (box.offsetTop - 6) + 'px';
      wrap.style.width = box.offsetWidth + 'px'; wrap.style.height = (box.offsetHeight + 6) + 'px';
    };
    place();
    const big = V >= 2;
    let sc;
    try {
      sc = Scene(wrap, {
        // 멀리서 좁은 화각 — 가까운(최근) 막대가 실제보다 커 보이지 않게(가까운 쪽 확대 약 1.1배)
        build: cfg.build, view: { yaw: 0.36, pitch: 0.22 }, dist: 5, fov: 0.26, pad: { l: 2, r: 48, t: 18, b: 18 }, pick: cfg.pick, parallax: card,
        intro: { yaw: 0.6, pitch: 0.2, dur: 1500 },
        shapeKey: (w, h) => String(Math.round(tsc({ w, h }) * 2)),
        viewFor: (w, h) => WIDE(w, h) ? { yaw: 0.24, pitch: 0.17 } : { yaw: 0.36, pitch: 0.22 },
        onClick: big ? () => openBig(cfg.big, card.querySelector('.h3d-open')) : null,
        onLost: () => { card.classList.remove('h3d-on'); if (card._h3d) card._h3d.destroy(); card._h3d = null; wrap.remove(); },
      });
    } catch (e) { wrap.remove(); card.classList.remove('h3d-pending'); return; }
    card._h3d = sc;
    card.classList.remove('h3d-pending'); card.classList.add('h3d-on');
    if (big) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'h3d-open';
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/></svg><span>3D 크게 보기</span>';
      b.setAttribute('aria-label', `${cfg.label} 크게 보기(채널별로 돌려 보기)`);
      b.addEventListener('click', ev => { ev.stopPropagation(); openBig(cfg.big, b); });
      wrap.appendChild(b);
    }
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { place(); }) : null;
    if (ro) { ro.observe(box); ro.observe(card); } else addEventListener('resize', place);
  }

  function start() {
    const ids = V === 3 ? ['roas', 'brand', 'mix'] : ['roas'];
    const cards = ids.map(id => document.querySelector(`#mboard .mp[data-id="${id}"]`)).filter(Boolean);
    if (!cards.length) return;
    // WebGL 이 될 것 같으면 2D 를 먼저 감춰 두 번 자라는 일을 막고, 한가할 때 3D 를 만든다(첫 화면 그리기를 붙잡지 않게 — 첫 화면 빛과 같은 방식)
    const probe = document.createElement('canvas');
    let ok = false; try { ok = !!(window.WebGLRenderingContext && (probe.getContext('webgl') || probe.getContext('experimental-webgl'))); } catch (e) {}
    if (!ok) return;
    cards.forEach(c => c.classList.add('h3d-pending'));
    const go = () => cards.forEach(mount);
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 700 }); else setTimeout(go, 200);
    // 그래도 1.5초 안에 못 만들면 2D 를 되살린다
    setTimeout(() => cards.forEach(c => { if (!c._h3d) c.classList.remove('h3d-pending'); }), 1500);
  }
  // 시험판 막대 — 안을 바꿔 보는 링크(이 시험 페이지에만 — 인쇄 · 본판에는 없음)
  function testbar() {
    const bar = document.createElement('nav'); bar.className = 'h3d-testbar'; bar.setAttribute('aria-label', '3D 시험판 안 고르기');
    const keep = new URLSearchParams(location.search);
    bar.innerHTML = '<b>3D 시험</b>' + [['1', '칸 1개'], ['2', '칸 + 크게'], ['3', '칸 3개'], ['0', '2D 원래']].map(([v, n]) => {
      keep.set('v', v); return `<a href="?${keep.toString()}${location.hash}"${String(V) === v ? ' aria-current="page"' : ''}>${n}</a>`;
    }).join('');
    document.body.appendChild(bar);
  }
  window.HERO3D = { v: V, open: openBig, info: () => ({ v: V, tiles: [...document.querySelectorAll('.mp.h3d-on')].map(c => c.dataset.id), big: !!bigScene }) };
  const boot = () => { testbar(); start(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
