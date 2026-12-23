/* brief.js — 공고 맞춤 한 장(brief.html · 2026-12-23 시안)
   요건 ↔ 한 일과 숫자 ↔ 근거 링크. 요건 이름만 여기서 적고 문장 · 숫자는 모두 data.js 에서 키로 읽는다 — 숫자를 이 파일에 적지 않는다.
   찾는 키가 data.js 에 없으면 그 줄은 비우고 console.warn(목록은 window.BRIEF.missing). data.js 문구를 바꾼 뒤 이 목록이 빈 배열인지 본다.

   갈래 더하기: ANGLES 에 { label, file, rows } 하나. 첫머리 문장은 data.js angles[갈래] 를 그대로 쓴다. rows 한 줄 =
     req  요건 이름 · ask 공고에서 흔히 쓰는 표현(숫자 없이)
     nums 숫자 칸(세 개까지) · say 한 일(두 줄까지) · ev 근거 링크
   키 쓰는 법
     multi:이름        boardMulti 의 줄(기간까지 들어 있음)
     card:#주소        results.cards 를 to(또는 save 이름)로
     kpi:이름          kpis 의 k
     fact:과제/낱말    projects[과제].facts 중 이름(k)에 낱말이 든 칸
     lead:이름         results.lead.pair(담당 외부몰 매출 · 공헌이익)
     how:과제/핵심어   projects[과제].how 의 <b>핵심어</b> 줄
     job:낱말          현 직장 경력 줄 중 낱말이 든 것
     pillar:이름       pillars[k].p · phase:번호 → phases[n](기간을 앞에 붙임)
     (숫자 칸 끝에 @말 을 붙이면 이름 앞에 그 말을 더한다 — 원래 이름이 카드 안에서만 통하는 칸)
     p:과제            #p-과제 카드 · sec:절 → 본판의 절 */
