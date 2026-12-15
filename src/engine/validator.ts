import { LINKED_ART_CONTEXT, type LinkedArtObject, type ValidationWarning } from './types.ts';
import { isValidHttpUri } from './transforms.ts';

export function validateLinkedArtObject(
  doc: LinkedArtObject,
  recordIndex?: number
): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];

  if (doc['@context'] !== LINKED_ART_CONTEXT) {
    warnings.push({
      severity: 'error',
      code: 'INVALID_CONTEXT',
      field: '@context',
      message: `Expected @context to be "${LINKED_ART_CONTEXT}".`,
      recordIndex,
    });
  }

  if (!doc.id || doc.id.trim() === '') {
    warnings.push({
      severity: 'error',
      code: 'MISSING_ID',
      field: 'id',
      message: 'Linked Art object is missing a required `id` URI.',
      recordIndex,
    });
  } else if (!isValidHttpUri(doc.id)) {
    warnings.push({
      severity: 'warning',
      code: 'MALFORMED_URI',
      field: 'id',
      message: `Object \`id\` ("${doc.id}") is not a valid http(s) URI.`,
      recordIndex,
    });
  }

  if (!doc.type) {
    warnings.push({
      severity: 'error',
      code: 'MISSING_TYPE',
      field: 'type',
      message: 'Linked Art object is missing required `type`.',
      recordIndex,
    });
  }

  if (!doc._label || doc._label.trim() === '') {
    warnings.push({
      severity: 'warning',
      code: 'MISSING_LABEL',
      field: '_label',
      message: 'Object is missing `_label` (recommended for human-readable display).',
      recordIndex,
    });
  }

  if (doc.produced_by?.timespan) {
    const ts = doc.produced_by.timespan;
    if (ts.begin_of_the_begin && !/^\d{4}-\d{2}-\d{2}T/.test(ts.begin_of_the_begin)) {
      warnings.push({
        severity: 'warning',
        code: 'MALFORMED_DATE',
        field: 'produced_by.timespan.begin_of_the_begin',
        message: `Malformed ISO date in begin_of_the_begin: "${ts.begin_of_the_begin}".`,
        recordIndex,
      });
    }
    if (ts.end_of_the_end && !/^\d{4}-\d{2}-\d{2}T/.test(ts.end_of_the_end)) {
      warnings.push({
        severity: 'warning',
        code: 'MALFORMED_DATE',
        field: 'produced_by.timespan.end_of_the_end',
        message: `Malformed ISO date in end_of_the_end: "${ts.end_of_the_end}".`,
        recordIndex,
      });
    }
  }

  if (doc.representation) {
    for (const rep of doc.representation) {
      if (rep.id && !isValidHttpUri(rep.id)) {
        warnings.push({
          severity: 'warning',
          code: 'MALFORMED_MEDIA_URI',
          field: 'representation',
          message: `Representation URI "${rep.id}" is not a valid http(s) URL.`,
          recordIndex,
        });
      }
    }
  }

  return warnings;
}
