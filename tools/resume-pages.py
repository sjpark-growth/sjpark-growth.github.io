# resume-pages.py — 이력서 PDF(files/sjpark_resume.pdf)를 쪽 그림(files/resume-p1.webp …)으로 바꾸고
# 보기 페이지 resume-pdf.html 의 <!-- pages:start --> ~ <!-- pages:end --> 사이를 다시 쓴다. (2026-11-22)
#
# 왜: 포트폴리오의 「이력서 PDF」 링크는 PDF 를 바로 내려받지 않고 새 창(resume-pdf.html)에서 먼저 보여 준다.
#     휴대폰(안드로이드 크롬 · 카카오톡 안 브라우저)은 PDF 를 페이지 안에 그리지 못하거나 곧바로 내려받아 버려서,
#     어디서나 같게 보이도록 쪽을 그림으로 보여 주고 내려받기는 그 페이지의 단추로 한다.
#
# (2026-12-23) 같은 PDF 에서 글도 뽑아 <!-- text:start --> ~ <!-- text:end -->(접힌 「글자로 보기」)와 쪽 그림 대체 글을 만든다.
#     화면 읽기 프로그램 · 링크를 읽는 AI 도구가 내용을 읽게. PDF 의 태그(문서 구조) 차례대로 읽어 숫자와 이름이 섞이지 않는다.
#     메일 · 전화 꼴이 있거나 빠진 글이 있으면 멈추고 아무것도 쓰지 않는다. 「글자로 보기」 안은 손으로 고치지 않는다.
#
# 쓰는 법(저장소 맨 위에서): python -I -X utf8 tools/resume-pages.py [--text]
#   - --text = 쪽 그림은 그대로 두고 글 · 대체 글만 다시 쓴다(PDF 제목처럼 모양이 안 바뀐 때).
#   - 필요한 것: poppler 의 pdftoppm(PATH), Python Pillow · pdfplumber(pip install pdfplumber).
#   - 이력서 PDF 를 바꾸면(files/sjpark_resume.pdf) 이 도구를 다시 돌리고 그림 · resume-pdf.html 을 같이 커밋한다.
#   - 쪽 수가 줄면 남는 옛 그림(resume-pN.webp)은 지운다.
import glob
import html as H
import os
import re
import subprocess
import sys
import tempfile

import pdfplumber
from pdfplumber.structure import PDFStructTree

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(ROOT, 'files', 'sjpark_resume.pdf')
OUT = os.path.join(ROOT, 'files')
PAGE = os.path.join(ROOT, 'resume-pdf.html')
DPI = 150          # A4 → 1240×1754 — 휴대폰 3배 화면 · PC 125% 배율에서도 글자가 흐리지 않은 크기
QUALITY = 80


