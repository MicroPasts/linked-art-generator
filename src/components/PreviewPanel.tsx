import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  AlertTriangle,
  XCircle,
  CheckCircle2,
} from 'lucide-react';
import type { MappingResult } from '../engine/types';

interface PreviewPanelProps {
  result: MappingResult | null;
  recordIndex: number;
  totalRecords: number;
  onChangeIndex: (index: number) => void;
}

export const PreviewPanel: React.FC<PreviewPanelProps> = ({
  result,
  recordIndex,
  totalRecords,
  onChangeIndex,
}) => {
  const [copied, setCopied] = useState(false);

  const jsonText = result ? JSON.stringify(result.document, null, 2) : '';

  const handleCopy = async () => {
    if (!jsonText) return;
    await navigator.clipboard.writeText(jsonText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const errors = result?.warnings.filter((w) => w.severity === 'error') || [];
  const warnings = result?.warnings.filter((w) => w.severity === 'warning') || [];

  return (
    <div
      data-tour="json-preview"
      className="flex h-full flex-col rounded-xl border border-stone-200 bg-white shadow-sm dark:border-[#2d2547] dark:bg-[#18132b]"
    >
      <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3 dark:border-[#2d2547]">
        <div>
          <h3 className="text-sm font-semibold text-stone-900 dark:text-[#f3f1fa]">
            Live Linked Art JSON-LD Preview
          </h3>
          <p className="text-xs text-stone-500 dark:text-[#a89fc4]">
            {totalRecords > 0 ? `Record ${recordIndex + 1} of ${totalRecords}` : 'No records loaded'}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={recordIndex <= 0}
            onClick={() => onChangeIndex(recordIndex - 1)}
            className="rounded-md border border-stone-200 p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-40 dark:border-[#3c3163] dark:text-[#d1c9e8] dark:hover:bg-[#251d42]"
            title="Previous record"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={recordIndex >= totalRecords - 1}
            onClick={() => onChangeIndex(recordIndex + 1)}
            className="rounded-md border border-stone-200 p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-40 dark:border-[#3c3163] dark:text-[#d1c9e8] dark:hover:bg-[#251d42]"
            title="Next record"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!jsonText}
            onClick={handleCopy}
            className="ml-1 inline-flex items-center gap-1 rounded-md border border-stone-200 px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100 disabled:opacity-40 dark:border-[#3c3163] dark:text-[#d1c9e8] dark:hover:bg-[#251d42]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {/* Validation Status Bar */}
      {result && (
        <div className="border-b border-stone-200 bg-stone-50 px-4 py-2 dark:border-[#2d2547] dark:bg-[#120e22]">
          {errors.length === 0 && warnings.length === 0 ? (
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Valid Linked Art HumanMadeObject
            </div>
          ) : (
            <div className="space-y-1">
              {errors.map((e, i) => (
                <div key={`e-${i}`} className="flex items-start gap-1.5 text-xs text-red-700 dark:text-red-400">
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{e.message}</span>
                </div>
              ))}
              {warnings.map((w, i) => (
                <div key={`w-${i}`} className="flex items-start gap-1.5 text-xs text-[#2c1f6d] dark:text-[#ffd4cb]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{w.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* JSON-LD Output */}
      <div className="max-h-[34rem] min-h-[16rem] overflow-auto rounded-b-xl bg-[#120d1a] p-4 font-mono text-xs leading-relaxed text-stone-100">
        {jsonText ? (
          <pre className="whitespace-pre-wrap break-words">{jsonText}</pre>
        ) : (
          <p className="text-stone-500">Load a dataset or sample preset to inspect live Linked Art JSON-LD output.</p>
        )}
      </div>
    </div>
  );
};
