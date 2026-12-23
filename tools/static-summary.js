#!/usr/bin/env node
/* JS 없이 읽는 도구용 정적 요약 — assets/data.js 에서 글 요약을 찍어 index.html 의 #nojs 칸(<!-- nojs:start --> ~ <!-- nojs:end -->)에 넣는다.
 *
 * 왜(2026-12-13 · 할일 T-54 관찰): 화면은 app.js 가 data.js 로 그리므로 자바스크립트를 돌리지 않는 도구(링크를 붙여 넣으면 페이지를 읽어 요약하는 AI 등)는
 *   본문을 섹션 제목 정도(JS 끈 브라우저 화면 734자 · 태그만 벗기면 976자)밖에 못 읽었다. 같은 7일 유입에 chatgpt.com 5명. 「문구와 수치는 data.js 한 곳」(CLAUDE.md 1절)을 지키려고 손으로 적지 않고 이 도구로 찍는다.
 * 보이는 곳: 자바스크립트가 켜진 브라우저에는 안 보인다(style.css 맨 끝 「JS 없이 읽는 요약」 — #nojs { display: none }, 인쇄 · PDF 에도 없음).
 *   자바스크립트가 꺼진 브라우저는 index.html 머리의 <noscript><style> 이 보이게 한다. CSS 를 읽지 않는 글 추출 도구에는 늘 보인다.
 * 넣지 않는 것: 메일 · 전화(공유판 ?share 와 같은 기준 — 찍은 글에 메일 · 전화 꼴이 있으면 멈춘다), 갈래(?for=) 문구, 영상 · 차트, 참고 자료, 직무점수.
 *
 * 돌리는 법
 *   node tools/static-summary.js            index.html 의 칸을 다시 찍는다(바뀐 게 없으면 그대로)
 *   node tools/static-summary.js --check    다르면 종료 코드 1(덮어쓰지 않음)
 *   node tools/static-summary.js --print    찍은 칸만 화면에
 * 저절로 도는 곳: tools/demo-wash.js — 커밋 전 훅(--staged · data.js 나 index.html 이 커밋에 들 때) · 게시 전 점검(--check) · GitHub Actions 「데모 가림」.
 * 외부 패키지 없음. 손으로 고치지 않는다 — 문구는 data.js 에서.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const START = '<!-- nojs:start -->', END = '<!-- nojs:end -->';

function loadData(root) {
  const src = fs.readFileSync(path.join(root, 'assets', 'data.js'), 'utf8');
  const box = { window: {} };
  vm.runInNewContext(src, box, { filename: 'data.js', timeout: 2000 });
  if (!box.window.RESUME) throw new Error('data.js 에서 window.RESUME 을 못 읽음');
  return box.window.RESUME;
}

/* data.js 글은 innerHTML 로 들어가는 짧은 HTML — 굵게(b · strong)만 남기고 나머지 태그는 벗긴다 */
function clean(s) {
  return String(s == null ? '' : s)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<wbr\s*\/?>/gi, '')
    .replace(/<(\/?)(b|strong)\b[^>]*>/gi, (m, sl, t) => '\u0001' + sl + t.toLowerCase() + '\u0002')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, (c) => (c === '<' ? '&lt;' : '&gt;'))
    .replace(/&(?![a-zA-Z]+;|#\d+;|#x[0-9a-fA-F]+;)/g, '&amp;')   // 「R&R」 같은 맨 & 는 글자로
    .replace(/\u0001/g, '<').replace(/\u0002/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}
const arr = (x) => (Array.isArray(x) ? x.filter((v) => v != null) : []);   // 빈 칸 · null 건너뜀
const plain = (s) => clean(s).replace(/<[^>]*>/g, '');
const join = (arr, sep = ' · ') => arr.filter((x) => x != null && String(x).trim() !== '').join(sep);
const before = (x) => (x.from ? plain(x.from) + (/^[\d.,]+$/.test(plain(x.from)) && plain(x.u) === '%' ? '%' : '') + ' → ' : '');   // 「962」 → 「962% → 」(「30.8억」은 그대로 · %p · 건 은 안 붙임)
const paren = (s) => (s ? ` (${s})` : '');

function build(R) {
  const P = R.profile || {}, out = [];
  const li = (s) => `  <li>${s}</li>`;
  const list = (items) => { items = Array.from(items).filter((x) => x != null && x !== ''); if (items.length) out.push('<ul>', ...items.map(li), '</ul>'); };   // data.js 배열의 빈 칸(「,,」)은 건너뜀

  out.push(`<p class="nojs-note">이 페이지는 자바스크립트로 화면을 그립니다. 아래는 같은 내용을 글로 옮긴 요약입니다(연락처 제외 · 기준 ${plain((R.config || {}).asOf)}).</p>`);
  out.push(`<h2>${plain(P.name)} — ${plain(P.role)}</h2>`);
  if (P.thesis) out.push(`<p>${clean(P.thesis)}</p>`);
  if (P.lede) out.push(`<p>${clean(P.lede)}</p>`);
  list(arr(P.highlights).map((h) => `<b>${plain(h[0])}</b> ${clean(h[1])}`));
  list(arr(P.now).map((h) => `<b>${plain(h[0])}</b> ${clean(h[1])}`));

  out.push('<h3>핵심 성과</h3>');
  list(arr(R.kpis).map((k) => `${plain(k.k)} <b>${plain(k.v)}${plain(k.u)}</b> — ${join([clean(k.d), plain(k.s)], ' · ')}`));

  const RS = R.results;
  if (RS) {
    out.push(`<h3>${plain(RS.title)}${paren(plain(RS.tag))}</h3>`);
    if (RS.lede) out.push(`<p>${clean(RS.lede)}</p>`);
    const L = RS.lead;
    if (L) {
      out.push(`<p>${plain(L.label)} · ${plain(L.period)}: ${arr(L.pair).map((x) => `${plain(x.k)} <b>${plain(x.v)}${plain(x.u)}</b>`).join(' · ')}</p>`);
      list(arr(L.read).map(clean));
    }
    list(arr(RS.cards).map((c) => {
      const val = before(c) + `<b>${plain(c.v)}${plain(c.u)}</b>`;
      return `${plain(c.k)}: ${val}${paren(join([plain(c.d), plain(c.s)]))}`;
    }));
    if (L && L.note) out.push(`<p>${clean(L.note)}</p>`);
    if (arr(RS.prev).length) {
      out.push('<p>이전 직장</p>');
      list(arr(RS.prev).map((p) => `<b>${plain(p.co)}</b> (${plain(p.when)}) ${clean(p.t)}`));
    }
  }

  out.push('<h3>주요 업무</h3>');
  list(arr(R.projects).map((p) => {
    const meta = join([...arr(p.meta).map(plain), p.pill && p.pill.t ? plain(p.pill.t) : '']);
    /* (2026-12-23) 개선 전 값 · 개선 폭도 찍는다(「개선 폭을 늘 함께」) · 어떻게 했는지(how)는 안쪽 목록으로 */
    const facts = arr(p.facts).map((f) => `${plain(f.k)} ${before(f)}${plain(f.v)}${plain(f.u)}${paren(join([plain(f.d), plain(f.s)]))}`);
    const how = arr(p.how).map(clean).filter(Boolean);
    return `<b>${plain(p.title)}</b>${paren(meta)} — ${clean(p.hook)}${facts.length ? ` 숫자: ${facts.join(' · ')}` : ''}${how.length ? `\n<ul>\n${how.map((h) => `  <li>${h}</li>`).join('\n')}\n</ul>` : ''}`;
  }));

  const MD = R.moreDash;
  if (MD && arr(MD.items).length) {
    out.push(`<h3>${plain(MD.title)}</h3>`);
    list(arr(MD.items).map((d) => `<b>${plain(d.name)}</b>${paren(plain(d.kind))} — ${clean(d.hook)}${d.demo ? ` <a href="${String(d.demo).replace(/[&"<>]/g, (c) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c])}">데모</a>` : ''}`));
  }

  out.push('<h3>경력</h3>');
  for (const j of arr(R.jobs)) {
    out.push(`<h4>${plain(j.co)}${j.sub ? ` · ${plain(j.sub)}` : ''} (${plain(j.from)} – ${j.to ? plain(j.to) : '재직 중'})</h4>`);
    out.push(`<p>${join([plain(j.role), clean(j.scope)], ' — ')}</p>`);
    for (const g of arr(j.groups)) { if (g.h) out.push(`<p><b>${plain(g.h)}</b></p>`); list(arr(g.items).map(clean)); }
  }
  list(arr(R.experience).map((e) => `${plain(e.co)} (${plain(e.from)} – ${plain(e.to)}) ${plain(e.role)}`));
  if (R.careerNote) out.push(`<p><b>${plain(R.careerNote.q)}</b> ${clean(R.careerNote.a)} ${clean(R.careerNote.p)}</p>`);

  out.push('<h3>역량 · 도구</h3>');
  list(arr(R.tools).map((t) => `<b>${plain(t[0])}</b> ${t[1].map((x) => clean(String(x).replace(/^\*/, ''))).join(', ')}`));
  if (arr(R.beliefs).length) out.push('<h3>일하는 방식</h3>');
  list(arr(R.beliefs).map((b) => `<b>${plain(b.h)}</b> ${clean(b.p)}${b.ev ? ` (${plain(b.ev)})` : ''}`));

  const F = R.facts || {};
  const facts = [].concat(arr(F.seeking), arr(F.certs), arr(F.edu), arr(F.etc));
  if (facts.length) { out.push('<h3>인적 사항</h3>'); list(facts.map((f) => `${plain(f[0])} — ${plain(f[1])}`)); }

  out.push('<p>더 보기: <a href="resume-pdf.html">이력서 PDF</a> · <a href="en.html">English one-page summary</a> · <a href="files/sjpark_portfolio.pdf">포트폴리오 PDF(가로)</a></p>');

  const html = out.join('\n');
  /* 공유판과 같은 기준 — 메일 · 전화는 싣지 않는다 */
  const digits = html.replace(/\D/g, ''), phoneD = String(P.phone || '').replace(/\D/g, '');
  const bad = [P.email, P.phone].filter(Boolean).filter((v) => html.includes(v))
    .concat(html.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || [], html.match(/\b0\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4}\b/g) || [])
    .concat(phoneD.length >= 9 && digits.includes(phoneD) ? [phoneD] : []);   // 하이픈 · 띄어쓰기를 뺀 번호까지
  if (bad.length) throw new Error('찍은 글에 메일 · 전화 꼴이 있음 — 멈춤');
  return html;
}

