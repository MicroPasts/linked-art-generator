import type { TransformStep } from './types.ts';

export interface ParsedDateRange {
  label: string;
  begin_of_the_begin?: string;
  end_of_the_end?: string;
  valid: boolean;
}

/**
 * Applies a sequence of TransformSteps to a list of string values.
 */
export function applyTransforms(
  values: string[],
  transforms: TransformStep[],
  context?: { baseUri?: string }
): string[] {
  let current = [...values];

  for (const step of transforms) {
    switch (step.type) {
      case 'trim':
        current = current.map((v) => v.trim());
        break;
      case 'lowercase':
        current = current.map((v) => v.toLowerCase());
        break;
      case 'uppercase':
        current = current.map((v) => v.toUpperCase());
        break;
      case 'split': {
        const delim = step.delimiter || ',';
        current = current.flatMap((v) =>
          v
            .split(delim)
            .map((part) => part.trim())
            .filter(Boolean)
        );
        break;
      }
      case 'join': {
        const delim = step.delimiter ?? ', ';
        const joined = current.filter(Boolean).join(delim);
        current = joined ? [joined] : [];
        break;
      }
      case 'prefix':
        current = current.map((v) => `${step.value}${v}`);
        break;
      case 'suffix':
        current = current.map((v) => `${v}${step.value}`);
        break;
      case 'replace': {
        if (step.regex) {
          try {
            const re = new RegExp(step.search, 'g');
            current = current.map((v) => v.replace(re, step.replace));
          } catch {
            // Invalid regex ignored gracefully
          }
        } else {
          current = current.map((v) => v.split(step.search).join(step.replace));
        }
        break;
      }
      case 'date_normalize':
        current = current.map((v) => {
          const parsed = parseMuseumDate(v);
          return parsed.begin_of_the_begin ? parsed.label : v;
        });
        break;
      case 'lookup': {
        const normalizedTable = new Map<string, string>();
        for (const [k, val] of Object.entries(step.table)) {
          normalizedTable.set(k.trim().toLowerCase(), val);
        }
        current = current.map((v) => {
          const hit = normalizedTable.get(v.trim().toLowerCase());
          if (hit !== undefined) return hit;
          return step.fallback !== undefined ? step.fallback : v;
        });
        break;
      }
      case 'uri_template': {
        current = current.map((v) =>
          interpolateUriTemplate(step.template, {
            baseUri: context?.baseUri ?? '',
            value: v,
            slug: slugify(v),
          })
        );
        break;
      }
    }
  }

  return current.filter((v) => v !== '');
}

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function interpolateUriTemplate(
  template: string,
  vars: Record<string, string>
): string {
  const cleanBase = (vars.baseUri ?? '').replace(/\/+$/, '');
  const merged: Record<string, string> = {
    ...vars,
    baseUri: cleanBase,
  };

  return template.replace(/\{([^}]+)\}/g, (_match, key: string) => {
    const trimmed = key.trim();
    if (trimmed === 'baseUri') return merged.baseUri;
    const raw = merged[trimmed] ?? '';
    return trimmed === 'slug' ? raw : encodeURIComponent(raw);
  });
}

/**
 * Parses common museum date expressions into ISO 8601 TimeSpan bounds.
 * Examples:
 *  - "1889-06-15"
 *  - "1923"
 *  - "1650-1675" or "1650–1675"
 *  - "ca. 1885" / "c. 1720"
 *  - "1920s"
 *  - "19th century"
 */
export function parseMuseumDate(raw: string): ParsedDateRange {
  const label = raw.trim();
  if (!label) return { label: '', valid: false };

  // Full ISO date YYYY-MM-DD
  const isoMatch = label.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return {
      label,
      begin_of_the_begin: `${y}-${m}-${d}T00:00:00Z`,
      end_of_the_end: `${y}-${m}-${d}T23:59:59Z`,
      valid: true,
    };
  }

  // Year range: 1650-1675, 1650–1675, 1650/1675, ca. 1650-1675
  const rangeMatch = label.match(/(?:ca?\.?|circa)?\s*(\d{3,4})\s*[-–—/]\s*(\d{2,4})/i);
  if (rangeMatch) {
    const startYear = Number(rangeMatch[1]);
    let endStr = rangeMatch[2];
    if (endStr.length === 2 && rangeMatch[1].length === 4) {
      endStr = rangeMatch[1].slice(0, 2) + endStr;
    }
    const endYear = Number(endStr);
    if (!Number.isNaN(startYear) && !Number.isNaN(endYear) && endYear >= startYear) {
      return {
        label,
        begin_of_the_begin: `${String(startYear).padStart(4, '0')}-01-01T00:00:00Z`,
        end_of_the_end: `${String(endYear).padStart(4, '0')}-12-31T23:59:59Z`,
        valid: true,
      };
    }
  }

  // Decade: 1920s
  const decadeMatch = label.match(/(?:ca?\.?|circa)?\s*(\d{3}0)s\b/i);
  if (decadeMatch) {
    const startYear = Number(decadeMatch[1]);
    return {
      label,
      begin_of_the_begin: `${startYear}-01-01T00:00:00Z`,
      end_of_the_end: `${startYear + 9}-12-31T23:59:59Z`,
      valid: true,
    };
  }

  // Century: 19th century
  const centuryMatch = label.match(/(\d{1,2})(?:st|nd|rd|th)\s+century/i);
  if (centuryMatch) {
    const c = Number(centuryMatch[1]);
    if (c >= 1 && c <= 21) {
      const startYear = (c - 1) * 100;
      const endYear = startYear + 99;
      return {
        label,
        begin_of_the_begin: `${String(startYear).padStart(4, '0')}-01-01T00:00:00Z`,
        end_of_the_end: `${String(endYear).padStart(4, '0')}-12-31T23:59:59Z`,
        valid: true,
      };
    }
  }

  // Single year (optionally with ca. / c. / circa)
  const yearMatch = label.match(/^(?:ca?\.?|circa|about|before|after)?\s*(\d{3,4})\??$/i);
  if (yearMatch) {
    const y = String(Number(yearMatch[1])).padStart(4, '0');
    return {
      label,
      begin_of_the_begin: `${y}-01-01T00:00:00Z`,
      end_of_the_end: `${y}-12-31T23:59:59Z`,
      valid: true,
    };
  }

  return { label, valid: false };
}

export function isValidHttpUri(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
