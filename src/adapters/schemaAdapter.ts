import type { SourceField } from '../engine/types';
import type { ParsedDataset } from './csvAdapter';
import { parseCsvText } from './csvAdapter';

/**
 * Parses a schema-only definition so users can author and download mappings offline
 * before connecting live data or large dumps.
 * Supports:
 *  - JSON Schema (`{ "type": "object", "properties": { ... } }`)
 *  - Field catalog JSON (`[{ "name": "accession_no", "type": "string", "example": "2020.1" }]`)
 *  - Field catalog CSV (`field,type,example,description`)
 */
export function parseSchemaDefinition(text: string): ParsedDataset {
  const trimmed = text.trim();
  if (!trimmed) return { records: [], fields: [] };

  // Try JSON first
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed);

    // JSON Schema
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.properties) {
      const fields: SourceField[] = [];
      const syntheticRecord: Record<string, unknown> = {};
      walkJsonSchema(parsed, '', fields, syntheticRecord);
      return {
        records: [syntheticRecord],
        fields,
      };
    }

    // Field catalog array
    if (Array.isArray(parsed)) {
      const fields: SourceField[] = [];
      const syntheticRecord: Record<string, unknown> = {};
      for (const item of parsed) {
        if (!item || typeof item !== 'object') continue;
        const row = item as Record<string, unknown>;
        const path = String(row.path || row.name || row.field || row.column || '').trim();
        if (!path) continue;
        const example = row.example ?? row.sample ?? `<${path}>`;
        fields.push({
          path,
          inferredType: normalizeSchemaType(String(row.type || 'string')),
          sampleValues: [String(example)],
          nonEmptyCount: 1,
          description: row.description ? String(row.description) : undefined,
        });
        syntheticRecord[path] = String(example);
      }
      return { records: [syntheticRecord], fields };
    }
  }

  // Fallback: Field catalog CSV
  const csv = parseCsvText(trimmed);
  const fields: SourceField[] = [];
  const syntheticRecord: Record<string, unknown> = {};
  for (const row of csv.records) {
    const path = String(row.path || row.name || row.field || row.column || '').trim();
    if (!path) continue;
    const example = row.example || row.sample || `<${path}>`;
    fields.push({
      path,
      inferredType: normalizeSchemaType(String(row.type || 'string')),
      sampleValues: [String(example)],
      nonEmptyCount: 1,
      description: row.description ? String(row.description) : undefined,
    });
    syntheticRecord[path] = String(example);
  }
  return { records: Object.keys(syntheticRecord).length > 0 ? [syntheticRecord] : [], fields };
}

function walkJsonSchema(
  schema: Record<string, unknown>,
  prefix: string,
  fields: SourceField[],
  syntheticRecord: Record<string, unknown>
) {
  const props = schema.properties as Record<string, Record<string, unknown>> | undefined;
  if (!props || typeof props !== 'object') return;

  for (const [key, prop] of Object.entries(props)) {
    const path = prefix ? `${prefix}.${key}` : key;
    const propType = String(prop.type || 'string');

    if (propType === 'object' && prop.properties) {
      walkJsonSchema(prop, path, fields, syntheticRecord);
    } else if (propType === 'array' && prop.items && typeof prop.items === 'object') {
      const items = prop.items as Record<string, unknown>;
      if (items.type === 'object' && items.properties) {
        walkJsonSchema(items, `${path}[]`, fields, syntheticRecord);
      } else {
        const example = Array.isArray(prop.examples) ? prop.examples[0] : prop.example ?? `Sample ${key}`;
        fields.push({
          path,
          inferredType: 'array',
          sampleValues: [String(example)],
          nonEmptyCount: 1,
          description: prop.description ? String(prop.description) : undefined,
        });
        syntheticRecord[path] = [example];
      }
    } else {
      const example = Array.isArray(prop.examples)
        ? prop.examples[0]
        : prop.example ?? prop.default ?? `Sample ${key}`;
      fields.push({
        path,
        inferredType: normalizeSchemaType(propType),
        sampleValues: [String(example)],
        nonEmptyCount: 1,
        description: prop.description ? String(prop.description) : undefined,
      });
      syntheticRecord[path] = example;
    }
  }
}

function normalizeSchemaType(t: string): SourceField['inferredType'] {
  const lower = t.toLowerCase();
  if (lower.includes('num') || lower.includes('int') || lower.includes('float')) return 'number';
  if (lower.includes('bool')) return 'boolean';
  if (lower.includes('arr')) return 'array';
  if (lower.includes('obj')) return 'object';
  if (lower.includes('date')) return 'date';
  return 'string';
}
