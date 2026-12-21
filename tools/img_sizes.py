#!/usr/bin/env python3
"""Give images that pages build in JavaScript a width and height (stops layout shift, Lighthouse "unsized images").

Pages build their pictures from code such as `<img src="${src(f.i)}" ...>`. This script writes a small size table
(`const IMGWH={...}`) of that page's own img/ folder into the page and adds `${wh(...)}` to the template, which
prints width="..." height="..." for the file. Safe to run again: it refreshes the table each time.
Run after adding or replacing photos on a demo page, then run python3 tools/harden.py.
Needs Pillow (pip install pillow).
"""
import json, pathlib, re
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
TABLE = re.compile(r'const IMGWH=\{.*?\};const wh=k=>\{.*?:""\};')
# template pattern -> (where the table goes, expression giving the file name)
RULES = [
    (re.compile(r'(`<img src="\$\{src\(f\.i\)\}" )(?!\$\{wh)'), r'const src=k=>`img/\$\{k\}\.jpg`;', 'f.i', lambda k: k + '.jpg'),
    (re.compile(r'(`<img src="img/\$\{esc\(p\[0\]\)\}" )(?!\$\{wh)'), r'const ph=\(', 'p[0]', lambda k: k),
]
total = 0
for page in sorted(ROOT.rglob('index.html')):
    s = old = page.read_text('utf-8')
    for tmpl, anchor, expr, to_file in RULES:
        if not (tmpl.search(s) or ('${wh(' + expr + ')}') in s):
            continue
        folder = page.parent / 'img'
        if not folder.is_dir():
            continue
        sizes = {}
        for f in sorted(folder.iterdir()):
            if f.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp'):
                try:
                    with Image.open(f) as im: sizes[f.name] = list(im.size)
                except Exception:
                    pass
        key = 'k+".jpg"' if expr == 'f.i' else 'k'
        table = 'const IMGWH=%s;const wh=k=>{const d=IMGWH[%s];return d?`width="${d[0]}" height="${d[1]}" `:""};' % (
            json.dumps(sizes, separators=(',', ':')), key)
        if TABLE.search(s):
            s = TABLE.sub(lambda m: table, s, count=1)
        else:
            m = re.search(anchor, s)
            if not m:
                continue
            s = s[:m.start()] + table + s[m.start():]
        s = tmpl.sub(lambda m: m.group(1) + '${wh(' + expr + ')}', s)
        total += len(re.findall(re.escape('${wh(' + expr + ')}'), s))
    if s != old:
        page.write_text(s, 'utf-8')
        print('sized', page.relative_to(ROOT))
print('templates with sizes:', total)

# 2) Any other picture a page builds in JavaScript: a tiny watcher at the top of <body> gives each new <img>
#    without a size the real width/height of its file (before it is drawn, so nothing jumps).
WATCH = re.compile(r'<script data-imgwh>.*?</script>\n', re.S)
JSIMG = re.compile(r'<script(?![^>]*\bsrc=)[^>]*>(?:(?!</script>).)*?[`\'"]<img\b', re.S)
watched = 0
for page in sorted(ROOT.rglob('index.html')):
    s = old = page.read_text('utf-8')
    body = WATCH.sub('', s)
    if not JSIMG.search(body):
        if body != s: page.write_text(body, 'utf-8')
        continue
    sizes = {}
    for f in sorted(page.parent.rglob('*')):
        if f.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp', '.avif') and f.is_file():
            if any(x.name == 'index.html' for x in f.parent.iterdir()) and f.parent != page.parent and (f.parent / 'index.html').exists():
                continue  # belongs to a sub-page
            try:
                with Image.open(f) as im: sizes[f.relative_to(page.parent).as_posix()] = list(im.size)
            except Exception:
                pass
    if not sizes:
        continue
    js = ('<script data-imgwh>(()=>{const T=%s,fix=i=>{if(i.hasAttribute("width"))return;const d=T[(i.getAttribute("src")||"").replace(/^\\.\\//,"")];'
          'if(d){i.setAttribute("width",d[0]);i.setAttribute("height",d[1])}},run=r=>r.querySelectorAll&&(r.tagName==="IMG"?fix(r):r.querySelectorAll("img:not([width])").forEach(fix));'
          'new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(run))).observe(document.documentElement,{childList:true,subtree:true})})()</script>\n') % json.dumps(sizes, separators=(',', ':'))
    body = re.sub(r'(<body[^>]*>\n?)', lambda m: m.group(1) + js, body, count=1)
    if body != old:
        page.write_text(body, 'utf-8')
    watched += 1
print('pages with the size watcher:', watched)
