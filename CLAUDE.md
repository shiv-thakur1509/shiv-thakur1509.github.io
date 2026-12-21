# Editing this site
- After editing ANY `.html` file, run `python3 tools/harden.py`. Every page's inline scripts are fingerprinted in its security policy (no 'unsafe-inline'); without this the edited script stops working.
- Contact details, backend address (`apiBase`), client portal link (`portalUrl`), social links and proof numbers live in `site-config.js`. When `apiBase` is set, also set `API_BASE` in `tools/harden.py`.
- Prices only come from `crm/kit.js`. Never invent client names, stats, reviews or badges; add them to `site-config.js` only when real.
- The old rocket scroll story lives at `/launch/` (noindex).
- Run it after adding new pages too.
- Demo pages made for real businesses must keep `noindex,nofollow`. Do not add them to `sitemap.xml`.
- Shared header and footer: edit them only in `partials/header.part` and `partials/footer.part`, then run `python3 tools/build.py`. It copies them into the main pages listed in `PAGES` in that script (between the `<!-- header:start/end -->` and `<!-- footer:start/end -->` markers), marks the current menu link, writes the social links from `site-config.js` into the Organization JSON-LD (`sameAs`), and then runs `harden.py` for you. To give a new main page the shared header/footer, add it to `PAGES`.
- Concept pages (`concepts/*`) keep their own design; `assets/concept-bar.css` adds the slim bar back to the main site at the top and bottom.
