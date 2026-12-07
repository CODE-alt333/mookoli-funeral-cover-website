# Mookoli Funeral Cover Website

Production bilingual (English / Sesotho) website for **Mookoli Funeral Cover** (Lesotho).

## Structure

- Pages: `index.html`, `about.html`, `plans.html`, `services.html`, `branches.html`, `careers.html`, `contact.html`
- `server.js` & `package.json` — Express static server (port `3000`) serving site pages and local Leaflet assets at `/assets/vendor/leaflet`
- `assets/css/styles.css` — Mobile-first stylesheet using CSS custom properties matching the brand design tokens
- `assets/js/` — Vanilla ES modules:
  - `config.js` — Official email (`mookolifuneralcover@gmail.com`), WhatsApp number, language defaults, and receive-only Formspree `formEndpoint` (`https://formspree.io/f/xdezoqar`)
  - `i18n.js` — English (`en`) / Sesotho (`st`) language switcher with `localStorage` and `?lang=st` support
  - `nav.js` — Sticky header shadow, active section highlighting, and mobile drawer
  - `branches.js` — Branch rendering, district/text filtering, geolocation nearest-branch matching, and live Leaflet + OpenStreetMap map sync
  - `careers.js` — Vacancy rendering from `assets/data/vacancies.json` with downloadable PDF notice links
  - `forms.js` — Contact & modal quote form validation, honeypot protection (`_gotcha`), Formspree receive-only forwarding, and pre-filled Email + WhatsApp fallbacks
  - `main.js` — Bootstrap, accessible Quote & Brochure modals, scroll reveals, and data-driven rendering
- `assets/data/` — `plans.json`, `services.json`, `branches.json`, `vacancies.json`
- `assets/i18n/` — `en.json`, `st.json`
- `assets/img/` — Optimized production images, straightened plan brochure (`pamphlet-plans.jpg`), and SVG favicon
- `vercel.json` & `.vercelignore` — Vercel deployment configuration

## Local Preview & Form Forwarding

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

Forms forward client submissions (receive-only) to `mookolifuneralcover@gmail.com` via **Formspree** (`https://formspree.io/f/xdezoqar`), with backup copies stored in the Formspree dashboard—no SMTP setup, passwords, or backend mail server required. Pre-filled Email (`mailto:`) and WhatsApp fallback buttons remain available if a submission ever fails.

## Pending Client / Post-Launch Wiring

1. **Sesotho Review:** Have a native Sesotho speaker review `assets/i18n/st.json` across all pages.
2. **Vercel Static Leaflet Assets (if deploying without Node):** Copy `node_modules/leaflet/dist` into `assets/vendor/leaflet/` (or generate it during build) if deploying on Vercel as pure static files instead of running `server.js`.
3. **Vacancies (as needed):** Add open roles and PDF notice links (`documentUrl`) in `assets/data/vacancies.json` whenever hiring.
