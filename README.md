# Growth Report 2026 — 포트폴리오

그로스 마케터의 웹 포트폴리오입니다. 빌드 과정이 없는 정적 사이트(HTML · CSS · JS)로, `index.html` 을 더블클릭하면 그대로 열립니다.
외부 라이브러리 · 웹폰트를 받지 않습니다. 예외는 방문 분석(`assets/track.js`) 하나이고, 공개 주소에서만 켜집니다.

- 사이트: <https://sjpark-growth.github.io>
- 기본 보기는 **한 페이지 스크롤**입니다(2026-11-23 부터). 상단 「장으로 보기」를 누르면 한 장씩 넘기는 보기로 그 자리에서 바뀝니다.
- 검색엔진에는 노출되지 않도록 페이지마다 `noindex` 가 있습니다.

## 폴더 구성

### 페이지

| 경로 | 내용 |
|---|---|
| `index.html` | 본판 뼈대. 내용은 `assets/data.js` 에서 읽어 그린다. `#nojs` 칸은 자바스크립트가 꺼졌을 때의 글 요약(도구가 찍음) |
| `en.html` | 영문 한 장 요약 — 같은 스타일 토큰, 내용은 직접 적는다 |
| `resume-pdf.html` | 이력서 PDF 미리 보기 · 내려받기 |
| `404.html` | 없는 주소로 들어왔을 때의 안내. 링크는 모두 `/` 로 시작하는 절대 경로 |
| `*-demo.html` | 데모 8종(아래) |
| `topics.html` · `toggle.html` · `hero3d.html` · `space3d.html` | 옛 시안 · 시험 페이지. 본판에서 잇지 않는다 |

### 데모 8종

모두 **숫자는 임의 값**이고 품목 · 상품 이름은 코드로 적은 화면 견본입니다.

| 경로 | 내용 |
|---|---|
| `dashboard-demo.html` | 퍼포먼스 대시보드 |
| `briefing-demo.html` | 브리핑룸 |
| `stock-demo.html` | 재고 신호판 |
| `insight-demo.html` | 쇼핑 인사이트 |
| `pmc-demo.html` | 판매가 트래커 |
| `promo-demo.html` | 경쟁사 이슈 대시보드 |
| `sa-demo.html` | 검색광고 브랜드 비교 |
| `guide-demo.html` | 대시보드 설명서 |

### 자산 · 파일

| 경로 | 내용 |
|---|---|
| `assets/data.js` | **문구 · 수치** — 내용을 고칠 때는 보통 이 파일만 바꾼다 |
| `assets/series.js` | 성과 차트용 월별 시계열(비율 · 지수). 자동 생성 — 손으로 고치지 않는다 |
| `assets/app.js` · `assets/style.css` | 화면 구성 · 디자인 |
| `assets/motion.js` · `assets/fx.js` | 모션 영상 · 시각 효과(`?fx=0` 이면 효과 끔) |
| `assets/topics.*` · `assets/paged.css` · `assets/paged-guide.js` · `assets/mode-toggle.js` | 장 넘김 보기와 넘기는 법 안내, 보기 전환 단추 |
| `brief.html` · `assets/brief.js` | 한 장 요약 시안(연락처 제외). 본판에서 잇지 않는다 |
| `assets/track.js` | 방문 분석 — 설정은 `tools/analytics/` |
| `files/` | 가로 PDF 두 벌(`sjpark_portfolio.pdf` 전체 · `sjpark_portfolio_summary.pdf` 요약) · 이력서 PDF(`sjpark_resume.pdf`)와 쪽 그림(`resume-p*.webp`) |
| `archive/` | 참고 자료 이미지 — 같은 이름으로 두 벌: `.jpg`(목록 칸 · 인쇄용) · `.webp`(크게 보기). 새 이미지도 둘 다 만든다(CLAUDE.md 8장) |
| `assets/*.webp` · `*.png` · `profile.*` | 썸네일 · 공유 카드 · 사진 |
| `videos/` | 직접 녹화한 영상을 넣는 곳 |
| `favicon.ico` | 페이지 안에 아이콘이 없는 데모가 쓰는 탭 아이콘 |
| `robots.txt` · `LICENSE` | AI 학습용 수집기 차단 · 저작권 표시 |

### 관리 도구

| 경로 | 내용 |
|---|---|
| `tools/demo-wash.js` · `demo-wash.json` | 데모 · 본문 정리와 게시 전 점검. `--check` 는 검사만 |
| `tools/check-facts.js` | 본문 숫자끼리 맞는지 점검(읽기만). 숫자를 고친 뒤 돌린다 |
| `tools/static-summary.js` | `data.js` 에서 `index.html` 의 `#nojs` 요약을 찍는다. `--check` 는 검사만 |
| `tools/resume-pages.py` | 이력서 PDF 에서 쪽 그림과 `resume-pdf.html` 의 쪽 목록을 만든다 |
| `tools/analytics/` | 방문 분석 설정 문서와 GTM 컨테이너 파일 |
| `tools/claude-setup/` · `.claude/skills/` | Claude Code 스킬 설치 도구 · 이 저장소에서 쓰는 스킬 |
| `.githooks/pre-commit` | 커밋 전에 `demo-wash.js --staged` 를 돌린다. 저장소마다 한 번 `git config core.hooksPath .githooks` 로 켠다 |
| `.github/workflows/` | main 에 올라온 파일을 한 번 더 점검한다(`demo-wash.yml` · 숫자 점검 `check-facts.yml`) |
| `tools/make-pdf-deck.js` · `tools/pdf-slim.py` | 가로 PDF 두 벌을 만든다 |
| `CLAUDE.md` · `docs/guide/` | 편집 가이드(늘 지킬 규칙) · 장치별 까닭과 실측 기록 |
| `DESIGN.md` · `RECOVERY.md` | 디자인 기준 · 다른 곳에 다시 올리는 법 |

## 고치고 다시 올리기

1. `assets/data.js` 에서 문장을 찾아 고친 뒤 `index.html` 을 브라우저로 열어 확인합니다.
2. `node tools/demo-wash.js` 를 돌려 `#nojs` 요약을 다시 찍고, `node tools/demo-wash.js --check` 가 모두 ✓ 인지, `node tools/check-facts.js` 에 ✗ 가 없는지 봅니다.
3. 훅을 켠 저장소에서 커밋하고 main 에 올립니다. GitHub 웹 화면의 「Upload files」는 훅을 건너뛰므로 쓰지 않습니다.
4. 1~2분 뒤 사이트에 반영됩니다(안 보이면 Ctrl+F5).

본문이 바뀌면 `files/` 의 가로 PDF 두 벌도 다시 만들어야 상단 「요약 PDF」 · 「전체 PDF」가 새 내용을 엽니다.

## 주소 뒤에 붙이는 값

| 값 | 동작 |
|---|---|
| `?for=performance` · `md` · `growth` · `leader` | 첫 화면 소개 문구와 요약 줄 차례만 바뀐다(`data.js` 의 `angles`). 모르는 값이면 기본 화면 |
| `?share` | 연락처를 뺀 보기 |
| `?fx=0` | 시각 효과 끔 |
| `#dash` · `#p-cp1` … | 그 절 · 그 카드로 바로 |
