#!/usr/bin/env node
/* 가로 PDF(전체 · 요약) 만들기 — 「장으로 보기」 1463×800 그대로, 쪽 하나 = 장 하나.
   공유판(연락처 제외) · 라이트 · 효과 끔. 본문을 바꾸면 다시 돌린다.
     node tools/make-pdf-deck.js            → files/sjpark_portfolio.pdf · files/sjpark_portfolio_summary.pdf
     node tools/make-pdf-deck.js --out 폴더  → 그 폴더에(견줘 볼 때)
   필요한 것: Playwright(크롬) · python3 + pikepdf 또는 PyMuPDF(tools/pdf-slim.py 가 용량을 줄인다) · poppler(pdftotext) · 글꼴 Noto Sans KR
   (컨테이너에서는 docs/guide/6_확인.md 7번 「클라우드 컨테이너에서 잴 때」대로 글꼴을 먼저 받는다)
   장마다 body 를 복제해 한 문서로 찍는다 — 글꼴이 한 벌만 들어가고 읽기용 태그도 남는다. */
const fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), W = 1463, H = 800, SITE = 'https://sjpark-growth.github.io/';
const oi = process.argv.indexOf('--out');
const OUT = oi > 0 ? path.resolve(process.argv[oi + 1]) : path.join(ROOT, 'files');
const FONTS = !process.argv.includes('--any-font');
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', ico: 'image/x-icon' };

const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': (MIME[f.split('.').pop()] || 'application/octet-stream') + '; charset=utf-8' });
  fs.createReadStream(f).pipe(r);
});

