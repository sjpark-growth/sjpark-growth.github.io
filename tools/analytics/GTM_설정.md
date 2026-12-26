# 방문 흐름 · 이탈 분석 — GTM + GA4 + Clarity 설정 (2026-11-25)

사이트 쪽은 `assets/track.js` 가 이벤트를 `dataLayer` 에만 넣는다. 어디로 보낼지는 GTM 에서 정한다.
**`track.js` 의 `GTM_ID` 가 비어 있는 동안에는 외부 요청이 없다.**

## 0. 만든 것 (2026-11-25)

| 도구 | ID | 계정 · 이름 |
|---|---|---|
| GTM | `GTM-P9NRDTDV` (계정 6407836635 · 컨테이너 288652423) | 계정 sjpark-growth · 컨테이너 sjpark-growth.github.io · 게시본 **버전 10** 「v10 · 2026-11-29 · psj 이벤트에 psj_entry」(2026-11-29 밤 GTM API 로 확인 · 태그 4 · 트리거 3 · 변수 18 · 그 전 v9 「v9 · 2026-11-29 · psj_site · psj_entry · 효과 없는 구성 정리」 · v8 「미리보기 Clarity 예외 · ?src 세션 소스 · 시험 debug_mode」 · v7 「v7 맥락은 psj_open 이벤트로 · page_view 는 기본」 — 처음 게시는 버전 2 「v1 방문 흐름 분석」) |
| GA4 | 측정 ID `G-D1KF2MWKJW` · 스트림 16410100727 | 계정 sjpark-growth · 속성 sjpark-growth portfolio(대한민국 시간) · 데이터 공유 4개 모두 끔 · 「브라우저 기록 기반 페이지 변경」 끔 |
| Clarity | `zizzedwvba` | 프로젝트 sjpark-growth portfolio |

GTM 컨테이너 설정은 `gtm-container.json`(이 폴더)을 「관리자 → 컨테이너 가져오기 → 병합」으로 넣었다 — 다시 만들 때도 이 파일. 아래 1~3 은 손으로 할 때의 설명이다.
(2026-11-27 · 2026-11-29 v8 로 다시 만듦) 이 파일은 게시본을 GTM API(읽기 전용 서비스 계정 — 컨테이너 사용자 관리 「읽기」)로 받아 작업 폴더 도구 `gtm_export.py` 로 옮긴 판이다 — 계정 메일 · 로그인 주소 · 지문(fingerprint)은 빼고, 메일 꼴 값이 있으면 쓰지 않는다. 게시본을 바꾸면 이 파일도 같은 도구로 다시 만든다(매일 점검 「저장소 사본 ↔ 게시본」 — 게시본을 gtm_export 규칙으로 정리한 값 = 사본(전체 비교)이 어긋나면 ✕ · API 로 게시본을 못 읽은 날만 태그 수 비교(확인 필요). 같은 블록에 「게시 안 한 변경(작업공간 변경 · 만들고 게시 안 한 버전)」 · 「debug_mode 는 qa 변수로만(debug_mode 가 게시본에 있을 때)」 줄 — 2026-11-29).

**(2026-11-29 밤) v10 게시(본인 「둘 다 진행」)** — 「GA4 이벤트 — psj」 매개변수 표에 psj_entry = {{psj_entry}} 한 행(v9 는 psj_open 표에만 있어 이력서 보기 · 메일 · 전화가 들어온 곳과 안 이어졌다). 확인(게시 직후 · GA4 · Clarity 수집 요청을 가로채 막은 헤드리스, `#p-cp1` 로 열기): psj_open · psj_section · psj_click(nav) · psj_leave 모두 ep.psj_entry=p-cp1 · ep.psj_site=main, Clarity 정상. 되돌리기: 버전 9 다시 게시.

(아래는 v9 기록) **(2026-11-29) v9 게시(본인 「A로 정리」 · 「한 벌로 공유」 · 「진행」)** — ① v8 의 Google 태그 구성 3행(campaign_source · campaign_medium · debug_mode)과 그것만 쓰던 맞춤 JS 변수 3개를 뺐다: Tag Assistant 로 보니 변수 · 태그 값은 정상인데 **Google 태그의 「구성 설정」 · 「공유 이벤트 설정」 표 값이 GA4 요청에 아예 실리지 않았다**(시험 상수까지 — 이유 미확정, GA4 쪽 연결 Google 태그와의 관계로 추정). GA4 이벤트 태그의 매개변수 표는 실린다 — **새 매개변수는 이벤트 태그 표에 넣는다.** ?src 지원처는 psj_src · 새 utm 링크 규칙(7절)으로 본다. ② 데이터 영역 변수 psj_site · psj_entry → 「GA4 psj_open — 페이지 맥락」 표에 psj_site · psj_entry, 「GA4 이벤트 — psj」 표에 psj_site. 계획의 「이벤트 설정 변수 하나로 묶기」는 ①을 본 뒤라 하지 않았다. 확인(게시 직후 · 수집 막은 헤드리스): psj_open 에 psj_site=main · psj_entry=p-cp1, psj_section 에 psj_site=main, 기존 매개변수 그대로, Clarity 정상. 되돌리기: 버전 8 다시 게시.

(아래는 v8 기록) **(2026-11-29) v8 게시(본인 「그대로 진행」)** — Tag Assistant 미리보기는 새 창을 여러 개 띄워 건너뛰고, 게시 직후 수집 요청을 막은 헤드리스 · 읽기 전용 API 로 확인했다. 확인됨: Clarity 태그 실행 트리거 그대로 + 예외 트리거 · 내장 변수 debugMode(API) · 일반 방문에 디버그 표시 없음 · Clarity 스크립트 정상 요청. **확인 안 됨(원인 조사 중)**: `?src` 시험 방문의 page_view 에 campaign_source(cs) · debug_mode(_dbg) 가 실리지 않았다 — 변수 값은 페이지에서 맞게 나오고, 같은 값을 이벤트에 직접 실으면 cs 가 붙는다. 해가 없어(일반 방문 그대로) v8 은 둔다. 바뀐 것: 기본 제공 변수 Debug Mode 켬 · 트리거 「예외 — 미리보기(Debug Mode)」(초기화 · 일부 초기화 이벤트 · {{Debug Mode}} 같음 true) → Microsoft Clarity 태그의 예외(실행 트리거 Initialization - All Pages 는 그대로) · 맞춤 JS 변수 3개(CJS - src landing · CJS - src medium · CJS - qa debug) · Google 태그 구성 매개변수 3행(campaign_source · campaign_medium · debug_mode). 게시하면 미리보기에서 Clarity 는 차단됨이 정상이다 — Clarity 태그를 고칠 때는 게시 뒤 공개 gtm.js · clarity.ms 요청으로 확인한다. debug_mode 는 시험 방문(작업 폴더 문서의 시험 표시)일 때만 true, 그 밖에는 칸 자체가 없어야 한다(「undefined」 글자가 실려 가면 모든 방문이 디버그로 표시되니 바로 v7 재게시). 되돌리기: 버전 7 다시 게시. 그 다음 v9(psj_entry 데이터 영역 변수 · 이벤트 설정 변수 「psj 매개변수」)는 v8 게시 · 사본 갱신 뒤.

