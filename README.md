<p align="center">
  <img src="public/favicon.svg" width="72" alt="Open Vitae logo">
</p>

<h1 align="center">Open Vitae</h1>

<p align="center">
  A CV builder that runs entirely in your browser.<br>
  Fill in your details step by step and download a polished PDF or Word file. No sign-up, nothing uploaded.
</p>

<p align="center">
  <a href="https://open-vitae.pages.dev"><strong>Open the app</strong></a> ·
  <a href="#features">Features</a> ·
  <a href="#development">Development</a>
</p>

<p align="center">
  <a href="https://github.com/Mainsteinn/open-vitae/actions/workflows/deploy.yml"><img alt="Deploy" src="https://github.com/Mainsteinn/open-vitae/actions/workflows/deploy.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-lightgrey"></a>
  <img alt="Languages: English, Turkish" src="https://img.shields.io/badge/languages-EN%20%C2%B7%20TR-1f3a5f">
  <img alt="Export: PDF and Word" src="https://img.shields.io/badge/export-PDF%20%C2%B7%20Word-1f3a5f">
  <img alt="Works offline" src="https://img.shields.io/badge/works-offline-1f3a5f">
</p>

<p align="center">
  <img src="docs/editor.webp" width="820" alt="Step-by-step editor next to a live CV preview">
</p>

## Features

| | |
| --- | --- |
| **Guided input** | Eight steps: personal details, summary, experience, education, skills, extras, check and design · reorder or hide sections, add your own (volunteering, awards, publications…) |
| **Six layouts** | Classic, Modern (two columns), ATS Minimal, Academic, Executive and Europass style · accent colours, A4 or US Letter, optional photo |
| **Automatic layout** | Entries are never split across pages and headings stay with what follows · auto fit picks the most comfortable text size that still gives the fewest pages |
| **Export** | PDF with embedded fonts and selectable text, drawn from the preview · editable Word (.docx) with real headings and lists |
| **Check** | Quality score with concrete hints · job advert match that shows which key terms the CV already covers |
| **More** | Cover letter in the same design · several CVs side by side · import from PDF (e.g. a LinkedIn export) or Word · share link that keeps the CV in the link itself · installable, works offline |
| **Private** | Everything stays in your browser's storage · interface and CV headings in English or Turkish |

<p align="center">
  <img src="docs/design.webp" width="560" alt="Choosing a layout: the Modern two-column CV">
  <img src="docs/phone.webp" width="200" alt="CV preview on a phone">
</p>

## Development

```sh
npm install
npm run dev      # local server
npm run build    # type-check and build into dist/
```

`scripts/smoke.mjs` loads the sample CV in every layout and exports PDF and Word files with Playwright (run `npx vite preview --port 4173` first). Pushing to `main` deploys to Cloudflare Pages.

The preview and PDF use Caladea, Carlito and Arimo, which are metric-compatible with Cambria, Calibri and Arial; the Word export uses those Office fonts, so line breaks match in both files.

## License

The code is released under the [MIT License](LICENSE), © 2026 Mainstein. Fonts are under the SIL Open Font License.
