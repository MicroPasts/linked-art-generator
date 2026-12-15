import { mapRecordToLinkedArt } from '../engine/mapper';
import type { BatchSummary, LinkedArtObject, MappingConfig, ValidationWarning } from '../engine/types';

export interface BatchWorkerRequest {
  type: 'start';
  records: Record<string, unknown>[];
  config: MappingConfig;
  chunkSize?: number;
}

export type BatchWorkerResponse =
  | {
      type: 'progress';
      processed: number;
      total: number;
      errorCount: number;
      warningCount: number;
    }
  | {
      type: 'complete';
      documents: LinkedArtObject[];
      summary: BatchSummary;
    };

self.onmessage = (event: MessageEvent<BatchWorkerRequest>) => {
  const msg = event.data;
  if (msg.type !== 'start') return;

  const { records, config } = msg;
  const chunkSize = msg.chunkSize || 250;
  const start = performance.now();

  const documents: LinkedArtObject[] = [];
  const warningsSample: ValidationWarning[] = [];
  let validRecords = 0;
  let recordsWithWarnings = 0;
  let recordsWithErrors = 0;
  let errorCount = 0;
  let warningCount = 0;

  for (let i = 0; i < records.length; i++) {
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
      const progressMsg: BatchWorkerResponse = {
        type: 'progress',
        processed: i + 1,
        total: records.length,
        errorCount,
        warningCount,
      };
      self.postMessage(progressMsg);
    }
  }

  const summary: BatchSummary = {
    totalRecords: records.length,
    processedRecords: records.length,
    validRecords,
    recordsWithWarnings,
    recordsWithErrors,
    errorCount,
    warningCount,
    durationMs: Math.round(performance.now() - start),
    cancelled: false,
    warningsSample,
  };

  const completeMsg: BatchWorkerResponse = {
    type: 'complete',
    documents,
    summary,
  };
  self.postMessage(completeMsg);
};
