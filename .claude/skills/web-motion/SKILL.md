---
name: web-motion
description: 박성준 포트폴리오(이 저장소)의 모션 · 시각 효과 작업 규칙과 도구. 「애니메이션」 「모션 그래픽」 「고급스럽게」 「삐까뻔쩍」 「인터랙션」 「화려하게」 「디자인 퀄리티」 같은 요청, 또는 assets/fx.js · style.css 맨 끝 FX 블록 · 테마 전환 · 첫 화면 빛 · 카드 기울기 · 커서 효과를 고칠 때, 그리고 「3D 웹페이지 · 3D 구도 · 3D 공간」 요청과 space3d 시험판을 고칠 때(9절) 먼저 읽는다. 새 효과를 넣는 순서, 지켜야 할 장치(인쇄 15 · 7장, 장 넘김, 동작 줄이기, 글자 대비, 첫 화면 한 장), 복사해 쓸 레시피, 점검 스크립트(scripts/fx-audit.js)가 들어 있다.
---

# web-motion — 모션 · 시각 효과 보강 규칙 (2026-11-23)

이 사이트는 **숫자가 주인공인 이력서**다. 효과는 숫자를 더 또렷하게 보이게 하는 무대 조명이어야 하고, 숫자를 가리거나 읽는 속도를 늦추면 안 된다.
처음 넣은 판은 `assets/fx.js` + `assets/style.css` 맨 끝 「FX」 블록 + `app.js` 테마 단추 한 곳이다. 저장소 규칙 전체는 루트 `CLAUDE.md`(특히 5 · 5-1 · 5-5 · 5-8 · 5-9절)가 우선이다.

## 1. 원칙

1. **덧그림만** — `transform`(· 개별 속성 `translate` `rotate` `scale`) · `opacity` · 캔버스 · 가상 요소(::before/::after) · `clip-path`만 움직인다. `width` `height` `margin` `padding` `top/left` `font-size` `letter-spacing` 을 움직이면 첫 화면 한 장 맞춤(`fitHeroScroll`) · 장 넘김 장 나눔(`topics.js layout()`) · PDF 장 수가 흔들린다.
2. **한 화면에 주인공 하나** — 첫 화면은 빛(aurora), 주요 성과는 테두리 빛(beam), 절 머리는 꼬리표 해독(scramble). 같은 자리에 효과를 겹치지 않는다(이미 `wireReveal` 등장 · `wireSpot` 빛 번짐 · 숫자 굴림이 있다).
3. **끄면 예전 그대로** — 모든 규칙은 `html.fx-on` 아래. `?fx=0`(이 탭) · `localStorage psj-fx=0`(이 브라우저)이면 스크립트가 클래스를 안 붙인다. 스크립트가 꺼져도 화면은 멀쩡해야 한다.
4. **외부 요청 0** — 라이브러리(GSAP · three.js · Lottie · 웹폰트) 금지(CLAUDE.md 1절). WebGL · Web Animations · View Transitions · CSS `@property` 는 브라우저 기본이라 쓴다.
5. **멈출 줄 아는 움직임** — 저절로 도는 장식은 **5초 안에 멈춘다**(WCAG 2.2.2 · `web-design-guidelines`) — 한 번 돌고 끝 · 마우스를 올리면 다시. **`infinite` 장식 금지**(2026-11-26 본인 「장식 애니메이션은 한 번만 돌고 멈추게」 — 사이트의 옛 장식도 모두 한 번으로 바꿈, CLAUDE.md 5-1 「장식 애니메이션은 한 번만」). 안내 그림(넘기는 법 등)만 뜻을 알 만큼 2~3번. 화면 밖 · 다른 탭 · 동작 줄이기 · 인쇄에서는 처음부터 멈춤. 마우스를 따라가는 것은 마우스(`(hover: hover) and (pointer: fine)`)일 때만.
6. **색은 `DESIGN.md` 안에서** — 강조색 코발트 · 하늘 · 청록. **보라 · 라벤더 · 무지개 그라데이션 금지**(「AI 가 만든 화면」의 대표 표시).

## 2. 지금 있는 장치 지도 — 새로 만들기 전에 여기서 찾는다

