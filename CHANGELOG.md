# Changelog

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