**재점검 (2026-11-25 밤)** — 공개 3쪽(index · en · resume-pdf) track.js 포함 · 공개 track.js = 저장소 · GTM 게시본 v2 에 GA4 · Clarity · psj 트리거 있음. GA4 스트림 「최근 48시간 동안 수신」, Clarity 「세션 0 · 봇 세션 3 제외」(헤드리스 점검 방문 — 봇 감지 켜짐이라 정상). 이때 더한 것:
- GA4 이벤트 데이터 보관 2개월 → **14개월**(탐색 · 유입경로 보고서가 2개월까지만 거슬러 올라가서).
- GA4 맞춤 이벤트 4개 + **키 이벤트**(값 없음 · 이벤트당 한 번, 소스 매개변수 복사): `resume_download`(psj_click = resume_download) · `resume_view`(= resume_view) · `contact_email`(psj_click 포함 email_ — 클릭 · 복사) · `contact_phone`(= phone_click). 이벤트 목록 「주요 이벤트」 탭에는 데이터가 들어온 뒤 뜬다.
- GA4 화면이 바뀌어 조건식 맞춤 이벤트는 「이벤트 → 커스텀 구성 → 맞춤 이벤트 → 만들기 → (URL 칸 아래) 옵션 더 보기」에 있다. 「이벤트 만들기」 첫 화면은 URL 조건만 된다.
- Clarity–GA4 통합 **연결됨**(같은 날 본인 「연동 진행」 — Google 권한(애널리틱스 관리 요소 수정 · 데이터 보기)은 본인이 승인, Clarity 설정 → 통합 「연결됨 · sjpark-growth portfolio · 활성」). Clarity 는 재생 URL 을 GA4 로 보내지 않는다(공식 ga4-integration 문서 2025-12 갱신판 · 2026-11-29 확인 — 고유값이 너무 많은 행이라서). 그래서 GA4 맞춤 측정기준에 Clarity 항목이 없는 것이 지금 동작이다. FAQ 의 「Clarity Playback URL(세션 범위)」 안내는 GA4 이전(UA) 때 것으로 보인다. 통합은 Clarity 화면 안에서 GA4 숫자를 보는 용도이고, GA4 세그먼트는 지원하지 않는다. 녹화는 Clarity 필터(action · section · exit_section)로 연다(근거: learn.microsoft.com/clarity/third-party-integrations/ga4-integration · learn.microsoft.com/clarity/faq). 끊기는 Clarity 설정 → 설정(Setup) → Google Analytics integration → 연결 끊기(2026-11-29 확인: 연결됨 · 활성 · 스트림 sjpark-growth.github.io).

## 1. 계정 · ID 만들기 (본인)

| 도구 | 만드는 것 | 받는 ID |
|---|---|---|
| Google 태그 관리자 (tagmanager.google.com) | 계정 → 컨테이너(웹, `sjpark-growth.github.io`) | `GTM-XXXXXXX` |
| Google 애널리틱스 (analytics.google.com) | 속성 → 웹 데이터 스트림(`https://sjpark-growth.github.io`) | `G-XXXXXXXXXX` |
| Microsoft Clarity (clarity.microsoft.com) | 새 프로젝트(같은 주소) | 영문 · 숫자 10자 안팎 |

GA4 데이터 스트림 → 향상된 측정 → **페이지 조회 → 고급 설정 → 「브라우저 기록 이벤트 기반 페이지 변경」 끄기**.
장 넘김은 넘길 때마다 주소(`#work-3`)를 바꾸므로 켜 두면 page_view 가 장마다 쌓인다. 장 · 절은 `psj_section` 으로 따로 받는다.

## 2. GTM — 변수 (데이터 영역 변수, 버전 2 부터 v7 까지 같은 16개)

이름 그대로 만든다: `psj_page` `psj_view` `psj_angle` `psj_share` `psj_src` `psj_section` `psj_section_index` `psj_section_total`
`psj_depth` `psj_via` `psj_seen` `psj_engaged_sec` `psj_section_sec` `psj_leave_n` `psj_click` `psj_target`

## 3. GTM — 태그 · 트리거

게시본 v7 기준(2026-11-27). 버전 2 까지는 Google 태그의 구성 매개변수로 맥락(`psj_page` …)을 모든 이벤트에 실었는데, v7 은 Google 태그를 태그 ID 만 두고(page_view 는 기본 그대로) 맥락을 `psj_open` 이벤트 하나로 따로 보낸다.

1. **Google 태그 「Google 태그 — GA4」** — 태그 ID `G-XXXXXXXXXX`, 트리거 「Initialization - All Pages」. 구성 매개변수 없음.
2. **GA4 이벤트 「GA4 psj_open — 페이지 맥락」** — 측정 ID 같음, 이벤트 이름 `psj_open`,
   트리거 「psj 맥락 (psj_ctx)」 = 맞춤 이벤트 · 이벤트 이름 `psj_ctx` 와 같음. 이벤트 매개변수: 2 의 변수 전부.
3. **GA4 이벤트 「GA4 이벤트 — psj」** — 측정 ID 같음, 이벤트 이름 `{{Event}}`,
   트리거 「psj 이벤트」 = 맞춤 이벤트 · 정규식 사용 `^psj_(section|leave|click|print|view_change)$`.
   이벤트 매개변수: 2 의 변수 전부(값이 없는 것은 비어서 간다 — 괜찮다).
4. **맞춤 HTML 「Microsoft Clarity」** — Clarity 설정 → 설치에 나오는 **공식 코드 그대로**, 트리거 「Initialization - All Pages」.
   공식 코드는 `window.clarity` 대기열을 이어받으므로 `track.js` 가 먼저 넣은 태그(`set`) · 이벤트가 사라지지 않는다. 대기열을 새로 만드는 다른 코드로 바꾸지 않는다.
5. 미리보기(Tag Assistant)로 공개 주소를 열어 네 태그가 뜨는지 본 뒤 **제출(게시)**.

## 4. GA4 · Clarity 정리

- GA4 관리 → 맞춤 정의
  - 측정기준(이벤트 범위): `psj_section` `psj_click` `psj_target` `psj_view` `psj_src` `psj_angle` `psj_share` `psj_page` `psj_via` (+ 2026-11-29 `psj_leave_n` · `psj_site` · `psj_entry` — 아래)
  - 측정항목: `psj_depth`(표준) · `psj_engaged_sec` · `psj_section_sec`(단위 초)
