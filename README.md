# EIA-TRACK

**Intelligent EIA Tracking, Monitoring and Compliance** — a web app that takes the provincial Environmental Impact Assessment (EIA) registers and the document review sheet, cleans them, checks them against each other, and turns them into dashboards.

I built it during my attachment as a Data Science Attachée at the Environmental Management Agency (EMA), Zimbabwe, where the same project was recorded in several spreadsheets that rarely agreed with each other and nothing summarised the whole picture.

> **Demo data only.** This repository contains no real EMA records. The files in `public/sample-data/` are small, fictional datasets for trying the app.

## The problem

EIA project information was spread over three Excel files (two provincial registers exported from KoboToolbox, plus a document review sheet). Names were spelled differently, numbers were mistyped, the same project had different details in different files, and answering simple questions (How long do reviews take? Which consultancies are slowest? Are signatures being collected on time?) meant hours of manual work.

## What it does

The app walks through a pipeline, one page per step:

| Page | What it does |
|---|---|
| **Upload** | Load three Excel files: Register A (Matabeleland South), Register B (Manicaland) and the EIA Document Review Sheet (`.xlsx` / `.xls`) |
| **Cleaning** | Normalises text, removes exact duplicate rows, finds **near-duplicate spellings** of consultancies, proponents and districts with fuzzy matching (Fuse.js) so you can confirm which to merge, and flags negative or unexpected zero amounts |
| **Mapping** | Compares each register with the review sheet project by project and lists the **fields that disagree** (project name, consultancy, amount paid, receipt number, and so on) |
| **Cross-comparison** | Compares the review sheet's digital entries with its own "Book" section and summarises which fields conflict most across the whole system |
| **Analytics** | Eight views: project distribution by province, document types, consultancy performance, signature compliance, processing times, time trends, financial summary, EIA status |
| **Dashboard** | Headline numbers, approval vs rejection trend, project types, top consultancies, signature compliance against a configurable day threshold (default 21 days), recent submissions |

Mismatch reports can be exported to **Excel and PDF**.

## Try it

You need a recent [Node.js](https://nodejs.org) (20.19+ or 22.12+).

```bash
git clone https://github.com/faithsquarepants/EIA-TRACK-WEB-APPLICATION.git
cd EIA-TRACK-WEB-APPLICATION
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173), then upload the three files from `public/sample-data/`:

- `Register_A_Matabeleland_South.xlsx`
- `Register_B_Manicaland.xlsx`
- `EIA_Document_Review_Sheet.xlsx`

(`.csv` versions of the same fictional data are alongside, for reference.)

Build for production with `npm run build`; `npm run preview` serves the result.

## How it is built

- **React 19 + Vite** single-page app, `react-router-dom`
- **Recharts** for charts, **lucide-react** for icons
- **SheetJS (xlsx)** to read uploads in the browser and write Excel exports, **jsPDF + autotable** for PDF reports
- **Fuse.js** for fuzzy matching, **date-fns** for date maths
- Logic lives in plain, UI-free modules in `src/engines/` (`cleaningEngine`, `mappingEngine`, `analyticsEngine`, `exportEngine`), separate from the pages in `src/pages/`

```
src/
  engines/    cleaning, mapping, analytics, export, IndexedDB helper
  context/    auth and data state
  pages/      Upload, Cleaning, Mapping, CrossComparison, Analytics, Dashboard, Login
  components/ layout and shared UI
public/sample-data/   fictional demo files
```

## Important limitations

- **Login is a demo, not real security.** Accounts are stored in the browser's IndexedDB and passwords are only base64-encoded, not hashed, with the demo accounts created in the source code. Anyone using the browser's developer tools can read or change them. Do not reuse a real password here, and do not deploy this with real records until authentication is moved to a proper backend.
- **Files are read in the browser;** this repository contains no server. Nothing here replaces access controls for real EIA data.
- Column names are expected to match the layouts of the three source files (see `src/engines/mappingEngine.js`). A differently structured export needs its mapping updated.
- No automated tests yet.

## Roadmap

- Move authentication to a backend with hashed passwords and roles
- Unit tests for the cleaning, mapping and analytics engines
- Support CSV uploads and configurable column mappings

## License

MIT
