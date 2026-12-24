/* track.js — 방문 흐름 · 이탈 분석 (2026-11-25 본인 「뷰저블 같은 방식으로 이탈 분석 — GTM + GA4 + 클래리티」). CLAUDE.md 5-7
   · 사이트는 dataLayer 에만 이벤트를 넣는다. 어디로 보낼지(GA4 · Clarity)는 GTM 화면에서 정한다 — 설정법 tools/analytics/GTM_설정.md
   · GTM 은 ① GTM_ID 가 있고 ② 공개 주소(sjpark-growth.github.io)이고 ③ 본인 · 자동 점검 · 추적 거부가 아닐 때만, 페이지가 다 뜬 뒤 한가할 때 받는다
     → 첫 화면 요청 · 용량은 그대로. GTM_ID 가 비어 있거나 로컬 · 워크트리 · 아티팩트에서는 외부 요청 0
   · 본인 방문 빼기: 주소에 ?notrack 을 한 번 붙여 열면 이 브라우저는 계속 빠진다(?notrack=0 이면 다시 셈)
   · 개인 정보는 보내지 않는다 — 메일 · 전화 글자, 입력값 없음. 유입 표시(?src= · utm_source)는 영문 · 숫자 · _ - 40자만
   · (2026-11-29) 유입 표시는 사이트 안에서 연 새 탭(이력서 보기)까지 30분 안이면 이어 간다(localStorage psj-src-last · 추적 거부 · 본인 브라우저는 안 씀).
     처음 열린 주소의 #(entry)는 허용 목록 밖이면 other. 바닥글 안내에 받는 곳 · 화면 재생 · 쿠키와 두 회사 개인정보 안내 링크
   · 인쇄 · PDF 에는 아무것도 더하지 않는다(안내 문구는 인쇄에서 숨김) */