BLOCKS = ('H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'LI', 'Caption')
CAPS = re.compile(r'^[A-Z][A-Z &]+$')      # 제목 옆 영문 꼬리표(PROFILE · CAREER …) — 한국어 제목이 바로 옆에 있어 글에서는 뺀다


BADGE = ('모자이크', '데모 · 임의 값')      # 그림 위 꼬리표(글에는 그림이 없고, 같은 안내가 쪽 머리 문장에 있다)


# ---- PDF 글 뽑기 -------------------------------------------------------------
class Run:
    """태그 PDF 의 글 조각 하나(같은 서식으로 이어진 글). 조각 안에서 줄이 바뀐 자리에는 빈칸을 되살린다."""

    def __init__(self, page, chars, parent):
        self.page, self.parent = page, parent
        self.size = chars[0]['size']
        self.x0, self.y0 = chars[0]['x0'], chars[0]['bottom']
        self.x1, self.y1 = chars[-1]['x1'], chars[-1]['bottom']
        t, prev = '', None
        for c in chars:
            if prev is not None and abs(c['bottom'] - prev['bottom']) > self.size * .6:
                t = wrap(t)
            t += c['text']
            prev = c
        self.text = t


def wrap(t):
    """줄 끝 — 띄어쓰기 없이 붙은 가운뎃점(「구성·가격」) 뒤에서 꺾인 것만 붙이고 나머지는 빈칸."""
    return t if re.search(r'\S·$', t) or t.endswith(' ') else t + ' '


def tidy(t):
    return re.sub(r'\s+([,.])', r'\1', re.sub(r'\s+', ' ', t.replace('\u00a0', ' '))).strip()


def join(runs, li=False):
    """한 덩어리(제목 · 문단 · 목록 한 줄)의 조각을 화면 위치를 보고 잇는다."""
    kpi = li and max(r.size for r in runs) - min(r.size for r in runs) > .4
    out, first = '', True
    for i, r in enumerate(runs):
        if i:
            p = runs[i - 1]
            if r.page != p.page or abs(r.y0 - p.y1) > max(p.size, r.size) * .6:      # 줄이 바뀜
                if kpi and first:                                                    # 숫자 칸 — 「이름: 값, 기간」 · 「값: 설명」
                    out, first = out.rstrip() + ': ', False
                elif kpi and not re.search(r'\S·$', out) and (abs(r.size - p.size) > .4 or max(q.size for q in runs) > 15):
                    out = out.rstrip() + ', '
                else:
                    out = wrap(out)
            else:
                gap = r.x0 - p.x1
                if gap > 14:
                    out = out.rstrip() + ', '
                elif li and i == 1 and gap > 7:                                           # 「핵심어 | 설명」
                    out = out.rstrip() + ': '
                elif gap > r.size * .18 and not re.search(r'\S·$', out):
                    out += ' '
        out += r.text
    return re.sub(r' ([+−][\d.,]+%p|[\d.]+배)(?=:)', r' (\1)', tidy(out)) if kpi else tidy(out)      # 「16.5% (−21.5%p): …」


def cut(p, r, chips):
    """태그 없는 칸에서 앞 조각 p 와 r 을 나눌지 — 같은 줄에 떨어져 놓였거나(칩 · 이름표) 글자 크기가 다른 줄로 바뀜."""
    if re.search(r'\S·$', p.text):
        return False
    if r.page != p.page or abs(r.y0 - p.y1) > max(p.size, r.size) * .6:
        return chips or abs(r.size - p.size) > .4
    return r.x0 - p.x1 > 6


def read_pdf():
    """[(종류, 글, 쪽)] — 종류 h2(이력서 · 경력기술서 …) · h3 · h4 · h5 · p · li"""
    pdf = pdfplumber.open(PDF)
    chars, used = {}, set()
    for pg in pdf.pages:
        for c in pg.chars:
            if c.get('mcid') is not None:
                chars.setdefault((pg.page_number, c['mcid']), []).append(c)
    groups = []                                    # [종류, 묶음 열쇠, [Run]]

    def walk(e, block, parent, path):
        kind = e['type']
        if kind in BLOCKS:
            block = (kind, path)
        for m in e.get('mcids', []):
            key = (e.get('page_number'), m)
            used.add(key)
            cs = chars.get(key)
            if not cs or not ''.join(c['text'] for c in cs).strip():
                continue
            k = block or ('', parent)
            if not groups or groups[-1][:2] != [k[0], k[1]]:
                groups.append([k[0], k[1], []])
            groups[-1][2].append(Run(key[0], cs, parent))
        for i, c in enumerate(e.get('children', [])):
            walk(c, block, path, path + (i,))

    for i, e in enumerate(PDFStructTree(pdf)):
        walk(e.to_dict(), None, (), (i,))
    lost = [''.join(c['text'] for c in v) for k, v in chars.items() if k not in used]
    if lost or not groups:
        sys.exit('PDF 글 일부를 구조에서 못 찾음 — 멈춤: %r' % lost[:3])

    items = []                                     # 태그 없는 칸(div)은 같은 줄에 놓인 것끼리 한 줄로
    i = 0
    while i < len(groups):
        kind, _, runs = groups[i]
        i += 1
        if kind:
            items.append([kind, [runs]])
            continue
        row = []
        while True:
            chips = False                          # 이 칸에서 이미 떨어져 놓인 조각이 나왔으면 줄이 바뀌어도 새 칩
            for r in runs:
                if row and r is not runs[0] and cut(row[-1][-1], r, chips):
                    chips = True
                    row.append([])
                elif not row or r is runs[0]:
                    row.append([])
                row[-1].append(r)
            if i >= len(groups) or groups[i][0]:
                break
            nx, a = groups[i][2][0], row[0][0]
            if nx.page != a.page or abs(nx.y0 - a.y0) > 13 or nx.x0 < row[-1][0].x0 - 1:
                break
            runs = groups[i][2]
            i += 1
        items.append(['', row])
    items = [it for it in items if join(it[1][0]) not in BADGE]
    for j in range(len(items) - 1):                # 왼쪽 기간 칸이 제목보다 먼저 나오면 제목 뒤로
        a, b = items[j], items[j + 1]
        ra, rb = a[1][0][0], b[1][0][0]
        if a[0] in ('', 'P') and b[0] in ('H3', 'H4') and ra.page == rb.page and (
                abs(ra.y0 - rb.y0) < 12 and ra.x0 < rb.x0 or re.match(r'20\d\d\.', ra.text) and 0 < rb.y0 - ra.y0 < 24):
            items[j], items[j + 1] = b, a

    out = []
    for kind, row in items:
        page = row[0][0].page
        parts = [join(r, kind == 'LI') for r in row]
        if kind == '' and CAPS.match(parts[0]) and len(row) > 1:       # 쪽 머리 「CAREER DETAIL 경력기술서 … 박성준」
            out.append(('h2', parts[1], page))
            if parts[2:]:
                out.append(('p', ', '.join(parts[2:]), page))
        elif kind in ('H2', 'H3', 'H4'):
            runs = [r for r in row[0] if not CAPS.match(r.text.strip())] or row[0]
            out.append(('h' + str(int(kind[1]) + 1), join(runs), page))
        elif kind == 'LI':
            out.append(('li', parts[0], page))
        else:
            line = parts[0]
            for a, b, t in zip(row, row[1:], parts[1:]):
                near = abs(b[0].y0 - a[-1].y1) < 6 and b[0].x0 - a[-1].x1 < 7
                label = a is row[0] and len({r.parent for g in row for r in g}) > 1 and a[0].size < b[0].size + .1 and not re.search(r'\d', parts[0])
                line += (' ' if near and kind == '' and a[0].size < b[0].size - .1 else ': ' if label else ', ') + t
            out.append(('p', line, page))
    out = [(k, t, p) for k, t, p in out if t]
    text = '\n'.join(t for _, t, _ in out)
    if re.search(r'[\w.+-]+@[\w-]+\.[\w.]+|\b0\d{1,2}[-. )]*\d{3,4}[-. ]?\d{4}\b|\+82', text):
        sys.exit('뽑은 글에 메일 · 전화 꼴이 있음 — 멈춤')
    return out, len(pdf.pages)


def text_html(items):
    rows, ul = [], False
    for k, t, _ in items:
        if (k == 'li') != ul:
            rows.append('</ul>' if ul else '<ul>')
            ul = k == 'li'
        rows.append('<%s>%s</%s>' % (k, H.escape(t, quote=False), k))
    if ul:
        rows.append('</ul>')
    return rows


def alts(items, n):
    """쪽 그림 대체 글 — 그 쪽에서 시작하는 제목들."""
    res, doc = [], ''
    for p in range(1, n + 1):
        here = [(k, t) for k, t, q in items if q == p]
        top = [t for k, t in here if k == 'h2']
        name = top[0] if top else doc + ' 이어서'
        doc = top[0] if top else doc
        hs = [t for k, t in here if k in ('h3', 'h4')]
        hs = [re.sub(r' \(.*\)$', '', t) for t in hs][:8]
        res.append('이력서 %d / %d쪽 — %s%s' % (p, n, name, ': ' + ', '.join(hs) if hs else ''))
    return res


# ---- 쪽 그림 -----------------------------------------------------------------
def draw():
    from PIL import Image
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['pdftoppm', '-r', str(DPI), '-png', PDF, os.path.join(tmp, 'p')], check=True)
        pngs = sorted(glob.glob(os.path.join(tmp, 'p-*.png')), key=lambda p: int(re.search(r'-(\d+)\.png$', p).group(1)))
        if not pngs:
            sys.exit('쪽 그림을 못 만듦')
        sizes = []
        for i, src in enumerate(pngs, 1):
            im = Image.open(src).convert('RGB')
            dst = os.path.join(OUT, 'resume-p%d.webp' % i)
            im.save(dst, 'WEBP', quality=QUALITY, method=6)
            sizes.append(im.size)
    n = len(sizes)
    for old in glob.glob(os.path.join(OUT, 'resume-p*.webp')):
        m = re.search(r'resume-p(\d+)\.webp$', old)
        if m and int(m.group(1)) > n:
            os.remove(old)
    return sizes


