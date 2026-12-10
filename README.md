# Open Vitae

A CV builder that runs entirely in the browser. Fill in your details step by
step, watch them flow into a professional layout, and download the result as
PDF or Word. Nothing is uploaded and there is no sign-up: your data stays in
your browser's local storage.

## Features

- **Step-by-step wizard**: personal details, summary, experience, education,
  skills and languages, projects and certifications, then design.
- **Three layouts recruiters prefer**
  - *Classic*: reverse-chronological, single column, serif type.
  - *Modern*: two columns with a sidebar for contact, skills and languages.
  - *ATS Minimal*: plain single column with standard headings, built for
    applicant tracking systems.
- **Live preview with automatic layout**: the CV is split into blocks that
  are never broken across pages; headings and entry titles stay with what
  follows them. Auto fit chooses the most comfortable text size that still
  gives the fewest pages, so the layout tightens step by step as content grows.
- **PDF export** with embedded fonts and real, selectable text, drawn from the
  preview so the file matches what you see.
- **Word (.docx) export**: an editable document with real headings, bullet
  lists and tab-aligned dates.
- CV headings and dates in English, Turkish or German; A4 or US Letter; accent
  colours; optional round photo (Modern layout).
- Save and import your data as a JSON file.

## Fonts

The preview and PDF use Caladea, Carlito and Arimo (SIL Open Font License),
which are metric-compatible with Cambria, Calibri and Arial. The Word export
uses those Office fonts, so line breaks come out alike in both files.

## Development

```sh
npm install
npm run dev      # local server
npm run build    # type-check and build into dist/
```

`scripts/smoke.mjs` loads the sample CV in every layout and exports PDF and
Word files with Playwright (run `npx vite preview --port 4173` first).

## Deployment

`.github/workflows/deploy.yml` builds on every push and deploys `dist/` to
Cloudflare Pages from `main` when the repository has the
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets. The Pages
project name defaults to `open-vitae` and can be changed with the
`PAGES_PROJECT` repository variable.

## License

MIT © 2026 Mainstein. Fonts are under the SIL Open Font License.
