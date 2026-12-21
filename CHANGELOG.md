# Changelog

## 2026-12-21 — Visual pass (Prompt 2, branch `phase-8-visuals`)

- **Shared header and footer:** `partials/header.part` and `partials/footer.part`, copied into the main pages by `python3 tools/build.py` (which also runs `harden.py`). The header no longer wraps at 1280 px, and footer headings are in the right order.
- **Home:** a hero built in CSS with a CRM dashboard on a laptop and a Business Passport on a phone, both marked as sample data. Also added: my own SVG icon set (`assets/icons.svg`) for the 10 industries in place of emoji, a small picture for each of the 4 service outcomes, sections that fade in as you scroll (off for reduced motion, no layout shift), and pricing with a Plans / Compare features switch (full table from `crm/kit.js`, first-month offer badge, currency switch). Footer social links now show as icons when filled in.
- **Proof layouts, hidden until real data exists:** case studies (result number, optional before/after photos, story, link) and reviews (shown only with source and date). New `reviews` and `passportLooks` fields in `site-config.js`. The Organization JSON-LD gets `sameAs` from your social links on each build.
- **Business Passport:** three example passports on phones (made-up businesses, labelled), four real QR styles that open the page (classic, dots, logo centre, dark; all checked with a decoder), and pictures of printed cards, counter stands and NFC tap cards. There is a gallery for the 9 ready-made looks, hidden until they are listed in `site-config.js`.
- **Free audit:** a results screen with an animated score ring, category bars, fixes grouped by area with a priority label, and a "Get this fixed" panel. `?demo=1` shows a clearly marked sample. The no-backend form is in the HTML from the start (CLS 0.08 → 0).
- **CRM page:** the business picker and tour steps are in the HTML from the start, with space kept for the country line (CLS 0.08 → 0.01). The Club demo is unchanged.
- **Concept pages:** a slim bar back to the main site at the top and bottom. Root `favicon.ico` added.
- **Demo-business pages:** every picture built in JavaScript now gets width and height (`tools/img_sizes.py`).
- **Mobile Lighthouse (local run, Google Fonts blocked in the test machine):** Home 100/98/100/100 → 99/100/100/100 · CRM 97/100/100/100 → 99/100/100/100 · Audit 98/98/100/100 → 100/100/100/100 · Business Passport 100/98/100/100 → 99/100/100/100.
- **Known issue (not changed):** 59 demo-business pages refer to 939 photo files that are not in the repo (on `main` either), so those photos show as broken. The list is in the pull request notes.

## 2026-12-21 — Website rebuild (Prompt 1, phases 1–7)

### Phase 1 · Security and speed (`phase-1-security`)
- Removed the visible `leadSecret` from the site. New Apps Script in `tools/apps-script/Code.gs` checks every field on Google's side, drops honeypot bots, rate-limits per phone/email and per minute, and blocks spreadsheet formula injection. Deploy steps: `tools/apps-script/DEPLOY.md`.
- CRM page asks for location only when "Use my location" is tapped; business initial is escaped.
- Open Graph + Twitter tags on all 5 concept pages.
- Width/height added to 288 images that had none (all static images). Images built by scripts on demo pages are left as they were.
- Old home loader no longer waits for the 367 KB image or an extra 650 ms.
- `tools/harden.py` now fingerprints inline scripts on **every** page; `'unsafe-inline'` for scripts is gone from all 390 pages. Checked in a browser: no blocked scripts.

### Phase 2 + 3 · New intro and home page (`phase-2-3-home`)
- 1.2-second laptop + phone intro (website turns into a leads dashboard) with Skip, shown once per visit, hidden for reduced motion, never blocks the page. No three.js on the home page (−603 KB).
- New home: header with phone, WhatsApp, Client login and "Get my free plan"; outcome hero with CRM demo button; 10 industry cards linking to CRM demos; services grouped by outcome; free audit box; concept work; transparent CRM pricing from `crm/kit.js` with currency switch; 4 steps; short enquiry form (business type, services, monthly budget band, city); fraud trust note; end CTA; footer.
- Proof line, stats, partner badges and case studies are built but hidden until real data is added in `site-config.js`.
- Old cinematic rocket page kept at `/launch/` (noindex) and linked from Work.
- Mobile Lighthouse, home: Performance 30 → 100, Accessibility 93 → 98, Best Practices 96 → 100, SEO 100. LCP 5.6 s → 1.5 s, CLS 0.

### Phase 4 · CRM page (`phase-4-6-pages`)
- New Club / nightclub demo (Velvet Room) in the same data format, plus its business guide in `kit.js` (text only, prices untouched).
- `crm/?ind=club` style links open the right demo. FAQ (set-up, data safety, WhatsApp costs billed by Meta, cancellation) with FAQ JSON-LD. Book-a-demo form. Smaller hero image on phones (Performance 89 → 97).

### Phase 5 + 6 · Services, Client Login, Free Website Audit
- `/business-passport/` Business Passport service page with enquiry form; in menu and footer.
- Client login links to `SITE_CONFIG.portalUrl`; when empty it shows "Client portal coming soon" with a WhatsApp link.
- `/audit/`: calls `apiBase + /api/audit` and shows the score, fixes and "Get this fixed" (pre-fills the home form). Without a backend it collects contact details and sends the request to the Google Sheet.

### Phase 7 · SEO and accessibility
- Unique titles/descriptions, canonical, OG and Twitter tags on every main page; Organization (logo, email, contactPoint), ProfessionalService, Service and FAQ JSON-LD; sitemap adds `/audit/` and `/business-passport/`; favicon and logo from the existing brand mark.
- Skip link, visible focus, labels on every field, reduced motion support.
- Mobile Lighthouse: Home 100/98/100/100 · CRM 97/96+/100/100 · Audit 98/98/100/100 · Business Passport 100/98/100/100.
