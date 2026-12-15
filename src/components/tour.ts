import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';

export interface TourCallbacks {
  setActiveTab: (tab: 'source' | 'mapping' | 'batch') => void;
  ensureSampleDataLoaded: () => void;
}

export function startGuidedTour({ setActiveTab, ensureSampleDataLoaded }: TourCallbacks): void {
  setActiveTab('source');

  const d = driver({
    showProgress: true,
    allowClose: true,
    overlayOpacity: 0.55,
    nextBtnText: 'Next →',
    prevBtnText: '← Back',
    doneBtnText: 'Finish',
    steps: [
      {
        popover: {
          title: 'Welcome to Linked Art Generator',
          description:
            'This 100% client-side tool ingests museum collection data (CSV, JSON, XML, IIIF, Schema, or REST APIs), maps records to Linked Art JSON-LD v1.0, and exports batch dumps — all in your browser.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '[data-tour="step-tabs"]',
        popover: {
          title: '3-Step Workflow',
          description:
            'Move smoothly from 1. Source Data ingestion → 2. Map & Preview → 3. Batch Export.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '[data-tour="sample-presets"]',
        popover: {
          title: '1-Click Sample Museum Data',
          description:
            'Try the full workflow immediately with built-in IIIF v3 Manifests, TMS-style CSV, Nested JSON, LIDO XML, or a Schema-only template.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="source-ingestion"]',
        popover: {
          title: 'Upload Files, Paste, or Fetch REST APIs',
          description:
            'Drag-and-drop CSV/TSV, JSON/JSONL, XML, or IIIF Manifests, or configure a paginated client-side REST API (with session-only credentials).',
          side: 'top',
          align: 'start',
          onNextClick: () => {
            ensureSampleDataLoaded();
            setActiveTab('mapping');
            setTimeout(() => d.moveNext(), 120);
          },
        },
      },
      {
        element: '[data-tour="source-fields"]',
        popover: {
          title: 'Detected Source Fields',
          description:
            'All detected columns, nested JSON paths, XML nodes, or IIIF metadata keys appear here with sample values and mapped/unmapped badges. Click + to map any field.',
          side: 'right',
          align: 'start',
          onPrevClick: () => {
            setActiveTab('source');
            setTimeout(() => d.movePrevious(), 120);
          },
        },
      },
      {
        element: '[data-tour="mapping-config"]',
        popover: {
          title: 'Portable Mapping Configuration',
          description:
            'Choose any Linked Art entity type, set your Base URI & ID template, and download portable *.linkedart-mapping.json files (auth tokens are always stripped).',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="mapping-rules"]',
        popover: {
          title: 'Full Linked Art v1.0 Rules',
          description:
            'Map source paths to 52 Linked Art target patterns covering Identity, Materials, Dimensions, Statements, Production, Locations, Events/Provenance, and IIIF.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="json-preview"]',
        popover: {
          title: 'Full-Width Live JSON-LD Preview',
          description:
            'Inspect the live Linked Art JSON-LD output and validation warnings for any record right below your mapping columns.',
          side: 'top',
          align: 'center',
          onNextClick: () => {
            setActiveTab('batch');
            setTimeout(() => d.moveNext(), 120);
          },
        },
      },
      {
        element: '[data-tour="batch-export"]',
        popover: {
          title: 'Web Worker Batch Export',
          description:
            'Run non-blocking batch transformations across your entire dataset and download memory-safe JSON Lines (.jsonl), JSON Array (.json), or ZIP bundles (.zip) with a validation report.',
          side: 'bottom',
          align: 'center',
          onPrevClick: () => {
            setActiveTab('mapping');
            setTimeout(() => d.movePrevious(), 120);
          },
        },
      },
    ],
  });

  d.drive();
}
