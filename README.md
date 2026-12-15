# Linked Art Generator

A **100% static, client-side web application** built with **React, TypeScript, Vite, and Tailwind CSS** that ingests museum collection data from diverse formats and APIs, maps records to the **[Linked Art JSON-LD v1.0](https://linked.art/model/)** specification (`https://linked.art/ns/v1/linked-art.json`), saves/downloads portable mapping configurations, and runs non-blocking **Web Worker batch processing** to export downloadable JSON-LD dumps.

Because all parsing, mapping, validation, and export run entirely in the browser, **your collection data and API credentials never leave your machine**, and the built application deploys directly to **GitHub Pages** from the `/docs` directory with zero backend dependencies.

---

## Table of Contents

1. [Features](#features)
2. [Quick Start](#quick-start)
3. [Architecture & Project Structure](#architecture--project-structure)
4. [Supported Source Formats & Ingestion](#supported-source-formats--ingestion)
5. [Linked Art v1.0 Target Model Reference](#linked-art-v10-target-model-reference)
6. [Portable Mapping Files (`*.linkedart-mapping.json`)](#portable-mapping-files-linkedart-mappingjson)
7. [Transforms & Museum Date Parsing](#transforms--museum-date-parsing)
8. [Batch Processing, Memory Limits & Export Formats](#batch-processing-memory-limits--export-formats)
9. [Interactive Guided Tour](#interactive-guided-tour)
10. [Extending the Application](#extending-the-application)
11. [Deploying to GitHub Pages](#deploying-to-github-pages)

---

## Features

- **Heterogeneous Source Ingestion:** CSV / TSV (PapaParse), JSON / JSONL (dot & bracket path extraction), LIDO / MODS / EAD / custom XML (`DOMParser`), **IIIF Presentation API v2 & v3 Manifests**, offline Schema-only definitions (JSON Schema & field catalogs), and client-side REST API fetching.
- **Full Linked Art v1.0 Coverage:** 10 configurable entity types (`HumanMadeObject`, `Person`, `Group`, `Place`, `Activity`, `Set`, `LinguisticObject`, `VisualItem`, `DigitalObject`, `Type`) and **52 target patterns** across 7 domain groups (Identity, Classification & Physical, Statements, Production & Lifecycle, Location & Custody, Events & Provenance, IIIF & Digital).
- **Live Preview & Validation:** Full-width live JSON-LD preview per record with row-level error and warning checks (`@context`, `id` URI, `type`, `_label`, ISO dates, media URIs, required fields, unresolvable paths).
- **Portable Mapping Configs:** Save, version-control, and reload `*.linkedart-mapping.json` files with automatic secret/token stripping.
- **Serverless Batch Processing:** Off-main-thread Web Worker transformation with live progress, cancellation, and downloads in **JSON Lines (`.jsonl`)**, **JSON Array (`.json`)**, and **ZIP Bundle (`.zip`)** with `validation-report.json`.
- **1-Click Sample Presets & Guided Tour:** Built-in museum CSV, Nested JSON, LIDO XML, IIIF v3 Manifest, Schema-only template, live Art Institute of Chicago API preset, and an interactive `driver.js` walkthrough.

---

## Quick Start

### Prerequisites
- Node.js 18+ and npm 9+

### Local Development
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (default `http://localhost:5173`).

### Run Unit Tests
```bash
npm test
```

### Production Build (GitHub Pages `/docs`)
```bash
npm run build
```
This runs TypeScript type-checking (`tsc -b`) and builds the static bundle into `/docs` with relative asset paths (`base: './'`).

---

## Architecture & Project Structure

```text
linked-art-generator/
├── docs/                        # Built static site ready for GitHub Pages
├── index.html                   # SPA entry point
├── vite.config.ts               # Vite config (base: './', outDir: 'docs')
├── tailwind.config.js           # Tailwind CSS config (class-based dark mode)
└── src/
    ├── adapters/                # Format-specific client-side parsers
    │   ├── csvAdapter.ts        # CSV / TSV via PapaParse
    │   ├── jsonAdapter.ts       # JSON / JSONL + root path extraction
    │   ├── xmlAdapter.ts        # LIDO / MODS / EAD XML via DOMParser
    │   ├── iiifAdapter.ts       # IIIF Presentation v2 & v3 Manifests
    │   ├── schemaAdapter.ts     # JSON Schema & field catalog offline parser
    │   └── apiAdapter.ts        # Client-side REST fetch with pagination & CORS handling
    ├── engine/                  # Pure TypeScript mapping & validation core
    │   ├── types.ts             # MappingConfig, LinkedArtObject, 52 target patterns
    │   ├── path.ts              # Dot/bracket/wildcard path extraction & schema inference
    │   ├── transforms.ts        # String transforms, lookup tables, museum date parser
    │   ├── mapper.ts            # Record -> LinkedArtObject transformation engine
    │   ├── validator.ts         # Linked Art JSON-LD validation rules
    │   ├── mappingIO.ts         # Portable *.linkedart-mapping.json import/export
    │   └── engine.test.ts       # Vitest unit test suite
    ├── workers/
    │   ├── batchWorker.ts       # Web Worker for non-blocking batch mapping
    │   └── runBatch.ts          # Worker runner with async chunk fallback & cancellation
    ├── exporters/
    │   └── exportDumps.ts       # Chunked .jsonl, .json, and JSZip .zip generators
    ├── samples/
    │   └── presets.ts           # Built-in museum CSV, JSON, XML, IIIF, Schema & API presets
    └── components/              # Tailwind CSS UI
        ├── SourcePanel.tsx      # File upload, paste, sample presets & REST API panel
        ├── MappingPanel.tsx     # Source field inspector & mapping rule editor
        ├── PreviewPanel.tsx     # Full-width live JSON-LD preview & validation panel
        ├── BatchExportPanel.tsx # Web Worker batch runner & dump downloads
        └── tour.ts              # Interactive driver.js guided tour
```

---

## Supported Source Formats & Ingestion

| Format | Adapter | Notes |
| --- | --- | --- |
| **CSV / TSV** | `csvAdapter.ts` | Auto-detects `,`, `\t`, `;`, `\|` delimiters and headers via PapaParse. |
| **JSON / JSONL** | `jsonAdapter.ts` | Supports flat/nested objects, arrays, root path extraction (`data.items`), and `.jsonl`/`.ndjson`. |
| **XML (LIDO, MODS, EAD)** | `xmlAdapter.ts` | Uses browser `DOMParser`; auto-detects repeating item nodes (`lido:lido`, `mods`, `record`, etc.) and extracts `@attribute` values. |
| **IIIF Manifests (v2 & v3)** | `iiifAdapter.ts` | Auto-detected on JSON upload; extracts language maps, flattens `metadata.<Label>`, and captures `manifest_url` & `image_services`. |
| **Schema-Only** | `schemaAdapter.ts` | Accepts JSON Schema or field catalog JSON/CSV to author mappings offline before live data is available. |
| **REST API (`fetch`)** | `apiAdapter.ts` | Supports `none`, `page`, `offset`, and `cursor` pagination, request delay throttling, and session-only Bearer/API key headers. Includes clear browser CORS error guidance. |

---

## Linked Art v1.0 Target Model Reference

Every mapped record outputs `@context: "https://linked.art/ns/v1/linked-art.json"` and supports selecting any Linked Art entity `type` (`HumanMadeObject`, `Person`, `Group`, `Place`, `Activity`, `Set`, `LinguisticObject`, `VisualItem`, `DigitalObject`, `Type`).

### Target Pattern Groups (52 Patterns)

1. **Identity & Core:** `id`, `_label`, `title` (AAT 300404670), `alternate_title` (AAT 300404672), `accession_number` (AAT 300312355), `other_identifier` (AAT 300404626), `equivalent` (external authority URIs).
2. **Classification, Physical & Content:** `classification` (`classified_as`), `material` (`made_of`), structured `dimension` (`dimension_height`, `dimension_width`, `dimension_depth` in cm; `dimension_weight` in kg), `number_of_parts`, `part_of`, `carries`, `shows`, `depicts` (`shows` → `VisualItem` → `represents`).
3. **Statements (`referred_to_by` → `LinguisticObject`):** `dimension_statement`, `materials_statement`, `credit_line`, `description`, `inscription`, `mark_statement`, `condition_statement`, `provenance`, `bibliography`, `rights_statement`.
4. **Production & Lifecycle:** `producer_person`, `producer_group`, `production_date`, `production_place`, `production_technique`, `production_influenced_by`, `destroyed_date`.
5. **Location, Custody & Rights:** `current_owner`, `current_keeper`, `current_location`, `current_permanent_location`, `subject_to_right`.
6. **Events, Provenance & Sets:** `member_of` (`Set`), `exhibition_name` (`Set`, AAT 300054766), `acquisition_source`, `acquisition_recipient`, `acquisition_date`, `acquisition_method` (`changed_ownership_through`), `encounter_place`, `encounter_date`, `encounter_agent` (`encountered_by`).
7. **IIIF, Digital & Web:** `representation_image`, `iiif_manifest` (`subject_of` → `DigitalObject` conforming to IIIF Presentation API), `iiif_image_service` (`representation` → `digitally_shown_by` conforming to IIIF Image API), `homepage` (`subject_of` Web Page, AAT 300264578).

---

## Portable Mapping Files (`*.linkedart-mapping.json`)

Mapping configurations can be downloaded and committed to Git for team reuse. When exported via `serializeMappingConfig()`:
- All **Bearer tokens** and **API keys** (held only in browser memory) are excluded.
- Any query parameter whose key matches `/key|token|secret|auth|password|sig/i` is replaced with `<YOUR_SECRET_HERE>`.
- Non-secret connection metadata (endpoint URL, root path, pagination strategy) is preserved with an `authPlaceholder` note.

---

## Transforms & Museum Date Parsing

### Path Syntax
- Dot notation: `record.title`, `metadata.Current Location`
- Indexed arrays: `creators[0].name`
- Wildcard array iteration: `creators[].name`
- Multiple source paths combined: comma-separated paths in a rule's source input.

### Date Parsing (`parseMuseumDate`)
Automatically extracts ISO 8601 `begin_of_the_begin` and `end_of_the_end` bounds for `TimeSpan` from common museum date expressions:
- Exact ISO dates: `1889-06-15`
- Single years & circa: `1621`, `ca. 1780`, `circa 1500`
- Year ranges: `1879-1880`, `1650–1675`, `1650/1675`
- Decades: `1940s`
- Centuries: `12th century`, `19th century`

---

## Batch Processing, Memory Limits & Export Formats

- **In-Browser Execution:** Runs in a dedicated Web Worker (`src/workers/batchWorker.ts`) so the UI stays responsive, with live progress and a **Cancel** button.
- **Recommended Browser File Size:** Smoothly handles **25–50 MB** (~50,000–150,000 CSV rows) in-memory, with an upper practical ceiling around **100–200 MB** depending on browser RAM.
- **Export Formats:**
  - **JSON Lines (`.jsonl`):** Built in 500-record `Blob` chunks; best for large datasets.
  - **JSON Array (`.json`):** Pretty-printed JSON-LD array.
  - **ZIP Bundle (`.zip`):** Individual `.json` files per record (capped at 5,000 files to protect browser memory) plus a `validation-report.json` summary.

### Streaming Command-Line Tool (For Huge Multi-GB Files)
Once you author and download a `*.linkedart-mapping.json` file in the web app, use the included streaming Node.js CLI (`cli/linked-art-cli.ts`) to process huge dumps (e.g., the full 326 MB `MetObjects.csv` or 126 MB CMA `data.csv`) with **O(1) constant memory**:

```bash
npm run cli -- \
  --input ./MetObjects.csv \
  --mapping ./met-museum.linkedart-mapping.json \
  --output ./met-linked-art.jsonl \
  --report ./validation-report.json
```

Options:
- `-i, --input <path>` — Input CSV, TSV, JSONL/NDJSON, or JSON file
- `-m, --mapping <path>` — Portable `*.linkedart-mapping.json` exported from the web app
- `-o, --output <path>` — Output `.jsonl` (streamed line-by-line) or `.json` array
- `-r, --report <path>` — Optional validation summary JSON
- `-l, --limit <n>` — Optional record limit for quick smoke tests

---

## Interactive Guided Tour

Click **Take a Tour** in the top navigation bar at any time to launch an interactive `driver.js` walkthrough covering source ingestion, 1-click sample presets, field mapping, live JSON-LD preview, and Web Worker batch export.

---

## Extending the Application

- **Add a new Linked Art target pattern:** Add the pattern ID and metadata to `TARGET_PATTERNS` in `src/engine/types.ts`, then handle its `case` in `src/engine/mapper.ts`.
- **Add a new source adapter:** Create a parser returning `ParsedDataset` (`{ records, fields }`) in `src/adapters/` and register it in `src/components/SourcePanel.tsx`.
- **Add a new sample preset:** Append a `SamplePreset` entry in `src/samples/presets.ts`.

---

## Deploying to GitHub Pages

1. Run `npm run build` to generate the static bundle in `/docs`.
2. Commit and push your repository (including `/docs`) to GitHub.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment → Source**, select **Deploy from a branch**.
5. Choose your branch (e.g., `main`) and set the folder to **`/docs`**, then click **Save**.
