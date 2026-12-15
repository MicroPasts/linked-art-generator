import { mapRecordToLinkedArt } from '../engine/mapper';
import type { BatchSummary, LinkedArtObject, MappingConfig, ValidationWarning } from '../engine/types';
import type { BatchWorkerResponse } from './batchWorker';

export interface BatchProgress {
  processed: number;
  total: number;
  errorCount: number;
  warningCount: number;
}

export interface BatchExecutionResult {
  documents: LinkedArtObject[];
  summary: BatchSummary;
}

/**
 * Runs batch Linked Art mapping in a Web Worker (when available in browser),
 * with automatic fallback to yielded async chunking and AbortSignal cancellation.
 */
export function runBatchMapping(
  records: Record<string, unknown>[],
  config: MappingConfig,
  options?: {
    signal?: AbortSignal;
    onProgress?: (progress: BatchProgress) => void;
    chunkSize?: number;
  }
): Promise<BatchExecutionResult> {
  const chunkSize = options?.chunkSize || 250;

  // Use Web Worker in browser environments
  if (typeof Worker !== 'undefined') {
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL('./batchWorker.ts', import.meta.url), {
        type: 'module',
      });

      const onAbort = () => {
        worker.terminate();
        resolve({
          documents: [],
          summary: {
            totalRecords: records.length,
            processedRecords: 0,
            validRecords: 0,
            recordsWithWarnings: 0,
            recordsWithErrors: 0,
            errorCount: 0,
            warningCount: 0,
            durationMs: 0,
            cancelled: true,
            warningsSample: [],
          },
        });
      };

      if (options?.signal?.aborted) {
        onAbort();
        return;
      }

      options?.signal?.addEventListener('abort', onAbort, { once: true });

      worker.onmessage = (event: MessageEvent<BatchWorkerResponse>) => {
        const data = event.data;
        if (data.type === 'progress') {
          options?.onProgress?.({
            processed: data.processed,
            total: data.total,
            errorCount: data.errorCount,
            warningCount: data.warningCount,
          });
        } else if (data.type === 'complete') {
          options?.signal?.removeEventListener('abort', onAbort);
          worker.terminate();
          resolve({
            documents: data.documents,
            summary: data.summary,
          });
        }
      };

      worker.onerror = (err) => {
        options?.signal?.removeEventListener('abort', onAbort);
        worker.terminate();
        reject(new Error(err.message || 'Batch worker error'));
      };

      worker.postMessage({
        type: 'start',
        records,
        config,
        chunkSize,
      });
    });
  }

  // Fallback for Node/test environments: yielded async chunking
  return runBatchChunkedFallback(records, config, chunkSize, options?.signal, options?.onProgress);
}

async function runBatchChunkedFallback(
  records: Record<string, unknown>[],
  config: MappingConfig,
  chunkSize: number,
  signal?: AbortSignal,
  onProgress?: (progress: BatchProgress) => void
): Promise<BatchExecutionResult> {
  const start = performance.now();
  const documents: LinkedArtObject[] = [];
  const warningsSample: ValidationWarning[] = [];
  let validRecords = 0;
  let recordsWithWarnings = 0;
  let recordsWithErrors = 0;
  let errorCount = 0;
  let warningCount = 0;
  let cancelled = false;

  for (let i = 0; i < records.length; i++) {
    if (signal?.aborted) {
      cancelled = true;
      break;
    }

    const result = mapRecordToLinkedArt(records[i], config, i);
    documents.push(result.document);

    const errs = result.warnings.filter((w) => w.severity === 'error');
    const warns = result.warnings.filter((w) => w.severity === 'warning');
    errorCount += errs.length;
    warningCount += warns.length;

    if (errs.length > 0) recordsWithErrors += 1;
    else if (warns.length > 0) recordsWithWarnings += 1;
    else validRecords += 1;

    if (warningsSample.length < 200) {
      for (const w of result.warnings) {
        if (warningsSample.length < 200) warningsSample.push(w);
      }
    }

    if ((i + 1) % chunkSize === 0 || i === records.length - 1) {
      onProgress?.({
        processed: i + 1,
        total: records.length,
        errorCount,
        warningCount,
      });
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  return {
    documents,
    summary: {
      totalRecords: records.length,
      processedRecords: documents.length,
      validRecords,
      recordsWithWarnings,
      recordsWithErrors,
      errorCount,
      warningCount,
      durationMs: Math.round(performance.now() - start),
      cancelled,
      warningsSample,
    },
  };
}
