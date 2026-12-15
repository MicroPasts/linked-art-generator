import { extractPathValues, inferSourceFields, stringifyLeaf } from '../engine/path';
import type { ApiConnectionMetadata, ApiRuntimeSecrets } from '../engine/types';
import { extractRecordsFromJson } from './jsonAdapter';
import type { ParsedDataset } from './csvAdapter';

export interface ApiFetchProgress {
  page: number;
  totalRecords: number;
  status: string;
}

export class CorsOrNetworkError extends Error {
  isCorsLikely: boolean;
  constructor(message: string, isCorsLikely = true) {
    super(message);
    this.name = 'CorsOrNetworkError';
    this.isCorsLikely = isCorsLikely;
  }
}

function buildHeaders(
  config: ApiConnectionMetadata,
  secrets?: ApiRuntimeSecrets
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (config.authPlaceholder?.type === 'bearer' && secrets?.bearerToken) {
    headers['Authorization'] = `Bearer ${secrets.bearerToken}`;
  } else if (config.authPlaceholder?.type === 'api_key' && secrets?.apiKey) {
    const headerName = config.authPlaceholder.headerName || 'X-API-Key';
    headers[headerName] = secrets.apiKey;
  }

  if (secrets?.customHeaders) {
    for (const h of secrets.customHeaders) {
      if (h.key.trim()) headers[h.key.trim()] = h.value;
    }
  }

  return headers;
}

function buildPageUrl(
  config: ApiConnectionMetadata,
  pageIndex: number,
  cursor?: string
): string {
  // If cursor is itself a full next-link URL, use it directly
  if (cursor && /^https?:\/\//i.test(cursor)) {
    return cursor;
  }

  const url = new URL(config.url);
  for (const q of config.queryParams || []) {
    if (q.key.trim()) url.searchParams.set(q.key.trim(), q.value);
  }

  const pageSize = config.pageSize || 25;

  if (config.paginationStrategy === 'page') {
    url.searchParams.set(config.pageParam || 'page', String(pageIndex + 1));
    if (config.pageSizeParam) {
      url.searchParams.set(config.pageSizeParam, String(pageSize));
    }
  } else if (config.paginationStrategy === 'offset') {
    url.searchParams.set(config.offsetParam || 'offset', String(pageIndex * pageSize));
    url.searchParams.set(config.limitParam || 'limit', String(pageSize));
  } else if (config.paginationStrategy === 'cursor' && cursor) {
    url.searchParams.set(config.cursorParam || 'cursor', cursor);
  }

  return url.toString();
}

export async function fetchApiPages(
  config: ApiConnectionMetadata,
  secrets?: ApiRuntimeSecrets,
  options?: {
    maxPages?: number;
    signal?: AbortSignal;
    onProgress?: (progress: ApiFetchProgress) => void;
  }
): Promise<ParsedDataset> {
  const maxPages =
    options?.maxPages ?? (config.paginationStrategy === 'none' ? 1 : config.maxPages || 5);
  const delayMs = config.delayMs ?? 250;
  const headers = buildHeaders(config, secrets);

  const allRecords: Record<string, unknown>[] = [];
  let cursor: string | undefined;

  for (let page = 0; page < maxPages; page++) {
    if (options?.signal?.aborted) break;

    const url = buildPageUrl(config, page, cursor);
    options?.onProgress?.({
      page: page + 1,
      totalRecords: allRecords.length,
      status: `Fetching page ${page + 1}...`,
    });

    let response: Response;
    try {
      response = await fetch(url, {
        method: config.method || 'GET',
        headers,
        signal: options?.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        break;
      }
      throw new CorsOrNetworkError(
        'Request failed in browser. This is usually caused by CORS restrictions on the remote API or a network error. If the API does not send Access-Control-Allow-Origin headers, download a JSON/CSV export and upload it locally instead.',
        true
      );
    }

    if (response.status === 429) {
      // Basic rate-limit backoff
      await sleep(Math.max(delayMs * 4, 1500), options?.signal);
      response = await fetch(url, {
        method: config.method || 'GET',
        headers,
        signal: options?.signal,
      });
    }

    if (!response.ok) {
      throw new Error(`API returned HTTP ${response.status} ${response.statusText}`);
    }

    const payload = await response.json();
    const pageRecords = extractRecordsFromJson(payload, config.rootPath);
    allRecords.push(...pageRecords);

    options?.onProgress?.({
      page: page + 1,
      totalRecords: allRecords.length,
      status: `Fetched ${allRecords.length} records (page ${page + 1})`,
    });

    if (config.paginationStrategy === 'none' || pageRecords.length === 0) {
      break;
    }

    if (config.paginationStrategy === 'cursor') {
      const nextPath = config.nextCursorPath || 'pagination.next_url';
      const nextVals = extractPathValues(payload, nextPath);
      const nextCursor = nextVals.length > 0 ? stringifyLeaf(nextVals[0]).trim() : '';
      if (!nextCursor) break;
      cursor = nextCursor;
    } else if (config.pageSize && pageRecords.length < config.pageSize) {
      break;
    }

    if (page + 1 < maxPages && delayMs > 0) {
      await sleep(delayMs, options?.signal);
    }
  }

  return {
    records: allRecords,
    fields: inferSourceFields(allRecords),
  };
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}
