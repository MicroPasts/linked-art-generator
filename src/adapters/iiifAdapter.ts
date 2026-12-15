import { inferSourceFields } from '../engine/path';
import type { ParsedDataset } from './csvAdapter';

/**
 * Detects whether a parsed JSON payload is a IIIF Presentation v2/v3 Manifest or Collection.
 */
export function isIiifPayload(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object') return false;
  if (Array.isArray(payload)) {
    return payload.length > 0 && isIiifPayload(payload[0]);
  }
  const obj = payload as Record<string, unknown>;
  const typeVal = String(obj.type || obj['@type'] || '');
  if (/^(Manifest|Collection|sc:Manifest|sc:Collection)$/i.test(typeVal)) {
    return true;
  }
  const ctx = obj['@context'];
  const ctxStr = Array.isArray(ctx) ? ctx.join(' ') : String(ctx || '');
  return ctxStr.includes('iiif.io/api/presentation');
}

/**
 * Parses a IIIF v2/v3 Manifest JSON (or array/JSONL of manifests) into normalized
 * source records with flattened `metadata.*` keys, `manifest_url`, `image_services`, etc.
 */
export function parseIiifText(text: string): ParsedDataset {
  const trimmed = text.trim();
  if (!trimmed) return { records: [], fields: [] };

  let payloads: Record<string, unknown>[] = [];
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      payloads = parsed.filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'));
    } else if (parsed && typeof parsed === 'object') {
      payloads = [parsed as Record<string, unknown>];
    }
  } catch {
    // JSONL of IIIF manifests
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim() !== '');
    for (const line of lines) {
      const obj = JSON.parse(line);
      if (obj && typeof obj === 'object') payloads.push(obj as Record<string, unknown>);
    }
  }

  const records = payloads.map((m) => normalizeIiifManifest(m));
  return {
    records,
    fields: inferSourceFields(records),
  };
}

/**
 * Normalizes a single IIIF Presentation v2 or v3 Manifest into a structured record
 * suitable for the Linked Art mapping studio.
 */
export function normalizeIiifManifest(manifest: Record<string, unknown>): Record<string, unknown> {
  const id = String(manifest.id || manifest['@id'] || '');
  const label = extractLanguageValue(manifest.label);
  const summary = extractLanguageValue(manifest.summary || manifest.description);
  const rights = String(manifest.rights || manifest.license || '');
  const attribution = extractLanguageValue(
    (manifest.requiredStatement as Record<string, unknown> | undefined)?.value || manifest.attribution
  );

  // Flatten IIIF metadata array into `metadata.<Label>`
  const metadata: Record<string, string> = {};
  if (Array.isArray(manifest.metadata)) {
    for (const entry of manifest.metadata) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as Record<string, unknown>;
      const key = extractLanguageValue(item.label).trim();
      const val = extractLanguageValue(item.value).trim();
      if (key && val) {
        metadata[key] = metadata[key] ? `${metadata[key]} | ${val}` : val;
      }
    }
  }

  // Extract IIIF Image API service URLs and direct image URLs (v3 & v2)
  const imageServices: string[] = [];
  const canvasImages: string[] = [];

  // IIIF v3: items (Canvases) -> items (AnnotationPages) -> items (Annotations) -> body
  if (Array.isArray(manifest.items)) {
    for (const canvas of manifest.items) {
      if (!canvas || typeof canvas !== 'object') continue;
      const annoPages = (canvas as Record<string, unknown>).items;
      if (!Array.isArray(annoPages)) continue;
      for (const page of annoPages) {
        const annos = (page as Record<string, unknown>)?.items;
        if (!Array.isArray(annos)) continue;
        for (const anno of annos) {
          const body = (anno as Record<string, unknown>)?.body as Record<string, unknown> | undefined;
          if (!body) continue;
          if (typeof body.id === 'string') canvasImages.push(body.id);
          extractServiceIds(body.service, imageServices);
        }
      }
    }
  }

  // IIIF v2: sequences[0].canvases[].images[].resource
  if (Array.isArray(manifest.sequences)) {
    const seq = manifest.sequences[0] as Record<string, unknown> | undefined;
    const canvases = seq?.canvases;
    if (Array.isArray(canvases)) {
      for (const canvas of canvases) {
        const images = (canvas as Record<string, unknown>)?.images;
        if (!Array.isArray(images)) continue;
        for (const img of images) {
          const resource = (img as Record<string, unknown>)?.resource as Record<string, unknown> | undefined;
          if (!resource) continue;
          if (typeof resource['@id'] === 'string') canvasImages.push(resource['@id']);
          extractServiceIds(resource.service, imageServices);
        }
      }
    }
  }

  const uniqueServices = Array.from(new Set(imageServices));
  const uniqueImages = Array.from(new Set(canvasImages));

  return {
    id,
    manifest_url: id,
    label,
    summary,
    rights,
    requiredStatement: attribution,
    iiif_version: manifest['@type'] ? '2' : '3',
    image_services: uniqueServices,
    canvas_images: uniqueImages,
    metadata,
  };
}

function extractServiceIds(service: unknown, out: string[]) {
  if (!service) return;
  const list = Array.isArray(service) ? service : [service];
  for (const s of list) {
    if (s && typeof s === 'object') {
      const obj = s as Record<string, unknown>;
      const sid = obj.id || obj['@id'];
      if (typeof sid === 'string' && sid.trim()) {
        out.push(sid.trim());
      }
    }
  }
}

/**
 * Extracts a human-readable string from IIIF v3 language maps (`{ en: ["Title"] }`)
 * or IIIF v2 strings / arrays.
 */
export function extractLanguageValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    return value.map(extractLanguageValue).filter(Boolean).join('; ');
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (typeof obj['@value'] === 'string') return obj['@value'];
    // Prefer English, then 'none', then first available language
    for (const lang of ['en', 'none']) {
      if (obj[lang]) return extractLanguageValue(obj[lang]);
    }
    const firstKey = Object.keys(obj)[0];
    if (firstKey) return extractLanguageValue(obj[firstKey]);
  }
  return '';
}
