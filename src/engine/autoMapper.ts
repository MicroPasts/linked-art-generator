import type { FieldMappingRule, LinkedArtTargetPattern, SourceField } from './types';

export interface SuggestedMapping {
  id: string;
  confidence: 'high' | 'medium';
  reason: string;
  rule: FieldMappingRule;
}

interface HeuristicMatcher {
  target: LinkedArtTargetPattern;
  highPatterns: RegExp[];
  mediumPatterns?: RegExp[];
  label: string;
  multiValue?: boolean;
  required?: boolean;
}

const MATCHERS: HeuristicMatcher[] = [
  {
    target: 'id',
    highPatterns: [/^(object_?id|record_?id|catalog_?id|id|lidoRecID)$/i],
    mediumPatterns: [/(_id|recid|uid)$/i],
    label: 'Object ID / URI Seed',
    required: true,
  },
  {
    target: 'accession_number',
    highPatterns: [/accession/i, /inventory_?num/i, /workid/i, /main_reference_number/i],
    mediumPatterns: [/catalog_?num/i, /inv_?no/i, /object_?number/i],
    label: 'Accession / Inventory Number',
  },
  {
    target: 'title',
    highPatterns: [/^(primary_?title|title|object_?title|appellationvalue|label)$/i],
    mediumPatterns: [/title/i, /object_?name/i],
    label: 'Primary Title (Name)',
    required: true,
  },
  {
    target: 'classification',
    highPatterns: [/classification/i, /object_?type/i, /work_?type/i, /artwork_type/i],
    mediumPatterns: [/category/i, /genre/i, /term$/i],
    label: 'Object Type / Classification',
  },
  {
    target: 'material',
    highPatterns: [/material/i, /medium/i],
    mediumPatterns: [/support/i, /substance/i],
    label: 'Materials / Medium',
    multiValue: true,
  },
  {
    target: 'producer_person',
    highPatterns: [/artist/i, /creator/i, /maker/i, /author/i, /displayactorinrole/i],
    mediumPatterns: [/person/i, /painter/i, /sculptor/i, /photographer/i],
    label: 'Creator / Artist (Person)',
    multiValue: true,
  },
  {
    target: 'producer_group',
    highPatterns: [/workshop/i, /culture/i, /manufacturer/i, /studio/i],
    label: 'Creator / Workshop (Group)',
    multiValue: true,
  },
  {
    target: 'production_date',
    highPatterns: [/production_?date/i, /date_?display/i, /date_?created/i, /displaydate/i],
    mediumPatterns: [/^date$/i, /year/i, /dated/i, /creation_?date/i],
    label: 'Production Date (TimeSpan)',
  },
  {
    target: 'production_place',
    highPatterns: [/production_?place/i, /place_?of_?origin/i, /origin_?place/i, /displayplace/i],
    mediumPatterns: [/^place$/i, /origin/i, /geography/i, /country/i, /city/i],
    label: 'Production Place',
    multiValue: true,
  },
  {
    target: 'production_technique',
    highPatterns: [/technique/i, /process/i],
    label: 'Production Technique',
    multiValue: true,
  },
  {
    target: 'dimension_height',
    highPatterns: [/^height(_cm)?$/i],
    label: 'Height (Structured Dimension)',
  },
  {
    target: 'dimension_width',
    highPatterns: [/^width(_cm)?$/i],
    label: 'Width (Structured Dimension)',
  },
  {
    target: 'dimension_depth',
    highPatterns: [/^depth(_cm)?$/i],
    label: 'Depth (Structured Dimension)',
  },
  {
    target: 'dimension_weight',
    highPatterns: [/^weight(_kg)?$/i],
    label: 'Weight (Structured Dimension)',
  },
  {
    target: 'dimension_statement',
    highPatterns: [/dimension/i, /measurement/i],
    mediumPatterns: [/^size$/i, /extent/i],
    label: 'Dimensions Statement',
  },
  {
    target: 'credit_line',
    highPatterns: [/credit_?line/i, /requiredstatement/i, /acknowledg/i],
    mediumPatterns: [/^credit$/i],
    label: 'Credit Line',
  },
  {
    target: 'description',
    highPatterns: [/description/i, /summary/i, /physical_?note/i],
    mediumPatterns: [/abstract/i, /notes?$/i],
    label: 'Description',
  },
  {
    target: 'inscription',
    highPatterns: [/inscription/i],
    mediumPatterns: [/signature/i, /signed/i],
    label: 'Inscription',
  },
  {
    target: 'mark_statement',
    highPatterns: [/marks?$/i, /stamp/i],
    label: 'Marks / Signatures',
  },
  {
    target: 'condition_statement',
    highPatterns: [/condition/i],
    label: 'Condition Statement',
  },
  {
    target: 'provenance',
    highPatterns: [/provenance/i],
    label: 'Provenance Statement',
  },
  {
    target: 'bibliography',
    highPatterns: [/bibliography/i, /citation/i, /publication/i],
    label: 'Bibliography / Citation',
    multiValue: true,
  },
  {
    target: 'current_location',
    highPatterns: [/current_?location/i, /gallery/i],
    mediumPatterns: [/location/i, /room/i, /storage/i],
    label: 'Current Location / Gallery',
  },
  {
    target: 'current_keeper',
    highPatterns: [/department/i, /keeper/i, /curatorial/i],
    label: 'Current Keeper / Department',
  },
  {
    target: 'current_owner',
    highPatterns: [/owner/i, /institution/i, /repository/i],
    label: 'Current Owner / Institution',
  },
  {
    target: 'exhibition_name',
    highPatterns: [/exhibition/i],
    label: 'Exhibition (Set)',
    multiValue: true,
  },
  {
    target: 'member_of',
    highPatterns: [/collection/i],
    label: 'Collection / Set',
    multiValue: true,
  },
  {
    target: 'acquisition_source',
    highPatterns: [/acquisition_?source/i, /donor/i],
    label: 'Acquisition Source / Donor',
    multiValue: true,
  },
  {
    target: 'acquisition_date',
    highPatterns: [/acquisition_?date/i, /date_?acquired/i],
    label: 'Acquisition Date',
  },
  {
    target: 'acquisition_method',
    highPatterns: [/acquisition_?method/i, /acquisition_?type/i],
    label: 'Acquisition Method',
  },
  {
    target: 'encounter_place',
    highPatterns: [/findspot/i, /excavation_?place/i, /discovery_?place/i],
    label: 'Findspot / Discovery Place',
    multiValue: true,
  },
  {
    target: 'encounter_date',
    highPatterns: [/excavation_?date/i, /discovery_?date/i],
    label: 'Discovery / Encounter Date',
  },
  {
    target: 'iiif_manifest',
    highPatterns: [/manifest_?url/i, /iiif_?manifest/i],
    label: 'IIIF Presentation Manifest URL',
  },
  {
    target: 'iiif_image_service',
    highPatterns: [/image_?services?/i, /iiif_?service/i],
    label: 'IIIF Image API Service URL',
    multiValue: true,
  },
  {
    target: 'representation_image',
    highPatterns: [/image_?url/i, /thumbnail/i, /canvas_?images/i],
    mediumPatterns: [/image/i, /photo/i, /media_?url/i],
    label: 'Image / Representation URL',
    multiValue: true,
  },
  {
    target: 'homepage',
    highPatterns: [/homepage/i, /permalink/i, /catalog_?url/i, /web_?url/i],
    label: 'Web Page / Catalog URL',
  },
  {
    target: 'rights_statement',
    highPatterns: [/rights/i, /copyright/i, /license/i],
    label: 'Rights / Copyright Statement',
  },
];

