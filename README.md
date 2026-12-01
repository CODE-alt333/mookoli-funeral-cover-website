# Mookoli Funeral Cover Website

Production static website for **Mookoli Funeral Cover** (Lesotho), faithfully implementing the approved homepage design in `HANDOFF.md`.

## Structure

- `index.html` — Semantic HTML5 homepage with SEO metadata and `InsuranceAgency` JSON-LD schema
- `assets/css/styles.css` — Mobile-first stylesheet using CSS custom properties matching the approved design tokens
- `assets/js/` — Vanilla ES modules:
  - `config.js` — WhatsApp number, language defaults, and configurable `formEndpoint`
  - `i18n.js` — English (`en`) / Sesotho (`st`) language switcher with `localStorage` and `?lang=st` support
  - `nav.js` — Sticky header shadow, active section highlighting, and mobile drawer
  - `branches.js` — Branch rendering, district/text filtering, and SVG preview map pin sync (ready for Leaflet coordinates in `assets/data/branches.json`)
  - `forms.js` — Contact & modal quote form validation, honeypot protection, and WhatsApp fallback
  - `main.js` — Bootstrap, accessible Quote Modal with focus trap, scroll reveals, and data-driven rendering
- `assets/data/` — `plans.json`, `services.json`, `branches.json`
- `assets/i18n/` — `en.json`, `st.json`
- `assets/img/` — Optimized production images and SVG favicon
- `vercel.json` & `.vercelignore` — Vercel Edge deployment configuration

## Local Preview

Because the site uses ES modules and `fetch()` for JSON data/translations, serve it over HTTP rather than opening `index.html` via `file://`:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.

## Pending Client / Post-Launch Wiring

1. **Branch Map Coordinates:** Populate `lat` and `lng` in `assets/data/branches.json` and connect Leaflet + OpenStreetMap when ready.
2. **Form Endpoint:** Set `CONFIG.formEndpoint` in `assets/js/config.js` (e.g., Formspree or a Vercel `/api/quote` serverless function). Until set, forms validate inputs and offer a pre-filled WhatsApp fallback.
3. **Placeholder Copy:** Replace `[Plan details to be confirmed]`, `[Short company story and mission, to be added by Mookoli]`, and `[Company email to be added]` in `assets/i18n/en.json`, `assets/i18n/st.json`, and `index.html` once confirmed.
4. **Sesotho Review:** Have a native Sesotho speaker review `assets/i18n/st.json`.
