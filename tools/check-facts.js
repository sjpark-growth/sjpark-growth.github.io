#!/usr/bin/env node
/* 숫자 일치 점검 — 읽기만 한다(아무 파일도 고치지 않음). 외부 패키지 없음. (2026-12-23)
 *
 *   node tools/check-facts.js          ✗ 가 있으면 종료 코드 1, △ 는 알림만
 *
 * 보는 것(기준은 화면에 적힌 반올림 값 — CLAUDE.md 3절)
 *   1) 「A% → B% (+C%p)」 · 숫자 칸 { from, v, d } · boardMulti 의 개선 폭 = B − A
 *   2) results.saveDefs 의 「동일 매출 대비 지출 절감」 셈
 *   3) data.js 의 대표 숫자 = series.js 의 기간 값(통합 · 쿠팡 1P · 브랜드 의존도 · 네이버)
 *   4) en.html 의 「A% → B%」 짝이 data.js 에도 있는지, ₩ 매출 = 억 원 값
 *   5) 경력 햇수 기본값(index.html · en.html · 공유 카드 대체 글) = 오늘 기준 계산 (△ — 햇수가 바뀌면 고칠 때가 된 것)
 *   6) 사이트 페이지마다 noindex · 이력서 PDF 문서 제목
 * 원천(세일즈 시트 · 대시보드)과의 대조는 하지 않는다 — 그건 PC 작업 폴더 도구가 한다.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const box = { window: {} };
for (const f of ['assets/data.js', 'assets/series.js']) vm.runInNewContext(read(f), box, { filename: f, timeout: 2000 });
const D = box.window.RESUME, S = box.window.SERIES;

let bad = 0, warn = 0, seen = 0;
const err = (m) => { bad++; console.log('✗ ' + m); };
const tip = (m) => { warn++; console.log('△ ' + m); };
const num = (s) => parseFloat(String(s).replace(/,/g, '').replace(/[−–]/g, '-'));
const near = (a, b, t) => Math.abs(a - b) <= t + 1e-9;
const plain = (s) => String(s).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\u00a0/g, ' ');

// data.js 의 모든 글(어디 있는 글인지와 함께)
const texts = [];
(function walk(o, at) {
  if (typeof o === 'string') texts.push([at, plain(o)]);
  else if (o && typeof o === 'object') for (const k of Object.keys(o)) walk(o[k], at ? at + '.' + k : k);
})(D, '');
const body = (f) => plain(read(f).replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<\/(li|p|span|h\d)>/g, '\n'));
const pages = ['en.html', 'index.html', 'resume-pdf.html'].map((f) => [f, body(f)]);

// 1) 개선 폭 = 화면 두 값의 차
const PAIR = /([\d,.]+)\s*%\s*→\s*([\d,.]+)\s*%\s*(?:\(|\s)\s*([+−-][\d,.]+)\s*%p/g;
for (const [at, t] of [...texts.map(([a, t]) => ['data.js ' + a, t]), ...pages])
  for (const m of t.matchAll(PAIR)) { seen++; if (!near(num(m[2]) - num(m[1]), num(m[3]), 0.05)) err(`${at}: 「${m[0]}」 — 두 값의 차는 ${(num(m[2]) - num(m[1])).toFixed(1)}%p`); }
(function facts(o, at) {
  if (!o || typeof o !== 'object') return;
  if (o.from && o.v && /%p/.test(o.d || '')) { seen++; if (!near(num(o.v) - num(o.from), num(o.d), 0.05)) err(`data.js ${at}: ${o.from} → ${o.v} 인데 ${o.d}`); }
  for (const k of Object.keys(o)) facts(o[k], at ? at + '.' + k : k);
})(D, '');
for (const r of D.boardMulti || []) if (Array.isArray(r) && /%p/.test(r[3] || '')) { seen++; if (!near(r[2] - r[1], num(r[3]), 0.05)) err(`data.js boardMulti ${r[0]}: ${r[1]} → ${r[2]} 인데 ${r[3]}`); }

// 2) 절감 셈
for (const [k, d] of Object.entries((D.results && D.results.saveDefs) || {})) {
  const v = d.roas ? 1 - d.roas[0] / d.roas[1] : d.spend != null && d.rev != null ? 1 - (1 + d.spend / 100) / (1 + d.rev / 100) : null;
  if (v == null) continue;
  seen++; if (!near(v * 100, d.save, 0.05)) err(`data.js results.saveDefs.${k}: 셈 ${(v * 100).toFixed(2)}% 인데 ${d.save}%`);
}

// 3) series.js 기간 값과 대표 숫자
const all = texts.map((x) => x[1]).join('\n'), P = S.periods, f0 = (n) => Math.round(n).toLocaleString('en-US');
const must = (name, a, b, f) => { seen++; if (!all.includes(`${f(a)}% → ${f(b)}%`)) err(`series.js 의 ${name} ${f(a)}% → ${f(b)}% 가 data.js 에 없음(한쪽만 갱신됐을 수 있음)`); };
must('통합 ROAS', P.B.roas.total, P.H1.roas.total, f0);
must('쿠팡 1P ROAS', P.B.roas.cp1, P.H1.roas.cp1, f0);
must('브랜드 의존도', P.B.brand.total, P.MTD.brand.total, (n) => n.toFixed(1));
must('네이버 ROAS', P.B.roas.naver, P.MTD.roas.naver, f0);

// 4) 영문판
const en = pages[0][1], flat = (all + '\n' + JSON.stringify(D).replace(/<[^>]*>/g, '')).replace(/,/g, '');
for (const m of en.matchAll(/([\d,.]+)%\s*→\s*([\d,.]+)%/g)) {
  const a = m[1].replace(/,/g, ''), b = m[2].replace(/,/g, ''); seen++;
  const facts = new RegExp(`"from":"${a.replace('.', '\\.')}","v":"${b.replace('.', '\\.')}"`);
  if (!flat.includes(`${a}% → ${b}%`) && !facts.test(flat)) err(`en.html: 「${m[0]}」 짝이 data.js 에 없음`);
}
for (const m of en.matchAll(/₩([\d.]+)B → ₩([\d.]+)B/g)) { seen++; const a = String(+(m[1] * 10).toFixed(1)), b = String(+(m[2] * 10).toFixed(1)); if (!all.includes(`${a}억 → ${b}억`)) err(`en.html: 「${m[0]}」 = ${a}억 → ${b}억 이 data.js 에 없음`); }

// 5) 경력 개월(en.html 의 구간 목록으로 계산) — 달이 바뀌면 기본값 · 공유 카드를 고칠 때
const seg = read('en.html').match(/\[\[2017[\s\S]*?\]\]/);
if (seg) {
  const now = new Date(Date.now() + 9 * 3600e3), M = now.getUTCFullYear() * 12 + now.getUTCMonth() + 1;
  const n = JSON.parse(seg[0]).reduce((s, j) => s + (j[2] ? j[2] * 12 + j[3] : M) - (j[0] * 12 + j[1]) + 1, 0);
  const y = Math.floor(n / 12), m = n % 12, yr = `${y}년`, ko = yr + (m ? ` ${m}개월` : ''), e = `${y} yrs`;
  const idx = read('index.html');
  // (2026-12-24) 기본값 · 공유 카드는 햇수만(「경력 9년」) — 달마다 다시 찍지 않게. 화면 글자는 스크립트가 개월까지 계산한다
  const old = [...idx.matchAll(/data-auto="career"[^>]*>([^<]+)</g)].map((x) => x[1]).filter((t) => !t.includes(yr));
  if (old.length) tip(`index.html 경력 기본값 「${old[0]}」 ${old.length}곳 — 오늘은 ${ko}`);
  const alt = idx.match(/og:image:alt" content="([^"]*)"/); if (alt && !alt[1].includes('경력 ' + yr)) tip(`공유 카드 대체 글에 「경력 ${yr}」 없음 — assets/og-card.png 그림도 다시 찍을 때(CLAUDE.md 5-1)`);
  if (!read('en.html').includes(e)) tip(`en.html 경력 기본값이 「${e}」 가 아님`);
}

// 6) noindex · PDF 제목
for (const f of fs.readdirSync(ROOT).filter((x) => x.endsWith('.html'))) { seen++; if (!/<meta name="robots" content="noindex, nofollow">/.test(read(f))) err(`${f}: noindex 가 없음(CLAUDE.md 7절)`); }
if (/masked/.test(fs.readFileSync(path.join(ROOT, 'files/sjpark_resume.pdf')).toString('latin1'))) err('files/sjpark_resume.pdf 문서 제목이 「masked」');

console.log(bad ? `\n✗ ${bad}개 · △ ${warn}개 (${seen}곳 확인)` : `✓ 숫자 ${seen}곳 맞음${warn ? ` · △ ${warn}개` : ''}`);
process.exit(bad ? 1 : 0);
