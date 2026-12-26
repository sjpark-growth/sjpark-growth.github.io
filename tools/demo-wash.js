#!/usr/bin/env node
/* 데모 가림 도구 — 공개 데모 3종(대시보드 · 브리핑룸 · 재고 신호판)에서 품목 · 상품 실명을 가린다.
 *
 *   node tools/demo-wash.js            세 데모를 가리고 덮어쓴다(바뀐 것이 없으면 그대로)
 *   node tools/demo-wash.js --check    덮어쓰지 않고 검사만 — 가릴 것이 남았으면 종료 코드 1
 *   node tools/demo-wash.js a.html …   파일을 골라서
 *   node tools/demo-wash.js --staged   pre-commit 훅용 — 커밋에 들어가는 데모 · 본문 파일만 가리고 다시 스테이징
 *   (2026-12-13) data.js · index.html 을 다룰 때는 가리기 전에 index.html 의 「JS 없이 읽는 요약」(#nojs)을 data.js 에서 다시 찍는다
 *   (tools/static-summary.js — --check 는 다르면 실패).
 *
 * 규칙(자세한 것은 CLAUDE.md 「5-3. 데모 가림」)
 *  1. 범주 값(SKU · PRODUCT · PMC · STOCK …의 품목 칸)은 대응표의 코드로 바꾼다. 처음 보는 범주는 새 코드를 붙여 대응표에 더한다.
 *  2. 상품명 · 규격 · 검색어 칸은 「허용 목록」 방식이다. 일반어(냉동 · 세트 · 개입 …) · 숫자 · 가린 코드만 남기고,
 *     범주명은 코드로, 「~맛」은 맛 코드로 바꾸고, 나머지 낱말은 지운다 — 새 상품이 생겨도 실명이 남지 않는다.
 *  3. 캠페인 수정 메모는 상품명에서 지운 낱말 · 범주명 · 맛 이름만 골라 「○○」 · 코드로 바꾸고,
 *     사내 운영 흔적(결재자 · 대화 인용 · 사내 게시글 · 시트 이름 — 대응표의 memo 규칙)을 지운다.
 *  4. 대시보드 머리(doctype · 뷰포트 · [hidden] 숨김 규칙 · 마진 가림)가 빠져 있으면 되살린다 — 없으면 빈 ✕ 팝업이 뜬다.
 *  5. 본문 파일(대응표의 site — 모션 영상 · data.js · index · en)도 같은 대응표로 본다. 낱말 하나로 떨어진 품목명은
 *     데모와 같은 코드로 바꾸고, 조사가 붙어 자동으로 못 바꾼 것은 줄 번호를 알려 주며 실패한다.
 *
 *  6. (2026-12-23) 데모 보정 묶음 — doctype · lang, 화면 글 치환(FIX), 보조 글자색, 보정 CSS · 공유판 이어 가기 · 포트폴리오 링크(psj-kit · psj-back).
 *
 * 대응표(tools/demo-wash.json)에는 실명을 적지 않는다. 실명은 해시로만 남고 코드만 평문이다 — 이 저장소는 공개라서.
 * 같은 입력이면 늘 같은 결과(멱등)라서 두 번 돌려도 바뀌지 않는다.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const CONF_PATH = path.join(__dirname, 'demo-wash.json');
const conf = JSON.parse(fs.readFileSync(CONF_PATH, 'utf8'));
const DEFAULT_FILES = Object.keys(conf.files);

const HAN = /[가-힣]/;
const CODE_CAT = /^[A-Z]{1,3}제품$/;
const CODE_WORD = /^([A-Z]{1,3}(제품|맛|브랜드)|타브랜드[A-Z]?)$/;
const UNITS = '개입씩|개입|개씩|입씩|팩세트|봉지|박스|세트|개|종|팩|봉|입|매|인|구|장|포|병|캔|회|일|주|월|원|차|년|위|단계|시간|kg|ml|mL|p|P|g|L';
const QTY = new RegExp('^[0-9][0-9xX]*(' + UNITS + ')?$');
const PART = new RegExp('([A-Z]{1,3}(?:제품|맛|브랜드)|타브랜드[A-Z]?|[0-9][0-9xX]*(?:' + UNITS + ')?|[A-Za-z]+|[가-힣]+)');
const ALLOW = new Set(conf.allow);
const KEEP_CATS = new Set(conf.keepCats);
const KEEP_CAT_RE = /^([A-Z]_)?타브랜드[A-Z]?$/;
const MASK = '○○';
const maxLen = 12;   // 낱말 최대 길이(해시로 찾을 때)

const hash = (w) => crypto.createHash('sha256').update(conf.salt + '\u0000' + w).digest('hex').slice(0, 12);
const deny = new Set(conf.deny);
let confDirty = false;
let PUBLIC_TEXT = '';   // 데이터 밖(화면 문구 · 코드)의 글 — 여기에 쓰이는 일반어는 「지운 낱말」 목록에 넣지 않는다

/* ── 코드 배정 ─────────────────────────────────────────── */
function* letters() { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; for (const a of A) yield a; for (const a of A) for (const b of A) yield a + b; for (const a of A) for (const b of A) for (const c of A) yield a + b + c; }
const usedCat = new Set(), usedFlavor = new Set();   // 세 파일에 이미 있는 코드 — 새 코드가 겹치면 두 품목이 한 줄로 합쳐진다
function noteUsed(text) {
  for (const m of text.matchAll(/([A-Z]{1,3})제품/g)) usedCat.add(m[1] + '제품');
  for (const m of text.matchAll(/([A-Z]{1,3})맛/g)) usedFlavor.add(m[1] + '맛');
}
function nextCode(suffix, used, taken) { for (const l of letters()) { const c = l + suffix; if (!used.has(c) && !taken.has(c)) return c; } throw new Error('코드가 모자람'); }

/* 범주 값 → 코드 (가릴 것이 아니면 그대로) */
function catCode(v, f) {
  if (typeof v !== 'string' || !HAN.test(v)) return v;
  if (f.remap && Object.prototype.hasOwnProperty.call(conf.remap, v)) return conf.remap[v];
  if (CODE_CAT.test(v) || KEEP_CATS.has(v) || KEEP_CAT_RE.test(v)) return v;
  const h = hash(v);
  if (!conf.cats[h]) {
    conf.cats[h] = nextCode('제품', usedCat, new Set(Object.values(conf.cats).concat(Object.values(conf.remap))));
    confDirty = true;
  }
  return conf.cats[h];
}
function flavorCode(w) {
  const h = hash(w);
  if (!conf.flavors[h]) { conf.flavors[h] = nextCode('맛', usedFlavor, new Set(Object.values(conf.flavors))); confDirty = true; }
  return conf.flavors[h];
}
function remember(w) {
  if (w.length < 2 || !/^[가-힣]+$/.test(w) || PUBLIC_TEXT.includes(w) || conf.keepCats.some((c) => c.includes(w))) return;
  const h = hash(w); if (!deny.has(h)) { deny.add(h); confDirty = true; }
}