| 무엇 | 어디 | 메모 |
|---|---|---|
| 첫 화면 빛(WebGL) + 점 격자 | `fx.js aurora()` · CSS `.fx-stage` `.fx-grid` | 「핵심 과업」 칸(#mboard) 둘레를 도는 빛 4개 + 흐르는 잡음. 4초 안에 잦아들어 멈춤(`REST_AFTER` 1.5초 · 첫 그리기 뒤 한가할 때 만듦), 마우스 · 테마 · 탭 복귀가 깨움. 소개 · 「핵심 성과」 머리 · 「핵심 과업」 머리 자리는 `--fx-a-text` 만큼 옅게(글자 대비). 해상도 0.5배 · 40fps, 소프트웨어 GL(SwiftShader 등)은 0.25배 · 20fps, 1초 평균 28ms 넘으면 한 단계씩 낮추다 멈춘 한 장. 넓은 화면 장 넘김은 무대를 그 장 전체(`.tm-inner` 한 단)로 넓힌다(`fit()` · 2026-11-29 — .hero 크기면 장 안쪽 여백에서 빛이 잘렸다). 이때 인라인 `inset` 이 CSS 의 `inset: 0` 을 덮으므로 CSS 쪽에 `!important` 를 걸지 않는다 |
| 화면 전체 마우스 빛 | `fx.js spot()` · CSS `.fx-spot` `.fx-spot-stage` · `html.fx-spot-lit` | (2026-11-28) 첫 화면 밖 페이지 전체에서 마우스 둘레 점 격자 · 옅은 빛. 페이지 층(body fixed z −1) + 바탕 칠한 절마다 절 층(절 = relative · isolation, 스크롤판만) — 늘 바탕 위 · 내용 아래, translate 만. 같은 화면 22px 격자라 경계에서 이어짐. 첫 화면 빛 구역(`heroAt` — .hero 안, 넓은 화면 장 넘김은 넓힌 무대 전체 · 2026-11-29) · iframe 위 꺼짐 — 첫 화면 빛의 마우스 효과와 같은 경계 함수를 쓴다. 절 바탕을 바꾸면 절 층 붙는 곳도 바뀐다(처음 열 때 computed 배경으로 찾음) |
| 카드 기울기 · 단추 끌림 | `fx.js pointerFx()` (`TILT` · `MAG` 선택자) | `rotate` · `translate` **개별 속성**을 JS 가 직접 lerp — hover 의 `transform` 과 따로 겹친다. CSS `transition` 을 더하지 않는다(카드마다 있던 transition 목록을 덮어쓴다) |
| 맞춤 화살표(옛 따라오는 고리 · 점 표시) | `fx.js cursor()`(`html.fx-cur` 만) · style.css 맨 끝 「맞춤 화살표」 | **(2026-11-28 본인 「파란 점 너무 별로」 → 「맞춤 화살표로」) 마우스 커서 = 사이트 글자색 화살표 그림(SVG 1x · 2x `image-set`, 끝점 5 3)** — 라이트 먹색 + 흰 테두리 · 다크 밝은 글자색 + 바탕색 테두리. 브라우저가 그려 늦거나 멈추지 않음 · 스크립트 없음 · 동작 줄이기에서도 씀. 손 모양(pointer · grab)은 쓰지 않음(2026-11-26), 입력 칸만 I자. 테마 색을 바꾸면 이 그림 세 곳(라이트 · `data-theme=dark` · 시스템 다크)도 같이 |
| 꼬리표 해독 | `fx.js scramble()` (`SCR`) | 영문 · 숫자만 바꾸고 한글은 그대로, 고정폭 글꼴이라 폭이 안 바뀐다. 장 넘김에서는 안 돈다(장 넘김이 절 머리를 복사 · 줄바꿈 공백을 바꿈) |
| 테두리 빛 | `fx.js beam()` (`BEAM`) · `.fx-beam::after` | 들어올 때 한 바퀴(2.6초 — 11-26 전엔 두 바퀴 4.8초) · 마우스 올리면 다시. `@property --fx-ang` + conic-gradient + mask exclude. 대상에 ::after 가 이미 있으면 쓰지 않는다 |
| 흐르는 그라데이션 글자 | `fx.js grad()` · `.fx-grad` | 한 번(2.8초 — 11-26 전엔 4.5초) · 마우스 올리면 다시. `.thesis em` 안에 span 을 넣어 글자만 — em 의 형광펜 밑줄 바탕은 그대로. 주기 반복 그라데이션(200% · 0→100%)이라 이음매 없음 |
| 테마 원형 전환 | `FX.themeSwap(apply, 단추)` ← `app.js wireChrome` | View Transitions 없으면 바로 바뀜 · 원 퍼짐은 CSS `fxVtIn`(WAAPI 금지 — 「하지 말 것」) |
| 스크롤 등장 · 빛 번짐 | `app.js wireReveal` · `wireSpot` (11-15) | 첫 화면 밖 카드 · 절 머리. 장 넘김에서는 안 돎 |
| 숫자 굴림 | `app.js rollNumbers` · `[data-roll-to]` | 인쇄 직전 끝값으로 |
| 움직임 예산 | `app.js wireAnimBudget`(`LOOPERS` → `.anim-idle`) · fx.js `budget()`(→ `.fx-idle`) | **`.anim-idle` 을 카드에 붙이지 말 것** — 카드 자신의 등장 애니메이션(boardin · rise)까지 멈춰 화면 밖 카드가 투명한 채 굳는다(휴대폰 LIVE DEMO 칸에서 실제로 났다). 효과 층만 멈추는 `.fx-idle` 을 쓴다 |
| 장 넘김 움직임 토큰 | `topics.css --tm-dur .7s` · `--tm-ease cubic-bezier(.3,0,.12,1)` | 새 전환 곡선은 이 둘을 따른다 |
| 장 넘김 넘김 효과(「촤라락」 — 2026-12-09) | `fx.js deckTx()` · 고리 `topics.js go()` → `TopicsDeck.tx(info)` → 덮는 ms · CSS 「FX 넘김 효과」(style.css 맨 끝) | 주제가 바뀌는 넘김만 띠 덮개(`?tx=layer` 기본 · `slice` · `0`), 같은 주제 안 장은 트랙 scale 물러남. 덮은 순간 topics.js `swap()` 이 트랙을 바로 옮긴다 — 넘김 효과를 바꿀 때 topics.js 는 고리만 두고 모양 · 길이는 fx.js 에서. 끄는 넘김(drag)은 묻지 않는다. 「장으로 보기」 전환도 같은 덮개(`.fx-tx-full`) — **다 덮인 뒤에** 단추를 다시 눌러 무거운 전환을 시작한다(덮는 도중 메인 스레드가 막히면 Chrome 이 애니메이션을 처음부터 다시 틀어 덮개가 깜빡였다) |
| 데모 영상(모션) | `assets/motion.js` | 캔버스 장면. 테마가 바뀌면 `MOTION.redrawAll()` |

## 3. 새 효과를 넣는 순서

1. 위 표에 같은 일을 하는 것이 있는지 본다 → 있으면 그것을 고친다.
2. `fx.js` 에 함수 하나로 넣고 `CONF` 에 이름을 더한다(끌 수 있게). `start()` 에서 `try { } catch` 로 부른다 — 효과 하나가 깨져도 페이지는 산다.
3. CSS 는 `style.css` **맨 끝 FX 블록 안**에, `html.fx-on` 아래 · `@media screen` 안에. 인쇄 블록(`@media print`)에서 끈다.
4. 다음을 모두 정한다(코드 주석에 한 줄씩):
   - 동작 줄이기: 멈춘 한 장 / 안 그림 (`RM.matches`)
   - 인쇄: 숨김 + `holds` 에 정리 함수(인쇄 직전 · 「장으로 보기」 직전에 불림)
   - 장 넘김(`html.tabmode`): 돌아도 되나? 절을 옮기거나 복사(`copyPins`)해도 안전한가? `tm:mode` 에 다시 재기
   - 화면 밖 · 다른 탭: rAF 루프는 `loops` 에 이름을 넣고 빼서 `FX.info().loops` 로 보이게
   - 손가락 기기: 마우스 전용이면 `FINE.matches` 에서만
5. 루트 `CLAUDE.md` 5-8절 표에 한 줄 더한다(무엇 · 어디 · 주의).
6. 아래 6절 점검을 돌린다. 곡선 · 길이 · 누름 반응은 `emil-design-eng`, 마지막 규칙 검사는 `web-design-guidelines`(같은 `.claude/skills/`).

## 4. 반드시 지킬 것 (이 저장소에서 실제로 깨졌던 것들)

- **첫 화면 한 장**: 1463×800 · 1280×720 · 390×664 에서 핵심 성과 숫자가 첫 화면 안. 효과가 배치를 안 바꾸면 자동으로 지켜진다 — fx-audit 「layout」 이 ?fx=0 과 위치를 0.5px 단위로 비교.
- **PDF 장 수**: 전체 15 · 요약 7 — 맑은 고딕도 15 · 7(2026-12-06 쪽 맞춤 4차, 그 전 16 · 7 · 맑은 고딕 17 · 8). fx-audit `--pdf` 가 효과 켬 / 끔 장 수를 비교. 인쇄에서 캔버스 · 고리 · 테두리 빛을 숨기고 그라데이션 글자는 단색으로.
- **글자 대비 4.5:1**: 첫 화면 빛은 바탕을 바꾼다. 라이트는 밝은 파스텔(바탕보다 많이 어두워지지 않는 색), 다크는 낮은 투명도. 소개 글자 자리 곱(`--fx-a-text`)을 올리기 전에 fx-audit 「contrast」 를 본다. 색 토큰은 `:root` · 다크 미디어 · `[data-theme="dark"]` 세 곳을 같이 고친다.
- **인쇄 직전 순서**: `fx.js` 는 `app.js` **앞**에 읽힌다 — `beforeprint` 가 먼저 돌아 글자 효과를 원래 글자로 돌려놓은 뒤에 app.js `printWrap` 이 인쇄 줄바꿈 공백을 넣는다. 순서를 바꾸면 해독 중이던 꼬리표가 엉터리 글자로 PDF 에 찍힐 수 있다. 시작(`start`)은 DOMContentLoaded.
- **장 넘김 전환**: `#modeBtn` 클릭을 캡처 단계에서 받아 `hold()` — 절을 옮기기 전에 진행 중인 효과를 끝낸다.
- **반복 애니메이션의 blur 금지**: keyframes 의 `filter: blur` 는 합성(compositing)이 안 돼 넘김이 끊겼다(CLAUDE.md 5-5 「넘김 성능」). 빛 번짐은 캔버스나 미리 흐린 그라데이션으로.
- **무거운 일을 가리는 애니메이션은 다 끝난 뒤에 무거운 일을 시작**(2026-12-09 「장으로 보기」 덮개): 애니메이션을 걸고 바로(또는 몇 프레임 안에) 메인 스레드를 1초 넘게 막으면, 풀리는 순간 Chrome 이 그 애니메이션을 처음부터 다시 틀어 가림막이 한순간 사라졌다 다시 덮였다. 덮개 애니메이션의 `finished` + 두 프레임 뒤에 무거운 일을 시작한다(다 덮인 멈춘 그림은 막혀도 그대로) — fx.js `passOn`.
- **위치는 `translate` 속성, 크기는 `scale` 속성**(2026-11-28 고리): 개별 속성은 translate → rotate → scale → transform 순으로 합성된다. 위치를 `transform: translate3d()` 에 두고 크기를 `scale` 로 주면 scale 이 이동값까지 곱해 요소가 「배율 × 좌표」로 날아간다(고리가 링크 위에서 234~500px 떨어져 그려졌다). 마우스를 따라가는 요소는 `el.style.translate` 로 옮기고, lerp 는 프레임 수가 아니라 시간 기준(`k = 1 − exp(−dt / τ)`) — 프레임당 고정 계수는 60Hz · 144Hz · 바쁜 프레임에서 따라오는 속도가 2~4배 달라진다.
- **`<html>` 에 자주 바뀌는 사용자 정의 속성 금지**: 문서 전체 스타일 재계산. 마우스 좌표 같은 것은 그 요소(`.fx-stage` 등)에.
- **첫 화면 로드 예산**: 11-23 fx.js 포함 문서까지 14~15개 · 압축 없이 약 810~870KB(CLAUDE.md 6절 5). 새 파일 · 이미지를 붙이기 전에 정말 첫 화면에 필요한지. 무거운 것은 `load` 뒤 · 화면에 올 때.
- **원본 대시보드 · 실명**: 효과용 그림 · 영상에도 실제 사내 화면 · 상품명을 쓰지 않는다(CLAUDE.md 4절).

## 5. 레시피 (복사해 쓴다)

**원형 테마 전환 (View Transitions)**
```js
const t = document.startViewTransition(apply);
t.ready.then(() => document.documentElement.animate(
  { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
  { duration: 720, easing: 'cubic-bezier(.3,0,.12,1)', pseudoElement: '::view-transition-new(root)' }));
// CSS: html.fx-vt::view-transition-old(root), html.fx-vt::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
```

**테두리를 도는 빛 (@property)**
```css
@property --fx-ang { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
.x::after { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1.5px; pointer-events: none;
  background: conic-gradient(from var(--fx-ang), transparent 0 228deg, var(--accent) 300deg, #fff 332deg, transparent);
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); opacity: 0; animation: spin 2.6s cubic-bezier(.45,.05,.25,1) 1 both; }
@keyframes spin { 0% { --fx-ang: 0deg; opacity: 0; } 12%, 78% { opacity: 1; } 100% { --fx-ang: 360deg; opacity: 0; } }   /* 한 바퀴 돌고 사라짐 — infinite 금지 */
```

**마우스 쪽으로 기울기 (개별 속성 + lerp)** — 부모에 `perspective`, 요소에 `el.style.rotate = \`${-ny} ${nx} 0 ${deg}deg\``(축-각). 매 프레임 `x += (target - x) * .16`, 0 에 닿으면 `removeProperty`. `transition` 은 쓰지 않는다.

**스크롤에 묶인 움직임 (CSS 만 — 지원 브라우저에서만)**
```css
@supports (animation-timeline: view()) {
  html.fx-on .x { animation: fxPar linear both; animation-timeline: view(); animation-range: entry 0% cover 50%; }
  @keyframes fxPar { from { translate: 0 24px; opacity: .4; } to { translate: none; opacity: 1; } }
}
```
`animation` 을 이미 쓰는 요소에 걸면 그 애니메이션을 덮어쓴다 — 안쪽 요소나 가상 요소에.

**WebGL 한 장짜리 셰이더** — 삼각형 하나(`[-1,-1, 3,-1, -1,3]`)로 화면을 덮고 프래그먼트 셰이더만. `premultipliedAlpha: true` 면 `gl_FragColor = vec4(col * a, a)`. 해상도는 CSS 크기 × 0.5 이하, fps 상한, IntersectionObserver · `visibilitychange` 로 멈춤, `webglcontextlost` 에서 CSS 그라데이션으로. `fx.js aurora()` 가 본보기.

**첫 로드를 붙잡지 않기**(2026-11-26 본인 「로딩이 길어졌다」): WebGL 컨텍스트 · 셰이더 같은 무거운 준비는 `requestIdleCallback(f, { timeout: 500 })` 로 첫 그리기 뒤에, 셰이더는 `KHR_parallel_shader_compile` 이 있으면 걸어 두고 `COMPLETION_STATUS_KHR` 만 프레임마다 묻는다(`fx.js aurora()`). 첫 화면에서 저절로 도는 효과는 3초 안팎으로 — 첫 화면이 다 멈추기 전까지는 「아직 로딩 중」으로 읽힌다. 처음 크기를 재는 일은 ResizeObserver 의 첫 알림에 맡긴다(그리는 도중 바로 재면 페이지 전체를 한 번 더 배치).

**한 번만 — 화면에 들어올 때**: `new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } }), { threshold: .9 })`, 시작할 때 이미 화면 안인 것은 건드리지 않는다(깜빡임). CSS 만으로 된 장식은 `animation-iteration-count: 1` + `fill-mode: both` 로 두고 app.js `LOOPERS` 에 더하면 화면 밖에서 시작 전 그대로 멈춰 있다가 들어올 때 돈다(`.anim-idle`). 효과 층만 멈추려면 fx.js 의 `.fx-idle`.

**마우스를 올리면 다시** — app.js `wireReplay()` 의 `REPLAY_HOSTS`(카드 선택자) · `REPLAY_NAMES`(@keyframes 이름)에 더한다. 끝난(`finished`) 애니메이션만 기다림(delay)을 건너뛰어 처음으로 되감는다. **CSS `:hover` 에서 `animation-name` 을 바꾸지 말 것** — 마우스를 뗄 때 원래 이름으로 돌아가며 한 번 더 돈다(예전 fxBeamAgain · fxFlowAgain). 되감을 것은 `fill-mode: both` 라야 한다(끝나고 사라진 애니메이션은 `getAnimations()` 에 없다).

## 6. 점검

```bash
# 저장소 루트에서 정적 서버 (아무거나)
python -m http.server 8765
# 다른 창에서 — 1463×800 · 1280×720 · 390×844 × 라이트 · 다크, 동작 줄이기, 장 넘김, PDF
node .claude/skills/web-motion/scripts/fx-audit.js --pdf            # 결과 표 + _fx-audit/ 에 그림 · json (✗ 있으면 종료 코드 1)
node .claude/skills/web-motion/scripts/fx-audit.js --quick          # 빠르게(1463 · 390 라이트만, PDF 없음)
```
- `errors` 스크립트 · 콘솔 오류 0 · `overflow` 가로 넘침 0 · `layout` 효과 끔과 위치 같음 · `text` 끝난 뒤 글자 같음 · `contrast` 첫 화면 글자 대비(효과 켬이 4.5 이상이거나 끔보다 안 나쁨) · `frames` 스크롤 중 25ms 넘는 프레임 비율(끔보다 8%p 넘게 나쁘면 △/✗ — 켬 · 끔을 번갈아 3번씩 재 가운데 값, 2026-11-29 부터. 한 번씩 재면 같은 판도 23~56% 를 오간다. 가운데 값이라 첫 굴림 한 번의 비용 — 늦게 받는 데모 · 차트 첫 그리기 — 은 빠지고 효과 켬 / 끔의 차이만 본다) · `endless` 끝없이 도는 CSS · 스크립트 애니메이션(iterations Infinity) 0(화면마다 · 장 넘김 — 2026-11-26) · `loops` 동작 줄이기에서 루프 0 · `deck` 장 넘김 켜짐 · `stage` 넓은 화면 장 넘김 첫 장 빛 무대 = 장 상자(1px 이하 — 2026-11-29) · `pdf` 장 수 같음.
- playwright 가 필요하다 — 저장소 · NODE_PATH 에 없으면 npx 캐시(`%LOCALAPPDATA%\npm-cache\_npx\*\node_modules\playwright`)에서 스스로 찾고, playwright 전용 크로미움이 없으면 설치된 Chrome 으로 띄운다(2026-11-29 — 이 PC 는 그대로 `node …/fx-audit.js` 로 돈다. 다른 Chrome 은 `FX_CHROME`). `--soft` = 소프트웨어 GL(그래픽 가속 없는 PC 흉내). 작업 폴더의 다른 점검(`node tools/demo-wash.js --check` · `check-numbers.js` · `site-gate.js`)도 그대로 돌린다.
- 눈으로: 화면 기록(playwright `recordVideo`)으로 첫 화면 마우스 이동 · 테마 전환 · 스크롤을 찍어 본다. 실제 휴대폰 · 트랙패드 손맛은 `미검증` 으로 적는다.
- (2026-11-29) **이 PC 의 설치된 Chrome 은 헤드리스에서도 실제 그래픽 카드(Intel Arc 140T · Direct3D11)로 WebGL 을 그린다** — `executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe'` 에 인자 없이(`FX.info().aurora.soft === false` · level 0). 회사 PC 같은 소프트웨어 GL 을 흉내 내려면 `--use-angle=swiftshader --enable-unsafe-swiftshader`. 빛이 「멈춘 한 장(still)」으로 내려간 상태는 프레임마다 38ms 바쁜 일을 끼우고 첫 화면 위에서 마우스를 움직이면 재현된다.
- (2026-11-29) 장 넘김 시험에서 `page.click('#modeBtn')` 은 상단 바가 접혀 있으면(`html.mast-off`) 단추를 보이게 하려고 **페이지를 위로 굴린 뒤** 누른다 — 「장으로 보기」가 엉뚱한 장(1,000px 넘게 위의 절)으로 열린 것처럼 보인다. 스크롤 위치를 지키려면 `page.evaluate(() => document.getElementById('modeBtn').click())`.

## 7. 손잡이

| 바꾸고 싶은 것 | 어디 |
|---|---|
| 첫 화면 빛 색 · 세기 | `style.css` FX 블록 `--fx-a1~3` · `--fx-a-max` · `--fx-a-text`(세 곳: `:root` · 다크 미디어 · `[data-theme="dark"]`) |
| 그라데이션 글자 색 | `--fx-g1~3` (대비 4.5:1 넘는 색만) |
| 점 격자 | `--fx-dot` · `--fx-dot-hi`, 간격 `background-size: 22px` |
| 테두리 빛 대상 · 속도 | `fx.js BEAM` · `.fx-beam::after` `animation` 초 |
| 기울기 대상 · 각도 | `fx.js TILT` · `pointerFx()` 의 `max`(넓은 카드 3.2° · 작은 카드 5.5°) |
| 효과 하나만 끄기 | 페이지에서 fx.js 앞에 `window.FX_CONF = { cursor: false }` |
| 전부 끄기 | 주소 `?fx=0` · `localStorage.setItem('psj-fx', '0')` |
| 지금 상태 보기 | 콘솔 `FX.info()` — 켜진 효과 · 돌고 있는 루프 · 빛 해상도 단계 |

## 8. 다음 후보 (아직 안 넣음 — 넣을 때 위 순서대로)

- 다크 모드 차트 선 네온(선에만 `drop-shadow` — 막대 · 글자에는 금지)
- 「성과 추이」 차트 선이 그려지듯(`stroke-dashoffset`) — `drawPerf(true)` 등장과 겹치는지 먼저 확인
- 절 사이 스크롤 연결선(오른쪽 목차 레일과 겹치지 않게)
- `en.html` 에도 fx.js(첫 화면 구조가 달라 aurora 대상 · 테마 단추 연결을 따로)

## 9. 3D 공간 구도 — 시험판 `space3d.html` (2026-12-14)

본인 「3D 웹페이지 = 차트 하나가 아니라 페이지 구도 · 시각 효과 전체를 3D 로」. 본판 index.html 은 그대로, 사본 `space3d.html`(작업 폴더 `_work\hero3d\make-space3d.py <저장소>` 가 index.html 에서 만듦 — index 를 고친 뒤 다시 돌린다)에 `assets/space3d.css` · `assets/space3d.js` 만 더했다. 라이브러리 없음(three.js gzip 약 198KB 를 안 씀) · 외부 요청 0.

| 층 | 하는 일 | 지킬 것 |
|---|---|---|
| ① 뒤 공간(WebGL, body 첫 자식 fixed · z −1) | 바닥 격자(fwidth) · 지평선 빛 · 안개 · 빛 알갱이 · 절마다 빛의 관문 · 절마다 바닥 빛 색. 카메라는 **실제 스크롤 위치**로 나아감(가상 스크롤 금지) | 필요할 때만 그림(지수 따라가기가 멎으면 루프 멈춤 — 쉴 때 0프레임), 프레임 평균 32ms 넘으면 해상도 한 단계씩 낮추고 이 탭에서 기억, WebGL 이 끊기면 배경만 빠지고 되찾으면 셰이더 · 버퍼를 새로 만들어 다시 보임 |
| ② 절 = 떠 있는 판 | 화면 가운데 띠 밖에서 화면 쪽 가장자리를 경첩으로 젖힘(원통 drum) + 먼 쪽 안개 · 긴 절 안 카드도 아래에서 일어섬(개별 `rotate` 속성) · 절 제목이 바닥에서 일어섬(처음 한 번) | **읽는 동안은 반듯**(띠 안에서는 transform 을 비워 fixed 기준 상자가 안 생기게). 위치는 offsetTop 으로(transform 영향 없음). 카드 기울기(fx.js TILT 대상)와 같은 칸에 rotate 를 겹치지 않는다 |
| ③ 첫 화면 깊이 층 | 소개 · 핵심 과업 머리 · 데이터 칸 · 핵심 성과를 깊이가 다른 층으로, 마우스로 살짝 돎 · 처음 1.4초 날아 들어오기 | 쉴 때 크기는 원래와 같게(scale 로 원근 상쇄) · 760px 이하 끔 |

- **(2026-12-21) 둘째 판 — 위 표의 ① 격자 · 관문, ② 원통 젖힘 · 카드 일어서기, ③ 첫 화면 깊이 층은 「B급」 평으로 걷어냄.** 지금: ① 데이터 도시(series.js 7줄 × 22달 기둥 · 해 그림자 = 높이 지도 텍스처로 광선 쏘기 · 바닥 반사 = 기둥을 뒤집어 한 번 더 · 망원 34°) ② 판은 떠날 때 scale + 안개만(기울이지 않음) ③ 판 사이 20vh 창. 교훈: 3D 를 글자 판에 걸면 싸 보이고, 3D 는 판 바깥 · 사이에서 조명 · 재질 · 그림자로 보여야 한다. 넓은 화각 · 윤곽선 빛 · 라벤더 안개는 장난감처럼 보였다.
- **(같은 날 셋째 손질)** ① 아직 안 솟은 달은 바닥에 아무것도 그리지 않음(예전엔 높이 0.015 칸이 하늘빛을 받아 밝은 타일로 깔렸다 — 셰이더에서 `discard` · 그림자 · 발치 그늘도 솟은 만큼) ② 바닥 시간 눈금 글자 「25.01 · 25.07 입사 · 26.10」(캔버스 바로 위 DOM 층 · 판 아래 — 3D 좌표를 화면에 투영, 그 달이 솟은 뒤에만, 비스듬히 봐 붙으면 입사만 남김) ③ 라이트 = 흰 모형에 윗면만 칠함(더하면 흰색에 묻힘) · 강조색은 하늘 쪽으로 섞음(밝게 칠한 #2743d4 는 남보라로 떴다) · 솟는 중 어둡게 하기는 다크에서만(라이트는 회색 칸이 됐다) ④ 첫 화면은 판이 약간 작게(−5%) 시작해 카메라가 내려앉는 동안 제자리로(1.9초 안 · 한 번) ⑤ 화질 낮추기가 50ms 넘는 프레임을 빼고 세던 버그 — 정작 느린 기기에서 안 내려갔다(이제 느린 프레임도 세고 1초면 판단). 시험 막대는 5초 뒤 지금 안 하나로 접힘. **판 유리(backdrop-filter)는 시험해 보고 뺌** — 뒤 하늘이 종이색 계열이라 화소 차이가 거의 없는데 비용만 든다.
- **(같은 날 넷째 손질 — 본인이 보고 「못 쓰겠다 · 보류」. 이 방향(DOM 칸을 그림 상자로 떼어 날리기)을 다시 꺼내기 전에 본인에게 먼저 묻는다) (본인 「뒷 배경만 3D 말고 화면 속 물체를 3D 로 — 1 · 3 진행」) 화면 속 물체가 그림 상자로 날아감**(space3d.js ③ 「화면 속 물체」): ① 핵심 성과 4칸 = 첫 화면을 지나면 칸이 그림으로 떠 포물선을 그리며 첫 화면 아래 창의 받침 위에 내려앉음(받침 높이 = 공개 숫자 「A → B」 증가율 · 없으면 % 값, 휴대폰 2×2) ② 주요 업무 카드 10장 = 그로스 아래 창에서 부채꼴 카드 묶음으로 펼쳐졌다가 1 · 2장은 묶음에서, 3장부터는 아래에서 날아와 제자리에 앉고 내려앉는 끝에 진짜 DOM 과 겹쳐 바뀜(읽는 상태는 늘 DOM 글자). 그림은 DOM 을 캔버스 2D 로 직접 그림(`raster` — 바탕 · 테두리 · 둥근 모서리 · 글자(Range 낱말 상자) · 그림 · 인라인 SVG · 캔버스), 한가할 때 줄 세워 뜸, 숫자 굴림이 끝난 뒤. 모양 = 둥근 각기둥(앞면은 그림 그대로 · 옆면 · 반사광 · 안개). 창 두 개는 `.s3-stage`(판 사이를 넓힘 — 장으로 보기 · 인쇄에서는 0). 물체는 덧캔버스 `.s3-fly`(fixed · z 40 · 누르기 통과) + 뒤 캔버스(도시와 깊이 비교)에 그리고 창 띠 밖은 잘라냄. **지킬 것**: 장으로 보기 · 인쇄(beforeprint ~ afterprint 동안 그리기 멈춤 + 인쇄 CSS `opacity: 1 !important`) · 동작 줄이기 · flat · `?fx=0` · WebGL 끊김 = DOM 칸 그대로. 그림자 셰이더 uniform 정밀도를 VS · FS 에서 같게(다르면 링크 실패로 효과가 통째로 꺼졌다). 크기 비교는 offsetWidth(판이 scale 로 물러나는 동안 getBoundingClientRect 로 재면 그림을 계속 버렸다). 점검(헤드리스 · 소프트웨어 GL): 1463 다크 · 1280 라이트 · 390 · 동작 줄이기 · flat · fx=0 오류 0 · 넘침 0 · 끝없는 애니메이션 0 · 쉬면 2~3초 안 0프레임, 인쇄 중 숨은 칸 0, 장으로 보기 왕복 숨은 칸 0. 실제 GPU 손맛 `미검증`.
- 안(`?s3=`): on(기본) · tight(판 간격 좁게) · flat(원래 화면). (첫 판의 deep · world 는 없앰) `?fx=0` = flat. 장으로 보기 · 인쇄 · 동작 줄이기에서는 모두 원래 모양(tm:ready 에서 다 풀고 tm:mode · tm:stop 에서 다시 잼).
- **글 뒤에 밝은 3D 요소를 지나가게 하지 않는다** — 판 없는 첫 화면을 시험했더니 빛 기둥 위 글자 대비가 1.6~2.5 로 무너졌다(판이 있으면 최저 4.86). 3D 는 판 바깥 · 판 사이에서만 보이게.
- 「들어가기 · 로딩」 문은 쓰지 않는다 — 벤치마킹한 개인 3D 사이트 10곳 중 5곳이 이 꼴이었지만 채용 담당자는 숫자를 바로 봐야 한다.
- 셰이더 `#ifdef` · `#extension` 은 줄 첫머리에(앞에 `\n`). 정밀도는 `getShaderPrecisionFormat` 으로 highp 가 되면 highp(휴대폰 격자 떨림 방지).
- 점검: 작업 폴더 `_work\hero3d\qa\`(읽어보기.md — s1 · s2 · con · s5 · bench · live3d) — 화면 7가지(1463 다크 · 라이트 · deep · 1280 world · 390 · 1920 · flat) 오류 · 외부 요청 · 쉴 때 프레임 · 가로 넘침 · 끝없는 애니메이션 0, 기능 20항목(인쇄 · 동작 줄이기 · 장으로 보기 왕복 · ?fx=0 · 테마 · WebGL 끊김 → 되찾음), 판 위 글자 대비(글자를 투명하게 한 캡처 위 칸마다 아래 5% 픽셀 대비 ≥ 4.5).
- 사례 · 벤치마킹: 작업 폴더 `_work\docs\3D_우수사례_20261214.md`(23곳 + 직접 연 10곳) · `3D_디벨롭_조사_20261213.md`. 다음 후보: Oryzo 식 길잡이 오브제(바닥 위를 함께 나아가는 작은 데이터 오브제), 장으로 보기 3D 방(Cartier 식), 곡선 경로 갤러리(Curve Gallery 식).

## 하지 말 것

- 스크롤 가로채기(관성 스크롤 라이브러리) — 상단 바 접기 · 레일 · 장 넘김 휠 처리가 모두 기본 스크롤에 기대고 있다.
- 내용을 막는 로딩 화면 · 인트로 — 본인이 「첫 화면이 늦게 나온다」를 싫어한다(11-23).
- 마우스를 따라다니는 장식(고리 · 점 · 빛 꼬리) · 기본 커서 숨기기 — 2026-11-28 하루에 세 번 바꾼 끝에 본인이 「맞춤 화살표」로 정했다(따라오는 고리 = 커서와 둘이 겹침 · 점 표시 = 「너무 별로」 · 기본 커서를 숨기면 메인 스레드가 막힐 때 같이 멈춤). 커서 모양을 바꾸려면 「맞춤 화살표」 그림을 고친다 · 글자 위 시차(parallax) · 숫자 위를 지나가는 빛 띠(읽기 방해).
- 소리 자동 재생.
- View Transition 의사 요소(`::view-transition-*`)에 WAAPI(`root.animate(…, { pseudoElement })`) 걸기 — 그 애니메이션이 도는 중에 전환이 건너뛰어지면(새 `startViewTransition` 이 앞 전환을 건너뜀 · 테마 창에서 0.9초 안쪽으로 연달아 고름) Chrome 렌더러가 영구히 멈췄다(2026-12-05 T-50 — 헤드리스 13/13 · 실제 Chrome 158). 전환 애니메이션은 CSS(`@keyframes` + 사용자 정의 속성 — style.css `fxVtIn`)로, 전환 표시(`fx-vt`)는 가장 최근 전환이 끝날 때만 뗀다. 시험: 작업 폴더 `_work\analytics\qa\t50\vt-bisect.js <저장소 루트> base 3`(멈춤 0 이어야).
