<p align="center">
  <img src="public/favicon.svg" width="72" alt="Open Vitae logo">
</p>

<h1 align="center">Open Vitae</h1>

<p align="center">
  A CV builder that runs entirely on your device, in the browser or as an offline Android app.<br>
  Fill in your details step by step and download a polished PDF or Word file. No sign-up, nothing uploaded.
</p>

<p align="center">
  <a href="https://open-vitae.pages.dev"><strong>Open the app</strong></a> ·
  <a href="#android-app"><strong>Get the Android app</strong></a> ·
  <a href="#features">Features</a> ·
  <a href="#development">Development</a>
</p>

<p align="center">
  <a href="https://github.com/Mainsteinn/open-vitae/actions/workflows/deploy.yml"><img alt="Deploy" src="https://github.com/Mainsteinn/open-vitae/actions/workflows/deploy.yml/badge.svg"></a>
  <a href="https://github.com/Mainsteinn/open-vitae/actions/workflows/android.yml"><img alt="Android build" src="https://github.com/Mainsteinn/open-vitae/actions/workflows/android.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-lightgrey"></a>
  <a href="https://github.com/Mainsteinn/open-vitae/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/Mainsteinn/open-vitae?color=1f3a5f"></a>
  <img alt="Languages: English, Turkish" src="https://img.shields.io/badge/languages-EN%20%C2%B7%20TR-1f3a5f">
  <img alt="Export: PDF and Word" src="https://img.shields.io/badge/export-PDF%20%C2%B7%20Word-1f3a5f">
  <img alt="Android 8 and later" src="https://img.shields.io/badge/Android-8%2B-1f3a5f">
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
| **More** | Cover letter in the same design · several CVs side by side · import from PDF (e.g. a LinkedIn export) or Word · share link that keeps the CV in the link itself |
| **Private** | Everything stays on your device · no account, no tracking · interface and CV headings in English or Turkish · Android app with no internet access at all |

<p align="center">
  <img src="docs/design.webp" width="560" alt="Choosing a layout: the Modern two-column CV">
  <img src="docs/phone.webp" width="200" alt="CV preview on a phone">
</p>

## Android app

<p align="center">
  <a href="https://github.com/Mainsteinn/open-vitae/releases/latest/download/open-vitae.apk"><img alt="Download the APK" src="https://img.shields.io/badge/Download-APK-1f3a5f?style=for-the-badge&logo=android&logoColor=white" height="40"></a>
</p>

Tap the button on your phone, or download `open-vitae-<version>.apk` from the [latest release](https://github.com/Mainsteinn/open-vitae/releases/latest), and open it. Android asks once to allow installs from your browser or file manager. Android 8 or later is needed.

The app works **fully offline**. The whole builder is packed into the APK, and the app asks for **no permissions at all, not even internet access**, so Android does not let it open a single network connection. Your CVs never leave the phone.

- PDF, Word and data exports are saved straight to **Downloads**.
- Import a PDF, Word or Open Vitae file with the system file picker; add a photo the same way.
- Share links open the Android share sheet, and a shared CV link (`open-vitae.pages.dev/#cv=…`) can be opened in the app: the CV travels inside the link itself.

<details>
<summary><strong>Security and signature check</strong></summary>

The app requests no Android permissions and keeps its data out of backups and device transfers. Every file the page loads is served from inside the APK under Android's reserved local address; any other request is refused, and without the internet permission the system would block it anyway. The page carries the same Content Security Policy as the website, cookies are off, Safe Browsing lookups and WebView metrics are off, and the web view cannot read your files. The page reaches the app only through two checked functions: save a PDF, Word or JSON file to Downloads, and share a CV link. Each [CI build](.github/workflows/android.yml) also fails if the APK ever asks for a permission.

Release APKs are built by GitHub Actions from this repository, shrunk with R8 and signed with the project key; each release lists the APK's SHA-256. The signing certificate's SHA-256 is

```
CF:94:18:F8:99:C4:A0:64:A9:BF:E3:1E:72:A1:B5:83:22:38:97:8B:30:10:FB:60:95:70:11:3A:08:10:16:AD
```

which you can compare with `apksigner verify --print-certs open-vitae.apk`.

</details>

## Development

```sh
npm install
npm run dev      # local server
npm run build    # type-check and build into dist/
```

`scripts/smoke.mjs` loads the sample CV in every layout and exports PDF and Word files with Playwright (run `npx vite preview --port 4173` first). Pushing to `main` deploys to Cloudflare Pages.

The preview and PDF use Caladea, Carlito and Arimo, which are metric-compatible with Cambria, Calibri and Arial; the Word export uses those Office fonts, so line breaks match in both files.

<details>
<summary><strong>Building the Android app</strong></summary>

With JDK 17 and the Android SDK:

```sh
npm run android:assets            # build the site into android/app/src/main/assets/www
cd android && ./gradlew assembleRelease
```

Publishing a release on GitHub builds the signed APK and attaches it to the release, both as `open-vitae-<version>.apk` and as `open-vitae.apk` for the download button. Signing uses the `KEYSTORE_B64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` and `KEY_PASSWORD` secrets; without them the build is signed with a debug key.

</details>

## License

The code is released under the [MIT License](LICENSE), © 2026 Mainstein. Fonts are under the SIL Open Font License.