function block(R, eol) {
  return [START,
    '<!-- (2026-12-13) JS 없이 읽는 도구용 요약 — tools/static-summary.js 가 data.js 에서 찍는다. 손으로 고치지 않는다(CLAUDE.md 1절) -->',
    '<div id="nojs" class="nojs-sum" lang="ko">', build(R), '</div>', END].join('\n').replace(/\n/g, eol);
}

/* index.html 글 → { html, changed } */
function apply(html, R) {
  const eol = html.includes('\r\n') ? '\r\n' : '\n';
  const a = html.indexOf(START), b = html.indexOf(END);
  if (a < 0 || b < a || html.indexOf(START, a + 1) >= 0) throw new Error('index.html 에 nojs:start · nojs:end 표시가 하나씩 있어야 함');
  const next = html.slice(0, a) + block(R, eol) + html.slice(b + END.length);
  return { html: next, changed: next !== html };
}

function run(root, { check = false } = {}) {
  const file = path.join(root, 'index.html');
  const src = fs.readFileSync(file, 'utf8');
  const { html, changed } = apply(src, loadData(root));
  if (changed && !check) fs.writeFileSync(file, html);
  return changed;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  try {
    if (args.includes('--print')) { console.log(build(loadData(ROOT))); process.exit(0); }
    const check = args.includes('--check');
    const changed = run(ROOT, { check });
    if (!changed) console.log('✓ index.html: JS 없이 읽는 요약이 data.js 와 같음');
    else if (check) { console.error('✗ index.html: JS 없이 읽는 요약이 data.js 와 다름 — node tools/static-summary.js 로 다시 찍는다'); process.exit(1); }
    else console.log('✓ index.html: JS 없이 읽는 요약을 다시 찍음');
  } catch (e) { console.error('✗ static-summary: ' + e.message); process.exit(2); }
} else module.exports = { build, apply, run, loadData, START, END };
