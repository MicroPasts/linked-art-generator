import type { MappingConfig } from './types.ts';

/**
 * Strips any accidental secrets or auth tokens from a MappingConfig before exporting
 * to a portable `*.linkedart-mapping.json` file.
 */
export function serializeMappingConfig(config: MappingConfig): string {
  const sanitized: MappingConfig = {
    schemaVersion: '1.0',
    name: config.name || 'Untitled Mapping',
    description: config.description,
    sourceFormat: config.sourceFormat,
    baseUri: config.baseUri,
    idTemplate: config.idTemplate,
    entityType: config.entityType || 'HumanMadeObject',
    xmlItemTag: config.xmlItemTag,
    rules: config.rules.map((r) => ({ ...r })),
    apiConfig: config.apiConfig
      ? {
          url: config.apiConfig.url,
          method: config.apiConfig.method,
          rootPath: config.apiConfig.rootPath,
          paginationStrategy: config.apiConfig.paginationStrategy,
          pageParam: config.apiConfig.pageParam,
          pageSizeParam: config.apiConfig.pageSizeParam,
          pageSize: config.apiConfig.pageSize,
          offsetParam: config.apiConfig.offsetParam,
          limitParam: config.apiConfig.limitParam,
          cursorParam: config.apiConfig.cursorParam,
          nextCursorPath: config.apiConfig.nextCursorPath,
          maxPages: config.apiConfig.maxPages,
          delayMs: config.apiConfig.delayMs,
          queryParams: (config.apiConfig.queryParams || []).map((q) => ({
            key: q.key,
            value: isLikelySecretKey(q.key) ? '<YOUR_SECRET_HERE>' : q.value,
          })),
          authPlaceholder: config.apiConfig.authPlaceholder
            ? {
                type: config.apiConfig.authPlaceholder.type,
                headerName: config.apiConfig.authPlaceholder.headerName,
                note:
                  config.apiConfig.authPlaceholder.note ||
                  'Provide credentials in browser session; never commit tokens to mapping files.',
              }
            : { type: 'none' },
        }
      : undefined,
    createdAt: config.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return JSON.stringify(sanitized, null, 2);
}

function isLikelySecretKey(key: string): boolean {
  return /key|token|secret|auth|password|sig/i.test(key);
}

/**
 * Parses and validates an imported `*.linkedart-mapping.json` string.
 */
export function parseMappingConfig(jsonText: string): MappingConfig {
  const parsed = JSON.parse(jsonText) as Partial<MappingConfig>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Mapping file must be a JSON object.');
  }
  if (!Array.isArray(parsed.rules)) {
    throw new Error('Mapping file is missing a `rules` array.');
  }

  return {
    schemaVersion: '1.0',
    name: parsed.name || 'Imported Mapping',
    description: parsed.description || '',
    sourceFormat: parsed.sourceFormat,
    baseUri: parsed.baseUri || 'https://collection.example.org',
    idTemplate: parsed.idTemplate || '{baseUri}/object/{id}',
    entityType: 'HumanMadeObject',
    xmlItemTag: parsed.xmlItemTag,
    rules: parsed.rules.map((r, idx) => ({
      id: r.id || `rule-${idx + 1}`,
      target: r.target,
      sourcePaths: Array.isArray(r.sourcePaths) ? r.sourcePaths : [],
      idSourcePath: r.idSourcePath,
      idUriTemplate: r.idUriTemplate,
      combineDelimiter: r.combineDelimiter,
      fallbackValue: r.fallbackValue,
      required: Boolean(r.required),
      multiValue: Boolean(r.multiValue),
      splitDelimiter: r.splitDelimiter,
      transforms: Array.isArray(r.transforms) ? r.transforms : [],
      aatUri: r.aatUri,
      aatLabel: r.aatLabel,
      notes: r.notes,
    })),
    apiConfig: parsed.apiConfig,
    createdAt: parsed.createdAt,
    updatedAt: parsed.updatedAt,
  };
}

export function createEmptyMappingConfig(): MappingConfig {
  return {
    schemaVersion: '1.0',
    name: 'New Collection Mapping',
    description: '',
    baseUri: 'https://collection.example.org',
    idTemplate: '{baseUri}/object/{id}',
    entityType: 'HumanMadeObject',
    rules: [],
  };
}