(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});   // PW_CHANNEL=chrome 이면 설치된 크롬으로
  try {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, colorScheme: 'light', reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { try { localStorage.setItem('psj-theme', 'light'); localStorage.setItem('psj-guide-1', '1'); } catch (e) {} });
    await ctx.route(/dashboard-demo\.html/, r => r.abort());   // 축소판(3MB)은 받지 않고 썸네일로
    const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(base + 'index.html?share&fx=0', { waitUntil: 'load' });
    await p.evaluate(async () => {   // 늦게 받는 그림까지
      document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
      await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
    });
    await p.waitForTimeout(800);
    await p.click('#modeBtn');
    await p.waitForFunction(() => window.TopicsDeck && TopicsDeck.active && document.documentElement.classList.contains('tm-wide'));
    await p.waitForTimeout(2500);
    const total = await p.evaluate(() => TopicsDeck.info().total);
    const pages = [];
    for (let n = 0; n < total; n++) {
      if (n) { await p.evaluate(() => TopicsDeck.step(1)); await p.waitForTimeout(1100); }
      const s = await p.evaluate(W => {
        const inf = TopicsDeck.info(), seen = e => { const r = e.getBoundingClientRect(), x = r.left + Math.min(r.width, 40) / 2; return r.width && x > 0 && x < W && r.bottom > 0 && r.top < innerHeight; };
        const ids = [...document.querySelectorAll('main [id]')].filter(seen).map(e => e.id);
        const live = [...document.querySelectorAll('canvas')], c = document.body.cloneNode(true);
        [...c.querySelectorAll('canvas')].forEach((k, i) => {   // 영상 칸은 지금 장면을 그림으로
          const o = live[i], im = document.createElement('img'), r = o.getBoundingClientRect();
          for (const a of o.attributes) if (a.name !== 'width' && a.name !== 'height') im.setAttribute(a.name, a.value);
          im.alt = o.getAttribute('aria-label') || '';
          if (o.width && r.right > 0 && r.left < W) { const t = document.createElement('canvas'); t.width = o.width; t.height = o.height; const g = t.getContext('2d'); g.fillStyle = '#0c1626'; g.fillRect(0, 0, t.width, t.height); g.drawImage(o, 0, 0); im.src = t.toDataURL('image/jpeg', .9); }
          k.replaceWith(im);
        });
        c.querySelectorAll('script, iframe, noscript, #nojs, .pg-layer, .sv-toast').forEach(e => e.remove());
        const lp = [...document.querySelectorAll('.tm-panel')], cp = [...c.querySelectorAll('.tm-panel')];
        lp.forEach((e, i) => { if (!seen(e) && !(e.getBoundingClientRect().left < W - 5 && e.getBoundingClientRect().right > 225)) cp[i].textContent = ''; });
        return { ids, at: inf.at, hash: location.hash, html: c.innerHTML, cls: document.documentElement.className, style: document.documentElement.getAttribute('style') || '', body: document.body.className };
      }, W);
      if (s.at !== n) throw new Error(`장 ${n + 1} 을 찍어야 하는데 ${s.at + 1} 장에 있음`);
      pages.push(s);
    }
    if (errs.length) throw new Error('화면 오류: ' + errs.join(' / '));

    // t = 주제 이름(#work-3 → work) · k = 그 주제 안 몇째 장
    const T = {}; pages.forEach(s => { const k = s.hash.replace(/^#|-\d+$/g, '') || 'intro'; s.t = k; s.k = (T[k] = (T[k] || 0) + 1); });
    const make = async (pick, file, title, src) => {
      const list = pages.filter(pick), where = {};
      list.forEach((s, i) => { s.ids.forEach(id => { if (!(id in where)) where[id] = i + 1; }); });
      [...new Set(pages.map(s => s.t))].forEach(t => { const i = list.findIndex(s => s.t === t); if (i >= 0) where[t] = i + 1; else delete where[t]; });   // 메뉴 = 그 주제의 남은 첫 장(하나도 없으면 공개 사이트로)
      where.top = 1;
      const q = await ctx.newPage();
      await q.route('**/__deck.html', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body:
        `<!doctype html><html lang="ko" class="${pages[0].cls}" data-theme="light" style="${pages[0].style.replace(/"/g, '&quot;')}"><head><meta charset="utf-8"><title>${title}</title>
        ${['style', 'topics', 'paged'].map(x => `<link rel="stylesheet" href="assets/${x}.css">`).join('')}
        <style>@page{size:${W}px ${H}px;margin:0}html,body{height:auto!important;width:${W}px!important;overflow:visible!important;margin:0!important;position:static!important}
        .pdfp{position:relative;width:${W}px;height:${H}px;overflow:hidden;contain:strict;transform:translate(0);break-after:page;break-inside:avoid;background:var(--paper)}.pdfp:last-child{break-after:auto}
        .pdfp *{animation:none!important;transition:none!important}.tm-stage{contain:strict}
        .chip.brief,.tm-edge,.totop,.rail,.skip,.sec-stick,.tm-pull,.tm-hint,.tm-drop,.gnb-fold,.mast .tools,.mast .tm-pager{display:none!important}</style></head>
        <body class="${pages[0].body}">${list.map((s, i) => `<div class="pdfp" id="pdf-p${i + 1}">${s.html}</div>`).join('')}</body></html>` }));
      await q.goto(base + '__deck.html', { waitUntil: 'load' });
      await q.evaluate(async ({ where, SITE, src }) => {
        await document.fonts.ready;
        await Promise.all([...document.images].filter(i => i.src).map(i => i.decode().catch(() => {})));
        document.querySelectorAll('a[href]').forEach(a => {
          const h = a.getAttribute('href');
          if (h[0] === '#') { const id = decodeURIComponent(h.slice(1)); a.setAttribute('href', where[id] ? '#pdf-p' + where[id] : SITE + '?share' + h); }
          else if (!/^[a-z]+:/i.test(h)) {   // 상대 주소 → 공개 주소. 데모 · 이력서 보기는 공유판으로
            const u = new URL(h, SITE);
            if (/\.html$/.test(u.pathname) && !u.searchParams.has('share')) u.search += (u.search ? '&' : '?') + 'share';
            a.setAttribute('href', u.href);
          }
          // PDF 에서 온 방문을 가리게 우리 사이트 링크에 ?src= (tools/analytics/GTM_설정.md 7절)
          const s = a.getAttribute('href');
          if (s.startsWith(SITE)) { const u = new URL(s); if (!/\.pdf$/i.test(u.pathname) && !u.searchParams.has('src')) { const i = s.indexOf('#'), x = i < 0 ? s : s.slice(0, i); a.setAttribute('href', x + (u.search ? '&' : '?') + 'src=' + src + (i < 0 ? '' : s.slice(i))); } }
        });
        // 큰 webp · png 는 jpg 로(크롬이 PDF 에 무손실로 풀어 넣는다)
        const memo = new Map();
        document.querySelectorAll('img[src]').forEach(i => {
          if (/^data:image\/jpeg|\.jpe?g/.test(i.src) || i.naturalWidth < 200) return;
          if (!memo.has(i.src)) { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0); memo.set(i.src, c.toDataURL('image/jpeg', .88)); }
          i.removeAttribute('srcset'); i.src = memo.get(i.src);
        });
        await Promise.all([...document.images].filter(i => i.src).map(i => i.decode().catch(() => {})));
      }, { where, SITE, src });
      await q.emulateMedia({ media: 'screen', colorScheme: 'light', reducedMotion: 'reduce' });
      const tmp = path.join(OUT, file + '.tmp');
      await q.pdf({ path: tmp, width: W + 'px', height: H + 'px', printBackground: true, tagged: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
      await q.close();
      try { console.log(execFileSync('python3', ['-I', '-X', 'utf8', path.join(__dirname, 'pdf-slim.py'), tmp, path.join(OUT, file), String(list.length), FONTS ? 'font' : 'any'], { encoding: 'utf8' }).trim()); } finally { fs.unlinkSync(tmp); }
    };
    fs.mkdirSync(OUT, { recursive: true });
    await make(() => true, 'sjpark_portfolio.pdf', '박성준 포트폴리오 — 전체 (가로판 · 연락처 제외)', 'pdf_full');
    // 요약 = 소개 · 주요 성과 · 대시보드 · 성과 추이 첫 장 · 역량 · 경력(참고 자료 빼고) · 핵심 요약 · 연락처
    await make(s => ['intro', 'results', 'dash', 'pillars'].includes(s.t) || (s.t === 'perf' && s.k === 1) || (s.t === 'career' && !s.ids.includes('archive')) || (s.t === 'contact' && !s.ids.includes('beliefs')), 'sjpark_portfolio_summary.pdf', '박성준 포트폴리오 — 요약 (가로판 · 연락처 제외)', 'pdf_short');
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error('✗ ' + e.message); process.exit(1); });
