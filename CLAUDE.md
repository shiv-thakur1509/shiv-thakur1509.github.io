# Editing this site
- After editing the root `index.html`, run `python3 tools/harden.py`. Its scripts are fingerprinted in the security policy; without this the page's scripts stop working.
- Run it after adding new pages too.
- Demo pages made for real businesses must keep `noindex,nofollow`. Do not add them to `sitemap.xml`.
