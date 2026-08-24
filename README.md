# CiteLens — offline citation coverage checker (private)

> Paste your **document** + **references** → find **uncited claims** & **unused refs**. 100% in-browser, private, no data leaves device.

**Live:** https://cite-lens.pages.dev · **GitHub Pages:** https://wedo911.github.io/cite-lens/

[![MIT](https://img.shields.io/badge/license-MIT-green)](#license) [![no backend](https://img.shields.io/badge/no%20backend-100%25%20client--side-blue)](#how-it-works)

Uncited claims and orphan references slip through reviews. CiteLens parses `[1]` `[1,2]` `[1-3]` and `(Author 2024)` citations, matches them to numbered references, and shows coverage — privately, offline, no upload.

---

## Why it's new

- Existing checkers are **Word plugins/server APIs** needing upload. No polished **offline, open, heuristic, PWA** checker with bilingual UI existed.
- Series fit: MeaningDiff/CoherenceLens/SurpriseLens/GroundLens/DialectLens/TimeLens → CiteLens covers citation hygiene.
- **Humanity value:** helps students/researchers audit papers without surveillance.

---

## Features

- Citations `core.js:7` `[n]` ranges/commas + author-year `core.js:24`
- References `core.js:31` `[1]` / `1.` / `1)` flexible
- Per-sentence mapping `core.js:43`, uncited claims (>40 chars) `core.js:58`, unused refs & orphans, coverage % `core.js:66`
- Bilingual EN/العربية, export JSON/Markdown, PWA offline

---

## Run locally

```bash
npx serve .
npm test   # 8 tests
```

Files: `index.html` · `style.css` · `app.js` · `core.js` · `manifest.json` · `sw.js`

---

## Deploy

```bash
gh repo create wedo911/cite-lens --public --source=. --push
# first POST pages build_type workflow
npx wrangler pages project create cite-lens --production-branch=main
npx wrangler pages deploy . --project-name=cite-lens
```

---

## License

MIT — see `LICENSE`.

*For humans & AI — private by default.*