/* ── 상품명 · 규격 · 검색어: 허용 목록 ────────────────────── */
const ALLOW2 = [...ALLOW].filter((w) => w.length >= 2);
function allowed(w) {                                           // 「실온주력」처럼 허용어끼리 붙은 말
  if (ALLOW.has(w)) return true;
  const ok = [true]; for (let i = 1; i <= w.length; i++) ok[i] = ALLOW2.some((a) => a.length <= i && ok[i - a.length] && w.endsWith(a, i));
  return ok[w.length];
}
function washWord(w, f, st) {
  if (!HAN.test(w)) return w;                                   // 숫자 · 영문
  if (f.remap && conf.remap[w]) return conf.remap[w];
  if (CODE_WORD.test(w)) return w;
  const dbl = w.match(/^([A-Z]{1,3}맛)맛+$/); if (dbl) return dbl[1];   // 동기화가 남긴 「W맛맛」
  if (QTY.test(w) || allowed(w)) return w;
  const h = hash(w);
  if (conf.cats[h]) { st.hit = true; return conf.cats[h]; }
  if (/[A-Za-z0-9]/.test(w)) {                                  // 「AO제품5」 · 「A브랜드+품목명」 · 「낱말+N제품」처럼 코드와 붙은 말
    const parts = w.split(PART).filter(Boolean);
    if (parts.length > 1) {
      const out = parts.map((p) => washWord(p, f, st)).filter(Boolean);
      return out.reduce((s, p) => s + (s && !/^[0-9]/.test(p) && HAN.test(p) ? ' ' : '') + p, '');
    }
  }
  if (w.length >= 3 && w.endsWith('맛')) { st.hit = true; return flavorCode(w); }
  // 붙은 한글 말(「품목명+주력」 · 「수식어+품목명」)은 앞에서부터 허용어 · 범주명을 찾아 살리고 나머지 조각은 지운다
  const keep = []; let junk = '';
  const flush = () => { if (junk) { remember(junk); st.drop = true; junk = ''; } };
  for (let i = 0; i < w.length;) {
    let hit = null;
    for (let L = Math.min(maxLen, w.length - i); L >= 2 && !hit; L--) {
      const x = w.substr(i, L);
      if (ALLOW.has(x)) hit = [L, x]; else if (conf.cats[hash(x)]) { hit = [L, conf.cats[hash(x)]]; st.hit = true; }
    }
    if (hit) { flush(); keep.push(hit[1]); i += hit[0]; } else { junk += w[i]; i++; }
  }
  flush();
  return keep.join(' ');
}
function tidy(s) {
  return s
    .replace(/[ \t]+/g, ' ')
    .replace(/([(\[])\s+/g, '$1').replace(/\s+([)\]])/g, '$1')
    .replace(/([(\[])[\s,·\/_+*&|-]+/g, '$1').replace(/[\s,·\/_+*&|-]+([)\]])/g, '$1')
    .replace(/\(\)|\[\]/g, '')
    .replace(/([,·\/_+*&|.-])(\s*[,·\/_+*&|.-])+/g, (m, a) => (/_/.test(m) ? '_' : a))
    .replace(/\s+,/g, ',')
    .replace(/(^|\s)[\/,·+&](?=\s|$)/g, '$1')
    .replace(/[ \t]+/g, ' ')
    .replace(/^[\s,·\/_+*&|.-]+|[\s,·\/_+*&|.-]+$/g, '');
}
function washName(s, f, cat) {
  if (typeof s !== 'string' || !HAN.test(s)) return s;
  const st = { drop: false, hit: false };
  const pieces = s.split(/([가-힣A-Za-z0-9]+)/);
  for (let i = 1; i < pieces.length; i += 2) pieces[i] = washWord(pieces[i], f, st);
  let out = pieces.join('');
  if (out !== s) out = tidy(out);
  if (cat && CODE_CAT.test(cat) && (st.drop || st.hit) && !/[A-Z]{1,3}제품/.test(out)) {
    const b = out.match(/^(.*?(?:[A-Z]브랜드|타브랜드[A-Z]?)\]?)(.*)$/);   // 상품명에 품목 코드가 하나도 안 남으면 브랜드(대괄호면 닫는 괄호) 뒤에 붙인다
    out = b ? b[1] + ' ' + cat + (b[2] && !/^[\s,_]/.test(b[2]) ? ' ' : '') + b[2]
            : out.replace(/^((?:\[[^\]]*\]\s*)*)/, (m) => m + cat + (out.length > m.length ? ' ' : ''));
  }
  return out || MASK;
}

/* ── 메모: 알려진 낱말만 ───────────────────────────────── */
function scrubNote(s, f) {
  if (typeof s !== 'string' || !HAN.test(s)) return s;
  return s.replace(/[가-힣]+/g, (run) => {
    let out = '', i = 0;
    while (i < run.length) {
      let hit = null;
      for (let L = Math.min(maxLen, run.length - i); L >= 2 && !hit; L--) {
        if (L === 2 && i > 0) break;                              // 두 글자는 낱말 머리에서만(「볼 수」 같은 오탐을 줄인다)
        const w = run.substr(i, L);
        if (allowed(w)) continue;
        if (f.remap && conf.remap[w]) { hit = [L, conf.remap[w]]; break; }
        const h = hash(w);
        if (conf.cats[h]) hit = [L, conf.cats[h]];
        else if (conf.flavors[h]) hit = [L, conf.flavors[h]];
        else if (deny.has(h)) hit = [L, MASK];
      }
      if (hit) { out += hit[1]; i += hit[0]; } else { out += run[i]; i++; }
    }
    return out;
  });
}

const MEMO = (conf.memo || []).map(([re, to]) => [new RegExp(re, 'g'), to]);
function scrubMemo(s) {                                         // 사내 운영 흔적 — 운영 기록(예산 · 목표 · 초기화 …)은 남긴다
  if (typeof s !== 'string' || !s) return s;
  let out = s;
  for (const [re, to] of MEMO) out = out.replace(re, to);
  if (out === s) return s;
  return out.replace(/\(\s*\)/g, '').replace(/\s*·\s*(·\s*)+/g, ' · ').replace(/^\s*·\s*|\s*·\s*$/g, '').replace(/\s{2,}/g, ' ').trim();
}