(function () {
  'use strict';
  var GTM_ID = 'GTM-P9NRDTDV';                       // GTM 컨테이너(2026-11-25 · 계정 sjpark-growth). 비우면('') GTM 을 받지 않는다
  var HOST = /^sjpark-growth\.github\.io$/;
  var W = window, D = document, root = D.documentElement;
  var T = W.PSJ_TRACK_TEST || null;                  // 헤드리스 시험용(페이지보다 먼저 넣는다) — { gtm: 'GTM-TEST' }
  var gtm = (T && T.gtm) || GTM_ID;
  var now = function () { return Date.now(); };
  var arg = function (name, qs) {                                  // qs 를 주면 그 쿼리(같은 출처 referrer)에서 읽는다
    var m = new RegExp('[?&]' + name + '(?:=([^&#]*))?(?:&|#|$)').exec(qs === undefined ? location.search : qs);
    if (!m) return null; try { return m[1] === undefined ? '' : decodeURIComponent(m[1]); } catch (e) { return ''; }
  };
  var store = function (s, k, v) {
    try { var o = W[s]; if (v === undefined) return o.getItem(k); if (v === null) o.removeItem(k); else o.setItem(k, v); } catch (e) {}
    return null;
  };
  var clean = function (v) { return String(v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40); };

  /* ---------- 보낼지 판정 ---------- */
  var nt = arg('notrack'); if (nt !== null) store('localStorage', 'psj-notrack', nt === '0' ? null : '1');
  var optout = store('localStorage', 'psj-notrack') === '1' || navigator.doNotTrack === '1' || W.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  // 자동 점검 · 봇 빼기 — 새 헤드리스 크롬은 webdriver 가 false 로 나와(11-25 실측) 이름(UA)도 본다
  var bot = navigator.webdriver === true || /HeadlessChrome|Lighthouse|PageSpeed|bot\b|crawl|spider|slurp/i.test(navigator.userAgent || '');
  // (2026-11-30 본인 「하위 라이브 대시보드들도 GTM · GA4 · 클래리티」) 데모 6종도 이 파일을 쓴다(태그는 tools/demo-wash.js 가 붙임).
  // 포트폴리오 안 미리보기 · 크게 보기(iframe)로 열린 데모는 GTM 을 받지 않는다 — 부모 페이지가 이미 세고(demo_open) 녹화하므로 두 번 세지 않게.
  // 대신 그 안에서 누른 탭 · 단추는 부모 기록(PSJTrack.relay)으로 넘긴다
  var framed = false; try { framed = W.self !== W.top; } catch (e) { framed = true; }
  var live = !!gtm && /^GTM-[A-Z0-9]+$/.test(gtm) && !optout && !framed && (T ? true : HOST.test(location.hostname) && !bot);
  var LAST = 'psj-src-last', LAST_MS = 30 * 60 * 1000;            // 사이트 안에서 연 새 탭(이력서 보기)에 유입 표시를 넘기는 칸(2026-11-29)
  if (nt !== null || optout) store('localStorage', LAST, null);    // 본인 · 추적 거부 브라우저에는 남기지 않는다

  /* ---------- 맥락(모든 이벤트에 같이 실림 — GTM 데이터 영역 변수) ---------- */
  var path = location.pathname;
  var demo = (/(^|\/)([a-z]+)-demo\.html$/.exec(path) || [])[2] || '';   // dashboard · briefing · stock · guide · insight · pmc
  var page = /en\.html$/.test(path) ? 'en' : /resume-pdf\.html$/.test(path) ? 'resume_pdf' : demo ? 'demo_' + demo : /(^|\/)(index\.html)?$/.test(path) ? 'home' : 'other';
  /* (2026-11-29) 같은 출처의 다른 사이트가 이 파일을 불러 쓸 수 있게 만든 사이트 구분 — 같은 날 밤 본인 「따로 유지」로 프리랜서판은
     자기 사본 · 자기 GTM(GTM-5B373SWM)을 쓴다(이 파일을 불러 쓰지 않음 · 개선은 공유 파일 대조로 옮김). 그래서 지금은 늘 main.
     사이트는 window.PSJ_TRACK_CONF.site(영문 · 숫자 20자) 또는 주소 앞부분으로 정하고 모든 이벤트에 psj_site 로 싣는다.
     CONF.sections = [['선택자', '이름'], …] 이면 그 사이트 첫 페이지의 절 목록(없으면 .hero + main > section[id]) */
  var CONF = W.PSJ_TRACK_CONF || {};
  var SITE = /^[a-z0-9_-]{1,20}$/.test(CONF.site || '') ? CONF.site : /^\/adtech\.sj\.park(\/|$)/.test(path) ? 'freelance' : 'main';
  /* 유입 표시(src · angle) 정하는 차례 — ① 주소(?src · utm_source · for) ② 이 탭(sessionStorage) ③ 같은 출처에서 넘어온 주소(referrer · 저장 안 함)
     ④ 보낼 때(live) · 같은 출처에서 왔을 때만 — 사이트 안 새 탭 링크를 누를 때 남긴 psj-src-last(30분 안 · 이어받으면 이 탭에도 저장) ⑤ (direct) · default */
  var refQS = '', sameRef = false;
  try { var rf = D.referrer ? new URL(D.referrer) : null; if (rf && rf.host === location.host) { sameRef = true; refQS = rf.search; } } catch (e) {}
  var last = null;
  if (live && sameRef) {
    try { last = JSON.parse(store('localStorage', LAST) || 'null'); } catch (e) { last = null; }
    if (last && !(now() - (+last.t || 0) < LAST_MS)) { store('localStorage', LAST, null); last = null; }
  }
  var pick = function (names, sKey, lastKey, special, dflt) {
    var v = clean(arg(names[0]) || (names[1] ? arg(names[1]) : ''));
    if (v) { store('sessionStorage', sKey, v); return v; }
    v = store('sessionStorage', sKey); if (v) return v;
    v = clean(arg(names[0], refQS) || (names[1] ? arg(names[1], refQS) : '')); if (v) return v;
    v = last && last[lastKey] !== special ? clean(last[lastKey]) : '';
    if (v) { store('sessionStorage', sKey, v); return v; }
    return dflt;
  };
  var src = pick(['src', 'utm_source'], 'psj-src', 's', '(direct)', '(direct)');
  var angle = pick(['for'], 'psj-for', 'a', 'default', 'default');
  var share = root.classList.contains('share-view') ? 'on' : 'off';
  var view = function () { return page !== 'home' ? 'page' : root.classList.contains('tabmode') ? 'deck' : 'scroll'; };

  var dl = W.dataLayer = W.dataLayer || [];
  if (live) dl.push({ 'gtm.start': now(), event: 'gtm.js' });     // 표준 GTM 조각과 같은 순서(먼저 시작 표시 → 스크립트는 나중에)
  // (2026-11-30) 클릭 값(psj_click · psj_target)은 그 클릭 이벤트에만 싣는다 — GTM 데이터 영역은 앞서 넣은 값을 기억해,
  // 비우지 않으면 클릭 뒤의 절 보기 · 떠남 이벤트에도 마지막 클릭 값이 실렸다(헤드리스 실측 3건)
  var push = function (o) {
    if (o.event && o.event !== 'psj_click' && !('psj_click' in o)) { o.psj_click = undefined; o.psj_target = undefined; }
    dl.push(o);
  };
  // Clarity — GTM 의 Clarity 태그(공식 조각)가 같은 대기열(window.clarity.q)을 이어받는다
  var clarity = function () {
    if (!live) return;
    W.clarity = W.clarity || function () { (W.clarity.q = W.clarity.q || []).push(arguments); };
    try { W.clarity.apply(null, arguments); } catch (e) {}
  };
  /* Clarity 태그는 같은 이름으로 다시 넣으면 값이 덮이지 않고 **쌓인다**(clarity-js data/variable.ts · 문서 「set 배열 = 두 번 set」, 2026-11-28 확인).
     그래서 태그는 「한 번만 넣는 것」(page · angle · share · src · entry) · 「쌓여서 뜻이 되는 것」(view = 써 본 보기, section = 본 곳,
     depth_reached = 지난 깊이 구간 25 · 50 · 75 · 100) · 「떠날 때만 넣는 것」(exit_section)으로 나눈다 — 필터 「section = work」 = 주요 업무를 본 세션.
     옛 이름 last_section · max_depth(11-25 ~ 11-28)는 지나친 곳이 모두 쌓여 「나간 곳」으로 쓸 수 없었다 — tools/analytics/GTM_설정.md 11절 */
  // 처음 열린 주소의 # — 절 · 카드로 바로 들어온 링크. 허용 목록 밖(사람 이름 · 번호 같은 임의 값)은 other(2026-11-29 부터)
  var ENTRY_OK = /^(top|main|intro|summary|results|dash|xdash|perf|growth|work|pillars|career|archive|beliefs|contact|role|do|tools|looking)(-\d{1,2})?$|^p-(dashboard|insight|nonad|brand|cp1|cp3|naver|keywords|vertical|automation|geo)$|^p[1-9]$/;
  var rawEntry = clean((/^#([A-Za-z0-9_-]+)/.exec(location.hash || '') || [])[1]);
  // 본판은 허용 목록만. 다른 사이트는 목록 대신 「그 페이지에 실제로 있는 id」만(임의 값은 other)
  var entry = rawEntry ? (ENTRY_OK.test(rawEntry) || ((SITE !== 'main' || demo) && /^[a-z][a-z0-9-]{0,40}$/.test(rawEntry) && D.getElementById(rawEntry)) ? rawEntry : 'other') : 'top';
  var tagged = {};                                                  // 이미 넣은 「태그=값」 · 도달 이벤트(한 번씩만)
  var ctx = function () { return { psj_site: SITE, psj_page: page, psj_view: view(), psj_angle: angle, psj_share: share, psj_src: src }; };
  var setCtx = function () {
    var c = ctx(); push(Object.assign({ event: 'psj_ctx', psj_entry: page === 'home' ? entry : '(na)' }, c));   // psj_entry 는 GA4 psj_open 에만(GTM v9 데이터 영역 변수)
    Object.keys(c).forEach(function (k) { clarity('set', k.replace('psj_', ''), c[k]); });
    clarity('set', 'entry', entry);
    tagged['view=' + c.psj_view] = 1;                               // 처음 보기 — 「장 → 스크롤」로 돌아올 때 scroll 이 두 번 쌓이지 않게
  };
  setCtx();

  /* ---------- 지금 보는 곳 · 본 곳(깊이) · 머문 시간 ---------- */
  var cur = null, curIdx = -1, curN = 0, since = 0, seen = {}, nSeen = 0, seenK = '', secT = 0, held = false;
  var dwell = 0, visAt = D.visibilityState === 'visible' ? now() : 0, leaves = 0;
  /* (2026-12-13 · 12-07 이탈 분석에서 나옴) 지금 절에 머문 시간은 「그 절이 보이던 시간」만 — 탭을 숨긴 동안은 멈추고 돌아오면 이어 센다, 절이 바뀌면 0.
     예전엔 절에 들어간 뒤 지난 벽시계 시간이라 숨겨 둔 시간까지 들어갔다(지난 7일 첫 화면 줄 · 나간 4건 합 28,620초 · 보이던 시간 46초).
     그래서 늘 psj_engaged_sec(페이지가 보이던 시간 누적) 이하다 */
  var secVis = 0, secAt = 0;
  var secSec = function () { return Math.round((secVis + (secAt ? now() - secAt : 0)) / 1000); };
  /* (2026-11-30 본인 「기존 포트폴리오 수준으로 보강」) 데모의 「절」 — 탭으로 화면을 바꾸는 데모는 그 화면이 절이다(지금 화면 = 선택 표시).
     대시보드 = 화면 6개 main · go-kpi · go-trend · go-daily · go-prod · go-camp · 브리핑룸 = 몰 탭(#mallBar — 전체 · 쿠팡 · 네이버 …, mall0~6 — 탭 글자가 한글뿐이라 순번. 카드마다 있는 작은 보기 탭은 demo_ui 로만) ·
     쇼핑 인사이트 = 탭 16개(#insTabs data-tab). 깊이는 「본 화면 수 ÷ 전체 화면 수」(탭은 차례가 없어서). 나머지 데모(판매가 트래커 · 설명서 · 재고)는
     포트폴리오처럼 스크롤 절(section[id] · h2[id]). 탭 화면은 사람이 누르거나 키를 친 뒤 4초 안에 바뀐 것만 센다(대시보드 영상 둘러보기의 자동 전환 제외) */
  var tabsOf = function (all, on, key) {                          // 탭 줄 하나 — [지금 화면 id, 차례, 전체 수]
    return function () { var l = [].slice.call(D.querySelectorAll(all)), o = D.querySelector(on), i = l.indexOf(o); return l.length && o ? [key(o, i), i, l.length] : null; };
  };
  var DV = {
    // 대시보드: 왼쪽 메뉴 8개가 화면 6개로 열린다 — 기본 main · go-kpi(기간 · 매체 · 운영 함께) · go-trend(추이 · 페이스 함께) · go-daily · go-prod · go-camp
    // (데모 코드의 TOGETHER 묶음 · 교차 검증 11-30 — .erp-grp 수로 세면 연계 링크 묶음 g4 까지 들어가 분모가 틀렸다). 지금 화면 = 위 탭 줄(#erpBar)의 고른 탭 data-v
    dashboard: function () {
      if (!D.getElementById('erpBar')) return null;
      var ORD = ['main', 'go-kpi', 'go-trend', 'go-daily', 'go-prod', 'go-camp'];
      var t = D.querySelector('#erpBar [role=tab][aria-selected="true"]'), v = (t && t.getAttribute('data-v')) || 'main', i = ORD.indexOf(v);
      return [v, i < 0 ? ORD.length : i, i < 0 ? ORD.length + 1 : ORD.length];
    },
    briefing: tabsOf('#mallBar [role=tab]', '#mallBar [role=tab][aria-selected="true"]', function (b, i) { return 'mall' + i; }),
    insight: tabsOf('#insTabs [role=tab]', '#insTabs [role=tab][aria-selected="true"]', function (b) { return b.getAttribute('data-tab'); })
  }[demo] || null;
  /* (2026-12-04 · 할일 T-54 ①) 깊이 = 본 곳 수 ÷ 전체 — 모든 보기가 탭형 데모와 같은 식. 본 곳 = 들어간 곳(0.8초 전이라도) + 스크롤판에서 사람이 직접 굴려 지나간 절(judge).
     예전 스크롤판 · 장 넘김은 「가장 깊이 간 차례 + 1」 ÷ 전체라 메뉴로 「경력」에 가면 건너뛴 절까지 83%(depth_reached 25 · 50 · 75 가 한꺼번에)였다.
     위에서부터 차례로 내리면 예전 값과 같다 */
  var depth = function () { return !curN ? 0 : Math.min(100, Math.round(nSeen / curN * 100)); };
  // Clarity — 본 곳 · 깊이 구간 · 도달 이벤트(퍼널 단계)는 한 번씩만. 도달 이벤트는 포트폴리오(home)만:
  // 주요 성과(results) → 주요 업무(work) → 연락처(contact — 스크롤판 마지막 절 · 장 넘김 마지막 주제)
  var MILE = { results: 'reach_results', work: 'reach_work', contact: 'reach_contact' };   // 장 넘김 contact 주제는 원칙 · 핵심 요약 · 연락처를 묶는다(원칙 장만 봐도 찍힘)
  var once = function (k, v) { if (tagged[k + '=' + v]) return; tagged[k + '=' + v] = 1; clarity('set', k, v); };
  function marksClarity(id) {
    var base = id.replace(/-\d+$/, '');                            // 장 넘김 work-3 → work (장 번호는 exit_section 과 GA4 에)
    once('section', base);
    for (var b = 25, d = depth(); b <= 100; b += 25) if (d >= b) once('depth_reached', String(b));
    // 도달 이벤트(퍼널)는 본판만
    if (page === 'home' && SITE === 'main' && MILE[base] && !tagged['ev=' + base]) { tagged['ev=' + base] = 1; clarity('event', MILE[base]); }
  }
  var see = function (id) { if (id && !seen[id]) { seen[id] = 1; nSeen++; } };
  function arm(via) {                                               // 0.8초 머물면 남긴다 — 빨리 지나친 곳(0.8초 안)은 GA4 이벤트 · Clarity 「본 곳」에 남기지 않는다
    var id = cur, idx = curIdx, n = curN;
    clearTimeout(secT); held = false;
    secT = setTimeout(function () {
      secT = 0;
      push({ event: 'psj_section', psj_section: id, psj_section_index: idx + 1, psj_section_total: n, psj_depth: depth(), psj_via: via || '', psj_view: view() });
      marksClarity(id);
    }, 800);
  }
  function enter(id, idx, n, via) {
    if (!id) return;
    if (id === cur) { if (held) arm(via); return; }                 // 옮겨 가다(navStart) 그 절에 그대로 도착 — 멈춰 둔 0.8초 판정을 다시 건다
    cur = id; curIdx = idx; curN = n; since = now();
    secVis = 0; secAt = D.visibilityState === 'visible' ? since : 0;
    // 깊이를 세는 판(보기 · 전체 수)이 바뀌면(스크롤 ↔ 장 넘김 · 창 크기로 장 수가 바뀜) 본 곳을 비우고 새로 센다 — 비운 뒤에 이 절을 넣는다.
    // 탭형 데모는 예전처럼 이어 센다(화면 수는 그대로 — 모르는 화면일 때만 하나 는다)
    var k = view() + ':' + n;
    if (k !== seenK) { if (!DV) { seen = {}; nSeen = 0; } seenK = k; }
    see(id);
    arm(via);
  }

  // 스크롤로 볼 때 — 화면 위에서 45% 줄을 지난 마지막 덩어리
  var LIST = {
    home: [['.hero', 'intro'], ['#summary'], ['#results'], ['#dash'], ['#xdash'], ['#perf'], ['#growth'], ['#work'], ['#pillars'], ['#career'], ['#beliefs'], ['#contact']],
    en: null, resume_pdf: null, other: null
  };
  function marks() {
    if (page === 'home') {
      var L = SITE === 'main' ? LIST.home : CONF.sections;
      if (!L) L = [['.hero', 'intro']].concat([].map.call(D.querySelectorAll('main > section[id]'), function (s) { return ['#' + s.id]; }));
      return L.map(function (x) { var n = D.querySelector(x[0]); return n && n.offsetParent !== null ? [n, clean(x[1] || x[0].slice(1))] : null; }).filter(function (x) { return x && x[1]; });
    }
    if (page === 'en') return [[D.querySelector('main') || D.body, 'top']].concat([].map.call(D.querySelectorAll('h2[id]'), function (h) { return [h, h.id]; }));
    if (page === 'resume_pdf') return [].map.call(D.querySelectorAll('.pg'), function (p, i) { return [p, 'p' + (i + 1)]; });
    // 스크롤형 데모(판매가 트래커 카드 6 · 설명서 h2 4 · 재고 판) — 맨 위 + 보이는 절 id
    if (demo) return [[D.body, 'top']].concat([].map.call(D.querySelectorAll('section[id],h2[id]'), function (s) { return s.offsetParent !== null ? [s, clean(s.id.replace(/-h$/, ''))] : null; })
      .filter(function (x) { return x && x[1]; }));
    return [[D.body, 'top']];
  }
  // 탭형 데모 — 지금 화면을 절로(dvNow). 사람이 만진 시각(human)을 남겨 자동 전환을 거른다
  var human = 0;
  function dvNow(via) {
    var r = DV(); if (!r) return;
    var id = clean(r[0]); if (id) enter(id, Math.max(0, r[1]), r[2], via);
  }
  if (DV) {
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { D.addEventListener(t, function (e) { if (e.isTrusted) human = now(); }, { capture: true, passive: true }); });
    var dvT = 0;
    // 탭을 새로 그리는 데모(브리핑룸 몰 탭)는 속성 변경이 안 잡혀 — 사람이 누르거나 Enter · Space · 방향키를 친 뒤 0.3초에 다시 읽는다
    ['click', 'keyup'].forEach(function (t) { D.addEventListener(t, function (e) { if (e.isTrusted) { clearTimeout(dvT); dvT = setTimeout(function () { dvNow('tab'); }, 300); } }, true); });
    if (W.MutationObserver) new MutationObserver(function () {
      clearTimeout(dvT); dvT = setTimeout(function () { if (now() - human < 4000) dvNow('tab'); }, 150);
    }).observe(D.documentElement, { subtree: true, attributes: true, attributeFilter: ['aria-current', 'aria-selected'] });
  }
  function spot() {                                                 // [절 목록, 지금 차례]
    var m = marks(), line = innerHeight * 0.45, k = 0;
    for (var i = 0; i < m.length; i++) if (m[i][0].getBoundingClientRect().top <= line) k = i;
    // 페이지 끝에 닿으면 마지막 덩어리(짧은 마지막 절은 45% 줄까지 못 올라온다)
    if (innerHeight + scrollY >= D.documentElement.scrollHeight - 4) k = m.length - 1;
    return m[k] ? [m, k] : null;
  }
  var scrollT = 0, nav = 0, navFrom = -1, navSeq = 0, navMoved = 0, navQ = 0, navCap = 0, navY = null, navIn = '', navLoad = false;
  function judge() {                                                // 지금 자리 판정(스크롤판)
    var r = spot(); if (!r) return;
    var m = r[0], k = r[1], j = navFrom >= 0 ? navFrom : curIdx;
    navFrom = -1;
    // (2026-12-04 · T-54 ①) 사람이 직접 굴려 지나간 절은 본 것으로 — 250ms 사이에 건너뛴 절도(위아래 어느 쪽이든 · 같은 판일 때만).
    // 메뉴 · # 링크로 건너뛴 절은 여기 오지 않는다(아래 navStart — 도착한 절만)
    if (cur && j >= 0 && seenK === view() + ':' + m.length) for (var i = Math.min(j, k); i <= Math.max(j, k); i++) see(m[i][1]);
    enter(m[k][1], k, m.length, 'scroll');
  }
  function onScroll() {
    if (nav) { navMove(); return; }                                // 메뉴 · # 링크로 옮겨 가는 중 — 판정은 쉬고 멈춤만 본다
    if (scrollT || view() === 'deck' || DV) return;
    scrollT = setTimeout(function () { scrollT = 0; if (view() !== 'deck' && !nav) judge(); }, 250);
  }
  addEventListener('scroll', onScroll, { passive: true });
  /* (2026-12-04 · 할일 T-54 ①) 메뉴 · 오른쪽 레일 · # 링크(바로 가기 칩 · 사례 링크 · 본문 바로가기) · 「맨 위로」로 옮겨 갈 때 —
     부드러운 스크롤(style.css html scroll-behavior · app.js goY)이 지나가는 절마다 enter 가 불려 ① 깊이가 건너뛴 절까지 오르고
     ② 긴 「주요 업무」를 0.8초 넘게 지나가면 본 것(psj_section · reach_work)으로 찍혔다.
     → 누른 순간부터 스크롤이 멈출 때까지 절 판정을 쉬고, 도착한 절 하나만 via 'nav'. 멈춤 = scrollend(되는 브라우저) 또는 마지막 scroll 뒤 0.2초 조용함 —
     둘 다 두 프레임 뒤 scroll 이 또 왔는지 한 번 더 본다(대시보드 데모 3MB 를 읽느라 메인 스레드가 막혀 scroll 이 늦게 와도 중간에서 끝내지 않게).
     누른 뒤 0.3초 안에 scroll 이 없으면(이미 그 자리) 바로, 늦어도 3초. 그사이 사람이 직접 굴리면(휠 · 손가락으로 10px 넘게 끌기 · 스크롤 키) 바로 쉼을 끝내고
     평소대로 — 그 자리부터 지나간 절만 센다(다른 메뉴를 톡 누르는 손가락은 끊지 않음 — 그 누름이 새 이동). 뒤로 · 앞으로 가기(popstate)도 같은 이동.
     스크롤판만 — 장 넘김은 topics.js 가 장마다 tm:nav, 탭형 데모는 화면마다 */
  function navStart() {
    if (DV || view() === 'deck') return;
    if (scrollT) { clearTimeout(scrollT); scrollT = 0; if (!nav) judge(); }   // 누르기 직전에 굴린 것은 누른 자리로 먼저 판정
    nav = 1; navMoved = 0; navFrom = -1; navY = null; navSeq++; navIn = ''; navLoad = false;
    if (secT) { clearTimeout(secT); secT = 0; held = true; }       // 떠나는 절이 아직 0.8초 전이면 남기지 않는다(그 절에 그대로 도착하면 enter 가 다시 건다)
    navArm(300, 3000);
  }
  function navArm(q, cap) {                                         // 멈춤 보기 시작 — q 안에 scroll 이 없으면 끝(이미 그 자리), 늦어도 cap
    clearTimeout(navQ); navQ = setTimeout(navCheck, q);
    clearTimeout(navCap); navCap = setTimeout(navStop, cap);
  }
  function navMove() { navMoved = 1; navSeq++; clearTimeout(navQ); if (!navLoad) navQ = setTimeout(navCheck, 200); }
  function navCheck() {
    var s = navSeq;
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (nav && s === navSeq && !navLoad && !navYet()) navStop(); }); });
  }
  // # 주소로 들어올 때 — 맨 위 그대로인데 # 자리가 45% 줄 아래면 브라우저가 아직 그 자리로 굴리기 전이다(조용해도 끝내지 않고 굴러가기를 기다린다)
  function navYet() {
    if (!navIn || scrollY > 1) return false;
    var t = D.getElementById(navIn);
    return !!t && t.getBoundingClientRect().top > innerHeight * 0.45;
  }
  function navStop() {                                              // 멈춤 — 도착한 절 하나만(그 사이 절은 세지 않는다)
    if (!nav) return;
    // 탭이 숨김이면 끝내지 않는다 — 부드러운 스크롤이 숨김 동안 멈췄다가 돌아와서 이어진다(여기서 끝내면 이어지는 길을 judge 가 다 셌다).
    // 돌아오면 visibilitychange 가 멈춤 보기를 다시 건다(클릭으로 시작한 쉼도 같게)
    if (D.visibilityState === 'hidden') { clearTimeout(navCap); navCap = setTimeout(navStop, 1000); return; }
    nav = 0; navFrom = -1; navIn = ''; navLoad = false; clearTimeout(navQ); clearTimeout(navCap);
    var r = view() !== 'deck' && spot();
    if (r) enter(r[0][r[1]][1], r[1], r[0].length, 'nav');
  }
  function navBreak(e) {                                            // 사람이 직접 굴림 — 쉼을 끝내고 평소대로(이 자리부터 센다)
    if (!nav || !e.isTrusted) return;
    nav = 0; navY = null; navIn = ''; navLoad = false; clearTimeout(navQ); clearTimeout(navCap);
    var r = spot(); navFrom = r ? r[1] : -1;
    onScroll();
  }
  if ('onscrollend' in W) addEventListener('scrollend', function () { if (nav && navMoved) navCheck(); }, { passive: true });
  D.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"],.totop') : null;
    if (a && a.getAttribute('href') !== '#') navStart();
  }, true);
  addEventListener('popstate', navStart);
  addEventListener('wheel', navBreak, { passive: true, capture: true });
  addEventListener('touchstart', function (e) { navY = nav && e.touches[0] ? e.touches[0].clientY : null; }, { passive: true, capture: true });
  addEventListener('touchmove', function (e) { if (navY !== null && e.touches[0] && Math.abs(e.touches[0].clientY - navY) > 10) navBreak(e); }, { passive: true, capture: true });
  addEventListener('keydown', function (e) {
    var t = e.target || {}, tag = t.tagName || '';
    if (nav && /^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| |Spacebar)$/.test(e.key) && !/^(INPUT|TEXTAREA|SELECT)$/.test(tag) && !t.isContentEditable
      && !(e.key === ' ' && tag === 'BUTTON')) navBreak(e);
  }, true);
  /* (2026-12-04 · T-54 ① 보강) # 주소로 바로 들어올 때(이력서 PDF · 채용 사이트 링크의 index.html#p-cp1 · #career, 장 넘김 꼴 #work-3 · #/work/3 은
     mode-toggle.js 가 #work 로 바꾼 뒤 load 때 그 절로) — 브라우저가 그 자리까지 부드럽게 굴러가는 길도 지나간 절로 세지 않게 처음부터 같은 쉼으로 시작한다.
     load 전에는 조용해도 끝내지 않는다(app.js 가 그리는 중 · 느린 망은 load 전에 이미 굴러가 있다 — 헤드리스 느린 3G 실측). load 뒤 0.3초 안에 움직임이 없으면 바로,
     다만 맨 위 그대로인데 # 자리가 아래면 굴러가기를 기다린다(navYet — CPU 가 느리면 load 뒤 0.5 ~ 1.6초에야 시작한다(헤드리스 4배 감속 실측).
     헤드리스에서는 두 프레임 확인만으로도 잡혔지만 더 늦게 굴리는 기기를 위한 안전장치). 늦어도 load 뒤 5초 — 시작 기준이면 느린 망에서 load 전에 끝나고,
     load 전에는 GTM 도 받지 않아 쉼이 길어도 잃는 전송이 없다.
     그사이 사람이 직접 굴리면(휠 · 끌기 · 스크롤 키) 위와 같이 바로 평소대로. 처음 열린 #(entry) 기록은 그대로 */
  if (location.hash.length > 1 && !DV && view() !== 'deck') {
    try { navIn = decodeURIComponent(location.hash.slice(1)); } catch (e) { navIn = location.hash.slice(1); }
    nav = 1; navMoved = 0; navFrom = -1; navSeq++;
    navLoad = D.readyState !== 'complete';
    if (!navLoad) navArm(300, 5000);
  }

  // 장으로 볼 때 — topics.js 가 넘길 때마다 tm:nav, 켤 때 tm:ready (주소 #work · #work-3)
  function deckNow(via) {
    var I = W.TopicsDeck && W.TopicsDeck.info && W.TopicsDeck.info(); if (!I) return;
    var m = /^#([a-z]+)/.exec(location.hash || ''), id = (m ? m[1] : 'intro') + (I.pages > 1 ? '-' + (I.pg + 1) : '');
    enter(id, I.at, I.total, via);
  }
  D.addEventListener('tm:ready', function () { setTimeout(function () { deckNow('start'); }, 0); });
  D.addEventListener('tm:nav', function (e) { deckNow(e.detail && e.detail.via); });
  D.addEventListener('psj:view', function (e) {
    var v = e.detail === 'deck' ? 'deck' : 'scroll';
    push(Object.assign({ event: 'psj_view_change' }, ctx(), { psj_view: v })); once('view', v);   // view 가 쌓여 「deck 을 써 본 세션」
    if (v === 'deck') clarity('event', 'view_deck');                // 스크롤로 되돌리기는 GA4(psj_view_change)에만 — Clarity 이벤트 수 아끼기
    cur = null; setTimeout(function () { if (v === 'deck') deckNow('toggle'); else onScroll(); }, 50);
  });

  // (2026-12-06) 연락처 가리기 ↔ 보기(app.js setShare) — 이후 이벤트의 psj_share 를 바꾼다. psj_ctx(열기)는 다시 넣지 않는다(GA4 psj_open 이 두 번 세지 않게).
  // Clarity share 태그는 쌓이므로(위 설명) on 이 한 번이라도 들어가면 「이 세션에서 가려 본 적 있음」
  // 데이터 영역에는 event 없이 값만 넣는다 — GTM 이 기억한 psj_share(열 때 값)를 바꿔 뒤 이벤트(psj_click · psj_section · psj_leave)에 새 값이 실리게. 태그는 안 돈다
  D.addEventListener('psj:share', function (e) { share = e.detail ? 'on' : 'off'; push({ psj_share: share }); once('share', share); });

  /* ---------- 떠날 때(탭 숨김 · 닫기) — 마지막으로 본 곳 · 깊이 · 머문 시간 ---------- */
  function hidden() {
    var t = now();                                               // 한 시각으로 — 두 시간이 반올림 경계에서 어긋나 절 시간 > 머문 시간이 되지 않게
    if (visAt) { dwell += t - visAt; visAt = 0; }
    // # 주소로 들어와 쉬는 중에 숨김 · 떠남 — 쉼은 그대로 두고(돌아와 이어지는 스크롤도 세지 않게) 지금 자리를 나간 곳으로만 남긴다.
    // 도착 판정(psj_section · Clarity 본 곳)은 하지 않는다(0.8초 규칙) — 깊이는 이 한 곳(1 ÷ 전체)
    if (nav && !cur && !navLoad) {
      var r = view() !== 'deck' && spot(); if (!r) return;
      var id = r[0][r[1]][1], n = r[0].length;
      leaves++;
      clarity('set', 'exit_section', id);
      push({ event: 'psj_leave', psj_section: id, psj_section_index: r[1] + 1, psj_section_total: n, psj_depth: Math.round(100 / n), psj_seen: 1,
        psj_engaged_sec: Math.round(dwell / 1000), psj_section_sec: 0, psj_leave_n: leaves, psj_via: leaveVia(t), psj_view: view() });
      return;
    }
    if (!cur) return;
    if (secAt) { secVis += t - secAt; secAt = 0; }             // 절 시간도 여기서 멈춤 — 돌아오면(visibilitychange) 이어 센다
    leaves++;
    // Clarity 「나간 곳」 — 숨길 때만 넣는다. Clarity 는 pagehide 때 마지막 묶음을 보내며 그때 태그도 싣는다(clarity-js data/upload.ts —
    // 이 파일의 pagehide 듣개가 Clarity 보다 먼저 붙어 먼저 돈다). 탭을 오가면 값이 여럿 — 녹화 끝을 보면 마지막이 진짜 나간 곳
    clarity('set', 'exit_section', cur);
    push({ event: 'psj_leave', psj_section: cur, psj_section_index: curIdx + 1, psj_section_total: curN, psj_depth: depth(), psj_seen: nSeen,
      psj_engaged_sec: Math.round(dwell / 1000), psj_section_sec: secSec(), psj_leave_n: leaves, psj_via: leaveVia(t), psj_view: view() });
  }
  // (2026-12-23) 새 탭으로 여는 링크를 누른 직후 숨은 것은 떠난 게 아니다 — psj_via=newtab 으로 나눈다(보통 나감은 빈 값을 분명히 실어 앞 이벤트의 nav 가 따라가지 않게)
  var newTabAt = 0, leaveVia = function (t) { return newTabAt && t - newTabAt < 1500 ? 'newtab' : ''; };
  D.addEventListener('visibilitychange', function () {
    if (D.visibilityState === 'hidden') { hidden(); newTabAt = 0; return; }
    if (!visAt) visAt = now();
    if (cur && !secAt) secAt = now();
    // 쉬는 중에 돌아옴 — 숨기 전에 걸어 둔 멈춤 확인(두 프레임)은 무르고(navSeq) 이어지는 스크롤을 처음부터 본다 · 멈추면 도착한 절 하나만
    if (nav && !navLoad) { navSeq++; navArm(300, 3000); }
  });
  addEventListener('pagehide', function () { if (D.visibilityState !== 'hidden') hidden(); });

  /* ---------- 누른 것 ---------- */
  // 핵심 행동 — Clarity 녹화 우선(upgrade: 하루 세션이 많아 녹화를 고를 때 이 세션을 남김 · 문서 clarity-api) + 태그 action 으로 쌓음
  var KEY = /^(resume_(view|open|download)|email_(click|copy)|phone_click|demo_(open|newtab))$/;
  var act = function (type, target) {
    push({ event: 'psj_click', psj_click: type, psj_target: target || '', psj_section: cur || '', psj_view: view() });
    if (type === 'print_click') return;                             // Clarity 에는 print 하나로 — 인쇄 창(beforeprint · en 단추 · Ctrl+P)이나 가로 PDF 링크(아래) · GA4 는 둘 다
    clarity('event', type);
    if (KEY.test(type)) { once('action', type); clarity('upgrade', type); }
  };
  D.addEventListener('click', function (e) {
    var t0 = e.target && e.target.closest ? e.target : null; if (!t0) return;
    var el = t0.closest('a,button');
    // (2026-11-30) 데모 안 — 다른 페이지로 가는 링크는 아래 규칙(demo_open · home_open · outbound) 그대로, 나머지 단추 · 탭 · # 링크는 demo_ui.
    // 사람이 누른 것만(isTrusted) — 대시보드 데모의 영상 둘러보기(?video)가 스스로 누르는 클릭은 세지 않는다
    if (demo) {
      var d = t0.closest('button,[role=tab],[data-tab],[data-go],[data-erpv],a[href^="#"]');
      var lk = t0.closest('a[href]');                               // 다른 페이지로 가는 링크 안의 단추도 링크 규칙으로(교차 검증 11-30)
      if (d && !(lk && !/^#/.test(lk.getAttribute('href') || ''))) { if (e.isTrusted) demoUi(d); return; }
      if (lk) el = lk;
    }
    if (!el) return;
    var h = el.getAttribute('href') || '', m;
    if (el.tagName === 'A' && h && !/^#/.test(h) && (el.target === '_blank' || e.ctrlKey || e.metaKey)) {
      newTabAt = now();
      if (framed) { try { W.parent.PSJTrack.newTab(); } catch (err) {} }   // 본판 속 데모(크게 보기)에서 누른 새 탭 — 나감을 보내는 것은 부모 페이지
    }
    // 사이트 안 새 탭(이력서 보기 등)으로 유입 표시 넘기기 — 보낼 때만 · (direct) 여도 덮어써 옛 값이 새 탭에 붙지 않게
    if (live && el.tagName === 'A' && el.target === '_blank' && el.host === location.host) store('localStorage', LAST, JSON.stringify({ s: src, a: angle, t: now() }));
    // (2026-12-07) 본판 「전체 · 요약 PDF」는 미리 만든 가로 PDF 링크(<a> — 인쇄 창 없음, beforeprint 가 안 옴)라 Clarity print 를 여기서. en.html 은 아직 인쇄 단추(beforeprint 가 보냄)
    if (el.id === 'printBtn' || el.id === 'shortBtn') { act('print_click', el.id === 'printBtn' ? 'full' : 'short'); if (el.tagName === 'A') clarity('event', 'print'); return; }
    if (el.id === 'demoNewTab') return act('demo_newtab', (/([a-z]+)-demo\.html/.exec(h) || [])[1]);
    if (/resume-pdf\.html/.test(h)) return act('resume_view');
    if (/\.pdf([?#]|$)/i.test(h)) return act(el.hasAttribute('download') ? 'resume_download' : 'resume_open');
    if ((m = /([a-z]+)-demo\.html/.exec(h))) return act('demo_open', m[1]);
    if (/^mailto:/i.test(h)) return act('email_click');           // 주소는 보내지 않는다
    if (/^tel:/i.test(h)) return act('phone_click');
    if (el.hasAttribute('data-copy')) return act('email_copy');
    if (el.id === 'enBtn' || /(^|\/)en\.html/.test(h)) return act('en_open');
    if (page !== 'home' && (/^\.\/(\?[^#]*)?$/.test(h) || /(^|\/)index\.html/.test(h))) return act('home_open');   // en · 이력서 보기 → 포트폴리오
    if (el.host && el.host !== location.host && /^https?:/i.test(el.href || '')) return act('outbound', el.hostname);
    // (2026-11-28 「UI/UX 개선 자동화」) 화면 안 이동(#링크 — 상단 메뉴 · 레일 · 바로 가기 칩 · 사례 링크)과 화면 제어 단추 — 어떤 장치가 실제로 쓰이는지.
    // GA4 는 기존 psj_click(종류 nav · ui, 대상 = 영문 이름)이라 GTM 을 바꾸지 않는다. Clarity 는 이벤트를 늘리지 않고 태그(nav · ui)로만 쌓는다
    if (el.tagName === 'A' && /^#[A-Za-z]/.test(h)) return ui('nav', h.slice(1));
    // (2026-11-30) 테마 창(app.js wireChrome — 11-28 다크 기본) 안 고르기 — theme_dark · theme_light · theme_system. 창 열기는 아래 theme
    if (el.tagName === 'BUTTON' && el.hasAttribute('data-t') && el.closest('#themePop')) return ui('ui', 'theme_' + el.getAttribute('data-t'));
    // (2026-12-06) 상단 「연락처 가리기 ↔ 보기」(app.js wireShareBtn) — 이 듣개가 먼저(capture) 돌아 누르기 전 상태로 이름을 정한다 · 가린 뒤 알림의 「주소 복사」
    var u = el.tagName !== 'BUTTON' ? '' : el.id === 'shareBtn' ? (root.classList.contains('share-view') ? 'contact_show' : 'contact_hide') : el.classList.contains('sv-copy') ? 'share_link_copy' : el.classList.contains('brief') ? 'brief_copy'   // (2026-12-23) 공유판 「추천 요약 복사」
      : el.id === 'themeBtn' ? 'theme' : el.id === 'labelBtn' ? 'perf_labels' : el.id === 'tableBtn' ? 'perf_table'
      : el.getAttribute('data-view') ? 'perf_view_' + el.getAttribute('data-view') : el.id === 'toolMoreBtn' ? 'tools_more'
      : el.classList.contains('how-tg') ? 'how_toggle' : el.classList.contains('tip-chip') ? 'tip_chip' : el.classList.contains('sk-more') ? 'skills_more'
      : el.classList.contains('pbtn') || el.classList.contains('bigplay') ? 'motion_play' : el.classList.contains('pg-help') ? 'guide'
      // (2026-12-14) 상단 바 · 장 넘김 왼쪽 메뉴 접기 · 펴기(app.js wireMastFold · wireGnbFold) — fold_mast · unfold_mast · fold_gnb · unfold_gnb(누르기 전 상태로)
      : el.hasAttribute('data-fold') ? (el.getAttribute('aria-expanded') === 'true' ? 'fold_' : 'unfold_') + el.getAttribute('data-fold') : '';
    if (u) ui('ui', u);
  }, true);
  // (2026-11-30) 테마 창 「바탕 밝기」 막대 — 손을 뗄 때(change) 한 번: dim_0 어둡게 · dim_1 기본 · dim_2 밝게 · dim_3 더 밝게
  D.addEventListener('change', function (e) { var t = e.target; if (t && t.id === 'tpDim') ui('ui', 'dim_' + t.value); }, true);
  function ui(type, target) {
    target = clean(target); if (!target) return;
    push({ event: 'psj_click', psj_click: type, psj_target: target, psj_section: cur || '', psj_view: view() });
    once(type, target);
  }
  // 데모 안 단추 · 탭 이름(영문만 남김 — 한글 글자는 보내지 않는다): ① 허용한 data-* 만 — 값이 영문 소문자로 시작하는 짧은 낱말일 때
  // (tab · go · erpv · pane 은 값만, sort · view · mode · theme 은 「속성_값」 — sort_qty. t · v 는 숫자 없는 낱말만 — 행 키 · 태그 같은 동적 값을 거름).
  // data-sku · data-goto · data-key · data-q 같은 값 칸(상품 코드 · 검색어)은 쓰지 않는다(교차 검증 11-30)
  // ② aria-controls · id · # 링크 ③ id 가 있는 부모 + 순번(mallbar_2 — 몰 이름처럼 한글 값만 있는 탭) ④ 첫 클래스. 이름이 없으면 세지 않는다
  var DK_VAL = /^(tab|go|erpv|pane)$/, DK_PAIR = /^(sort|view|mode|theme|dash-theme|dmo-theme)$/, DK_WORD = /^(t|v)$/;
  function demoKey(d) {
    for (var i = 0, a = d.attributes; i < a.length; i++) {
      var m = /^data-([a-z][a-z0-9-]*)$/.exec(a[i].name), raw = m ? a[i].value : '';
      if (!m || !(DK_VAL.test(m[1]) || DK_PAIR.test(m[1]) || DK_WORD.test(m[1]))) continue;
      if (!(DK_WORD.test(m[1]) ? /^[a-z][a-z-]{1,19}$/ : /^[a-z][a-z0-9_-]{0,19}$/).test(raw)) continue;
      return DK_PAIR.test(m[1]) ? clean(m[1].replace(/^.*theme$/, 'theme') + '_' + raw) : raw;
    }
    var k = clean(d.getAttribute('aria-controls') || d.id || (d.getAttribute('href') || '').slice(1)); if (k) return k;
    var p = d.parentElement && d.parentElement.closest('[id]');
    if (p && clean(p.id)) return clean(p.id) + '_' + [].indexOf.call(d.parentElement.children, d);
    return clean(d.classList && d.classList[0]);
  }
  function demoUi(d) {
    var k = demoKey(d);
    if (!k) return;
    if (framed) { try { var P = W.parent.PSJTrack; if (P && P.relay) P.relay(demo, k); } catch (e) {} return; }
    ui('demo_ui', k);
  }
  // 대시보드 데모 크게 보기(모달 — app.js openDemo, 링크가 아니라 단추 · 그림에서 연다)
  var modal = D.getElementById('demoModal');
  if (modal && W.MutationObserver) new MutationObserver(function () {
    if (modal.hidden) return;
    setTimeout(function () { var f = D.getElementById('demoFrame'), s = f && (f.getAttribute('src') || ''); act('demo_open', (/([a-z]+)-demo\.html/.exec(s) || [])[1] || 'dashboard'); }, 0);
  }).observe(modal, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('beforeprint', function () { push({ event: 'psj_print', psj_section: cur || '', psj_view: view() }); clarity('event', 'print'); });

  /* ---------- 안내 문구(보낼 때만 · 화면에서만) ---------- */
  function note() {
    if (!live) return;
    var st = D.createElement('style');
    st.textContent = '.trk-note{font-size:12px;line-height:1.5;color:var(--ink-3,#5d6b80);margin:6px 0 0}.trk-note a{color:inherit;text-decoration:underline;text-underline-offset:2px}@media print{.trk-note{display:none!important}}';
    D.head.appendChild(st);
    var en = page === 'en', p = D.createElement(en ? 'span' : 'p'); p.className = 'trk-note';
    // (2026-11-29) 받는 곳(Google · Microsoft) · 화면 재생 · 쿠키를 밝히고 두 회사 개인정보 안내로 잇는다 — innerHTML 없이 조립
    var a = function (label, href) { var l = D.createElement('a'); l.href = href; l.target = '_blank'; l.rel = 'noopener noreferrer'; l.textContent = label; return l; };
    var t = function (s) { return D.createTextNode(s); };
    var MS = 'https://www.microsoft.com/privacy/privacystatement', GG = 'https://policies.google.com/technologies/partner-sites';
    (en ? [t('This site uses Google Analytics and Microsoft Clarity to collect visit data (sections viewed, clicks, session replay; uses cookies) to improve the page; Google and Microsoft receive this data. Privacy: '),
      a('Microsoft', MS), t(' · '), a('Google', GG), t(' · Opt out: add ?notrack to the address.')]
      : [t('읽기 쉽게 고치려고 Google 애널리틱스 · Microsoft Clarity 로 방문 기록(본 화면 · 누른 곳 · 화면 재생, 쿠키 사용)을 모으며 Google · Microsoft 가 이를 받습니다. 개인정보 안내: '),
      a('Microsoft', MS), t(' · '), a('Google', GG), t(' · 빼려면 주소 끝에 ?notrack')]).forEach(function (n) { p.appendChild(n); });
    var host = en ? D.querySelector('.en-foot') : D.querySelector('.foot .shell') || D.querySelector('.rp-end') || D.body;
    if (en && host) { host.appendChild(D.createElement('br')); p.style.display = 'inline-block'; }
    host.appendChild(p);
  }

  /* ---------- GTM 받기 — 페이지가 다 뜬 뒤 한가할 때 ---------- */
  function load() {
    if (!live || load.done) return; load.done = true;
    var s = D.createElement('script'); s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(gtm);
    D.head.appendChild(s);
  }
  function boot() {
    note();
    if (DV) { dvNow('start'); if (!cur) setTimeout(function () { dvNow('start'); }, 1500); }   // 브리핑룸 보기 탭은 스크립트가 늦게 그린다
    else if (view() === 'deck') deckNow('start');
    else if (navLoad) { navLoad = false; navArm(300, 5000); }        // # 주소로 들어와 쉬는 중 — 이제부터 멈춤을 본다(늦어도 5초)
    else if (!nav) onScroll();
    if (W.requestIdleCallback) requestIdleCallback(load, { timeout: 4000 }); else setTimeout(load, 1500);
  }
  if (D.readyState === 'complete') boot(); else addEventListener('load', boot, { once: true });

  // 시험 · 진단용(콘솔에서 PSJTrack.state())
  W.PSJTrack = {
    // 포트폴리오 안 iframe 데모가 누른 단추 · 탭을 넘길 때(같은 출처만 부를 수 있음) — 대상 = 「데모이름_단추」
    newTab: function () { newTabAt = now(); },
    relay: function (name, k) { if (live && clean(name) && clean(k)) ui('demo_ui', clean(name) + '_' + clean(k)); },
    state: function () { return { live: live, framed: framed, gtm: gtm, optout: optout, page: page, view: view(), src: src, angle: angle, share: share, cur: cur, depth: depth(), seen: nSeen, nav: !!nav, entry: entry, clarity: Object.keys(tagged) }; } };
})();
