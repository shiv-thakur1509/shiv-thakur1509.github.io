#!/usr/bin/env python3
"""Shared header and footer for the main static pages, then the security pass.

RUN AFTER EDITING partials/*.part, site-config.js (social links) or any main page:
    python3 tools/build.py

What it does
1. Copies partials/header.part and partials/footer.part into every page listed in PAGES,
   between the <!-- header:start/end --> and <!-- footer:start/end --> markers.
   {{R}} becomes the path back to the site root ('' on the home page, '../' one level down),
   {{HOME}} the home link, and the menu link for the current page gets aria-current="page".
2. Writes the filled-in social links from site-config.js into the Organization JSON-LD (sameAs).
3. Runs tools/harden.py (CSP and script fingerprints) for every page.
Edit the header or footer ONLY in partials/; changes made inside the markers are overwritten.
"""
import json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
# page file -> its own path, used to mark the current menu link
PAGES = {
    'index.html': '',
    'audit/index.html': 'audit/',
    'business-passport/index.html': 'business-passport/',
}
HEAD = (ROOT / 'partials/header.part').read_text('utf-8').strip()
FOOT = (ROOT / 'partials/footer.part').read_text('utf-8').strip()


def fill(part, own):
    r = '../' * own.count('/')
    out = part.replace('{{R}}', r).replace('{{HOME}}', r or './')
    if own:  # mark the menu link of this page
        out = re.sub(r'(<a )(href="%s")' % re.escape(r + own), r'\1aria-current="page" \2', out)
        out = out.replace('href="%s"' % (r + own), 'href="./"')
    return out


def put(s, name, block, fallback):
    mark = re.compile(r'<!-- %s:start -->.*?<!-- %s:end -->' % (name, name), re.S)
    new = '<!-- %s:start -->\n%s\n<!-- %s:end -->' % (name, block, name)
    if mark.search(s):
        return mark.sub(lambda m: new, s, count=1)
    s2, n = re.subn(fallback, lambda m: new, s, count=1, flags=re.S)
    if n != 1:
        sys.exit('No %s found to replace in a page' % name)
    return s2


def social_links():
    cfg = (ROOT / 'site-config.js').read_text('utf-8')
    box = re.search(r'social:\s*\{(.*?)\}', cfg, re.S)
    return [u for u in re.findall(r"'(https://[^']+)'", box.group(1) if box else '')]


same = social_links()
for rel, own in PAGES.items():
    p = ROOT / rel
    s = old = p.read_text('utf-8')
    s = put(s, 'header', fill(HEAD, own), r'<header class="top">.*?</header>')
    s = put(s, 'footer', fill(FOOT, own), r'<footer>.*?</footer>\n<a class="wa-f".*?</a>')

    # sameAs on the Organization JSON-LD (only real, filled-in profile links)
    def org(m):
        data = json.loads(m.group(1))
        for node in data.get('@graph', [data]):
            if node.get('@type') == 'Organization':
                if same: node['sameAs'] = same
                else: node.pop('sameAs', None)
        return '<script type="application/ld+json">%s</script>' % json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    s = re.sub(r'<script type="application/ld\+json">(\{.*?"Organization".*?\})</script>', org, s, flags=re.S)
    if s != old:
        p.write_text(s, 'utf-8')
        print('updated', rel)

subprocess.run([sys.executable, str(ROOT / 'tools/harden.py')], check=True)
print('done: header/footer copied, security tags refreshed')
