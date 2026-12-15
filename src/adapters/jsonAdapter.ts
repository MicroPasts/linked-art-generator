import { extractPathValues, inferSourceFields } from '../engine/path';
import type { ParsedDataset } from './csvAdapter';

export function parseJsonOrJsonlText(text: string, rootPath?: string): ParsedDataset {
  const trimmed = text.trim();
  if (!trimmed) {
    return { records: [], fields: [] };
  }

  let records: Record<string, unknown>[] = [];

  try {
    const parsed = JSON.parse(trimmed);
    records = extractRecordsFromJson(parsed, rootPath);
  } catch {
    // Fallback to JSONL / NDJSON
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim() !== '');
    for (const line of lines) {
      const obj = JSON.parse(line);
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        records.push(obj as Record<string, unknown>);
      }
    }
  }

  return {
    records,
    fields: inferSourceFields(records),
  };
}

export function extractRecordsFromJson(payload: unknown, rootPath?: string): Record<string, unknown>[] {
  if (rootPath && rootPath.trim() !== '') {
    const extracted = extractPathValues(payload, rootPath.trim());
    const flattened: Record<string, unknown>[] = [];
    for (const item of extracted) {
      if (Array.isArray(item)) {
        for (const el of item) {
          if (el && typeof el === 'object' && !Array.isArray(el)) {
            flattened.push(el as Record<string, unknown>);
          }
        }
      } else if (item && typeof item === 'object') {
        flattened.push(item as Record<string, unknown>);
      }
    }
    return flattened;
  }

  if (Array.isArray(payload)) {
    return payload.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && !Array.isArray(r)));
  }

  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    // Auto-detect common API envelope array keys
    for (const candidate of ['items', 'records', 'results', 'data', 'objects', 'artworks']) {
      const val = obj[candidate];
      if (Array.isArray(val)) {
        return val.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && !Array.isArray(r)));
      }
    }
    return [obj];
  }

  return [];
}
