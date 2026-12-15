import JSZip from 'jszip';
import type { BatchSummary, LinkedArtObject } from '../engine/types';
import { slugify } from '../engine/transforms';

/**
 * Builds a memory-safe JSON Lines (.jsonl) Blob in chunks so large batches
 * do not exceed JS string length limits.
 */
export function buildJsonlBlob(documents: LinkedArtObject[], chunkSize = 500): Blob {
  const parts: string[] = [];
  for (let i = 0; i < documents.length; i += chunkSize) {
    const slice = documents.slice(i, i + chunkSize);
    parts.push(slice.map((doc) => JSON.stringify(doc)).join('\n') + '\n');
  }
  return new Blob(parts, { type: 'application/x-ndjson;charset=utf-8' });
}

/**
 * Builds a formatted JSON Array (.json) Blob in chunks.
 */
export function buildJsonArrayBlob(documents: LinkedArtObject[], chunkSize = 500): Blob {
  const parts: string[] = ['[\n'];
  for (let i = 0; i < documents.length; i += chunkSize) {
    const slice = documents.slice(i, i + chunkSize);
    const chunkText = slice
      .map((doc, idx) => {
        const isLast = i + idx === documents.length - 1;
        return JSON.stringify(doc, null, 2) + (isLast ? '\n' : ',\n');
      })
      .join('');
    parts.push(chunkText);
  }
  parts.push(']\n');
  return new Blob(parts, { type: 'application/ld+json;charset=utf-8' });
}

/**
 * Builds a ZIP bundle containing individual `.json` files per record
 * plus a `validation-report.json` summary.
 */
export async function buildZipBundleBlob(
  documents: LinkedArtObject[],
  summary: BatchSummary,
  maxRecords = 5000
): Promise<{ blob: Blob; truncated: boolean }> {
  const zip = new JSZip();
  const folder = zip.folder('records');
  const limit = Math.min(documents.length, maxRecords);
  const truncated = documents.length > maxRecords;

  for (let i = 0; i < limit; i++) {
    const doc = documents[i];
    const idPart = doc.id ? slugify(doc.id.split('/').pop() || `record-${i + 1}`) : `record-${i + 1}`;
    const filename = `${String(i + 1).padStart(5, '0')}-${idPart || 'object'}.json`;
    folder?.file(filename, JSON.stringify(doc, null, 2));
  }

  zip.file(
    'validation-report.json',
    JSON.stringify(
      {
        ...summary,
        exportedFilesCount: limit,
        truncated,
        generatedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  return { blob, truncated };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
