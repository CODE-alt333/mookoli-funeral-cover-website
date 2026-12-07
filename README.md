# Mookoli Funeral Cover Website

Production bilingual (English / Sesotho) website for **Mookoli Funeral Cover** (Lesotho).

## Structure

- Pages: `index.html`, `about.html`, `plans.html`, `services.html`, `branches.html`, `careers.html`, `contact.html`
- `server.js` & `package.json` — Express static server (port `3000`) serving site pages and local Leaflet assets at `/assets/vendor/leaflet`
- `assets/css/styles.css` — Mobile-first stylesheet using CSS custom properties matching the brand design tokens
- `assets/js/` — Vanilla ES modules:
  - `config.js` — Official email (`mookolifuneralcover@gmail.com`), WhatsApp number, language defaults, and receive-only Formspree `formEndpoint` (`https://formspree.io/f/xdezoqar`)
  - `sanitize.js` — Shared attribute-safe HTML escaping and strict URL, phone, image slug, CSS position, and selector sanitizers
  - `i18n.js` — English (`en`) / Sesotho (`st`) language switcher with `localStorage` and `?lang=st` support
  - `nav.js` — Sticky header shadow, active section highlighting, and mobile drawer
  - `branches.js` — Branch rendering, district/text filtering, geolocation nearest-branch matching, and live Leaflet + OpenStreetMap map sync
  - `careers.js` — Vacancy rendering from `assets/data/vacancies.json` with downloadable PDF notice links
  - `forms.js` — Contact & modal quote form validation, honeypot protection (`_gotcha`), Formspree receive-only forwarding, and pre-filled Email + WhatsApp fallbacks
  - `main.js` — Bootstrap, accessible Quote & Brochure modals, scroll reveals, and data-driven rendering
- `scripts/build-static.mjs` — Builds an isolated `dist/` folder containing only allowlisted public files and runtime Leaflet assets (no source maps, server code, lockfiles, or docs)
- `assets/data/` — `plans.json`, `services.json`, `branches.json`, `vacancies.json`
- `assets/i18n/` — `en.json`, `st.json`
- `assets/img/` — Optimized production images, straightened plan brochure (`pamphlet-plans.jpg`), and SVG favicon
- `vercel.json` & `.vercelignore` — Vercel isolated `dist/` deployment config and production security headers (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP`)

## Local Preview, Build & Form Forwarding

```bash
npm install
npm run dev      # preview locally at http://localhost:3000
npm run build    # build isolated static production bundle into dist/
```

Forms forward client submissions (receive-only) to `mookolifuneralcover@gmail.com` via **Formspree** (`https://formspree.io/f/xdezoqar`), with backup copies stored in the Formspree dashboard—no SMTP setup, passwords, or backend mail server required. Pre-filled Email (`mailto:`) and WhatsApp fallback buttons remain available if a submission ever fails.

## Pending Client / Post-Launch Wiring

1. **Formspree Domain Lock (after publishing):** In Formspree **Settings**, restrict form `xdezoqar` to your live production domain so other websites cannot submit to your quota.
2. **Final Domain Sitemap (after publishing):** Update relative `<loc>` paths in `sitemap.xml` to full `https://...` URLs using your live domain.
3. **Sesotho Review:** Have a native Sesotho speaker review `assets/i18n/st.json` across all pages.
4. **Vacancies (when hiring):** Add open roles and PDF notice links (`documentUrl`) in `assets/data/vacancies.json`.
