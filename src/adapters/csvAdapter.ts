import Papa from 'papaparse';
import { inferSourceFields } from '../engine/path';
import type { SourceField } from '../engine/types';

export interface ParsedDataset {
  records: Record<string, unknown>[];
  fields: SourceField[];
  detectedDelimiter?: string;
  xmlItemTag?: string;
  sourceLabel?: string;
}

export function parseCsvText(text: string): ParsedDataset {
  const result = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
    delimitersToGuess: [',', '\t', ';', '|'],
  });

  const records = (result.data || []).filter(
    (row) => row && typeof row === 'object' && Object.values(row).some((v) => String(v ?? '').trim() !== '')
  );

  return {
    records,
    fields: inferSourceFields(records),
    detectedDelimiter: result.meta.delimiter,
  };
}