(function () {
  'use strict';
  var R = window.RESUME, D = document;
  var ANGLES = {
    performance: {
      label: '퍼포먼스 마케팅', file: '퍼포먼스',
      rows: [
        { req: '매체 직접 운영', ask: '쿠팡 · 네이버 등 주요 매체의 세팅과 운영',
          nums: ['multi:쿠팡 1P 로켓', 'multi:쿠팡 윙', 'multi:네이버 GFA'], say: ['pillar:PERFORMANCE'], ev: ['p:cp1', 'p:cp3', 'p:naver'] },
        { req: '효율(ROAS) 개선', ask: '목표 ROAS 관리, 입찰 · 예산 최적화',
          nums: ['card:#perf', 'kpi:전환매출'], say: ['how:cp1/예산 재배분', 'how:naver/정밀 입찰'], ev: ['sec:perf', 'p:cp1'] },
        { req: '예산 규모 확장', ask: '예산을 늘리면서 효율을 지킨 경험',
          nums: ['fact:cp3/전환매출@쿠팡 윙', 'fact:cp3/윙 비중'], say: ['phase:4'], ev: ['sec:perf', 'p:cp3'] },
        { req: '신규 고객 · 키워드', ask: '브랜드 검색에 기대지 않는 신규 유입',
          nums: ['card:#p-brand', 'card:#p-keywords', 'fact:keywords/월 클릭 키워드'], say: ['how:brand/품목 검색어로 확장', 'how:cp3/신규 고객 광고'], ev: ['p:brand', 'p:keywords'] },
        { req: '매출 · 손익 관점', ask: '광고 지표를 넘어 이익까지 보는 판단',
          nums: ['lead:매출', 'lead:공헌이익'], say: ['how:dashboard/수익 기준 ROAS'], ev: ['sec:results'] },
        { req: '데이터 분석 · 자동화', ask: '원본 데이터 분석, 대시보드 · 리포트 구축',
          nums: ['fact:dashboard/한 화면으로', 'fact:dashboard/원본 데이터', 'card:#p-automation'], say: ['how:dashboard/원본 대조 검증'], ev: ['sec:dash', 'p:automation'] },
        { req: '소재 · 전환율(CVR)', ask: '소재 기획과 제작 협업, 랜딩 · 전환 개선',
          nums: [], say: ['how:cp1/전환율 개선', 'job:영상 소재 제작 기준'], ev: ['p:cp1', 'sec:career'] }
      ]
    }
  };
  var SEC = { perf: '성과 추이', results: '주요 성과', dash: '대시보드 · 데모', career: '경력' };

  var missing = [];
  var miss = function (key) { missing.push(key); if (window.console) console.warn('brief: data.js 에서 찾지 못함 — ' + key); return null; };
  var find = function (list, fn) { return (list || []).filter(fn)[0]; };
  var has = function (s, w) { return String(s || '').indexOf(w) >= 0; };
  var bare = function (s) { return String(s || '').replace(/<[^>]+>/g, ''); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var ymd = function (s) { return s.slice(2, 4) + '.' + (+s.slice(5, 7)); };           // 2026-03 → 26.3
  var proj = function (id) { return find(R.projects, function (p) { return p.id === id; }); };
  var title = function (p) { return bare(p.title).split(' — ')[0].replace(/\s*\([^()]*\)\s*$/, ''); };   // 본판 shortTitle 과 같은 규칙(끝 괄호 뺌)

  /* 숫자 칸 → { k 이름, from, v, u, d 변화, s 기준 } */
  var NUM = {
    multi: function (a) { var x = find(R.boardMulti, function (r) { return r[0] === a; });
      return x && { k: x[0] + ' ROAS', from: x[1].toLocaleString('en-US'), v: x[2].toLocaleString('en-US'), u: '%', d: x[3], s: x[4] }; },
    card: function (a) { return find(R.results && R.results.cards, function (c) { return c.to === a || c.save === a; }); },
    kpi: function (a) { var x = find(R.kpis, function (c) { return c.k === a; }); return x && { k: x.k, v: x.v, u: x.u, d: x.d, s: x.s }; },
    fact: function (a) { var i = a.indexOf('/'), p = proj(a.slice(0, i)); return p && find(p.facts, function (f) { return has(f.k, a.slice(i + 1)); }); },
    lead: function (a) { var L = R.results && R.results.lead, x = L && find(L.pair, function (c) { return c.k === a; });
      return x && { k: L.label.split(' · ')[0] + ' ' + x.k, v: x.v, u: x.u, s: L.period }; }
  };
  /* 한 일 → HTML 한 줄 */
  var SAY = {
    how: function (a) { var i = a.indexOf('/'), p = proj(a.slice(0, i)); return p && find(p.how, function (h) { var m = /^<b>(.*?)<\/b>/.exec(h); return m && has(m[1], a.slice(i + 1)); }); },
    job: function (a) { var j = find(R.jobs, function (x) { return x.now; }), out = null;
      ((j && j.groups) || []).forEach(function (g) { out = out || find(g.items, function (t) { return has(bare(t), a); }); }); return out; },
    pillar: function (a) { var x = find(R.pillars, function (p) { return p.k === a; }); return x && x.p; },
    phase: function (a) { var x = find(R.phases, function (p) { return p.n === +a; }); return x && '<b>' + ymd(x.from) + ' – ' + ymd(x.to) + ' ' + x.t + '</b> ' + x.d; }
  };
  var EV = {
    p: function (a) { var p = proj(a); return p && ['p-' + a, title(p)]; },
    sec: function (a) { return SEC[a] && [a, SEC[a]]; }
  };
  var get = function (table, key) {
    var i = key.indexOf(':'), at = key.split('@'), fn = table[key.slice(0, i)], v = null;
    try { v = fn && fn(at[0].slice(i + 1)); } catch (e) { v = null; }
    if (v && at[1]) v = Object.assign({}, v, { k: at[1] + ' ' + v.k });
    return v || miss(key);
  };
  var all = function (table, keys) { return (keys || []).map(function (k) { return get(table, k); }).filter(Boolean); };

  var unit = function (v, u) { return u ? v + '<small>' + u + '</small>' : v; };
  var num = function (n) {
    var m = !n.d && /^(.*?)\s*\(([^()]*절감)\)$/.exec(n.k), k = m ? m[1] : n.k, d = m ? m[2] : bare(n.d);   // 「전환매출 (… 절감)」은 괄호를 둘째 줄로
    var tag = d && d.length <= 9 ? ' <b>' + d + '</b>' : '';                            // 짧은 변화(+370%p · 2.3배)는 이름 옆, 긴 풀이는 아래 줄
    return '<div class="bf-n"><dt>' + k + tag + '</dt><dd class="v">' + (n.from ? '<span class="from">' + n.from + (n.u || '') + ' →</span> ' : '') + unit(n.v, n.u) + '</dd>' +
      (d && !tag ? '<dd class="s"><b>' + d + '</b></dd>' : '') + (n.s ? '<dd class="s">' + n.s + '</dd>' : '') + '</div>';
  };
  var row = function (r) {
    var n = all(NUM, r.nums), s = all(SAY, r.say), e = all(EV, r.ev);
    if (!n.length && !s.length) return '';                                              // 채울 것이 하나도 없는 요건은 줄째 뺀다
    return '<li class="bf-row"><div class="bf-req"><h2>' + esc(r.req) + '</h2><p>' + esc(r.ask) + '</p></div><div class="bf-did">' +
      (n.length ? '<dl class="bf-nums">' + n.map(num).join('') + '</dl>' : '') +
      (s.length ? '<ul class="bf-say">' + s.map(function (t) { return '<li>' + t.replace(/^(<b>[^<]*<\/b>) — /, '$1 ').replace(/ → /g, '\u00a0→\u00a0') + '</li>'; }).join('') + '</ul>' : '') + '</div>' +
      '<ul class="bf-ev" aria-label="' + esc(r.req) + ' 근거">' + e.map(function (x) { return '<li><a href="./?share#' + x[0] + '">' + x[1] + '</a></li>'; }).join('') + '</ul></li>';
  };

  /* 경력 N년 N개월 — 본판 paintPeriods 와 같은 셈(jobs 구간 합 · 오늘이 속한 달까지) */
  var months = function () {
    var ym = function (s) { return +s.slice(0, 4) * 12 + +s.slice(5, 7); }, t = new Date(), now = t.getFullYear() * 12 + t.getMonth() + 1, n = 0;
    (R.jobs || []).forEach(function (j) { n += (j.to ? ym(j.to) : now) - ym(j.from) + 1; });
    return Math.floor(n / 12) + '년' + (n % 12 ? ' ' + n % 12 + '개월' : '');
  };
  var dl = function (list) { return '<dl>' + list.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>'; };

  function draw() {
    var q = (/[?&]for=([a-z]+)/.exec(location.search) || [])[1], id = Object.prototype.hasOwnProperty.call(ANGLES, q) ? q : 'performance', A = ANGLES[id];
    var T = (R.angles || {})[id] || miss('angles.' + id) || R.profile, F = R.facts || {}, now = find(R.jobs, function (j) { return j.now; }) || {};
    var lead = (R.results && R.results.lead) || {};
    D.getElementById('brief').innerHTML =
      '<header class="bf-top"><div class="bf-id"><p class="bf-who"><b>' + R.profile.name + '</b><span>지원 직무 ' + A.label + '</span><span>경력 ' + months() + '</span><span>' + now.co + ' ' + now.role + '</span></p>' +
      '<h1>' + T.thesis.replace('<br>', ' <br>') + '</h1></div>' +
      '<div class="bf-acts"><button type="button" class="bf-btn" id="bfPrint">PDF로 저장</button><a class="bf-btn main" href="./?share">전체 포트폴리오</a></div></header>' +
      '<div class="bf-cols" aria-hidden="true"><span>공고 요건</span><span>한 일과 숫자</span><span>근거(포트폴리오)</span></div>' +
      '<ol class="bf-rows">' + A.rows.map(row).join('') + '</ol>' +
      '<div class="bf-more"><section><h2>경력</h2>' + dl((R.jobs || []).map(function (j) {
        return [j.from.replace('-', '.') + ' – ' + (j.to ? j.to.replace('-', '.') : '현재'), '<b>' + (j.gantt || j.co) + '</b> ' + j.role]; })) + '</section>' +
      '<section><h2>희망 조건 · 자격</h2>' + dl((F.seeking || []).concat([['자격', (F.certs || []).map(function (c) { return c[0]; }).join(' · ')]])) + '</section></div>';
    D.getElementById('briefFoot').innerHTML =
      '<p>기준 ' + R.config.asOf.slice(0, 7).replace('-', '.') + ' · ROAS = ' + R.config.basis + ', VAT · 몰 수수료 차감 전. ' + String(lead.note || '').split(' 시장 = ')[0] + '</p>' +
      '<p>연락처 제외판입니다. 연락은 담당자를 통해 부탁드립니다. 전체 근거 <a href="./?share">sjpark-growth.github.io/?share</a></p>';
    var t0 = D.title = '박성준 · ' + A.label + ' 공고 맞춤 한 장', t = new Date();
    window.addEventListener('beforeprint', function () { D.title = '박성준_공고맞춤_' + A.file + '_' + t.getFullYear() + String(t.getMonth() + 1).padStart(2, '0'); });   // 저장되는 PDF 파일 이름
    window.addEventListener('afterprint', function () { D.title = t0; });
    D.getElementById('bfPrint').addEventListener('click', function () { window.print(); });
    window.BRIEF = { angle: id, angles: Object.keys(ANGLES), missing: missing };
  }
  if (R) draw(); else miss('RESUME');
})();
