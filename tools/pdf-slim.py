#!/usr/bin/env python3
"""make-pdf-deck.js 가 부른다: 점검하고 무손실로 줄여 저장. 쓰기: pdf-slim.py <in> <out> <쪽 수> <font|any>
같은 내용의 스트림(글꼴 글자 · 그림)은 하나로 합친다. 점검을 못 넘으면 쓰지 않는다."""
import sys, re, os, hashlib, subprocess
try: import pikepdf
except ImportError: pikepdf = None   # (2026-12-24) 없으면 아래 PyMuPDF 길로(같은 점검 · 같은 내용 합치기)
src, out, n, font = sys.argv[1:5]
txt = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-layout', src, '-'], capture_output=True, text=True, check=True, encoding='utf-8').stdout
if pikepdf is None:
    import pymupdf
    d, bad = pymupdf.open(src), []
    if len(d) != int(n): bad.append(f'쪽 수 {len(d)} (기대 {n})')
    if re.search(r'01[016789][-. ]?\d{3,4}[-. ]?\d{4}|[\w.+-]+@[\w-]+\.\w', txt): bad.append('글자에 연락처')
    blank = [i + 1 for i, t in enumerate(txt.split('\f')[:len(d)]) if len(re.sub(r'\s', '', t)) < 150]
    if blank: bad.append(f'거의 빈 쪽 {blank}')
    for u in {l.get('uri') or l.get('file') or '' for p in d for l in p.get_links()}:
        if re.match(r'(file:|mailto:|tel:)|https?://(127\.|localhost)', u): bad.append('링크 ' + u[:60])
    names = {m for x in range(1, d.xref_length()) for m in re.findall(r'/FontName\s*/(\S+)', d.xref_object(x))}
    if font == 'font' and not any('NotoSansKR' in x for x in names): bad.append('Noto Sans KR 이 없음: ' + ', '.join(sorted(names))[:120])
    if bad: sys.exit('✗ ' + os.path.basename(out) + ' — ' + ' / '.join(sorted(set(bad))[:8]))
    d.save(out, garbage=4, deflate=True, deflate_fonts=True, deflate_images=True, use_objstms=1)   # clean 은 쓰지 않는다(Type3 글자가 깨짐)
    if b'file:' in open(out, 'rb').read(): os.unlink(out); sys.exit('✗ file: 주소가 남음')
    print(f'✓ {os.path.basename(out)} {n}쪽 · {os.path.getsize(out) / 1e6:.1f}MB (PyMuPDF)'); sys.exit()
d = pikepdf.open(src)
bad = []
if len(d.pages) != int(n): bad.append(f'쪽 수 {len(d.pages)} (기대 {n})')
if re.search(r'01[016789][-. ]?\d{3,4}[-. ]?\d{4}|[\w.+-]+@[\w-]+\.\w', txt): bad.append('글자에 연락처')
blank = [i + 1 for i, t in enumerate(txt.split('\f')[:len(d.pages)]) if len(re.sub(r'\s', '', t)) < 150]
if blank: bad.append(f'거의 빈 쪽 {blank}')
names = set()
for o in d.objects:
    if not isinstance(o, pikepdf.Dictionary): continue
    if o.get('/Type') == '/FontDescriptor': names.add(str(o.get('/FontName')))
    a = o.get('/A') if o.get('/Subtype') == '/Link' else None
    u = str(a.URI) if a is not None and '/URI' in a else ''
    if re.match(r'(file:|mailto:|tel:)|https?://(127\.|localhost)', u): bad.append('링크 ' + u[:60])
if font == 'font' and not any('NotoSansKR' in x for x in names): bad.append('Noto Sans KR 이 없음(글꼴 먼저 받기): ' + ', '.join(sorted(names))[:120])
if bad: sys.exit('✗ ' + os.path.basename(out) + ' — ' + ' / '.join(sorted(set(bad))[:8]))
# 같은 스트림 합치기(값이 같으면 가리키는 곳을 하나로, 더 줄지 않을 때까지)
for _ in range(4):
    first, swap = {}, {}
    for o in d.objects:
        if not isinstance(o, pikepdf.Stream) or o.get('/Type') == '/Metadata': continue
        k = hashlib.sha256(o.read_raw_bytes() + repr(sorted((a, b.objgen if getattr(b, 'is_indirect', False) else (b.unparse() if isinstance(b, pikepdf.Object) else b)) for a, b in o.stream_dict.items())).encode()).digest()
        if k in first: swap[o.objgen] = first[k]
        else: first[k] = o
    if not swap: break
    def fix(c):
        it = list(c.items()) if isinstance(c, (pikepdf.Dictionary, pikepdf.Stream)) else list(enumerate(c))
        for a, b in it:
            if not isinstance(b, pikepdf.Object): continue
            if b.is_indirect:
                if b.objgen in swap: c[a] = swap[b.objgen]
            elif isinstance(b, (pikepdf.Dictionary, pikepdf.Array)): fix(b)
    for o in d.objects:
        if isinstance(o, (pikepdf.Dictionary, pikepdf.Array, pikepdf.Stream)): fix(o)
d.remove_unreferenced_resources()
d.save(out, linearize=True, object_stream_mode=pikepdf.ObjectStreamMode.generate, recompress_flate=True, compress_streams=True)
if b'file:' in open(out, 'rb').read(): os.unlink(out); sys.exit('✗ file: 주소가 남음')
print(f'✓ {os.path.basename(out)} {n}쪽 · {os.path.getsize(out) / 1e6:.1f}MB')
