import React, { useRef, useState } from 'react';
import {
  Play,
  Square,
  Download,
  FileJson,
  FileText,
  Archive,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
} from 'lucide-react';
import { runBatchMapping, type BatchProgress } from '../workers/runBatch';
import {
  buildJsonArrayBlob,
  buildJsonlBlob,
  buildZipBundleBlob,
  triggerBlobDownload,
} from '../exporters/exportDumps';
import type { BatchSummary, LinkedArtObject, MappingConfig } from '../engine/types';

interface BatchExportPanelProps {
  records: Record<string, unknown>[];
  config: MappingConfig;
}

export const BatchExportPanel: React.FC<BatchExportPanelProps> = ({ records, config }) => {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<BatchProgress | null>(null);
  const [documents, setDocuments] = useState<LinkedArtObject[]>([]);
  const [summary, setSummary] = useState<BatchSummary | null>(null);
  const [isZipping, setIsZipping] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const handleRunBatch = async () => {
    if (records.length === 0) return;
    setIsRunning(true);
    setSummary(null);
    setDocuments([]);
    setProgress({ processed: 0, total: records.length, errorCount: 0, warningCount: 0 });
    abortRef.current = new AbortController();

    try {
      const result = await runBatchMapping(records, config, {
        signal: abortRef.current.signal,
        onProgress: (p) => setProgress(p),
      });
      setDocuments(result.documents);
      setSummary(result.summary);
    } finally {
      setIsRunning(false);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const baseFilename =
    (config.name || 'linked-art-export')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'linked-art-export';

  const handleExportJsonl = () => {
    const blob = buildJsonlBlob(documents);
    triggerBlobDownload(blob, `${baseFilename}.jsonl`);
  };

  const handleExportJsonArray = () => {
    const blob = buildJsonArrayBlob(documents);
    triggerBlobDownload(blob, `${baseFilename}.json`);
  };

  const handleExportZip = async () => {
    if (!summary) return;
    setIsZipping(true);
    try {
      const { blob } = await buildZipBundleBlob(documents, summary, 5000);
      triggerBlobDownload(blob, `${baseFilename}-bundle.zip`);
    } finally {
      setIsZipping(false);
    }
  };

  const percent =
    progress && progress.total > 0 ? Math.round((progress.processed / progress.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div
        data-tour="batch-export"
        className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-[#2d2547] dark:bg-[#18132b]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-stone-900 dark:text-[#f3f1fa]">
              In-Browser Batch Processing (Web Worker)
            </h2>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-[#a89fc4]">
              Transforms all <strong>{records.length.toLocaleString()}</strong> loaded records off the main thread
              using your {config.rules.length} mapping rules.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!isRunning ? (
              <button
                type="button"
                disabled={records.length === 0}
                onClick={handleRunBatch}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2c1f6d] dark:bg-[#5b48b8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1f1550] dark:hover:bg-[#6e5ad0] disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                Run Batch Transform
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                <Square className="h-4 w-4" />
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        {progress && (
          <div className="mt-5 space-y-2">
            <div className="flex justify-between text-xs text-stone-600 dark:text-[#a89fc4]">
              <span>
                {isRunning ? 'Processing...' : summary?.cancelled ? 'Cancelled' : 'Complete'} —{' '}
                {progress.processed.toLocaleString()} / {progress.total.toLocaleString()} records
              </span>
              <span className="font-mono">{percent}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-[#251d42]">
              <div
                className="h-full rounded-full bg-[#2c1f6d] dark:bg-[#5b48b8] transition-all duration-150"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        )}

        {/* Summary Stats */}
        {summary && !summary.cancelled && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 dark:border-[#2d2547] dark:bg-[#120e22]">
                <p className="text-xs text-stone-500">Processed</p>
                <p className="mt-1 text-xl font-semibold text-stone-900 dark:text-[#f3f1fa]">
                  {summary.processedRecords.toLocaleString()}
                </p>
                <p className="text-[11px] text-stone-400">{summary.durationMs} ms</p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <p className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Clean Valid
                </p>
                <p className="mt-1 text-xl font-semibold text-emerald-800 dark:text-emerald-300">
                  {summary.validRecords.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
                <p className="flex items-center gap-1 text-xs text-[#2c1f6d] dark:text-[#ffd4cb]">
                  <AlertTriangle className="h-3.5 w-3.5" /> Warnings
                </p>
                <p className="mt-1 text-xl font-semibold text-amber-800 dark:text-amber-300">
                  {summary.warningCount.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-red-200 bg-red-50/50 p-3 dark:border-red-900/50 dark:bg-red-950/20">
                <p className="flex items-center gap-1 text-xs text-red-700 dark:text-red-400">
                  <XCircle className="h-3.5 w-3.5" /> Errors
                </p>
                <p className="mt-1 text-xl font-semibold text-red-800 dark:text-red-300">
                  {summary.errorCount.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Download Dump Buttons */}
            <div className="border-t border-stone-200 pt-5 dark:border-[#2d2547]">
              <h3 className="mb-3 text-sm font-semibold text-stone-900 dark:text-[#f3f1fa]">
                Download Linked Art JSON-LD Dump
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={handleExportJsonl}
                  className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 p-4 text-left transition hover:border-[#2c1f6d] dark:hover:border-[#a78bfa] hover:bg-[#9cc2cb]/15 dark:hover:bg-[#251d42] dark:border-[#2d2547] dark:bg-[#120e22] dark:hover:border-[#2c1f6d] dark:hover:border-[#a78bfa]"
                >
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-[#f3f1fa]">
                      <FileText className="h-4 w-4 text-[#2c1f6d] dark:text-[#ffd4cb]" />
                      JSON Lines (.jsonl)
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      Memory-safe chunked NDJSON — best for large dumps
                    </p>
                  </div>
                  <Download className="h-4 w-4 text-stone-400" />
                </button>

                <button
                  type="button"
                  onClick={handleExportJsonArray}
                  className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 p-4 text-left transition hover:border-[#2c1f6d] dark:hover:border-[#a78bfa] hover:bg-[#9cc2cb]/15 dark:hover:bg-[#251d42] dark:border-[#2d2547] dark:bg-[#120e22] dark:hover:border-[#2c1f6d] dark:hover:border-[#a78bfa]"
                >
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-[#f3f1fa]">
                      <FileJson className="h-4 w-4 text-[#2c1f6d] dark:text-[#ffd4cb]" />
                      JSON Array (.json)
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      Pretty-printed JSON-LD array of all records
                    </p>
                  </div>
                  <Download className="h-4 w-4 text-stone-400" />
                </button>

                <button
                  type="button"
                  disabled={isZipping}
                  onClick={handleExportZip}
                  className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 p-4 text-left transition hover:border-[#2c1f6d] dark:hover:border-[#a78bfa] hover:bg-[#9cc2cb]/15 dark:hover:bg-[#251d42] disabled:opacity-50 dark:border-[#2d2547] dark:bg-[#120e22] dark:hover:border-[#2c1f6d] dark:hover:border-[#a78bfa]"
                >
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-[#f3f1fa]">
                      {isZipping ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#2c1f6d] dark:text-[#ffd4cb]" />
                      ) : (
                        <Archive className="h-4 w-4 text-[#2c1f6d] dark:text-[#ffd4cb]" />
                      )}
                      ZIP Bundle (.zip)
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      Individual .json files + validation-report.json
                      {documents.length > 5000 ? ' (capped at 5,000 files)' : ''}
                    </p>
                  </div>
                  <Download className="h-4 w-4 text-stone-400" />
                </button>
              </div>
            </div>

            {/* Validation Warnings Sample */}
            {summary.warningsSample.length > 0 && (
              <div className="border-t border-stone-200 pt-5 dark:border-[#2d2547]">
                <h3 className="mb-2 text-sm font-semibold text-stone-900 dark:text-[#f3f1fa]">
                  Validation Report Sample ({summary.warningsSample.length} shown)
                </h3>
                <div className="max-h-64 overflow-y-auto rounded-lg border border-stone-200 dark:border-[#2d2547]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-600 dark:bg-[#120e22] dark:text-[#a89fc4]">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Severity</th>
                        <th className="px-3 py-2">Code</th>
                        <th className="px-3 py-2">Message</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-[#2d2547]">
                      {summary.warningsSample.map((w, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-1.5 font-mono">
                            {w.recordIndex !== undefined ? w.recordIndex + 1 : '-'}
                          </td>
                          <td className="px-3 py-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase ${
                                w.severity === 'error'
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                              }`}
                            >
                              {w.severity}
                            </span>
                          </td>
                          <td className="px-3 py-1.5 font-mono text-stone-500">{w.code}</td>
                          <td className="px-3 py-1.5 text-stone-700 dark:text-[#d1c9e8]">{w.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