- GA4 관리 → 이벤트 → 커스텀 구성 → 맞춤 이벤트 → 만들기 → 옵션 더 보기: `event_name` = `psj_click` 이고 `psj_click` = `resume_download` → 새 이벤트 `resume_download`, 키 이벤트로 표시(이메일 · 전화 · 이력서 보기도 같은 방법 — 2026-11-25 만듦, 위 0 절).
- Clarity 설정에서 GA4 연결(있으면) — 두 쪽 세션을 잇는다(메뉴 이름은 `미검증`). 가림(masking)은 기본값 그대로.
- **(2026-11-29 설정 고도화 — 작업 폴더 계획 plan-20261129-settings.json)**
  - 맞춤 측정기준 「탭 숨김 차례」(psj_leave_n · 이벤트 범위) · 맞춤 측정항목 「거친 곳 수」(psj_seen · 표준) 등록 — 측정기준 10개 · 측정항목 4개. 그 전 기간 값은 없으니 등록 전후를 이어 비교하지 않는다.
  - (같은 날 밤 · GTM v9 뒤) 맞춤 측정기준 「사이트」(psj_site) · 「들어온 곳」(psj_entry) 등록(이벤트 범위) — **측정기준 12개**. 소급되지 않아 그 전 이벤트는 (not set). psj_entry 는 장 넘김 꼴 주소를 바꾼 뒤의 값(스크롤판으로 열릴 때 mode-toggle.js 가 track.js 보다 먼저 바꿈 — `#work-3` · `#/work/3` → `work` · `#intro` → `top`. 장 넘김이 켜진 채 열리면 `work-3` 그대로. 허용 목록 밖은 `other` · # 없으면 `top` · 포트폴리오 첫 페이지 밖은 `(na)`)이고 v9 에서는 「GA4 psj_open」 표에만 있었고, **v10(같은 날 밤 본인 「진행」)부터 「GA4 이벤트 — psj」 표에도 있어** 이력서 보기 · 메일 · 전화를 들어온 곳별로 셀 수 있다(그 전 핵심 행동은 (not set)). 유입·이탈 대시보드는 「들어온 곳(#)」 칸 · 점검 줄 「들어온 곳(psj_entry)」 「사이트 구분(psj_site)」으로 본다(이 속성에 main 말고 다른 사이트가 섞이면 「확인 필요」).
  - 데이터 필터 2개 **테스트 상태**로 만듦: 「Developer Traffic」(개발자 트래픽 · 제외) · 「Own Host Only」(웹 호스트 이름 · 포함만 · 정확히 일치 sjpark-growth.github.io). 기존 「Internal Traffic」(테스트 · 규칙 없음)은 그대로. 활성으로 바꾸는 것은 조건(36~48시간 뒤 확인)을 채운 뒤 본인 승인으로.
    **2026-12-05 두 필터 「활성」**(본인 승인 · Data API 로 조건 확인 — Developer Traffic 표시 21개 모두 Tag Assistant 미리보기 · 일반 방문엔 안 붙음, 공개 gtm.js 에 debug_mode 설정 행 없음 / Own Host Only 11-29 이후 공개 호스트 이벤트 94개 100% 표시 · 호스트 1개). 활성으로 걸러진 데이터는 되살릴 수 없다. 그 주 앞뒤 비교는 「정의 바뀜」. 활성 뒤 GTM 에서 debug_mode 를 건드릴 일이 생기면 먼저 Developer Traffic 을 테스트로 되돌린다.
  - 채널 그룹 「채용 유입」(채널 17개, 위에서부터: ①시험 ②기타 채용 사이트 ③원티드 ④사람인 ⑤잡코리아 ⑥리멤버 ⑦잡플래닛 ⑧캐치 ⑨인크루트 ⑩링크드인 ⑪헤드헌터 ⑫카카오톡 ⑬메일 ⑭「검색 · 포털(기본 분류)」 ⑮「직접 · 출처 없음」 ⑯「기타 추천 · 소셜」 ⑰「그 밖(기본 분류)」 — ①~⑫ 세션 소스 정규식, ⑬ 매체 email 또는 소스 정규식, ⑭~⑰ 기본 채널 그룹 기준 · ⑰ 은 .* 라 분류 안 됨이 없다. **2026-12-06 바꿈**(본인 「진행해줘」 — 채용 사이트 포트폴리오 칸 utm 교체 뒤): ⑨인크루트 새로 만듦(소스 정규식 `^(incruit|(.+\.)?incruit\.com)$`, 캐치 아래) · ②기타 채용 사이트 정규식에서 incruit 를 뺌(`^.*(rocketpunch|jumpit|peoplenjob).*$`) — 그 전 인크루트 방문은 ②에 들어갔고, 지난 기간도 다시 계산된다. 나머지 15개 규칙 · 주 채널 지정 그대로(읽기 전용 API 로 바꾼 뒤 확인)) · **주 채널 그룹 = 채용 유입(2026-11-29 지정 · 그 전 기간의 주 채널 값은 기본 분류)**. 「채용 유입」은 리퍼러 · utm_source · (GTM v8 게시 뒤) ?src 기준이고, 카카오톡처럼 리퍼러가 없는 방문은 직접으로 셀 수 있다. 지원처 공식 숫자는 psj_src(srcs). 정규식을 고칠 때는 지우지 말고 편집하고(삭제는 되돌릴 수 없음) 날짜 · 바꾼 줄을 여기 적는다(매일 점검이 규칙 지문으로 바뀐 날을 알린다 · 지난 기간 숫자도 다시 계산됨). 대시보드 「채용 유입 채널」(channels_recruit)은 세션 소스 · 참조 · utm 기준이라 ?src 기준 지원처 표와 다르다. 확인(읽기 전용 API · 11-29): 16채널 차례 그대로 · 11-26 이후 세션 합이 기본 채널 그룹 합과 같음 · 지금 세션은 모두 「직접 · 출처 없음」.

## 5. 사이트에 ID 넣고 게시

`assets/track.js` 맨 위 `var GTM_ID = '';` → `'GTM-XXXXXXX'` → resume-publish 절차(점검 3종 → 커밋 → push 는 본인 승인).
GTM 은 **공개 주소에서만** 받는다(로컬 · 워크트리 · 아티팩트 · 자동 점검(webdriver) · 추적 거부(DNT/GPC)는 받지 않음).
도메인을 바꾸면 GA4 데이터 필터 「Own Host Only」 · 작업 폴더 extras.py · insights.py 의 SITE_HOST · Clarity 퍼널 1단계 정규식을 먼저 고친다(안 고치면 그날부터 0). Own Host Only 는 2026-12-05 부터 **활성**(24~36시간 뒤 적용) — 도메인을 바꾸기 전에 이 필터부터 고친다, 잊으면 그날부터 GA4 가 0.

## 6. 본인 방문 빼기

브라우저마다 한 번 `https://sjpark-growth.github.io/?notrack` 으로 연다 — PC 크롬 · 휴대폰 브라우저 · **카카오톡 안 브라우저 따로**.
그 브라우저는 계속 빠진다(되돌리기 `?notrack=0`). 지금 상태는 콘솔 `PSJTrack.state()` 의 `live`.
공개 주소 점검은 Tag Assistant 로 — GA4 에는 개발자 트래픽으로 표시된다. 「Developer Traffic」 필터를 활성으로 바꾼 뒤(2026-12-05 부터 — 그 전 기간 11-26~ 에는 남아 있다)에는 DebugView 로만 보이고 보고서 · Data API · 대시보드에는 안 나온다. 미리보기 없이 시험 표시만 붙여 연 방문은 이 필터로 안 걸러진다(시험 방문 표시 · 링크는 작업 폴더 문서 참조). 대시보드(작업 폴더 ga4_pull)는 2026-11-29 부터 시험 방문을 세션 · 방문자 · 페이지뷰 단위로도 뺀다.

## 7. 지원처별 링크

`?src=` 에 영문 · 숫자 · `_` `-` 만(40자) — 사람 이름 · 회사 실명 · 메일은 넣지 않는다(코드로).
(2026-12-23) PDF 속 링크: `src=pdf_full`(전체 가로 PDF) · `src=pdf_short`(요약 가로 PDF) — `make-pdf-deck.js` 가 붙인다 · `src=resume_pdf`(이력서 PDF).
예: `?src=wanted` · `?src=saramin` · `?src=jobkorea` · `?src=remember` · `?src=hh01`(헤드헌터는 번호로, 대응표는 내 메모에).
다른 표시와 같이: `?for=performance&src=wanted` · `?share&src=hh01`. `utm_source` 도 같은 칸으로 읽는다. 한 번 들어오면 그 탭에서는 이어 간다 — (2026-11-29) 사이트 안에서 연 새 탭(이력서 보기)까지 30분 안이면 이어 감(localStorage `psj-src-last` · 추적 거부 · 본인 브라우저에서는 쓰지 않음). `?for` 도 같은 규칙.

**(2026-11-29) 새로 만드는 지원 링크 규칙** — 이미 올린 `?src` 링크는 그대로 둔다. 채용 사이트 포트폴리오 칸은 2026-12-06 본인 결정으로 이 꼴로 바꿨다(사이트마다 전용 링크 칸만 — 소개 · 자기소개서 본문 속 주소 글자는 그대로).
- 꼴: `?utm_source=<코드>&utm_medium=referral`. 코드: wanted · saramin · jobkorea · remember · linkedin · jobplanet · catch · incruit · hh01 · kakao(jobplanet · catch · incruit 는 2026-12-06 더함).
- 공고가 여럿이면 `&utm_campaign=c01` 처럼 뜻 없는 일련 코드. 실제 공고 번호 · URL 조각 · 회사명 · 약칭은 쓰지 않는다(대응은 본인 비공개 메모에만). 세 값 모두 영문 소문자 · 숫자 · _ - 40자 — utm_campaign 은 track.js 가 깎지 않고 GA4 · Clarity 에 그대로 들어간다.
- `#` 은 맨 끝: `?for=performance&utm_source=wanted&utm_medium=referral#p-cp1` · 공유판 `?share&utm_source=hh01&utm_medium=referral`.
- 한 링크에 `?src` 와 `utm_source` 를 같이 쓰지 않는다(track.js 가 src 를 먼저 읽어 psj_src 와 GA4 세션 소스가 어긋난다).
- linkedin(아마 kakao 도)은 매체가 referral 이어도 GA4 기본 채널이 Organic Social 이 된다. naver · daum · google · bing 은 Organic Search 로 묶이므로 검색엔진 이름은 코드로 쓰지 않는다. 지원처 기준 표는 psj_src(srcs)이고 세션 소스 표는 참고다.
- 같은 지원처가 세션 소스 표에서 세 줄로 갈라질 수 있다: 옛 리퍼러 · 옛 ?src(GTM v8 전에는 직접) · 새 utm. 「직접이 줄고 추천이 늘었다」를 개선으로 읽지 않는다. utm 링크를 처음 뿌린 날 · GTM v8 게시일을 여기 적는다 — **utm 링크를 처음 뿌린 날 2026-12-06 새벽**(saramin · wanted · jobkorea · catch · jobplanet · incruit · remember 의 포트폴리오 칸. 원티드 갈래 이력서는 `?for=<갈래>&utm_source=wanted&utm_medium=referral`). GTM v8 게시일은 아직 안 적음.
- 시험 방문 링크는 작업 폴더 문서의 규칙대로 — 대시보드는 세션 · 방문자 단위로도 뺀다(2026-11-29~).
- (v8 에서 시도 → v9 에서 뺌, 0절) `?src` 만 붙은 방문을 GA4 세션 소스로도 넣으려 했으나 Google 태그 설정 표가 요청에 실리지 않아 효과가 없었다 — 세션 소스로 나누려면 utm 링크를 쓴다. 옛 설명:(Google 태그 campaign_source · campaign_medium = 맞춤 JS 변수 — utm_source 가 함께 있으면 덮지 않음).

## 8. 보내는 이벤트

| 이벤트 | 언제 | 주요 매개변수 |
|---|---|---|
| `psj_ctx` | 페이지 열 때(GA4 에는 GTM v7 이 `psj_open` 이벤트로 보냄 — 3절 2) | `psj_page` home · en · resume_pdf · (2026-11-30) 데모를 직접 열면 `demo_dashboard` · `demo_briefing` · `demo_stock` · `demo_guide` · `demo_insight` · `demo_pmc`(포트폴리오 안 iframe 으로 열린 데모는 GTM 을 받지 않아 이 값이 없다 — 아래 psj_click demo_ui), `psj_view` scroll · deck · page, `psj_angle`, `psj_share` on · off, `psj_src` |
| `psj_section` | 한 절(스크롤) · 한 장(장 넘김)에 **0.8초 넘게** 머물 때 | `psj_section`(스크롤 intro · summary · results · dash · xdash · perf · growth · work · pillars · career · beliefs · contact / 장 넘김 `work-3` 처럼 주제-장 / en 은 h2 id / 이력서 보기 p1~p7 / (2026-11-30) 데모 — 탭형은 지금 화면: 대시보드 화면 6개 `main` · `go-kpi`(기간 · 매체 · 운영) · `go-trend`(추이 · 페이스) · `go-daily` · `go-prod` · `go-camp`, 브리핑룸 몰 탭 `mall0`~`mall6`, 쇼핑 인사이트 탭 `cpprem` · `kw` · `expand` … 16개 — 깊이 = 본 화면 수 ÷ 전체, 사람이 누른 뒤 바뀐 화면만 / 스크롤형은 `top` + 절 id: 판매가 트래커 `overview` · `issues` · `sku` · `changes` · `pkg` · `collect`, 설명서 `pick` · `common` · `screens` · `terms`, 재고 `boardtitle`), `psj_section_index` · `_total`, `psj_depth`(본 곳 비율 % = 본 곳 수 ÷ 전체 — 2026-12-04 부터. 메뉴 · 레일 · #링크 · 맨 위로로 건너뛴 사이 절은 세지 않는다(# 주소로 바로 들어올 때 그 자리까지 굴러가는 길도 — 도착한 곳만). 그 전은 「가장 깊이 간 차례 ÷ 전체」라 메뉴로 「경력」만 가도 83% — 그 전 기간과 평균을 이어 비교하지 않는다), `psj_via`(scroll · wheel · key · drag · swipe … · 2026-12-04 부터 `nav` = 스크롤판에서 메뉴 · 레일 · #링크 · 맨 위로 · 뒤로 가기로 옮겨 가 도착한 곳 · # 주소로 들어와 도착한 곳) |
| `psj_leave` | 탭을 숨기거나 닫을 때(다시 돌아오면 또 생김 — `psj_leave_n`) | (2026-12-24 부터) `psj_via` = `newtab`(새 탭 링크를 누르고 1.5초 안에 숨음 — 나간 것이 아님) · 보통은 빈 값. 마지막 `psj_section`(2026-12-04 — # 주소로 들어와 그 자리로 굴러가는 중에 숨기면 그때 화면의 절 · `psj_depth` 1 ÷ 전체 · `psj_seen` 1 · `psj_section_sec` 0), `psj_depth`, `psj_seen`(거친 곳 수 — 0.8초 미만 포함 · psj_section 도달과 다름. 2026-12-04 부터 깊이의 「본 곳 수」와 같다 — 사람이 직접 굴려 지나간 절은 모두, 메뉴 · 레일 · #링크 · # 주소로 들어오며 건너뛴 사이 절은 빼고 도착한 곳만, 보기(스크롤 ↔ 장)를 바꾸면 새로 셈), `psj_engaged_sec`(보이던 시간), `psj_section_sec`(마지막 곳에 머문 시간 — 2026-12-13 부터 그 곳이 **보이던 시간**만: 탭을 숨긴 동안은 멈추고 돌아오면 이어 셈 · 곳이 바뀌면 0, 그래서 늘 `psj_engaged_sec` 이하. 그 전엔 들어간 뒤 지난 벽시계 시간이라 숨겨 둔 시간까지 들어갔다 — 바꾼 날 전후는 이어 비교하지 않는다. `psj_engaged_sec` 는 페이지를 연 뒤 누적이라 한 페이지에서 여러 번 나가면 이벤트마다 겹친다 — 「나가기 전 머문 시간」 평균은 `psj_leave_n` = 1 만 쓰는 것이 깨끗하다) |
| `psj_click` | 누를 때 | `psj_click` = resume_view · resume_open · resume_download · demo_open · demo_newtab · email_click · email_copy · phone_click · en_open · home_open(en · 이력서 보기 → 포트폴리오) · print_click · outbound, (2026-11-28) **nav**(화면 안 #링크 — 상단 메뉴 · 레일 · 바로 가기 칩 · 사례 링크, `psj_target` = # 뒤 이름) · **ui**(화면 제어 단추 — `psj_target` = theme · perf_view_<보기> · perf_labels · perf_table · tip_chip · skills_more · tools_more · how_toggle · motion_play · guide, 2026-11-30 부터 테마 창 안 theme_dark · theme_light · theme_system · 바탕 밝기 dim_0~3, 2026-12-06 부터 상단 「연락처 가리기」 contact_hide · 「연락처 보기」 contact_show · 가린 뒤 알림의 「주소 복사」 share_link_copy, 2026-12-14 부터 상단 바 접기 · 펴기 fold_mast · unfold_mast · 장 넘김 왼쪽 메뉴 fold_gnb · unfold_gnb — 누르기 전 상태로 이름, 2026-12-24 부터 공유판 「추천 요약 복사」 brief_copy) · (2026-11-30) **demo_ui**(데모 안 단추 · 탭 — 사람이 누른 것만. 데모를 직접 열면 `psj_target` = 단추 이름(`go-kpi` · `mallbar_2` · `sort_qty` · `kw` …, 영문만 — 허용한 data-*(tab · go · erpv · pane 값, sort · view · mode · theme 은 「속성_값」, t · v 는 숫자 없는 낱말만 — data-sku · data-goto · data-key · data-q 같은 값 칸은 안 씀) → id → 「id 있는 부모_순번」), 포트폴리오 안 크게 보기 iframe 에서 누르면 부모 페이지 이벤트로 「데모이름_단추」(`dashboard_go-kpi`)), `psj_target`(데모 이름 · full/short · 바깥 도메인), `psj_section`(누를 때 본 곳). nav · ui 는 기존 트리거 · 측정기준 그대로라 GTM · GA4 설정을 바꾸지 않았다. outbound: 추적 페이지의 바깥 링크는 지금 바닥글 개인정보 안내 링크 두 곳(www.microsoft.com · policies.google.com)뿐 — 대시보드 · 주간 인사이트는 「개인정보 안내 링크」로 따로 보여 이탈 경로로 읽지 않는다 |
| `psj_view_change` | 「장으로 보기 · 스크롤로 보기」 | `psj_view` |
| `psj_print` | 인쇄 창(Ctrl+P · en.html 「PDF」 단추). (2026-12-07 부터) 포트폴리오 「전체 · 요약 PDF」는 미리 만든 가로 PDF(`files/sjpark_portfolio(_summary).pdf`)를 새 창으로 여는 링크라 인쇄 창이 안 열려 `psj_print` 없이 `psj_click` print_click(full · short)만 남는다 — Clarity `print` 는 링크를 누를 때 보냄. 그 전 데이터의 print_click 은 「인쇄 창을 열었다」 | `psj_section` |

Clarity 쪽은 11절(2026-11-28 다시 짬 — 태그는 같은 이름으로 다시 넣으면 **덮이지 않고 쌓인다**).

## 9. 보는 법

- **어디서 나갔나**: Clarity 녹화 → 필터 「맞춤 태그 `exit_section`」 = `work-3` 등 → 녹화를 연다(11-28 전 `last_section` 은 지나친 곳이 모두 쌓여 나간 곳이 아니었다). GA4 탐색 → 자유 형식: 이벤트 이름 = `psj_leave`, `psj_leave_n` = 1(= 처음 탭을 숨긴 곳 — 이력서 · 데모 새 탭 포함, 나간 곳 아님 · 진짜 나간 곳은 Clarity exit_section 의 마지막 값 · 녹화 끝), 행 `psj_section`, 값 사용자 수.
- **얼마나 깊이**: 같은 표에 `psj_depth` 평균, 또는 행에 `psj_depth`.
- **퍼널**: GA4 유입경로 탐색(개방형) — `psj_section` intro → results/dash → work → `psj_click`(resume_view · resume_download · email_*). 분류 기준 `psj_src` · `psj_view`.
- **지원처별**: 아무 표에 `psj_src` 를 행 · 비교로.
- **히트맵**: Clarity 히트맵은 **스크롤판만** 의미가 있다. 장 넘김은 창이 스크롤되지 않아 스크롤 히트맵이 비고, 클릭 위치도 어긋날 수 있다 — 장 넘김은 녹화와 `section` · `exit_section` 으로 본다. `view` 태그는 쌓이므로(모든 세션이 scroll 로 시작) 「view = scroll」로는 장 넘김 세션이 안 빠진다 — 장 넘김은 「장으로 보기」를 누른 세션만(스마트 이벤트 `view_deck`)이라 드물다. 히트맵에서 안 되는 필터는 회색으로 꺼진다 — 장 넘김은 녹화로 본다.
- (선택) GA4 → BigQuery 내보내기를 켜면 세션 단위 원본 이벤트를 SQL 로 엮을 수 있다.

## 10. 한계

- Google 신호는 꺼 두었지만, 기간이 좁고 사용자 · 이벤트 수가 적으면 GA4 가 일부 행을 가릴 수 있다(기준점 — support.google.com/analytics/answer/9383630). 인구통계 · 검색어 행도 가려질 수 있다. 짧은 기간(1일 · 7일)의 빈 행이나 0 은 「없음」으로 단정하지 말고 기간을 넓혀 다시 본다. 비율보다 「누가 · 어디까지 · 무엇을 눌렀나」로 본다. GA4 보고서는 하루쯤 늦게 찬다.
- Clarity 녹화 · 데이터 보관 30일.
- 메일 · 전화 글자, 입력값은 보내지 않는다. 사이트 바닥글에 안내 한 줄(화면만 · 인쇄 숨김)이 저절로 붙는다(공개 주소 + ID 가 있을 때). (2026-11-29) 안내에 받는 곳(Google · Microsoft) · 화면 재생 · 쿠키를 밝히고 두 회사 개인정보 안내 링크(새 탭)를 단다 — 넓은 화면 장 넘김에서는 바닥글이 숨겨져(topics.css) 안내가 안 보인다(그 전부터 있던 틈).

## 11. Clarity 태그 · 스마트 이벤트 · 퍼널 · 가림 (2026-11-28 본인 「클래리티 스마트 이벤트 등 세팅값 디벨롭」)

근거: Clarity 공식 문서(learn.microsoft.com/clarity — smart-events · clarity-api · custom-tags · funnels · clarity-masking)와 공개 스크립트 원본(github.com/microsoft/clarity — `clarity-js/src/data/variable.ts` · `custom.ts` · `upgrade.ts` · `upload.ts` · `core/scrub.ts`).

### 11-1. 사이트가 보내는 것 (`track.js`)

**태그는 쌓인다** — `clarity("set", 키, 값)` 을 같은 키로 다시 부르면 값이 덮이지 않고 더해진다(variable.ts `validValues.push` · 문서 「set 배열 = set 두 번」). 그래서 셋으로 나눴다.

| 태그 | 넣는 때 | 값 · 필터 뜻 |
|---|---|---|
| `page` `angle` `share` `src` `entry` | 열 때 한 번(`share` 는 2026-12-06 부터 상단 「연락처 가리기 ↔ 보기」를 누를 때도 — 값이 쌓여 `share = on` 이 「이 세션에서 연락처를 가린 화면을 본 적 있음」. GA4 는 누른 뒤 이벤트의 `psj_share` 가 바뀌고 `psj_open` 은 다시 보내지 않는다) | `entry` = 처음 열린 주소의 #(`p-cp1` · `work` …, 없으면 `top`) — 절 · 카드로 바로 들어온 링크. 허용 목록 밖(사람 이름 · 번호 같은 임의 값)은 `other`(2026-11-29 부터). 장 넘김 꼴 주소는 바뀐 뒤의 값(#work-3 → work) |
| `view` | 열 때 + 「장으로 보기」 | 쌓임 → `view = deck` = 장 넘김을 써 본 세션 |
| `section` | 한 절 · 주제에 0.8초 넘게 머물 때 한 번 | 주제 이름만(`intro` `summary` `results` `dash` `xdash` `perf` `growth` `work` `pillars` `career` `beliefs` `contact`, en 은 h2 id, 이력서 보기 p1~p7) → `section = work` = 주요 업무를 본 세션 |
| `depth_reached` | 본 곳 비율(`psj_depth`)이 25 · 50 · 75 · 100 % 를 넘을 때 한 번 | `depth_reached = 75` = 절 · 장의 4분의 3 넘게 본 세션(2026-12-04 부터 — 그 전은 「가장 깊이 간 곳」이라 메뉴로 아래 절에 바로 가면 25 · 50 · 75 가 한꺼번에 찍혔다) |
| `action` | 핵심 행동 때 한 번 | resume_view · resume_open · resume_download · email_click · email_copy · phone_click · demo_open · demo_newtab |
| `ui` · `nav` | 화면 제어 단추 · 화면 안 #링크를 처음 누를 때 한 번 | GA4 psj_click ui · nav 와 같은 이름(8절) — 이벤트를 늘리지 않으려고 태그로만 |
| `demo_ui` | (2026-11-30) 데모 안 단추 · 탭을 처음 누를 때 한 번 | GA4 psj_click demo_ui 와 같은 이름. 데모를 직접 연 세션은 `page = demo_<이름>` 으로 거른다. 포트폴리오 안 iframe 데모는 데모 쪽 Clarity 가 없다(부모 녹화 · 부모 태그 `demo_ui = dashboard_…`) |
| `exit_section` | 탭을 숨기거나 닫을 때 | 그때 보던 곳(장 번호까지 `work-3`). Clarity 는 pagehide 때 마지막 묶음을 보내며 태그도 싣는다(upload.ts — track.js 듣개가 먼저 돈다). 탭을 오가면 값이 여럿 — 녹화 끝을 보면 마지막이 진짜 나간 곳 |

옛 태그 `last_section` · `max_depth`(11-25 ~ 11-28 공개본)는 지나친 곳 · 깊이가 모두 쌓여 「나간 곳」 필터로 쓸 수 없었다 — 그 기간 녹화는 새 태그가 없다.

**API 이벤트(`clarity("event", 이름)`) 16종**: `resume_view` `resume_open` `resume_download` `email_click` `email_copy` `phone_click` `demo_open` `demo_newtab` `en_open` `home_open` `outbound` `print` `view_deck` + 퍼널용 도달 이벤트 `reach_results` `reach_work` `reach_contact`(포트폴리오만 · 한 번씩 · 0.8초 머문 뒤 — 장 넘김의 contact 주제는 원칙 · 핵심 요약 · 연락처를 묶어 원칙 장만 봐도 찍힌다. 스크롤판은 #contact 절에 닿아야). 11-28 에 뺀 것: `print_click`(Clarity 는 beforeprint 의 `print` 하나 — GA4 는 둘 다), `view_scroll`(되돌리기는 GA4 `psj_view_change` 에만).
**녹화 우선(`clarity("upgrade", 종류)`)**: 핵심 행동(위 `action` 8종) 때. 문서상 하루 10만 세션을 넘어 녹화를 고를 때 이 세션을 남긴다 — 지금 방문 수에서는 차이 없음(보험).

### 11-2. Clarity 화면 설정 (2026-11-28 Claude 가 본인 Chrome 으로 — 설정 → …)

| 메뉴 | 지금 값 | 비고 |
|---|---|---|
| 스마트 이벤트 | 자동 「다운로드」 · 「문의하기」 · 「아웃바운드 클릭」(Clarity 정의 — 2026-11-29 확인, 이 사이트에 없는 구매 · 장바구니 · 로그인 같은 것은 없어 숨긴 것 없음. 자동 이벤트는 편집 화면에서 저장하지 않는다 — 저장하면 정의가 바뀐다) · API 이벤트 16종 모두 목록에 뜸(11-28 시험 방문 뒤) · **사용자 정의 8개**: `page_en`(페이지 방문 · URL 포함 `sjpark-growth.github.io/en.html`) · `page_resume_pdf`(포함 `…/resume-pdf.html` — 채용 사이트에서 이력서 보기로 바로 온 방문까지) · `step_resume_view` · **`step_resume_download` = resume_download + resume_open(2026-11-29 부터 · 그 전은 resume_download 하나)** · **`step_contact` = email_click + email_copy + phone_click(2026-11-29 부터 · 그 전은 email_click 하나)** · `step_reach_results` · `step_reach_work` · `step_reach_contact`(API 이벤트를 감싼 것) · (2026-11-30 → 9개) `page_demo`(페이지 방문 · URL 포함 `-demo.html` — 데모 6종을 직접 연 방문, 어느 데모인지는 태그 `page = demo_<이름>`). ⏳ 퍼널 F4 「데모 체험」(포트폴리오 방문 → demo_open)은 demo_open 이 퍼널 단계 목록에 뜬 뒤(11-30 엔 데이터가 없어 안 뜸 — T-45 와 같은 제약) | 사용자 정의는 프로젝트당 최대 20개. **퍼널 단계 목록에는 API 이벤트가 바로 안 뜨고 사용자 정의 스마트 이벤트만 뜬다** — 그래서 API 이벤트를 `step_` 이름으로 감쌌다. 「API 이벤트」 탭은 데이터가 들어온 이름만 고를 수 있다. 이름은 문자로 시작. 검산: 합계끼리는 비교하지 않는다 — 같은 세션에서 자동 「다운로드」는 있는데 action 태그에 resume_download · resume_open 이 둘 다 없을 때만 track.js 를 의심(「PDF로 열기」도 같은 파일이라 다운로드 수가 resume_download 보다 많은 것은 정상) |
| 퍼널 | (2026-11-29) **F1 resume** = 포트폴리오 방문 → `step_resume_view` → `step_resume_download` · **F2 contact** = 포트폴리오 방문 → `step_contact` · **F3 읽기 깊이** = 포트폴리오 방문 → `step_reach_results` → `step_reach_work` → `step_reach_contact`. 「포트폴리오 방문」 = 페이지 방문 정규식 `^https://sjpark-growth\.github\.io/(index\.html)?([?#].*)?$`(2026-11-29 부터 # 로 들어온 세션 포함 — 그 전 `(\?.*)?`. 11-29 기준 기록된 진입 URL 에 # 든 것은 없었다) | 대시보드 퍼널 카드 · 필터에서 본다. 스마트 이벤트 단계는 이름을 바꿀 수 없다(페이지 방문 단계만). F3 은 순서 · 0.8초 · 세션 기준이라 insights MILES(개방형 · 사용자 기준)와 숫자를 맞대지 않는다. 장 넘김의 reach_contact 는 원칙 장만 봐도 찍힌다. 퍼널 전환율은 표본이 적으면 「관찰용 · 확신 낮음」 |
| 마스킹 | 모드 **균형(기본 그대로)** + 요소별: `[data-copy]`(2026-11-29 — 이메일 복사 단추: main 해제 아래의 data-* 속성과, 복사가 실패하면 단추 글자에 주소가 나오기 때문. 앞으로 data-copy 를 다른 단추에 쓰면 그 단추도 가려진다) · `a[href^="mailto:"], a[href^="tel:"], li.ct` = **마스킹** · `main` = **마스킹 해제** | 균형 모드는 **숫자가 든 낱말을 모두 가린다**(scrub.ts `redact` — 통화 기호 없는 숫자 낱말) → 녹화 · 히트맵에서 1,331% 같은 성과 숫자가 안 보였다. 본문(main)만 풀고 메일 · 전화는 따로 가림. 이 단추에 걸리는 unmask 선택자(.chip · #contact2 · button)는 더하지 않는다 — 같은 요소에서는 unmask 가 이긴다. 입력칸은 모든 모드에서 가림(사이트에 입력칸 없음). 바꾼 뒤 새 녹화부터 · 최대 1시간 · 이미 쌓인 녹화의 값은 지울 수 없다 |
| 설정 → 설정(Setup) | 쿠키 켬 · 봇 감지 켬 · Google Analytics integration 연결됨 · 활성(2026-11-29 확인) | 그대로. Active 토글 · 연결 끊기는 누르지 않는다 |
| Copilot | Copilot 기능 켜짐(2026-11-29 확인 — 이미 켜져 있었음) | 화면 전용이라 Data Export · 예약 작업과 무관. 핵심 행동 세션이 생겼을 때 그 녹화 하나에 세션 인사이트를 돌리고, 녹화로 직접 확인한 관찰만 개선안 근거로 쓴다(「AI 요약 · 녹화로 확인함」). 채팅에 사람 · 회사 이름 · 연락처 · 사내 숫자를 넣지 않는다 |
| 세그먼트(녹화 · 대시보드) | (2026-11-29) 「사람 · 시험 제외」 = 진입 URL 제외 <시험 표시>(작업 폴더 문서) 그리고 진입 URL 제외 notrack(지난 30일) · (2026-11-30) 「주요 업무 못 봄」 = 위 둘 + 방문한 URL regex 와 일치 `^https://sjpark-growth\.github\.io/(index\.html)?([?\x23].*)?$` + 스마트 이벤트 step_reach_work 「선택 영역 제외」(지난 30일 — 2026-12-28 까지는 11-28 전 세션이 섞이니 볼 때 기간을 11-29 이후로). **필터의 URL 칸은 `#` 을 지우고 타이핑 중 자동완성 목록 때문에 `[` 같은 글자도 빠진다** — `\x23` 표기로, 값은 한 번에 붙여 넣고 정규식 시험기(#p-cp1 일치 · en.html#x 불일치)로 확인 | 다른 세그먼트(핵심 행동 = 태그 action · EN · 이력서 보기 페이지 = page_en Or page_resume_pdf · UX 문제 · 휴대폰 · 장 넘김 사용 · 데모 체험)는 **필터 값이 실제 데이터에 들어온 뒤에만 고를 수 있어**(Clarity 필터는 값이 있어야 선택지가 뜸 — 11-29 기준 기기 모바일 · 태블릿 · 태그 action · 스마트 이벤트 모두 회색) 그때 「사람 · 시험 제외」를 건 상태에서 조건을 더해 새로 저장한다. 세그먼트로 걸러 본 숫자는 녹화 · 히트맵 확인용 — insights · 대시보드 숫자로 옮기지 않는다 |
| IP 차단 | 없음 | 본인 방문은 `?notrack`(6절)으로 뺀다 — 집 · 휴대폰 IP 가 바뀌어 IP 차단은 안 씀 |

### 11-3. 공개(push) 뒤 할 일 — 새 이벤트가 들어온 다음(하루쯤)

1. ✅(11-29) `step_reach_results` · `step_reach_work` · `step_reach_contact` 만듦.
2. ✅(11-29) `step_contact` = email_click + email_copy + phone_click · `step_resume_download` += resume_open.
3. 쓰지 않음 — 퍼널 F1 · F2 에 도달 단계를 끼우는 안: 카드 링크(#p-cp1) · 메뉴로 건너뛰면 도달 이벤트가 빠져, 이력서를 받은 사람도 중간 이탈로 센다. 읽기 깊이는 F3 와 GA4 도달 퍼널(insights.py MILES)로 본다(11-29 — 11-2 퍼널 줄).
4. 세그먼트: 「사람 · 시험 제외」 ✅(11-29) · 「주요 업무 못 봄」 ✅(11-30 — 식은 위 표). 11-30 기준 태그 키에 action 이 아직 없고(view 값은 scroll 뿐 · 스마트 이벤트는 reach_* · step_reach_* 6개뿐 · 모바일 회색) 나머지는 값이 들어온 뒤 — 「핵심 행동(이력서 · 연락)」 = 공통 + 태그 action ∈ resume_view · resume_open · resume_download · email_click · email_copy · phone_click(데모 둘은 뺌) · 「EN · 이력서 보기 페이지 방문」 = 스마트 이벤트 page_en Or page_resume_pdf · 「지원처 유입」(실제 지원처 값이 2개 이상 들어온 뒤 — 진입 URL 정규식 `[?&](src|utm_source)=`) · 「UX 문제」(데드 · 분노 클릭 · 빠른 되돌아가기 · 과도한 스크롤 — 넷을 고른 세션 수가 하나만 고른 최댓값 이상일 때만 한 묶음, 아니면 나눔) · 「UX 오류」 · 「휴대폰」(기기 모바일 · 태블릿) · 「장 넘김 사용(녹화용)」(view = deck) · 「데모 체험」(action = demo_open Or demo_newtab). 이름은 일반어만, 기간은 상대 기간(최근 30일). 사이트의 태그 값(view · action)이나 이벤트 이름을 바꾸면 세그먼트도 고친다.

### 11-4. 주간 인사이트 · 개선안 (2026-11-28 — 대시보드 「포트폴리오 유입·이탈」)

매일 07:30 갱신(작업 폴더 `_work/analytics/ga4_pull.py`)이 `insights.py` 를 불러 **지난 월~일 주**를 규칙으로 읽고 대시보드 「이번 주 인사이트 · 개선안」 칸에 올린다(집계 첫 주 전엔 부분 주 · 주가 끝나고 3일 뒤 굳힘 · `out/insights-history.json` 에 26주까지). 영역: 수집(점검 실패) · 규모 · 퍼널(첫 화면 → 주요 성과 → 주요 업무 → 연락처) · 이탈 · 기기(휴대폰 · PC 나갈 때 깊이) · 전환(이력서 보기 → 받기) · 유입(?src 별 핵심 행동) · UI(위 nav · ui — 안 쓰이는 장치) · 사용성(클래리티 dead · rage · quickback · 스크립트 오류). 줄마다 근거 숫자 · 할 일 · **고칠 곳(파일 · 선택자)** · 확신(표본)이 붙는다 — 방문자 5명 아래 주는 관찰만. 사이트 쪽 이름(절 id · `MILE` · ui 대상 이름)을 바꾸면 `insights.py` 의 `ORDER` · `MILES` · `FIX` · `UI_KNOWN` 도 맞춘다.
- (2026-11-29) 관찰 줄 더함 — 재방문: newVsReturning × totalUsers, psj_open 기준 · 핵심 행동은 키 이벤트 5개로 거른 사람 수. 들어온 페이지: landingPage 경로만 × psj_page — 이력서 보기로 바로 온 사람 중 포트폴리오로 넘어간 사람, 3명 이상 · 표본 충분 · 30% 아래면 제안. EEA · 영국 · 스위스 방문: countryId, 나라 수만. 그 주 사이트 변경: origin/main 커밋, track.js 를 건드린 커밋은 「측정 변경」, 항목 수에 안 셈 — 옛 주는 변경 줄이 비어 있는 게 정상.
- 유입 줄 근거에 「채용 사이트(참조)」(채용 유입 채널)가 붙고, psj_src 에 없는 채용 사이트가 3명 넘게 들어오면 「지원처 표시 없이 들어온 채용 사이트」 제안이 하나 나온다(같은 지원처 제안은 하나).
- 숫자 정의가 바뀐 주(2026-11-29 시험 방문 세션 단위 제외 · 사이트 공개일부터 새 탭 유입 이어 가기)는 규모 줄에 「정의 바뀜」이 붙는다 — 개선 · 악화로 읽지 않는다.
- 매일 점검에 호스트(28일 page_view) · 주소 쿼리 이름(28일 · 이름만 봄 — 허용 utm_* · src · for · share · notrack · fx · guide · gtm_debug · _dbg · video · explore · tx(뒤 셋은 12-26 더함 — 대시보드 데모 링크 · 넘김 효과), 광고 클릭 ID 는 정상, 모르는 이름은 확인 필요, 형식 밖 이름은 개수만) · 수집 엇갈림(7일 GA4 세션 vs 클래리티 사람 세션) 줄이 있다. GA4 설정 줄(이벤트 생성 규칙 · 향상된 측정 · 개인정보 설정 · 키 이벤트)도 읽기 전용으로 본다.