def put(html, name, rows, nl):
    block = '<!-- %s:start -->' % name + nl + nl.join('    ' + r for r in rows) + nl + '    <!-- %s:end -->' % name
    new, k = re.subn(r'<!-- %s:start -->.*?<!-- %s:end -->' % (name, name), lambda m: block, html, flags=re.S)
    if k != 1:
        sys.exit('resume-pdf.html 에 %s:start ~ %s:end 표시가 없음' % (name, name))
    return new


def main():
    if not os.path.exists(PDF):
        sys.exit('PDF 없음: ' + PDF)
    items, n = read_pdf()
    html = open(PAGE, encoding='utf-8', newline='').read()
    nl = '\r\n' if '\r\n' in html else '\n'
    if '--text' in sys.argv[1:]:
        sizes = [tuple(map(int, m)) for m in re.findall(r'resume-p\d+\.webp" width="(\d+)" height="(\d+)"', html)]
        if len(sizes) != n:
            sys.exit('쪽 그림 %d장 · PDF %d쪽 — --text 없이 돌린다' % (len(sizes), n))
    else:
        sizes = draw()
    rows = []
    for i, ((w, h), alt) in enumerate(zip(sizes, alts(items, n)), 1):
        lazy = '' if i == 1 else ' loading="lazy"'
        rows.append('<figure class="pg"><img src="files/resume-p%d.webp" width="%d" height="%d" alt="%s" decoding="async"%s></figure>' % (i, w, h, H.escape(alt), lazy))
    html = put(put(html, 'pages', rows, nl), 'text', text_html(items), nl)
    with open(PAGE, 'w', encoding='utf-8', newline='') as f:
        f.write(html)
    total = sum(os.path.getsize(os.path.join(OUT, 'resume-p%d.webp' % i)) for i in range(1, n + 1))
    print('쪽 %d · 그림 합계 %.0fKB · 글 %d줄 %d자 · resume-pdf.html 갱신' % (n, total / 1024, len(items), sum(len(t) for _, t, _ in items)))


if __name__ == '__main__':
    main()
