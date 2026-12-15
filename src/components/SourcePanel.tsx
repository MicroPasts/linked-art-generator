import React, { useRef, useState } from 'react';
import {
  Upload,
  Globe,
  FileCode2,
  Sparkles,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  KeyRound,
  Database,
} from 'lucide-react';
import { parseCsvText, type ParsedDataset } from '../adapters/csvAdapter';
import { parseJsonOrJsonlText } from '../adapters/jsonAdapter';
import { parseXmlText } from '../adapters/xmlAdapter';
import { parseSchemaDefinition } from '../adapters/schemaAdapter';
import { isIiifPayload, parseIiifText } from '../adapters/iiifAdapter';
import { CorsOrNetworkError, fetchApiPages } from '../adapters/apiAdapter';
import {
  VAM_API_MAPPING,
  SAMPLE_PRESETS,
  type SamplePreset,
} from '../samples/presets';
import type {
  ApiConnectionMetadata,
  ApiRuntimeSecrets,
  MappingConfig,
  PaginationStrategy,
  SourceFormat,
} from '../engine/types';

interface SourcePanelProps {
  onDatasetLoaded: (dataset: ParsedDataset, format: SourceFormat, label: string, presetMapping?: MappingConfig) => void;
  apiConfig: ApiConnectionMetadata;
  onApiConfigChange: (config: ApiConnectionMetadata) => void;
  recordCount: number;
  fieldCount: number;
  currentSourceLabel: string;
}

