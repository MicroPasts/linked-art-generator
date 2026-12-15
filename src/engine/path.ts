import type { SourceField } from './types.ts';

/**
 * Extracts values from a nested object/array using dot/bracket path syntax.
 * Supports:
 *  - `record.title`
 *  - `creators[0].name`
 *  - `creators[].name` (wildcard array iteration)
 *  - `lido:descriptiveMetadata.lido:objectIdentificationWrap.@type`
 */
export function extractPathValues(record: unknown, path: string): unknown[] {
  if (!path || record === null || record === undefined) return [];

  // Direct flat key match (common in CSV headers containing dots or brackets)
  if (typeof record === 'object' && !Array.isArray(record)) {
    const obj = record as Record<string, unknown>;
    if (Object.prototype.hasOwnProperty.call(obj, path)) {
      const val = obj[path];
      return val === undefined || val === null ? [] : Array.isArray(val) ? val : [val];
    }
  }

  const tokens = tokenizePath(path);
  let current: unknown[] = [record];

  for (const token of tokens) {
    const next: unknown[] = [];
    for (const item of current) {
      if (item === null || item === undefined) continue;

      if (token.kind === 'wildcard') {
        if (Array.isArray(item)) {
          for (const el of item) {
            if (el !== null && el !== undefined) next.push(el);
          }
        } else {
          next.push(item);
        }
      } else if (token.kind === 'index') {
        if (Array.isArray(item) && token.index >= 0 && token.index < item.length) {
          const el = item[token.index];
          if (el !== null && el !== undefined) next.push(el);
        }
      } else {
        if (typeof item === 'object' && !Array.isArray(item)) {
          const obj = item as Record<string, unknown>;
          if (Object.prototype.hasOwnProperty.call(obj, token.key)) {
            const val = obj[token.key];
            if (val !== null && val !== undefined) next.push(val);
          }
        }
      }
    }
    current = next;
    if (current.length === 0) break;
  }

  return current;
}

type PathToken =
  | { kind: 'key'; key: string }
  | { kind: 'index'; index: number }
  | { kind: 'wildcard' };

export function tokenizePath(path: string): PathToken[] {
  const tokens: PathToken[] = [];
  const regex = /([^.[\]]+)|\[(\d*)\]/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(path)) !== null) {
    if (match[1] !== undefined) {
      tokens.push({ kind: 'key', key: match[1] });
    } else if (match[2] !== undefined) {
      if (match[2] === '') {
        tokens.push({ kind: 'wildcard' });
      } else {
        tokens.push({ kind: 'index', index: Number(match[2]) });
      }
    }
  }

  return tokens;
}

/**
 * Checks whether a path exists on at least one branch of the record.
 */
export function pathExists(record: unknown, path: string): boolean {
  return extractPathValues(record, path).length > 0;
}

/**
 * Infers all leaf paths, types, and sample values from an array of sample records.
 */
export function inferSourceFields(records: Record<string, unknown>[], maxSamples = 50): SourceField[] {
  const fieldMap = new Map<
    string,
    {
      types: Set<SourceField['inferredType']>;
      samples: string[];
      nonEmptyCount: number;
    }
  >();

  const slice = records.slice(0, maxSamples);

  const recordValue = (path: string, value: unknown) => {
    let entry = fieldMap.get(path);
    if (!entry) {
      entry = { types: new Set(), samples: [], nonEmptyCount: 0 };
      fieldMap.set(path, entry);
    }

    const str = stringifyLeaf(value);
    if (str !== '') {
      entry.nonEmptyCount += 1;
      if (entry.samples.length < 3 && !entry.samples.includes(str)) {
        entry.samples.push(str.length > 80 ? `${str.slice(0, 77)}...` : str);
      }
    }

    entry.types.add(detectType(value));
  };

  const walk = (node: unknown, prefix: string, depth: number) => {
    if (depth > 8 || node === null || node === undefined) return;

    if (Array.isArray(node)) {
      if (node.length === 0) {
        if (prefix) recordValue(prefix, '');
        return;
      }
      const firstNonNull = node.find((v) => v !== null && v !== undefined);
      if (firstNonNull !== undefined && typeof firstNonNull === 'object' && !Array.isArray(firstNonNull)) {
        for (const el of node.slice(0, 5)) {
          walk(el, `${prefix}[]`, depth + 1);
        }
      } else {
        recordValue(prefix, node.map(stringifyLeaf).filter(Boolean).join(', '));
      }
      return;
    }

    if (typeof node === 'object') {
      const obj = node as Record<string, unknown>;
      for (const [k, v] of Object.entries(obj)) {
        const nextPath = prefix ? `${prefix}.${k}` : k;
        if (v === null || v === undefined) {
          if (!fieldMap.has(nextPath)) {
            fieldMap.set(nextPath, { types: new Set(['unknown']), samples: [], nonEmptyCount: 0 });
          }
        } else if (typeof v === 'object') {
          walk(v, nextPath, depth + 1);
        } else {
          recordValue(nextPath, v);
        }
      }
      return;
    }

    if (prefix) {
      recordValue(prefix, node);
    }
  };

  for (const rec of slice) {
    walk(rec, '', 0);
  }

  return Array.from(fieldMap.entries()).map(([path, info]) => {
    const types = Array.from(info.types).filter((t) => t !== 'unknown');
    const inferredType: SourceField['inferredType'] =
      types.length === 1 ? types[0] : types.length > 1 ? 'string' : 'unknown';

    return {
      path,
      inferredType,
      sampleValues: info.samples,
      nonEmptyCount: info.nonEmptyCount,
    };
  });
}

function detectType(value: unknown): SourceField['inferredType'] {
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{4}(-\d{2}(-\d{2})?)?$/.test(trimmed)) return 'date';
    return 'string';
  }
  if (typeof value === 'object' && value !== null) return 'object';
  return 'unknown';
}

export function stringifyLeaf(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map(stringifyLeaf).filter(Boolean).join(', ');
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (typeof obj['#text'] === 'string') return obj['#text'];
    return JSON.stringify(value);
  }
  return '';
}
