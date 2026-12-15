import { inferSourceFields } from '../engine/path';
import type { ParsedDataset } from './csvAdapter';

/**
 * Parses museum XML exports (LIDO, MODS, EAD, or custom XML) using the browser's DOMParser.
 * Auto-detects repeating item nodes (e.g., `lido:lido`, `mods`, `record`, `object`)
 * or uses an explicit `itemTagName`.
 */
export function parseXmlText(text: string, itemTagName?: string): ParsedDataset {
  if (typeof DOMParser === 'undefined') {
    throw new Error('XML parsing requires browser DOMParser.');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(text, 'application/xml');
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error(`Invalid XML: ${parseError.textContent?.slice(0, 160) || 'parse error'}`);
  }

  const root = doc.documentElement;
  if (!root) {
    return { records: [], fields: [] };
  }

  let targetTag = itemTagName?.trim();
  let itemElements: Element[] = [];

  if (targetTag) {
    itemElements = findElementsByTagName(root, targetTag);
  } else {
    // Common museum XML record tags
    const knownTags = ['lido:lido', 'lido', 'mods:mods', 'mods', 'record', 'object', 'item', 'artwork'];
    for (const tag of knownTags) {
      const found = findElementsByTagName(root, tag);
      if (found.length > 0) {
        targetTag = tag;
        itemElements = found;
        break;
      }
    }

    // Fallback: direct children of root with the most frequent tag name
    if (itemElements.length === 0) {
      const children = Array.from(root.children);
      if (children.length > 0) {
        const counts = new Map<string, Element[]>();
        for (const child of children) {
          const list = counts.get(child.tagName) || [];
          list.push(child);
          counts.set(child.tagName, list);
        }
        let bestTag = children[0].tagName;
        let bestList = counts.get(bestTag) || [];
        for (const [tag, list] of counts.entries()) {
          if (list.length > bestList.length) {
            bestTag = tag;
            bestList = list;
          }
        }
        targetTag = bestTag;
        itemElements = bestList;
      }
    }
  }

  const records = itemElements.map((el) => xmlElementToObject(el));

  return {
    records,
    fields: inferSourceFields(records),
    xmlItemTag: targetTag,
  };
}

function findElementsByTagName(root: Element, tagName: string): Element[] {
  const exact = Array.from(root.getElementsByTagName(tagName));
  if (exact.length > 0) return exact;

  // Match by localName if namespace prefix differs
  const local = tagName.includes(':') ? tagName.split(':')[1] : tagName;
  const all = Array.from(root.getElementsByTagName('*'));
  return all.filter((el) => el.localName === local || el.tagName === tagName);
}

function xmlElementToObject(element: Element): Record<string, unknown> {
  const obj: Record<string, unknown> = {};

  // Attributes as `@attr`
  for (const attr of Array.from(element.attributes)) {
    obj[`@${attr.name}`] = attr.value;
  }

  const childElements = Array.from(element.children);
  if (childElements.length === 0) {
    const text = (element.textContent || '').trim();
    if (Object.keys(obj).length === 0) {
      return { '#text': text };
    }
    if (text) obj['#text'] = text;
    return obj;
  }

  for (const child of childElements) {
    const key = child.tagName;
    const childVal =
      child.children.length === 0 && child.attributes.length === 0
        ? (child.textContent || '').trim()
        : xmlElementToObject(child);

    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const existing = obj[key];
      if (Array.isArray(existing)) {
        existing.push(childVal);
      } else {
        obj[key] = [existing, childVal];
      }
    } else {
      obj[key] = childVal;
    }
  }

  return obj;
}