/**
 * Inspects detected source fields and sample values to propose Linked Art v1.0 mapping rules.
 * Users can review, accept all, accept individual rules, or customize them.
 */
export function suggestMappings(fields: SourceField[]): SuggestedMapping[] {
  const suggestions: SuggestedMapping[] = [];
  const usedTargets = new Set<LinkedArtTargetPattern>();
  let titlePathForLabel: string | null = null;

  for (const field of fields) {
    // Use the leaf segment of nested paths (e.g. `metadata.Artist` -> `Artist`)
    const leaf = field.path.split('.').pop()?.replace(/\[\d*\]/g, '') || field.path;

    let bestMatch: { matcher: HeuristicMatcher; confidence: 'high' | 'medium' } | null = null;

    for (const matcher of MATCHERS) {
      if (usedTargets.has(matcher.target) && !matcher.multiValue) continue;

      if (matcher.highPatterns.some((re) => re.test(leaf) || re.test(field.path))) {
        bestMatch = { matcher, confidence: 'high' };
        break;
      }
      if (matcher.mediumPatterns?.some((re) => re.test(leaf))) {
        if (!bestMatch) {
          bestMatch = { matcher, confidence: 'medium' };
        }
      }
    }

    if (!bestMatch) continue;

    const { matcher, confidence } = bestMatch;

    // Auto-detect delimiter for multi-value string fields (e.g. "oil paint|canvas")
    let splitDelimiter: string | undefined;
    if (matcher.multiValue && field.inferredType !== 'array') {
      splitDelimiter = detectDelimiter(field.sampleValues);
    }

    // If rights field contains a URL, map to structured `subject_to_right` instead of text statement
    let finalTarget = matcher.target;
    let finalLabel = matcher.label;
    if (
      matcher.target === 'rights_statement' &&
      field.sampleValues.some((s) => /^https?:\/\//i.test(s.trim()))
    ) {
      finalTarget = 'subject_to_right';
      finalLabel = 'Rights / License URI (subject_to)';
    }

    if (finalTarget === 'title' && !titlePathForLabel) {
      titlePathForLabel = field.path;
    }

    usedTargets.add(finalTarget);

    suggestions.push({
      id: `sug-${suggestions.length + 1}`,
      confidence,
      reason: `Matched "${field.path}" → ${finalLabel}${
        splitDelimiter ? ` (split by "${splitDelimiter}")` : ''
      }`,
      rule: {
        id: `auto-${Date.now()}-${suggestions.length + 1}`,
        target: finalTarget,
        sourcePaths: [field.path],
        required: matcher.required,
        multiValue: Boolean(matcher.multiValue || splitDelimiter),
        splitDelimiter,
        transforms: [{ type: 'trim' }],
      },
    });
  }

  // Always propose `_label` from the detected title field if `_label` wasn't directly matched
  if (titlePathForLabel && !usedTargets.has('_label')) {
    suggestions.unshift({
      id: 'sug-label',
      confidence: 'high',
      reason: `Recommended display "_label" from "${titlePathForLabel}"`,
      rule: {
        id: `auto-${Date.now()}-label`,
        target: '_label',
        sourcePaths: [titlePathForLabel],
        required: true,
        transforms: [{ type: 'trim' }],
      },
    });
  }

  return suggestions;
}

function detectDelimiter(samples: string[]): string | undefined {
  for (const delim of ['|', ';']) {
    if (samples.some((s) => s.includes(delim))) return delim;
  }
  return undefined;
}
