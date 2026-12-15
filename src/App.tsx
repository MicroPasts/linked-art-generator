import React, { useEffect, useMemo, useState } from 'react';
import {
  Landmark,
  Sun,
  Moon,
  Database,
  SlidersHorizontal,
  Download,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { SourcePanel } from './components/SourcePanel';
import { MappingPanel } from './components/MappingPanel';
import { PreviewPanel } from './components/PreviewPanel';
import { BatchExportPanel } from './components/BatchExportPanel';
import { startGuidedTour } from './components/tour';
import { parseCsvText } from './adapters/csvAdapter';
import { SAMPLE_MUSEUM_CSV, TMS_CSV_MAPPING } from './samples/presets';
import { mapRecordToLinkedArt } from './engine/mapper';
import { createEmptyMappingConfig } from './engine/mappingIO';
import type { ParsedDataset } from './adapters/csvAdapter';
import type {
  ApiConnectionMetadata,
  MappingConfig,
  SourceField,
  SourceFormat,
} from './engine/types';

type ActiveTab = 'source' | 'mapping' | 'batch';

const DEFAULT_API_CONFIG: ApiConnectionMetadata = {
  url: 'https://api.vam.ac.uk/v2/objects/search',
  method: 'GET',
  rootPath: 'records',
  paginationStrategy: 'page',
  pageParam: 'page',
  pageSizeParam: 'page_size',
  pageSize: 10,
  maxPages: 2,
  delayMs: 250,
  queryParams: [{ key: 'images_exist', value: '1' }],
  authPlaceholder: { type: 'none' },
};

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('source');
  const [records, setRecords] = useState<Record<string, unknown>[]>([]);
  const [fields, setFields] = useState<SourceField[]>([]);
  const [sourceLabel, setSourceLabel] = useState('');
  const [mappingConfig, setMappingConfig] = useState<MappingConfig>(() => createEmptyMappingConfig());
  const [apiConfig, setApiConfig] = useState<ApiConnectionMetadata>(DEFAULT_API_CONFIG);
  const [previewIndex, setPreviewIndex] = useState(0);

  const docsUrl = useMemo(() => {
    const cleanPath = window.location.pathname
      .replace(/\/guide(\/.*)?$/, '/')
      .replace(/\/[^/]*\.html$/, '/')
      .replace(/\/?$/, '/');
    return `${window.location.origin}${cleanPath}guide/index.html`;
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  const handleDatasetLoaded = (
    dataset: ParsedDataset,
    format: SourceFormat,
    label: string,
    presetMapping?: MappingConfig
  ) => {
    setRecords(dataset.records);
    setFields(dataset.fields);
    setSourceLabel(label);
    setPreviewIndex(0);

    if (presetMapping) {
      setMappingConfig({
        ...presetMapping,
        sourceFormat: format,
        xmlItemTag: dataset.xmlItemTag || presetMapping.xmlItemTag,
      });
      if (presetMapping.apiConfig) {
        setApiConfig(presetMapping.apiConfig);
      }
      setActiveTab('mapping');
    } else {
      setMappingConfig((prev) => ({
        ...prev,
        sourceFormat: format,
        xmlItemTag: dataset.xmlItemTag || prev.xmlItemTag,
        apiConfig: format === 'api' ? apiConfig : prev.apiConfig,
      }));
      setActiveTab('mapping');
    }
  };

  const previewResult = useMemo(() => {
    if (records.length === 0) return null;
    const safeIndex = Math.min(previewIndex, records.length - 1);
    return mapRecordToLinkedArt(records[safeIndex], mappingConfig, safeIndex);
  }, [records, previewIndex, mappingConfig]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header — MicroPasts Branded */}
      <header className="sticky top-0 z-20 border-b border-[#2c1f6d]/20 bg-[#2c1f6d] text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="./micropasts-logo.jpg"
              alt="MicroPasts Logo"
              className="h-9 w-9 rounded-lg border border-white/20 bg-white object-cover shadow-sm"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#ffd4cb]">
                  MicroPasts
                </span>
                <h1 className="text-base font-bold tracking-tight text-white">
                  Linked Art Generator
                </h1>
              </div>
              <p className="text-[11px] text-[#9cc2cb]">
                Open Heritage Collection Mapper &rarr;{' '}
                <code className="font-mono text-white/90">linked.art/ns/v1</code>
              </p>
            </div>
          </div>

          {/* Step Tabs */}
          <nav
            data-tour="step-tabs"
            className="hidden items-center gap-1 rounded-lg bg-white/10 p-1 sm:flex"
          >
            {[
              { id: 'source' as const, label: '1. Source Data', icon: Database },
              { id: 'mapping' as const, label: '2. Map & Preview', icon: SlidersHorizontal },
              { id: 'batch' as const, label: '3. Batch Export', icon: Download },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-white text-[#2c1f6d] shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={docsUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              title="Open Documentation Guide"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#ffd4cb]" />
              <span className="hidden md:inline">Docs</span>
            </a>
            <button
              type="button"
              onClick={() =>
                startGuidedTour({
                  setActiveTab,
                  ensureSampleDataLoaded: () => {
                    if (records.length === 0) {
                      const parsed = parseCsvText(SAMPLE_MUSEUM_CSV);
                      handleDatasetLoaded(parsed, 'csv', 'Museum CSV (TMS-style)', TMS_CSV_MAPPING);
                    }
                  },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              title="Start interactive guided tour"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#ffd4cb]" />
              <span className="hidden md:inline">Tour</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="rounded-lg border border-white/25 p-2 text-white hover:bg-white/10"
              title="Toggle light/dark mode"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Step Tabs */}
        <div className="flex border-t border-white/15 px-2 py-1.5 sm:hidden">
          {(
            [
              { id: 'source', label: '1. Source' },
              { id: 'mapping', label: '2. Map' },
              { id: 'batch', label: '3. Export' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 rounded-md py-1.5 text-xs font-medium ${
                activeTab === tab.id
                  ? 'bg-[#ffd4cb] text-[#2c1f6d]'
                  : 'text-white/80'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {activeTab === 'source' && (
          <SourcePanel
            onDatasetLoaded={handleDatasetLoaded}
            apiConfig={apiConfig}
            onApiConfigChange={(cfg) => {
              setApiConfig(cfg);
              setMappingConfig((prev) => ({ ...prev, apiConfig: cfg }));
            }}
            recordCount={records.length}
            fieldCount={fields.length}
            currentSourceLabel={sourceLabel}
          />
        )}

        {activeTab === 'mapping' && (
          <div className="space-y-6">
            <MappingPanel
              fields={fields}
              config={mappingConfig}
              onChange={setMappingConfig}
            />
            <PreviewPanel
              result={previewResult}
              recordIndex={previewIndex}
              totalRecords={records.length}
              onChangeIndex={setPreviewIndex}
            />
          </div>
        )}

        {activeTab === 'batch' && (
          <BatchExportPanel records={records} config={mappingConfig} />
        )}
      </main>

      {/* Footer — MicroPasts Branded */}
      <footer className="border-t border-[#2c1f6d]/15 bg-[#9cc2cb]/15 py-5 text-center text-xs text-[#120d1a]/75 dark:border-stone-800 dark:bg-[#1a1333] dark:text-stone-400">
        <p>
          <strong className="font-semibold text-[#2c1f6d] dark:text-[#ffd4cb]">MicroPasts</strong> · Linked Art Generator — 100% static client-side processing. Your collection data and API credentials never leave your browser.
        </p>
        <p className="mt-1 space-x-3">
          <a href={docsUrl} className="underline hover:text-[#2c1f6d] dark:hover:text-[#ffd4cb]">
            Documentation Guide
          </a>
          <span>·</span>
          <a
            href="https://github.com/MicroPasts"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-[#2c1f6d] dark:hover:text-[#ffd4cb]"
          >
            MicroPasts on GitHub
          </a>
        </p>
      </footer>
    </div>
  );
}