export const SourcePanel: React.FC<SourcePanelProps> = ({
  onDatasetLoaded,
  apiConfig,
  onApiConfigChange,
  recordCount,
  fieldCount,
  currentSourceLabel,
}) => {
  const [mode, setMode] = useState<'file' | 'paste' | 'api'>('file');
  const [pasteFormat, setPasteFormat] = useState<SourceFormat>('csv');
  const [pasteText, setPasteText] = useState('');
  const [jsonRootPath, setJsonRootPath] = useState('');
  const [xmlItemTag, setXmlItemTag] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isCorsError, setIsCorsError] = useState(false);

  // API runtime secrets kept strictly in memory/state (never exported)
  const [bearerToken, setBearerToken] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [isFetching, setIsFetching] = useState(false);
  const [fetchStatus, setFetchStatus] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleLoadPreset = (preset: SamplePreset) => {
    setError(null);
    setIsCorsError(false);
    try {
      let parsed: ParsedDataset;
      if (preset.format === 'csv') {
        parsed = parseCsvText(preset.rawData || '');
      } else if (preset.format === 'iiif') {
        parsed = parseIiifText(preset.rawData || '');
      } else if (preset.format === 'json') {
        parsed = parseJsonOrJsonlText(preset.rawData || '');
      } else if (preset.format === 'xml') {
        parsed = parseXmlText(preset.rawData || '', preset.mapping.xmlItemTag);
      } else {
        parsed = parseSchemaDefinition(preset.rawData || '');
      }
      onDatasetLoaded(parsed, preset.format, preset.name, preset.mapping);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load sample dataset.');
    }
  };

  const handleFile = async (file: File) => {
    setError(null);
    setIsCorsError(false);
    try {
      const text = await file.text();
      const lower = file.name.toLowerCase();
      let format: SourceFormat = 'csv';
      let parsed: ParsedDataset;

      if (lower.endsWith('.xml') || lower.endsWith('.lido')) {
        format = 'xml';
        parsed = parseXmlText(text, xmlItemTag || undefined);
      } else if (lower.endsWith('.json') || lower.endsWith('.jsonl') || lower.endsWith('.ndjson')) {
        // Detect IIIF Manifest or JSON Schema
        try {
          const obj = JSON.parse(text);
          if (isIiifPayload(obj)) {
            format = 'iiif';
            parsed = parseIiifText(text);
            onDatasetLoaded(parsed, format, file.name);
            return;
          }
          if (obj && typeof obj === 'object' && !Array.isArray(obj) && obj.properties && !obj.items && !obj.data && !obj.results) {
            format = 'schema';
            parsed = parseSchemaDefinition(text);
            onDatasetLoaded(parsed, format, file.name);
            return;
          }
        } catch {
          // Fall through to JSON/JSONL
        }
        format = lower.endsWith('.jsonl') || lower.endsWith('.ndjson') ? 'jsonl' : 'json';
        parsed = parseJsonOrJsonlText(text, jsonRootPath || undefined);
      } else {
        format = 'csv';
        parsed = parseCsvText(text);
      }

      onDatasetLoaded(parsed, format, file.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to parse file.');
    }
  };

  const handleParsePaste = () => {
    setError(null);
    setIsCorsError(false);
    if (!pasteText.trim()) {
      setError('Paste some data or a schema definition first.');
      return;
    }
    try {
      let parsed: ParsedDataset;
      if (pasteFormat === 'csv') parsed = parseCsvText(pasteText);
      else if (pasteFormat === 'iiif') parsed = parseIiifText(pasteText);
      else if (pasteFormat === 'json' || pasteFormat === 'jsonl')
        parsed = parseJsonOrJsonlText(pasteText, jsonRootPath || undefined);
      else if (pasteFormat === 'xml') parsed = parseXmlText(pasteText, xmlItemTag || undefined);
      else parsed = parseSchemaDefinition(pasteText);

      onDatasetLoaded(parsed, pasteFormat, `Pasted ${pasteFormat.toUpperCase()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to parse pasted content.');
    }
  };

  const handleFetchApi = async (overrideConfig?: ApiConnectionMetadata, presetMapping?: MappingConfig) => {
    const cfg = overrideConfig || apiConfig;
    if (!cfg.url.trim()) {
      setError('Enter a REST API endpoint URL.');
      return;
    }
    setError(null);
    setIsCorsError(false);
    setIsFetching(true);
    setFetchStatus('Connecting...');
    abortRef.current = new AbortController();

    const secrets: ApiRuntimeSecrets = {
      bearerToken: bearerToken || undefined,
      apiKey: apiKey || undefined,
    };

    try {
      const parsed = await fetchApiPages(cfg, secrets, {
        signal: abortRef.current.signal,
        onProgress: (p) => setFetchStatus(p.status),
      });
      onDatasetLoaded(parsed, 'api', `API: ${new URL(cfg.url).hostname}`, presetMapping);
      setFetchStatus(`Loaded ${parsed.records.length} records`);
    } catch (e) {
      if (e instanceof CorsOrNetworkError) {
        setIsCorsError(true);
        setError(e.message);
      } else {
        setError(e instanceof Error ? e.message : 'API fetch failed.');
      }
    } finally {
      setIsFetching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick-start Sample Data Bar */}
      <div
        data-tour="sample-presets"
        className="rounded-xl border border-[#2c1f6d]/20 bg-[#9cc2cb]/15 p-4 dark:border-[#3c3163] dark:bg-[#1b1533]"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#2c1f6d] dark:text-[#ffd4cb]" />
            <h2 className="text-sm font-semibold text-stone-900 dark:text-[#f3f1fa]">
              Load Sample Museum Data (1-Click)
            </h2>
          </div>
          {recordCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Loaded: {currentSourceLabel} ({recordCount} records, {fieldCount} fields)
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleLoadPreset(preset)}
              className="group flex flex-col items-start rounded-lg border border-stone-200 bg-white p-3 text-left transition hover:border-[#2c1f6d] hover:shadow-sm dark:border-[#2d2547] dark:bg-[#18132b] dark:hover:border-[#2c1f6d] dark:hover:border-[#a78bfa]"
            >
              <div className="mb-1 flex w-full items-center justify-between">
                <span className="text-xs font-semibold text-stone-900 group-hover:text-[#2c1f6d] dark:text-[#f3f1fa] dark:group-hover:text-[#ffd4cb]">
                  {preset.name}
                </span>
                <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-stone-600 dark:bg-[#251d42] dark:text-[#d1c9e8]">
                  {preset.badge}
                </span>
              </div>
              <p className="text-xs text-stone-500 dark:text-[#a89fc4]">{preset.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Source Mode Tabs */}
      <div
        data-tour="source-ingestion"
        className="rounded-xl border border-stone-200 bg-white shadow-sm dark:border-[#2d2547] dark:bg-[#18132b]"
      >
        <div className="flex border-b border-stone-200 dark:border-[#2d2547]">
          {[
            { id: 'file' as const, label: 'Upload File (CSV / JSON / XML / Schema)', icon: Upload },
            { id: 'paste' as const, label: 'Paste Payload or Schema', icon: FileCode2 },
            { id: 'api' as const, label: 'REST API Fetch (Client-Side)', icon: Globe },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError(null);
                  setIsCorsError(false);
                }}
                className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${
                  active
                    ? 'border-[#2c1f6d] text-[#2c1f6d] dark:border-[#ffd4cb] dark:text-[#ffd4cb]'
                    : 'border-transparent text-stone-500 hover:text-stone-800 dark:text-[#a89fc4] dark:hover:text-stone-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {mode === 'file' && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFile(f);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 px-6 py-10 text-center transition hover:border-[#2c1f6d] dark:hover:border-[#a78bfa] hover:bg-[#9cc2cb]/15 dark:hover:bg-[#251d42] dark:border-[#3c3163] dark:bg-[#120e22] dark:hover:border-[#2c1f6d] dark:hover:border-[#a78bfa]"
              >
                <Upload className="mb-3 h-8 w-8 text-stone-400" />
                <p className="text-sm font-medium text-stone-800 dark:text-[#e4dff5]">
                  Drop a museum export file here, or click to browse
                </p>
                <p className="mt-1 text-xs text-stone-500 dark:text-[#a89fc4]">
                  Supports CSV, TSV, JSON, JSONL/NDJSON, LIDO/MODS/EAD XML, and JSON Schema — 100% in-browser
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.tsv,.txt,.json,.jsonl,.ndjson,.xml,.lido"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                    Optional JSON Root Path (e.g. <code className="font-mono">data.items</code>)
                  </label>
                  <input
                    type="text"
                    value={jsonRootPath}
                    onChange={(e) => setJsonRootPath(e.target.value)}
                    placeholder="Auto-detect (items, data, results...)"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm dark:border-[#3c3163] dark:bg-[#120e22]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                    Optional XML Repeating Item Tag (e.g. <code className="font-mono">lido:lido</code>)
                  </label>
                  <input
                    type="text"
                    value={xmlItemTag}
                    onChange={(e) => setXmlItemTag(e.target.value)}
                    placeholder="Auto-detect repeating node"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm dark:border-[#3c3163] dark:bg-[#120e22]"
                  />
                </div>
              </div>
            </div>
          )}

          {mode === 'paste' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs font-medium text-stone-600 dark:text-[#a89fc4]">Format:</label>
                {(['csv', 'json', 'jsonl', 'iiif', 'xml', 'schema'] as SourceFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setPasteFormat(fmt)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase ${
                      pasteFormat === fmt
                        ? 'bg-[#2c1f6d] dark:bg-[#5b48b8] text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-[#251d42] dark:text-[#d1c9e8]'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
              <textarea
                rows={8}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Paste CSV rows, JSON/JSONL records, XML document, or JSON Schema here..."
                className="w-full rounded-lg border border-stone-300 bg-stone-50 p-3 font-mono text-xs dark:border-[#3c3163] dark:bg-[#120e22]"
              />
              <button
                type="button"
                onClick={handleParsePaste}
                className="rounded-lg bg-[#2c1f6d] dark:bg-[#5b48b8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1f1550] dark:hover:bg-[#6e5ad0]"
              >
                Parse & Inspect Schema
              </button>
            </div>
          )}

          {mode === 'api' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                  <span>
                    Try a live, CORS-enabled public museum API right now: <strong>Victoria &amp; Albert Museum (V&amp;A API v2)</strong>
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isFetching}
                  onClick={() => {
                    if (VAM_API_MAPPING.apiConfig) {
                      onApiConfigChange(VAM_API_MAPPING.apiConfig);
                      handleFetchApi(VAM_API_MAPPING.apiConfig, VAM_API_MAPPING);
                    }
                  }}
                  className="rounded-md bg-sky-600 px-3 py-1 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  Fetch Live V&amp;A Sample
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                    Endpoint URL
                  </label>
                  <input
                    type="url"
                    value={apiConfig.url}
                    onChange={(e) => onApiConfigChange({ ...apiConfig, url: e.target.value })}
                    placeholder="https://api.vam.ac.uk/v2/objects/search"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-[#3c3163] dark:bg-[#120e22]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                    Response Root Path
                  </label>
                  <input
                    type="text"
                    value={apiConfig.rootPath}
                    onChange={(e) => onApiConfigChange({ ...apiConfig, rootPath: e.target.value })}
                    placeholder="data or results"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono dark:border-[#3c3163] dark:bg-[#120e22]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                    Pagination
                  </label>
                  <select
                    value={apiConfig.paginationStrategy}
                    onChange={(e) =>
                      onApiConfigChange({
                        ...apiConfig,
                        paginationStrategy: e.target.value as PaginationStrategy,
                      })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-[#3c3163] dark:bg-[#120e22]"
                  >
                    <option value="none">Single Fetch</option>
                    <option value="page">Page / Size</option>
                    <option value="offset">Offset / Limit</option>
                    <option value="cursor">Cursor / Next Link</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                    Page Size
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={apiConfig.pageSize || 10}
                    onChange={(e) =>
                      onApiConfigChange({ ...apiConfig, pageSize: Number(e.target.value) || 10 })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-[#3c3163] dark:bg-[#120e22]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                    Max Pages
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={apiConfig.maxPages || 2}
                    onChange={(e) =>
                      onApiConfigChange({ ...apiConfig, maxPages: Number(e.target.value) || 1 })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-[#3c3163] dark:bg-[#120e22]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                    Delay (ms)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={apiConfig.delayMs ?? 300}
                    onChange={(e) =>
                      onApiConfigChange({ ...apiConfig, delayMs: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-[#3c3163] dark:bg-[#120e22]"
                  />
                </div>
              </div>

              {/* Session-only credentials */}
              <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 dark:border-[#2d2547] dark:bg-[#120e22]">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-stone-700 dark:text-[#d1c9e8]">
                  <KeyRound className="h-3.5 w-3.5 text-[#2c1f6d] dark:text-[#ffd4cb]" />
                  Session-Only Auth (never saved into exported mapping JSON)
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <select
                    value={apiConfig.authPlaceholder?.type || 'none'}
                    onChange={(e) =>
                      onApiConfigChange({
                        ...apiConfig,
                        authPlaceholder: {
                          ...apiConfig.authPlaceholder,
                          type: e.target.value as 'none' | 'bearer' | 'api_key',
                        },
                      })
                    }
                    className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs dark:border-[#3c3163] dark:bg-[#18132b]"
                  >
                    <option value="none">No Auth</option>
                    <option value="bearer">Bearer Token</option>
                    <option value="api_key">API Key Header</option>
                  </select>
                  {apiConfig.authPlaceholder?.type === 'bearer' && (
                    <input
                      type="password"
                      value={bearerToken}
                      onChange={(e) => setBearerToken(e.target.value)}
                      placeholder="Bearer token (memory only)"
                      className="sm:col-span-2 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs dark:border-[#3c3163] dark:bg-[#18132b]"
                    />
                  )}
                  {apiConfig.authPlaceholder?.type === 'api_key' && (
                    <>
                      <input
                        type="text"
                        value={apiConfig.authPlaceholder?.headerName || 'X-API-Key'}
                        onChange={(e) =>
                          onApiConfigChange({
                            ...apiConfig,
                            authPlaceholder: {
                              type: 'api_key',
                              headerName: e.target.value,
                            },
                          })
                        }
                        placeholder="Header name"
                        className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs dark:border-[#3c3163] dark:bg-[#18132b]"
                      />
                      <input
                        type="password"
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="API key (memory only)"
                        className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs dark:border-[#3c3163] dark:bg-[#18132b]"
                      />
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isFetching}
                  onClick={() => handleFetchApi()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2c1f6d] dark:bg-[#5b48b8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1f1550] dark:hover:bg-[#6e5ad0] disabled:opacity-50"
                >
                  {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
                  {isFetching ? 'Fetching...' : 'Fetch Pages'}
                </button>
                {isFetching && (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-[#3c3163] dark:text-[#d1c9e8]"
                  >
                    Cancel
                  </button>
                )}
                {fetchStatus && <span className="text-xs text-stone-500">{fetchStatus}</span>}
              </div>
            </div>
          )}

          {error && (
            <div
              className={`mt-4 flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
                isCorsError
                  ? 'border-[#2c1f6d]/30 bg-[#2c1f6d]/10 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                  : 'border-red-300 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300'
              }`}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">{isCorsError ? 'Browser CORS / Network Restriction' : 'Parse Error'}</p>
                <p className="mt-0.5">{error}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