/* ── 파일 구조 ─────────────────────────────────────────── */
function blocks(src) {
  const re = /^[ \t]*(?:var|const|let) ([A-Za-z_][A-Za-z0-9_]*) = *(?:\/\*W\*\/)? *([\[{])/gm; const out = []; let m;
  while ((m = re.exec(src))) {
    const s = m.index + m[0].length - 1; let e = src.indexOf('\n', s); if (e < 0) e = src.length;
    let t = src.slice(s, e).replace(/\s+$/, ''); if (t.endsWith(';')) t = t.slice(0, -1).replace(/\s+$/, '');
    try { out.push({ name: m[1], start: s, end: s + t.length, value: JSON.parse(t) }); } catch (x) { /* JSON 이 아닌 줄 */ }
  }
  return out;
}
const mapKeys = (o, fn) => { if (!o || typeof o !== 'object' || Array.isArray(o)) return o; const r = {}; for (const [k, v] of Object.entries(o)) r[fn(k)] = v; return r; };

/* 칸별 처리 — 동기화가 구조를 바꾸면 여기에 칸을 더한다(검사 모드가 남은 실명을 알려 준다) */
function washBlocks(B, f) {
  const C = (v) => catCode(v, f), N = (s, c) => washName(s, f, c), M = (s) => scrubMemo(scrubNote(s, f));
  const sku = (rows) => (rows || []).forEach((r) => { r[2] = C(r[2]); r[4] = N(r[4], r[2]); r[5] = N(r[5]); });
  if (B.SKU && B.SKU.rows) sku(B.SKU.rows);
  if (B.BR && B.BR.sku) sku(B.BR.sku.rows);
  if (B.PRODUCT && B.PRODUCT.rows) B.PRODUCT.rows.forEach((r) => { r[2] = C(r[2]); });
  if (B.PMC) {
    if (B.PMC.cats) B.PMC.cats = B.PMC.cats.map(C);
    if (B.PMC.items) B.PMC.items.forEach((r) => { r[1] = N(r[1], B.PMC.cats && B.PMC.cats[r[3]]); });
  }
  if (B.STOCK && B.STOCK.cats) {
    B.STOCK.cats = mapKeys(B.STOCK.cats, C);
    for (const [k, c] of Object.entries(B.STOCK.cats)) {
      if (c.groups) c.groups = c.groups.map(C);
      if (c.bott) { c.bott.nm = N(c.bott.nm, k); c.bott.fl = N(c.bott.fl); }
    }
  }
  if (B.CAMPCHG && B.CAMPCHG.rows) B.CAMPCHG.rows.forEach((r) => { r[5] = M(r[5]); });
  // 재고 신호판
  if (B.G && Array.isArray(B.G)) B.G.forEach((g) => {
    g.g = C(g.g);
    (g.items || []).forEach((i) => { i.nm = N(i.nm, g.g); i.fl = N(i.fl); });
    if (g.bott) { g.bott.nm = N(g.bott.nm, g.g); g.bott.fl = N(g.bott.fl); }
    g.stf = N(g.stf);
  });
  if (B.MALL && !Array.isArray(B.MALL)) {
    B.MALL = mapKeys(B.MALL, C);
    for (const [k, arr] of Object.entries(B.MALL)) (arr || []).forEach((x) => { x.n = N(x.n, k); x.o = N(x.o); });
  }
  if (B.ADS && B.ADS.groups) {
    B.ADS.groups = mapKeys(B.ADS.groups, C);
    for (const g of Object.values(B.ADS.groups)) (g.kw || []).forEach((kw) => { if (Array.isArray(kw)) kw[0] = N(kw[0]); });
  }
  if (B.WEEK) for (const k of ['v', 'cv', 'md']) if (B.WEEK[k]) B.WEEK[k] = mapKeys(B.WEEK[k], C);
}

/* 대시보드 머리 — 직전 게시본과 같은 꼴 */
const HEAD_EXTRA = '<meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">'
  + '<style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
  + 'html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#faf9f5;color:#141413}'
  + 'img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style>'
  + '<style> #mgLock, #mgBody, [data-erpv="margin"], #go-margin { display: none !important; }</style>';
function fixHead(src) {
  const top = src.slice(0, 4096);
  const dt = top.search(/<!doctype html>/i);
  if (dt > 0) src = src.slice(dt);                               // doctype 앞의 글자(예: <meta charset>)는 쿼크 모드를 부른다
  else if (dt < 0) src = '<!doctype html>' + src;
  if (!/\[hidden\]:not\(\[hidden=until-found i\]\)\{display:none!important\}/.test(src.slice(0, 4096))) {
    const at = src.slice(0, 4096).search(/<meta name="robots"[^>]*>/);
    const cut = at >= 0 ? at + src.slice(at).indexOf('>') + 1 : src.indexOf('>', src.search(/<head>/i)) + 1;
    src = src.slice(0, cut) + HEAD_EXTRA + src.slice(cut);
  }
  return src;
}

/* 방문 분석(2026-11-30 본인 「하위 라이브 대시보드들도 GTM · GA4 · 클래리티」) — 데모마다 본판과 같은 assets/track.js 를 맨 끝에 붙인다.
   주간 동기화 · 생성 도구가 데모를 새로 만들어도 이 도구(커밋 훅 · Actions)를 거치므로 빠지지 않는다. 받는 조건 · iframe 처리는 track.js 머리 · CLAUDE.md 5-7 */
const TRACK_TAG = '<script src="assets/track.js"></script>';
function addTrack(src) {
  if (src.includes(TRACK_TAG)) return src;
  const at = src.search(/<\/body>\s*(<\/html>\s*)?$/i);
  return at >= 0 ? src.slice(0, at) + TRACK_TAG + src.slice(at) : src.replace(/\s*$/, '') + TRACK_TAG + '\n';
}

/* 출처 · 저작권 표시(2026-12-14 본인 「라이브데모를 AI 로 베껴 갈 수 있다」 → 출처 표시안) — 막지는 못해도 베낀 것이 드러나게.
   ① 문서 맨 앞(doctype 바로 뒤) 주석 — 소스 보기 · 「다른 이름으로 저장」한 파일 · AI 에 통째로 넣은 파일에 남는다(fixHead 가 doctype 앞 글자를 지우므로 뒤에)
   ② 화면 오른쪽 아래 작은 표시 — fixed · 누르기 통과(pointer-events: none)라 배치 · 클릭 · 스크롤 깊이(track.js)가 그대로. 사용자 정의 태그라 데모의 div · p 규칙에 안 걸린다.
   글자는 짧게(폭 약 130px) — 고정 표시라 지나가는 글자와 겹칠 수 있다. 왼쪽 아래는 대시보드 왼쪽 메뉴 끝 링크를 늘 덮어(PC 8개 중 6개 겹침) 오른쪽으로(2개 · 둘 다 스크롤되는 글).
   글자에 주소(http) · 메일을 넣지 않는다 — 주간 동기화 전수 검사(copy-scan C 주소)가 막는다.
   모양을 바꾸면 옛 주석 · 표시를 지우고 새 것으로 바꿔 넣는다(같으면 그대로 — 두 번 돌려도 같음). CLAUDE.md 5-3 8 */
const NOTICE_HEAD = '<!-- psj-notice: © 2026 박성준 (Seongjoon Park). All rights reserved. 박성준 포트폴리오의 데모입니다 — 화면 · 코드 · 구성을 허락 없이 복제 · 재사용 · 재배포할 수 없습니다. '
  + 'Portfolio demo by Seongjoon Park: copying, reusing or redistributing its design or code without permission is not allowed. -->';
const NOTICE_TAG = '<psj-notice role="note" style="all:initial;position:fixed;z-index:2147483000;right:max(8px,env(safe-area-inset-right,0px));bottom:max(6px,env(safe-area-inset-bottom,0px));'
  + 'display:block;pointer-events:none;user-select:none;-webkit-user-select:none;padding:1px 6px;border-radius:4px;background:rgba(20,20,19,.58);color:rgba(255,255,255,.94);'
  + 'font:500 10px/1.5 -apple-system,BlinkMacSystemFont,&quot;Segoe UI&quot;,&quot;Malgun Gothic&quot;,sans-serif;white-space:nowrap;-webkit-print-color-adjust:exact;print-color-adjust:exact">'
  + '© 박성준 · 무단 복제 금지</psj-notice>';
function addNotice(src) {
  src = src.replace(/<!-- psj-notice:[\s\S]*?-->/g, (m) => (m === NOTICE_HEAD ? m : ''));
  if (!src.includes(NOTICE_HEAD)) {
    const m = /^\s*<!doctype html>/i.exec(src);
    src = m ? src.slice(0, m[0].length) + NOTICE_HEAD + src.slice(m[0].length) : NOTICE_HEAD + src;
  }
  src = src.replace(/<psj-notice [^>]*>[\s\S]*?<\/psj-notice>/g, (m) => (m === NOTICE_TAG ? m : ''));
  if (!src.includes(NOTICE_TAG)) {
    const at = src.search(/<\/body>\s*(<\/html>\s*)?$/i);
    src = at >= 0 ? src.slice(0, at) + NOTICE_TAG + src.slice(at) : src.replace(/\s*$/, '') + NOTICE_TAG + '\n';
  }
  return src;
}

/* 문서 머리(2026-12-23) — doctype 이 없으면 쿼크 모드, lang 이 없으면 화면 읽기가 한국어를 다른 언어로 읽는다. 있으면 그대로 */
const DOCTYPE = '<!doctype html>';
const hasDoctype = (src) => /^\s*(<!--[\s\S]*?-->\s*)*<!doctype html>/i.test(src.slice(0, 4096));
function fixLang(src) {                                         // addNotice 뒤에 — <html> 이 없으면 출처 주석 바로 뒤에 넣는다
  const m = /<html\b[^>]*>/i.exec(src.slice(0, 4096));
  if (!m) { const at = src.indexOf(NOTICE_HEAD) + NOTICE_HEAD.length; return src.slice(0, at) + '<html lang="ko">' + src.slice(at); }
  return /\slang\s*=/i.test(m[0]) ? src : src.slice(0, m.index) + '<html lang="ko"' + m[0].slice(5) + src.slice(m.index + m[0].length);
}

/* 화면 글 · 코드 치환(2026-12-23) — [이름, 바꿀 꼴(글자 · 정규식), 새 꼴]. 모두 한 줄(Windows 체크아웃의 CRLF 와 상관없게).
   새 꼴이 이미 있으면 그대로. 둘 다 없으면 원본 코드가 바뀐 것이라 --check 가 실패하고, 덮어쓰기 · 훅은 알리기만 한다(주간 동기화의 커밋을 막지 않게).
   넷째 칸이 있으면 「없어야 하는 꼴」 — 남으면 어디서나 실패, 바꿀 꼴이 없는 것은 괜찮다.
   새 꼴이 함수면 그 데모의 자료로 만든 글이다(못 만들면 null — 그대로 두고 「못 찾음」으로 알린다) */
/* 머리 글의 채널 수(2026-12-26 본인 「채널 수 맞춰줘」) — 본문의 「외부몰 16」 과 데모의 「13」 은 세는 범위가 다르다(전체 / 마지막 달 합계에 든 채널).
   숫자를 임의 값으로 바꾸는 코드가 단위 없는 숫자를 바꿔 「목표 범위 29 + 카카오 4」 로 보였다 → 숫자마다 「채널」 을 붙인다.
   세는 법은 화면 표의 「목표 범위 N채널」(chanCountAt)과 같다: 그 달 광고비 > 0, 브랜드검색은 기본 제외. 달이 바뀌면 저절로 다시 센다 */
function chanHead(src) {
  const val = (n) => { const m = new RegExp('\\bvar ' + n + '\\s*=\\s*([\\[{].*?[\\]}])\\s*;\\s*$', 'm').exec(src); try { return m && JSON.parse(m[1]); } catch (e) { return null; } };
  const nets = val('NETWORKS'), mon = val('MONTHLY'), months = val('MONTHS');
  if (!Array.isArray(nets) || !mon || !Array.isArray(months)) return null;
  const ext = nets.filter((n) => !/^자사몰/.test(n.name)), all = ext.flatMap((n) => n.keys), base = ext.filter((n) => n.name !== '브랜드검색').flatMap((n) => n.keys);
  const at = (i) => base.filter((k) => mon[k] && mon[k].cost && mon[k].cost[i] > 0);
  let i = months.length - 1; while (i >= 0 && !at(i).length) i--;
  if (i < 0) return null;
  const on = at(i), kakao = on.filter((k) => k === 'kko' || k === 'kts').length;
  return `외부몰 ${all.length}채널 중 ${+months[i].slice(5)}월 집계 ${on.length}채널(목표 범위 ${on.length - kakao}채널${kakao ? ` + 카카오 ${kakao}채널` : ''}) · 내부 기준 성과`;
}
const FIX = {
  'dashboard-demo.html': [
    ['쇼핑 인사이트 단추 배지', '<span class="brl">쇼핑 인사이트</span><span class="inbadge">사내</span>', '<span class="brl">쇼핑 인사이트</span>', /<span class="inbadge">사내<\/span>/],
    // 데모 자료는 고정 사본이라 「N일 전 자료」가 날마다 늘어난다 → 고정 자료라고 적는다(재고 신호판도 같게)
    ['자료 경과일 판정', 'var stale = lag >= 2;', 'var stale = false;'],
    ['자료 경과일 풍선', ': m[0] + " 실적까지 반영";', ': "데모는 " + m[0] + " 자료의 사본으로 고정되어 있습니다. 실제 화면은 경과일을 세어 늦으면 색으로 알립니다.";'],
    ['자료 경과일 글자', 'if (stale) { f = document.createElement("span"); f.className = "fresh"; f.textContent = lag + "일 전 자료"; a.appendChild(f); }',
      'f = document.createElement("span"); f.className = "fresh"; f.textContent = "데모 고정 자료"; a.appendChild(f);'],
    ['머리 글 채널 수', /외부몰 (?:\d+채널 중 \d+월 집계 )?\d+채널\(목표 범위 \d+(?:채널)?(?: \+ 카카오 \d+(?:채널)?)?\) (?:· )?내부 기준 성과/g, chanHead],
  ],
  'stock-demo.html': [
    ['자료 경과일 판정', 'const stale=lag>=8;', 'const stale=false;'],
    ['자료 경과일 글자', 'el.textContent=lag<=0?"오늘 자료":lag+"일 전";', 'el.textContent="데모 고정 자료";'],
    ['자료 경과일 풍선', ':"이 화면의 모든 수치는 "+WEEK.asof+" 마감재고 기준입니다(원본은 주 1회 화요일 갱신).";',
      ':"데모는 "+WEEK.asof+" 마감재고의 사본으로 고정되어 있습니다. 실제 화면은 경과일을 세어 오래되면 색으로 알립니다.";'],
  ],
  'guide-demo.html': [
    ['쇼핑 인사이트 배지', '쇼핑 인사이트 <span class="alias">사내</span></h3>', '쇼핑 인사이트</h3>', /<span class="alias">사내<\/span>/],
    ['몰 자료 안내', /<p><b>몰에서 받은 자료<\/b> — [^<]*<\/p>/g, '<p><b>몰에서 받은 자료</b> — 실제 화면은 사내 전용이고, 이 데모는 우리 숫자와 이름을 바꾼 사본입니다.</p>'],
  ],
  'insight-demo.html': [
    ['CPC 구간 설명', /낮은 상한 입찰이 맞는 방향(\([^"]*\))?\.";/g, '낮은 상한 입찰이 맞는 방향.";'],
    ['요청 상자', 'if (document.getElementById("insReq")) return;', 'return;   /* 데모에는 요청 상자를 두지 않는다 */'],
  ],
};
function fixText(name, src) {
  for (const [, from, to] of FIX[name] || []) {
    const t = typeof to === 'function' ? to(src) : to;
    if (t != null) src = from instanceof RegExp ? src.replace(from, () => t) : src.split(from).join(t);
  }
  return src.replace(/(--ink-3:\s*)#7b8798\b/g, '$1#5f6b7c');    // 보조 글자색 — 흰 바탕 3.65 → 5.41:1. 선언만(그래프 선 · 기본값의 같은 색은 그대로)
}
function fixReport(name, out) {                                 // { left: 남으면 안 되는 꼴, miss: 원본이 바뀌어 못 찾은 것 }
  const left = [], miss = [];
  for (const [id, from, to, never] of FIX[name] || []) {
    const t = typeof to === 'function' ? to(out) : to;
    if (never) { if (never.test(out)) left.push(id); } else if (t == null || !out.includes(t)) miss.push(id);
  }
  if (!out.includes(KIT_OPEN)) miss.push('보정 묶음 자리');
  if (BACK[name] && !out.includes('<psj-back')) miss.push('안내 띠(.demo-strip)');
  return { left, miss };
}

/* 데모 보정 묶음 psj-kit(2026-12-23) — 안내 띠(.demo-strip) 바로 뒤에 CSS + 스크립트 한 줄. 모양을 바꾸면 옛 묶음을 지우고 새로 넣는다(두 번 돌려도 같음).
   ① 공유판 이어 가기: 연락처 없는 판(?share)에서 연 데모는 다른 데모 · 포트폴리오로 갈 때도 ?share 를 붙인다. 판정 = 자기 주소 → 이 탭 sessionStorage → 넘어온 주소(referrer),
      iframe(크게 보기) 안이면 부모 화면의 지금 상태. 링크 글자(HTML)는 그대로 두고 누르는 순간 붙인다 — 나중에 그려지는 링크도 잡힌다. ?share=0 이면 끈다
   ② 포트폴리오 링크 <psj-back>: 따로 열었을 때만 보인다(iframe · 인쇄에서는 숨김). .demo-banner 안에 넣지 않는다 — 대시보드 영상판이 그 안의 마지막 글자를 바꾼다. 설명서에는 이미 링크가 있다
   ③ 데모별 보정 CSS
   글자에 주소(http) · 메일을 넣지 않는다(출처 표시와 같은 이유) */
const KIT_OPEN = '<!-- psj-kit v1 -->', KIT_CLOSE = '<!-- /psj-kit -->';
const BACK = {                                                  // [돌아갈 자리, 글자색] — 자리 = 본판 기타 대시보드 카드 · 대시보드 절
  'dashboard-demo.html': ['dash', 'var(--ink-2,#3e4f63)'], 'briefing-demo.html': ['xd-briefing', 'var(--ink-2,#3e4f63)'],
  'stock-demo.html': ['xd-stock', '#dbe2ea'], 'insight-demo.html': ['xd-insight', '#dbe2ea'], 'pmc-demo.html': ['xd-price', '#dbe2ea'],
  'promo-demo.html': ['xd-promo', '#dbe2ea'], 'sa-demo.html': ['xd-sa', '#dbe2ea'],
};
const KIT_CSS = {
  'dashboard-demo.html': '.vwm{bottom:30px!important}'          // 「임의 값」 배지와 저작권 표시가 겹치지 않게
    + '.stamp .asof .fresh{color:var(--ink-2)!important;background:color-mix(in srgb,var(--ink-3) 18%,transparent)!important}',
  'insight-demo.html': '@media (max-width:640px){#pane-cpprem .hgrid.mgrid{grid-template-columns:58px minmax(0,1fr) 52px}#pane-cpprem .mgrid .hrow,#pane-cpprem .mgrid .haxis,#pane-cpprem .mgrid .cols{grid-template-columns:repeat(var(--mn,13),minmax(0,1fr))}#pane-cpprem .mgrid .haxis{font-size:9px;letter-spacing:-.06em}#pane-cpprem .mgrid .haxis>*{white-space:nowrap}}',   // 달 히트맵이 390 폭을 5px 넘던 것
  'sa-demo.html': '@media (max-width:600px){.hrow>.stamp{flex:1 1 100%;min-width:0;align-items:flex-start;text-align:left;border-left:0;padding-left:0}.stamp .asof,.stamp .upd{white-space:normal;flex-wrap:wrap}}',
  'promo-demo.html': '[data-m5="v:pr"]::after,[data-m5="v:mt"]::after,.nav [data-v="pr"]::after,.nav [data-v="mt"]::after{content:"데모 비움";flex:none;margin-left:6px;font-size:11px;font-weight:500;color:#5f6b7c}',
};
const KIT_JS = '(function(){var D=document,W=window,R=/[?&]share(?:=([^&#]*))?(?=&|#|$)/,K="psj-share",top=W.self===W.top,o=R.exec(location.search);'
  + 'function get(){try{return sessionStorage.getItem(K)==="1"}catch(e){return false}}'
  + 'function ref(){try{var u=new URL(D.referrer),m=u.origin===location.origin&&R.exec(u.search);return !!m&&m[1]!=="0"}catch(e){return false}}'
  + 'var on=o?o[1]!=="0":get()||ref();'
  + 'if(top){try{if(on)sessionStorage.setItem(K,"1");else if(o)sessionStorage.removeItem(K)}catch(e){}'
  + 'if(on){D.documentElement.classList.add("share-view");'
  + 'if(!o)try{history.replaceState(history.state,"",location.pathname+(location.search?location.search+"&":"?")+"share"+location.hash)}catch(e){}}}'   // 새로고침 · 주소 복사 · 메뉴로 연 새 탭에서도 이어지게
  + 'function now(){if(top)return on;try{return W.parent.document.documentElement.classList.contains("share-view")||get()}catch(e){return on}}'
  + 'function fix(a){var h=a.getAttribute("href")||"",m=/^((?:\\.\\/)?(?:(?:index|en|resume-pdf|[a-z]+-demo)\\.html)?)(\\?[^#]*)?(#.*)?$/.exec(h);if(!m||!m[1])return;'
  + 'var s=now(),q=m[2]||"";if(s&&!R.test(q)){a.setAttribute("href",m[1]+(q?q+"&share":"?share")+(m[3]||""));a.__psj=1}'
  + 'else if(!s&&a.__psj){a.setAttribute("href",m[1]+q.replace(/[?&]share$/,"")+(m[3]||""));a.__psj=0}}'
  + '["pointerdown","click","auxclick","contextmenu","focusin"].forEach(function(t){D.addEventListener(t,function(e){var a=e.target&&e.target.closest&&e.target.closest("a[href]");if(a)fix(a)},true)});'
  + 'var b=D.querySelector("psj-back");if(b&&top){b.hidden=false;b.parentNode.classList.add("psj-on");fix(b.firstChild)}})();';
function kitFor(name) {
  const back = BACK[name];
  const css = (back ? '.demo-strip.psj-on{display:flex;flex-wrap:wrap;align-items:center;gap:2px 14px}.demo-strip.psj-on>[role=note]{flex:1 1 480px;min-width:0}'
    + 'psj-back[hidden]{display:none}psj-back{display:block;flex:none;margin:-3px 0 -3px auto}'
    + `.demo-strip psj-back>a{display:inline-block;padding:3px 2px;color:${back[1]};font-size:12.5px;font-weight:600;line-height:1.5;white-space:nowrap;text-decoration:none;border:0}`
    + '.demo-strip psj-back>a:hover{text-decoration:underline;text-underline-offset:3px}.demo-strip psj-back>a:focus-visible{outline:2px solid currentColor;outline-offset:2px;border-radius:3px}'
    + '@media print{psj-back{display:none!important}}' : '') + (KIT_CSS[name] || '');
  return KIT_OPEN + (css ? '<style>' + css + '</style>' : '') + '<script>' + KIT_JS + '</script>' + KIT_CLOSE;
}
const STRIP = /<div class="demo-strip"[^>]*><div\b[^>]*>(?:(?!<\/?div\b)[\s\S])*<\/div>/;
function addKit(name, src) {
  const kit = kitFor(name), back = BACK[name] ? `<psj-back hidden><a href="index.html#${BACK[name][0]}">← 박성준 포트폴리오</a></psj-back>` : '';
  src = src.replace(/<!-- psj-kit [^>]*-->[\s\S]*?<!-- \/psj-kit -->/g, '').replace(/<psj-back\b[^>]*>[\s\S]*?<\/psj-back>/g, '');
  const m = STRIP.exec(src);
  if (m) { const at = m.index + m[0].length, end = src.indexOf('</div>', at) + 6; return src.slice(0, at) + back + src.slice(at, end) + kit + src.slice(end); }
  const at = src.search(/<\/body>\s*(<\/html>\s*)?$/i);          // 안내 띠가 없으면 공유판 이어 가기만 맨 끝에
  return at >= 0 ? src.slice(0, at) + kit + src.slice(at) : src.replace(/\s*$/, '') + kit + '\n';
}

function washFile(name, src) {
  const f = conf.files[name] || {};
  if (f.head) src = fixHead(src);
  else if (!hasDoctype(src)) src = DOCTYPE + src;
  let out = addKit(name, fixText(name, fixLang(addTrack(addNotice(src)))));
  const bl = blocks(out).sort((a, b) => b.start - a.start);
  for (const b of bl) {
    const B = { [b.name]: JSON.parse(JSON.stringify(b.value)) };
    washBlocks(B, f);
    const t = JSON.stringify(B[b.name]);
    if (t !== JSON.stringify(b.value)) out = out.slice(0, b.start) + t + out.slice(b.end);
  }
  // 코드 안의 범주 문자열(예: CHICKEN_CATS)도 같은 코드로 — 따옴표 하나가 통째로 범주명일 때만
  out = out.replace(/"([^"\\\n<>]{1,30})"/g, (m, v) => {
    if (!HAN.test(v)) return m;
    if (f.remap && conf.remap[v]) return '"' + conf.remap[v] + '"';
    const c = conf.cats[hash(v)]; return c ? '"' + c + '"' : m;
  });
  if (f.catAlias) out = out.replace(/var CAT_ALIAS = \[[\s\S]*?\]\];[^\r\n]*/, conf.catAlias);   // 줄 끝 \r 은 남긴다(Windows 체크아웃은 CRLF — 먹으면 검사가 「가리지 않은 실명」으로 잘못 실패)
  return out;
}

/* ── 본문 파일(모션 영상 · data.js · index · en) ─────────────── */
// 품목명이 낱말 하나로 떨어져 있으면(「우리 상품 · 그 품목」 · 「B사 그 품목」) 데모와 같은 코드로 바꾼다.
// 한 글자 품목명은 따옴표 · 「· 」 바로 뒤이거나 문자열 끝(「닭가슴살 그것'」)일 때만 — 「볼 수 있다」 같은 말을 건드리지 않게.
function oneChar(all, off, run) {
  const prev = all[off - 1] || '', next = all[off + run.length] || '';
  const head = /['"`]/.test(prev) || all.slice(Math.max(0, off - 2), off) === '· ';
  return (head && (next === '' || /['"`\s]/.test(next))) || (prev === ' ' && /['"`]/.test(next));
}
function washSite(src) {
  return src.replace(/[가-힣]+/g, (run, off, all) => {
    const h = hash(run), code = conf.cats[h] || conf.flavors[h];
    if (!code) return run;
    const prev = all[off - 1] || '', next = all[off + run.length] || '';
    if (/[A-Za-z0-9]/.test(prev) || /[A-Za-z0-9]/.test(next)) return run;
    return run.length >= 2 || oneChar(all, off, run) ? code : run;
  });
}
function siteResidue(text) {                                    // [줄 번호, 낱말] — 조사가 붙은 말처럼 자동으로 못 바꾼 것
  const out = [];
  for (const m of text.matchAll(/[가-힣]+/g)) {
    const run = m[0]; let w = null;
    if (run.length === 1) { if (conf.cats[hash(run)] && oneChar(text, m.index, run)) w = run; }
    else for (let i = 0; i < run.length && !w; i++) for (let L = Math.min(maxLen, run.length - i); L >= 2 && !w; L--) {
      if (L === 2 && (i > 0 || run.length > 2 && !/^[이가은는을를의도만와과로에]/.test(run.slice(2)))) continue;   // 두 글자는 낱말 머리 + 조사일 때만
      const x = run.substr(i, L), h = hash(x); if (conf.cats[h] || conf.flavors[h]) w = x;
    }
    if (w) out.push([text.slice(0, m.index).split('\n').length, w]);
  }
  return out;
}

/* 데이터 밖의 글(화면 문구 · 코드) */
function publicText(src) {
  let out = '', p = 0;
  for (const b of blocks(src).sort((a, c) => a.start - c.start)) { out += src.slice(p, b.start) + '\n'; p = b.end; }
  return (out + src.slice(p)).replace(/data:[a-z\/+-]+;base64,[A-Za-z0-9+\/=]+/g, '').replace(/var CAT_ALIAS = \[[\s\S]*?\]\];/, '');
}

/* 압축 데이터 묶음 — <script type="application/json" data-z="글자 수">base64(raw deflate)</script>(쇼핑 인사이트 데모 · 2026-12-10).
   이 도구는 묶음 안을 고치지 않는다(생성 도구 몫). 검사만 — 풀어 낸 JSON 글자에서 범주 · 맛 실명(해시)을 찾는다. 못 풀면 그것도 실패 */
function zBlocks(src) {
  const out = [];
  for (const m of src.matchAll(/<script\b[^>]*\bdata-z="(\d+)"[^>]*>([^<]*)<\/script>/g)) {
    const id = (m[0].match(/\bid="([^"]+)"/) || [])[1] || '?';
    try { const t = zlib.inflateRawSync(Buffer.from(m[2].trim(), 'base64')).toString('utf8'); JSON.parse(t); out.push({ id, json: t }); } catch (e) { out.push({ id, err: 1 }); }
  }
  return out;
}

/* 검사 — 가린 뒤에도 남은 실명을 찾는다. 범주명 · 맛 이름은 파일 어디서든, 상품명에서 지운 낱말은 데이터 안에서만 본다 */
function residue(text) {
  const hits = new Map();
  const add = (h) => hits.set(h, (hits.get(h) || 0) + 1);
  const scan = (body, withDeny) => {
    for (const m of body.matchAll(/[가-힣]+/g)) {
      const run = m[0];
      for (let i = 0; i < run.length; i++) for (let L = Math.min(maxLen, run.length - i); L >= 3; L--) {
        const w = run.substr(i, L), h = hash(w);
        if ((conf.cats[h] || conf.flavors[h] || (withDeny && deny.has(h))) && !allowed(w)) add(h);
      }
    }
  };
  /* (2026-12-20) 띄어 쓴 꼴 — 「○○ ○○」처럼 빈칸 1~2개로 이어진 한글 낱말(최대 4개)을 낱말째 이어 붙인 꼴(시작 · 끝이 낱말 경계, 낱말 2개 이상)을 해시로 본다.
     대응표 해시는 붙여 쓴 꼴뿐이라 띄어 적힌 실명이 빠져나갔다(쇼핑 인사이트 데모 · 12-14 독립 검증). 낱말 중간에서 끊긴 조각(「실온 닭가슴살」 속 「실온닭」)과
     끝 낱말이 「맛」 하나인 꼴(「바베큐 맛」 — 일반 설명)은 세지 않는다. 허용어끼리 붙은 말(allowed)은 예전처럼 뺀다 */
  const scanSp = (body) => {
    for (const m of body.matchAll(/[가-힣]+(?:[ \u00a0]{1,2}[가-힣]+){1,3}/g)) {
      const runs = m[0].split(/[ \u00a0]+/);
      for (let s = 0; s < runs.length; s++) for (let e = s + 1; e < runs.length; e++) {
        if (runs[e] === '맛') continue;
        const w = runs.slice(s, e + 1).join('');
        if (w.length < 3 || w.length > maxLen) continue;
        const h = hash(w);
        if ((conf.cats[h] || conf.flavors[h]) && !allowed(w)) add(h);
      }
    }
  };
  scan(publicText(text), false); scanSp(publicText(text));
  for (const b of blocks(text)) { const t = JSON.stringify(b.value); scan(t, true); scanSp(t); }
  for (const z of zBlocks(text)) { if (z.err) { add('zblock:' + z.id + ' 못 풂'); continue; } scan(z.json, false); scanSp(z.json); }   // 압축 묶음(data-z)도 풀어서 범주 · 맛 실명을 — 덮어쓰기 모드는 안을 고치지 않고 실패만(생성 도구에서 다시 만든다). 「상품명에서 지운 낱말」(deny)은 시장 검색어 · 타사 일반어(구운계란 · 비엔나 …)라 보지 않는다
  for (const m of text.matchAll(/"([가-힣]{1,2})"/g)) if (conf.cats[hash(m[1])]) add(hash(m[1]));
  return hits;
}

function main() {
  const args = process.argv.slice(2);
  const check = args.includes('--check'), staged = args.includes('--staged');
  const SITE = conf.site || [];
  let files = args.filter((a) => !a.startsWith('--')).map((a) => a.replace(/\\/g, '/').replace(/^\.\//, ''));
  if (staged) {                                                 // pre-commit 훅: 커밋에 들어가는 파일만
    const { execSync } = require('child_process');
    const names = execSync('git diff --cached --name-only --diff-filter=ACM', { cwd: ROOT }).toString().split('\n').filter(Boolean);
    files = names.filter((n) => DEFAULT_FILES.includes(n) || SITE.includes(n));
    if (!files.length) process.exit(0);
  }
  const list = files.length ? files.map((a) => (SITE.includes(a) ? a : path.basename(a))) : DEFAULT_FILES.concat(SITE);
  const srcs = {};
  for (const n of DEFAULT_FILES) { const p = path.join(ROOT, n); if (fs.existsSync(p)) { srcs[n] = fs.readFileSync(p, 'utf8'); noteUsed(srcs[n]); PUBLIC_TEXT += publicText(srcs[n]); } }
  for (const v of Object.values(conf.cats).concat(Object.values(conf.remap))) usedCat.delete(v);   // 우리가 붙인 코드는 「이미 있음」에서 뺀다
  for (const v of Object.values(conf.flavors)) usedFlavor.delete(v);
  let bad = 0;
  const outs = {}, written = [];
  /* (2026-12-13) JS 없이 읽는 요약(index.html #nojs)을 data.js 에서 다시 찍는다 — tools/static-summary.js. 가림보다 먼저(찍은 글도 아래 가림 · 검사를 거치게).
     data.js 나 index.html 을 다룰 때만: --check 는 다르면 실패(덮어쓰지 않음), 그 밖(훅 --staged · Actions · 손으로)은 찍고 index.html 을 커밋 · 스테이징 대상에 넣는다 */
  const SS = path.join(ROOT, 'tools', 'static-summary.js');
  let ssWrote = false;
  if (fs.existsSync(SS) && fs.existsSync(path.join(ROOT, 'index.html')) && (list.includes('index.html') || list.includes('assets/data.js'))) {
    try {
      const changed = require(SS).run(ROOT, { check });
      if (changed && check) { console.error('✗ index.html: JS 없이 읽는 요약이 data.js 와 다름 — node tools/demo-wash.js(또는 node tools/static-summary.js)로 다시 찍는다'); bad = 1; }
      else if (changed) { ssWrote = true; console.log('✓ index.html: JS 없이 읽는 요약을 data.js 에서 다시 찍음'); if (!list.includes('index.html')) list.push('index.html'); }
    } catch (e) { console.error('✗ static-summary: ' + e.message); bad = 1; }
  }
  for (let pass = 0; pass < 2; pass++) for (const n of DEFAULT_FILES) if (srcs[n]) outs[n] = washFile(n, srcs[n]);   // 첫 바퀴에 모은 낱말로 둘째 바퀴의 메모를 가린다
  for (const n of list) {
    const isSite = SITE.includes(n);
    if (isSite) { const p = path.join(ROOT, n); if (!fs.existsSync(p)) continue; srcs[n] = fs.readFileSync(p, 'utf8'); outs[n] = washSite(srcs[n]); }
    if (!srcs[n]) { if (files.length) console.error(`· ${n}: 파일 없음`); continue; }
    const out = outs[n];
    const again = isSite ? washSite(out) : washFile(n, out);
    if (again !== out) { console.error(`✗ ${n}: 두 번 돌리면 또 바뀜 — 규칙 확인 필요`); bad = 1; }
    if (isSite) {
      const left = siteResidue(out);
      if (left.length) {                                        // 공개 저장소의 Actions 기록에는 낱말을 찍지 않는다
        console.error(`✗ ${n}: 품목 · 맛 실명 ${left.length}곳 — 데모와 같은 코드(「F제품」 식)나 일반 표현으로 고친다: `
          + left.map(([ln, w]) => (process.env.CI ? `${ln}줄` : `${ln}줄 「${w}」`)).join(', '));
        bad = 1;
      }
    } else {
      const left = residue(out);
      const fx = fixReport(n, out);
      if (fx.left.length) { console.error(`✗ ${n}: 데모에 두지 않는 글이 남음(${fx.left.join(' · ')}) — tools/demo-wash.js 의 FIX 를 고친다`); bad = 1; }
      /* (2026-12-26) 「새 버전 준비 중」 안내 페이지(psj-paused · 자료 없음 · 40KB 아래)는 보정할 화면이 없다 — 이 알림만 뺀다. 실명 검사 · 출처 · 방문 분석 태그는 그대로 본다 */
      if (out.includes('<!-- psj-paused') && out.length < 40000 && !blocks(out).length) fx.miss = [];
      if (fx.miss.length) { console.error(`${check ? '✗' : '△'} ${n}: 원본 코드가 바뀌어 보정할 자리를 못 찾음(${fx.miss.join(' · ')}) — tools/demo-wash.js 의 FIX · psj-kit 을 고친다`); if (check) bad = 1; }
      if (left.size) { console.error(`✗ ${n}: 가린 뒤에도 실명 의심 ${[...left.values()].reduce((a, b) => a + b, 0)}곳 (해시 ${[...left.keys()].slice(0, 5).join(', ')}…)`); bad = 1; }
    }
    if (out === srcs[n]) { console.log(`✓ ${n}: 가릴 것 없음`); continue; }
    if (check) {
      const noTrack = !isSite && !srcs[n].includes(TRACK_TAG);
      const noNotice = !isSite && !(srcs[n].includes(NOTICE_HEAD) && srcs[n].includes(NOTICE_TAG));
      const noKit = !isSite && srcs[n] !== addKit(n, srcs[n]);
      console.error(`✗ ${n}: ${noKit ? '데모 보정 묶음(psj-kit)이 없거나 옛 판 · ' : ''}${noTrack ? '방문 분석 태그(track.js)가 없음 · ' : ''}${noNotice ? '출처 표시(psj-notice)가 없거나 옛 판 · ' : ''}가리지 않은 것이 있음 — node tools/demo-wash.js 로 고친다`); bad = 1; continue;
    }
    fs.writeFileSync(path.join(ROOT, n), out); written.push(n);
    console.log(`✓ ${n}: 가림 (${srcs[n].length} → ${out.length} 글자)`);
  }
  if (confDirty && !check) {
    conf.deny = [...deny].sort();
    fs.writeFileSync(CONF_PATH, JSON.stringify(conf, null, 1) + '\n'); written.push('tools/demo-wash.json');
    console.log('· 대응표에 새 낱말 · 코드를 더했다 — tools/demo-wash.json 도 같이 커밋한다');
  } else if (confDirty && check) { console.error('✗ 대응표에 없는 새 품목 · 맛 · 낱말이 있음'); bad = 1; }
  if (ssWrote && !written.includes('index.html')) written.push('index.html');   // 가릴 것이 없어도 요약을 새로 찍었으면 스테이징
  if (staged && written.length) require('child_process').execFileSync('git', ['add', '--'].concat(written), { cwd: ROOT });
  if (staged && bad) console.error('demo-wash: 실명이 남아 커밋을 멈췄다 — 위 줄을 고친 뒤 다시 커밋한다(CLAUDE.md 4 · 5-3)');
  process.exit(bad);
}
if (require.main === module) main();
else module.exports = { washFile, washName, washSite, siteResidue, scrubNote, catCode, residue, hash, conf, noteUsed, publicText, setPublic: (t) => { PUBLIC_TEXT = t; } };
