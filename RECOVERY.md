# 이 저장소를 다시 살리는 법

이 저장소 전체가 포트폴리오 <https://sjpark-growth.github.io> 의 전부입니다.
**빌드 과정이 없는 정적 사이트**라, 파일만 있으면 어디서든 그대로 뜹니다.
방문 분석(`assets/track.js`)만 외부로 요청을 보내는데, 위 공개 주소에서만 켜지고 다른 주소 · 로컬에서는 꺼져 있습니다.

## 1. 그냥 보기

내려받아 `index.html` 을 더블클릭하면 인터넷 없이 열립니다(데모 8종 포함).
한 페이지 스크롤로 열리고, 상단 「장으로 보기」를 누르면 한 장씩 넘기는 보기로 바뀝니다.

## 2. 다른 계정 · 다른 주소로 다시 올리기

1. 새 GitHub 계정에서 저장소 `<계정>.github.io` 를 **Public** 으로 만듭니다.
2. 이 저장소의 파일을 전부 올립니다. `.nojekyll` 은 숨김 파일처럼 보이지만 **반드시 함께** 올립니다.
3. Settings → Pages 에서 Source 가 `main` / `/ (root)` 인지 확인합니다.
4. 1~2분 뒤 `https://<계정>.github.io` 에서 열립니다.

git 을 쓸 수 있으면:

```bash
git clone --mirror https://github.com/<기존계정>/<기존저장소>.git
cd <기존저장소>.git
git push --mirror https://github.com/<새계정>/<새계정>.github.io.git
```

주소가 바뀌면 함께 고칠 것:

- `index.html` · `en.html` 머리의 공유 카드 주소(`og:url` · `og:image` · `twitter:image`)
- `assets/track.js` 의 공개 주소와 GTM ID — 방문 분석을 이어 쓸 때만
- `404.html` 의 링크 — 사이트가 주소 맨 위(`/`)가 아니라 하위 폴더에 놓일 때만
- `files/` 의 PDF 안 링크 — 옛 주소로 이어지므로 다시 만든다

## 3. GitHub 이 아니어도 됩니다

어떤 정적 호스팅에도 폴더째 올라갑니다.

- **Netlify Drop** — 폴더를 끌어다 놓으면 끝
- **Cloudflare Pages** — Direct Upload
- **일반 웹호스팅** — FTP 로 올리고 `index.html` 이 루트에 오게. 없는 주소에서 `404.html` 이 뜨게 하려면 서버 설정이 따로 필요할 수 있습니다

## 4. 올린 뒤 확인할 것

- `index.html` 과 `404.html` 이 **루트**에 있고, `.nojekyll` 이 있다
- 아래 열일곱 파일의 `<meta name="robots" content="noindex, nofollow">` 가 그대로다(일부러 넣은 검색 차단)
  - `index.html` · `en.html` · `resume-pdf.html` · `404.html` · `brief.html`
  - `dashboard-demo.html` · `briefing-demo.html` · `stock-demo.html` · `insight-demo.html` · `pmc-demo.html` · `promo-demo.html` · `sa-demo.html` · `guide-demo.html`
  - `topics.html` · `toggle.html` · `hero3d.html` · `space3d.html`
- 처음 열면 스크롤판이고, 「장으로 보기」 ↔ 「스크롤로 보기」가 오간다
- 헤더의 EN 버튼, 「요약 PDF」 · 「전체 PDF」, 첫 화면의 「이력서 PDF」가 열린다
- 데모 여덟 페이지가 모두 열리고, 본판의 데모 버튼과 데모끼리 오가는 버튼이 동작한다
- 없는 주소(예 `/아무거나/없는-페이지`)에서 `404.html` 이 뜬다
- 루트의 `favicon.ico` 가 있다(없으면 데모 탭 아이콘이 비고 404 가 난다)
- 콘솔(F12) 오류 없음 · 폭 390px 에서 가로 스크롤 없음 · 다크 · 라이트 모두 글자가 읽힌다
- 파일 이름 대소문자가 그대로다(서버는 구분합니다)

## 5. 데모 여덟 개에 대하여

퍼포먼스 대시보드 · 브리핑룸 · 재고 신호판 · 쇼핑 인사이트 · 판매가 트래커 · 경쟁사 이슈 · 검색광고 브랜드 비교 · 대시보드 설명서입니다.
**모든 숫자는 임의 값**이고 실제 수치가 아닙니다.

- 필요한 것이 파일 안에 들어 있어 서버 없이 단독으로 열립니다.
- 서로를 상대 경로로 링크하므로 **같은 폴더에 같은 이름**으로 두어야 합니다.
- 다른 파일로 바꿔 넣지 마세요.

## 6. 고칠 때

문구와 수치는 `assets/data.js` 한 곳에 모여 있습니다. 편집 규칙 · 수치 원칙은
[`CLAUDE.md`](CLAUDE.md) 에, 같은 숫자가 나오는 곳 목록은 [`docs/guide/3_수치.md`](docs/guide/3_수치.md) 에, 폴더 구성은 [`README.md`](README.md) 에 있습니다.
