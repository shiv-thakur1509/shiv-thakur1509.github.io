#!/usr/bin/env python3
"""Adds or refreshes the security tags (CSP + referrer policy) on every page.

RUN THIS AFTER EVERY EDIT TO ANY .html FILE:  python3 tools/harden.py
Every page only runs inline scripts whose fingerprint is listed in its policy,
so an edited inline script stays blocked until this has been run again.
"""
import base64, hashlib, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
MARK = re.compile(r'<!-- security:start -->.*?<!-- security:end -->\n', re.S)
# Your backend's address (no trailing slash) once it is live, e.g. 'https://api.example.com'.
# Keep it in step with SITE_CONFIG.apiBase in site-config.js.
API_BASE = ''
SCRIPT = re.compile(r'<script(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>(.*?)</script>', re.S)
for p in sorted(ROOT.rglob('*.html')):
    if p.parent == ROOT and p.name.startswith('google'): continue  # Search Console file, keep as is
    old = p.read_bytes().decode('utf-8')
    s = MARK.sub('', old)
    # Every page: only inline scripts whose sha256 fingerprint is listed may run (no 'unsafe-inline').
    js = ' '.join(dict.fromkeys("'sha256-%s'" % base64.b64encode(hashlib.sha256(m.encode()).digest()).decode() for m in SCRIPT.findall(s)))
    connect = "'self'"
    if 'script.google.com/macros' in s or 'data-leads' in s:  # pages with the enquiry form
        connect += " https://script.google.com https://script.googleusercontent.com"
    if API_BASE and ('data-api' in s or 'SITE_CONFIG' in s):
        connect += ' ' + API_BASE
    csp = '; '.join(["default-src 'self'", f"script-src 'self' {js}",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com", "img-src 'self' data: blob:",
        "media-src 'self' data: blob:", f"connect-src {connect}",
        "frame-src https://www.google.com" if 'www.google.com/maps' in s else "frame-src 'none'",
        "object-src 'none'", "base-uri 'none'", "form-action 'self'", "upgrade-insecure-requests"])
    block = ('<!-- security:start -->\n<meta http-equiv="Content-Security-Policy" content="%s">\n'
             '<meta name="referrer" content="strict-origin-when-cross-origin">\n<!-- security:end -->\n') % csp
    new, n = re.subn(r'(<meta charset="?utf-8"?\s*/?>\n)', lambda m: m.group(1) + block, s, count=1, flags=re.I)
    assert n == 1, p
    if new != old: p.write_bytes(new.encode('utf-8'))
