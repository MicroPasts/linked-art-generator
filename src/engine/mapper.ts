import {
  LINKED_ART_CONTEXT,
  TARGET_PATTERNS,
  type FieldMappingRule,
  type LinkedArtAcquisition,
  type LinkedArtAgent,
  type LinkedArtDestruction,
  type LinkedArtDimension,
  type LinkedArtEncounter,
  type LinkedArtEntityType,
  type LinkedArtIdentifier,
  type LinkedArtLinguisticObject,
  type LinkedArtMaterialRef,
  type LinkedArtMove,
  type LinkedArtObject,
  type LinkedArtPlace,
  type LinkedArtProduction,
  type LinkedArtRight,
  type LinkedArtSet,
  type LinkedArtSubjectOf,
  type LinkedArtTimeSpan,
  type LinkedArtTransferOfCustody,
  type LinkedArtTypeRef,
  type LinkedArtVisualItem,
  type MappingConfig,
  type MappingResult,
  type ValidationWarning,
} from './types.ts';
import { extractPathValues, stringifyLeaf } from './path.ts';
import {
  applyTransforms,
  interpolateUriTemplate,
  isValidHttpUri,
  parseMuseumDate,
  slugify,
} from './transforms.ts';
import { validateLinkedArtObject } from './validator.ts';

const PATTERN_META_MAP = new Map(TARGET_PATTERNS.map((p) => [p.id, p]));

export function mapRecordToLinkedArt(
  record: Record<string, unknown>,
  config: MappingConfig,
  recordIndex?: number
): MappingResult {
  const warnings: ValidationWarning[] = [];

  const entityType: LinkedArtEntityType = config.entityType || 'HumanMadeObject';
  let objectIdSeed = '';
  let label = '';
  const equivalent: Array<{ id: string; type: LinkedArtEntityType }> = [];
  const identifiedBy: LinkedArtIdentifier[] = [];
  const classifiedAs: LinkedArtTypeRef[] = [];
  const madeOf: LinkedArtMaterialRef[] = [];
  const dimensions: LinkedArtDimension[] = [];
  let numberOfParts: number | undefined;
  const partOf: Array<{ id?: string; type: 'HumanMadeObject'; _label: string }> = [];
  const carries: Array<{ type: 'LinguisticObject'; _label: string }> = [];
  const shows: LinkedArtVisualItem[] = [];
  const depicts: Array<{ id?: string; type: 'Type'; _label: string }> = [];
  const referredToBy: LinkedArtLinguisticObject[] = [];
  const carriedOutBy: LinkedArtAgent[] = [];
  const tookPlaceAt: LinkedArtPlace[] = [];
  const techniques: LinkedArtTypeRef[] = [];
  const influencedBy: Array<{ id?: string; type: 'HumanMadeObject'; _label: string }> = [];
  let timespan: LinkedArtProduction['timespan'];
  let destroyedBy: LinkedArtDestruction | undefined;
  const currentOwner: LinkedArtAgent[] = [];
  const currentKeeper: LinkedArtAgent[] = [];
  let currentLocation: LinkedArtPlace | undefined;
  let currentLocationCoords: string | undefined;
  let currentPermanentLocation: LinkedArtPlace | undefined;
  let productionPlaceCoords: string | undefined;
  let acquisitionPlaceCoords: string | undefined;
  let encounterPlaceCoords: string | undefined;
  const subjectTo: LinkedArtRight[] = [];
  const memberOf: LinkedArtSet[] = [];
  const acquisitionSources: LinkedArtAgent[] = [];
  const acquisitionRecipients: LinkedArtAgent[] = [];
  const acquisitionMethods: LinkedArtTypeRef[] = [];
  const acquisitionPlaces: LinkedArtPlace[] = [];
  let acquisitionTimespan: LinkedArtTimeSpan | undefined;
  let moveFrom: LinkedArtPlace | undefined;
  let moveTo: LinkedArtPlace | undefined;
  const moveActors: LinkedArtAgent[] = [];
  const moveTypes: LinkedArtTypeRef[] = [];
  let moveTimespan: LinkedArtTimeSpan | undefined;
  const custodyFrom: LinkedArtAgent[] = [];
  const custodyTo: LinkedArtAgent[] = [];
  const custodyPlaces: LinkedArtPlace[] = [];
  const custodyTypes: LinkedArtTypeRef[] = [];
  let custodyTimespan: LinkedArtTimeSpan | undefined;
  const encounterPlaces: LinkedArtPlace[] = [];
  const encounterAgents: LinkedArtAgent[] = [];
  let encounterTimespan: LinkedArtTimeSpan | undefined;
  const subjectOf: LinkedArtSubjectOf[] = [];
  const representation: LinkedArtVisualItem[] = [];

  for (const rule of config.rules) {
    const values = evaluateRule(record, rule, config, warnings, recordIndex);
    if (values.length === 0) continue;

    const idValues = extractPairedIds(record, rule);
    const meta = PATTERN_META_MAP.get(rule.target);
    const aatUri = rule.aatUri || meta?.defaultAatUri;
    const aatLabel = rule.aatLabel || meta?.defaultAatLabel;

    switch (rule.target) {
      case 'id': {
        objectIdSeed = values[0];
        break;
      }
      case '_label': {
        label = values[0];
        break;
      }
      case 'title':
      case 'alternate_title': {
        for (const v of values) {
          identifiedBy.push({
            type: 'Name',
            content: v,
            ...(aatUri
              ? {
                  classified_as: [
                    {
                      id: aatUri,
                      type: 'Type',
                      _label: aatLabel || (rule.target === 'alternate_title' ? 'Alternate Name' : 'Primary Name'),
                    },
                  ],
                }
              : {}),
          });
        }
        break;
      }
      case 'equivalent': {
        for (const v of values) {
          equivalent.push({ id: v, type: entityType });
        }
        break;
      }
      case 'accession_number':
      case 'other_identifier': {
        for (const v of values) {
          identifiedBy.push({
            type: 'Identifier',
            content: v,
            ...(aatUri
              ? {
                  classified_as: [
                    {
                      id: aatUri,
                      type: 'Type',
                      _label: aatLabel || 'Identifier',
                    },
                  ],
                }
              : {}),
          });
        }
        break;
      }
      case 'classification': {
        values.forEach((v, idx) => {
          const pairedUri = resolvePairedUri(idx, idValues, config, rule);
          if (pairedUri) {
            classifiedAs.push({ id: pairedUri, type: 'Type', _label: v });
          } else if (isValidHttpUri(v)) {
            classifiedAs.push({
              id: v,
              type: 'Type',
              _label: aatLabel || v.split('/').pop() || 'Type',
            });
          } else {
            classifiedAs.push({
              ...(aatUri ? { id: aatUri } : {}),
              type: 'Type',
              _label: v,
            });
          }
        });
        break;
      }
      case 'material': {
        values.forEach((v, idx) => {
          const pairedUri = resolvePairedUri(idx, idValues, config, rule);
          if (pairedUri) {
            madeOf.push({ id: pairedUri, type: 'Material', _label: v });
          } else if (isValidHttpUri(v)) {
            madeOf.push({
              id: v,
              type: 'Material',
              _label: aatLabel || v.split('/').pop() || 'Material',
            });
          } else {
            madeOf.push({
              type: 'Material',
              _label: v,
            });
          }
        });
        break;
      }
      case 'dimension_height':
      case 'dimension_width':
      case 'dimension_depth':
      case 'dimension_weight': {
        const numMatch = values[0].match(/-?\d+(?:\.\d+)?/);
        const num = numMatch ? parseFloat(numMatch[0]) : NaN;
        if (!Number.isNaN(num)) {
          const isWeight = rule.target === 'dimension_weight';
          dimensions.push({
            type: 'Dimension',
            value: num,
            unit: isWeight
              ? { id: 'https://vocab.getty.edu/aat/300379226', type: 'MeasurementUnit', _label: 'kilograms' }
              : { id: 'https://vocab.getty.edu/aat/300379098', type: 'MeasurementUnit', _label: 'centimeters' },
            ...(aatUri
              ? {
                  classified_as: [{ id: aatUri, type: 'Type', _label: aatLabel || rule.target }],
                }
              : {}),
          });
        }
        break;
      }
      case 'number_of_parts': {
        const n = parseInt(values[0], 10);
        if (!Number.isNaN(n)) numberOfParts = n;
        break;
      }
      case 'part_of': {
        for (const v of values) {
          partOf.push({
            ...(isValidHttpUri(v) ? { id: v } : {}),
            type: 'HumanMadeObject',
            _label: v,
          });
        }
        break;
      }
      case 'carries': {
        for (const v of values) {
          carries.push({ type: 'LinguisticObject', _label: v });
        }
        break;
      }
      case 'shows': {
        for (const v of values) {
          shows.push({
            ...(isValidHttpUri(v) ? { id: v } : {}),
            type: 'VisualItem',
            _label: v,
          });
        }
        break;
      }
      case 'depicts': {
        for (const v of values) {
          depicts.push({
            ...(isValidHttpUri(v) ? { id: v } : {}),
            type: 'Type',
            _label: v,
          });
        }
        break;
      }
      case 'dimension_statement':
      case 'materials_statement':
      case 'credit_line':
      case 'description':
      case 'inscription':
      case 'mark_statement':
      case 'condition_statement':
      case 'provenance':
      case 'bibliography':
      case 'rights_statement': {
        for (const v of values) {
          referredToBy.push({
            type: 'LinguisticObject',
            content: v,
            ...(aatUri
              ? {
                  classified_as: [
                    {
                      id: aatUri,
                      type: 'Type',
                      _label: aatLabel || rule.target,
                    },
                  ],
                }
              : {}),
          });
        }
        break;
      }
      case 'producer_person': {
        values.forEach((v, idx) => {
          carriedOutBy.push({
            id: resolveEntityUri(v, idx, idValues, '{baseUri}/person/{slug}', config, rule),
            type: 'Person',
            _label: v,
          });
        });
        break;
      }
      case 'producer_group': {
        values.forEach((v, idx) => {
          carriedOutBy.push({
            id: resolveEntityUri(v, idx, idValues, '{baseUri}/group/{slug}', config, rule),
            type: 'Group',
            _label: v,
          });
        });
        break;
      }
      case 'production_place': {
        values.forEach((v, idx) => {
          tookPlaceAt.push({
            id: resolveEntityUri(v, idx, idValues, '{baseUri}/place/{slug}', config, rule),
            type: 'Place',
            _label: v,
          });
        });
        break;
      }
      case 'production_place_coords': {
        productionPlaceCoords = normalizeSpatialCoords(values[0]);
        break;
      }
      case 'production_technique': {
        for (const v of values) {
          techniques.push({
            ...(isValidHttpUri(v) ? { id: v } : {}),
            type: 'Type',
            _label: v,
          });
        }
        break;
      }
      case 'production_influenced_by': {
        for (const v of values) {
          influencedBy.push({
            ...(isValidHttpUri(v) ? { id: v } : {}),
            type: 'HumanMadeObject',
            _label: v,
          });
        }
        break;
      }
      case 'destroyed_date': {
        const rawDate = values[0];
        const parsed = parseMuseumDate(rawDate);
        destroyedBy = {
          type: 'Destruction',
          timespan: {
            type: 'TimeSpan',
            identified_by: [{ type: 'Name', content: rawDate }],
            ...(parsed.begin_of_the_begin ? { begin_of_the_begin: parsed.begin_of_the_begin } : {}),
            ...(parsed.end_of_the_end ? { end_of_the_end: parsed.end_of_the_end } : {}),
          },
        };
        break;
      }
      case 'production_date': {
        const rawDate = values[0];
        const parsed = parseMuseumDate(rawDate);
        if (!parsed.valid) {
          warnings.push({
            severity: 'warning',
            code: 'UNPARSEABLE_DATE',
            field: 'produced_by.timespan',
            message: `Could not parse ISO bounds from date "${rawDate}"; kept as display label only.`,
            recordIndex,
          });
        }
        timespan = {
          type: 'TimeSpan',
          identified_by: [{ type: 'Name', content: rawDate }],
          ...(parsed.begin_of_the_begin ? { begin_of_the_begin: parsed.begin_of_the_begin } : {}),
          ...(parsed.end_of_the_end ? { end_of_the_end: parsed.end_of_the_end } : {}),
        };
        break;
      }
      case 'current_owner': {
        values.forEach((v, idx) => {
          currentOwner.push({
            id: resolveEntityUri(v, idx, idValues, '{baseUri}/group/{slug}', config, rule),
            type: 'Group',
            _label: v,
          });
        });
        break;
      }
      case 'current_keeper': {
        values.forEach((v, idx) => {
          currentKeeper.push({
            id: resolveEntityUri(v, idx, idValues, '{baseUri}/group/{slug}', config, rule),
            type: 'Group',
            _label: v,
          });
        });
        break;
      }
      case 'current_location': {
        const v = values[0];
        currentLocation = {
          id: resolveEntityUri(v, 0, idValues, '{baseUri}/place/{slug}', config, rule),
          type: 'Place',
          _label: v,
        };
        break;
      }
      case 'current_location_coords': {
        currentLocationCoords = normalizeSpatialCoords(values[0]);
        break;
      }
      case 'current_permanent_location': {
        const v = values[0];
        currentPermanentLocation = {
          id: resolveEntityUri(v, 0, idValues, '{baseUri}/place/{slug}', config, rule),
          type: 'Place',
          _label: v,
        };
        break;
      }
      case 'subject_to_right': {
        for (const v of values) {
          subjectTo.push({
            type: 'Right',
            classified_as: [
              {
                ...(isValidHttpUri(v) ? { id: v } : {}),
                type: 'Type',
                _label: v,
              },
            ],
          });
        }
        break;
      }
      case 'member_of':
      case 'exhibition_name': {
        values.forEach((v, idx) => {
          memberOf.push({
            id: resolveEntityUri(v, idx, idValues, '{baseUri}/set/{slug}', config, rule),
            type: 'Set',
            _label: v,
            ...(rule.target === 'exhibition_name'
              ? {
                  classified_as: [
                    {
                      id: aatUri || 'https://vocab.getty.edu/aat/300054766',
                      type: 'Type',
                      _label: aatLabel || 'Exhibition',
                    },
                  ],
                }
              : {}),
          });
        });
        break;
      }
      case 'acquisition_source': {
        for (const v of values) {
          acquisitionSources.push({
            id: interpolateUriTemplate(`${config.baseUri}/agent/{slug}`, {
              baseUri: config.baseUri,
              slug: slugify(v),
            }),
            type: 'Group',
            _label: v,
          });
        }
        break;
      }
      case 'acquisition_recipient': {
        for (const v of values) {
          acquisitionRecipients.push({
            id: interpolateUriTemplate(`${config.baseUri}/agent/{slug}`, {
              baseUri: config.baseUri,
              slug: slugify(v),
            }),
            type: 'Group',
            _label: v,
          });
        }
        break;
      }
      case 'acquisition_method': {
        for (const v of values) {
          const autoAat = ACQUISITION_METHOD_AAT[v.trim().toLowerCase()];
          acquisitionMethods.push({
            ...(isValidHttpUri(v) ? { id: v } : autoAat ? { id: autoAat } : {}),
            type: 'Type',
            _label: v,
          });
        }
        break;
      }
      case 'acquisition_place_coords': {
        acquisitionPlaceCoords = normalizeSpatialCoords(values[0]);
        break;
      }
      case 'move_type': {
        for (const v of values) {
          moveTypes.push({
            ...(isValidHttpUri(v) ? { id: v } : {}),
            type: 'Type',
            _label: v,
          });
        }
        break;
      }
      case 'custody_type': {
        for (const v of values) {
          custodyTypes.push({
            ...(isValidHttpUri(v) ? { id: v } : {}),
            type: 'Type',
            _label: v,
          });
        }
        break;
      }
      case 'encounter_place_coords': {
        encounterPlaceCoords = normalizeSpatialCoords(values[0]);
        break;
      }
      case 'acquisition_date': {
        const rawDate = values[0];
        const parsed = parseMuseumDate(rawDate);
        acquisitionTimespan = {
          type: 'TimeSpan',
          identified_by: [{ type: 'Name', content: rawDate }],
          ...(parsed.begin_of_the_begin ? { begin_of_the_begin: parsed.begin_of_the_begin } : {}),
          ...(parsed.end_of_the_end ? { end_of_the_end: parsed.end_of_the_end } : {}),
        };
        break;
      }
      case 'acquisition_place': {
        values.forEach((v, idx) => {
          acquisitionPlaces.push({
            id: resolveEntityUri(v, idx, idValues, '{baseUri}/place/{slug}', config, rule),
            type: 'Place',
            _label: v,
          });
        });
        break;
      }
      case 'move_from': {
        const v = values[0];
        moveFrom = {
          id: resolveEntityUri(v, 0, idValues, '{baseUri}/place/{slug}', config, rule),
          type: 'Place',
          _label: v,
        };
        break;
      }
      case 'move_to': {
        const v = values[0];
        moveTo = {
          id: resolveEntityUri(v, 0, idValues, '{baseUri}/place/{slug}', config, rule),
          type: 'Place',
          _label: v,
        };
        break;
      }
      case 'move_actor': {
        values.forEach((v, idx) => {
          moveActors.push({
            id: resolveEntityUri(v, idx, idValues, '{baseUri}/agent/{slug}', config, rule),
            type: 'Group',
            _label: v,
          });
        });
        break;
      }
      case 'move_date': {
        const rawDate = values[0];
        const parsed = parseMuseumDate(rawDate);
        moveTimespan = {
          type: 'TimeSpan',
          identified_by: [{ type: 'Name', content: rawDate }],
          ...(parsed.begin_of_the_begin ? { begin_of_the_begin: parsed.begin_of_the_begin } : {}),
          ...(parsed.end_of_the_end ? { end_of_the_end: parsed.end_of_the_end } : {}),
        };
        break;
      }
      case 'custody_from': {
        values.forEach((v, idx) => {
          custodyFrom.push({
            id: resolveEntityUri(v, idx, idValues, '{baseUri}/agent/{slug}', config, rule),
            type: 'Group',
            _label: v,
          });
        });
        break;
      }
      case 'custody_to': {
        values.forEach((v, idx) => {
          custodyTo.push({
            id: resolveEntityUri(v, idx, idValues, '{baseUri}/agent/{slug}', config, rule),
            type: 'Group',
            _label: v,
          });
        });
        break;
      }
      case 'custody_place': {
        values.forEach((v, idx) => {
          custodyPlaces.push({
            id: resolveEntityUri(v, idx, idValues, '{baseUri}/place/{slug}', config, rule),
            type: 'Place',
            _label: v,
          });
        });
        break;
      }
      case 'custody_date': {
        const rawDate = values[0];
        const parsed = parseMuseumDate(rawDate);
        custodyTimespan = {
          type: 'TimeSpan',
          identified_by: [{ type: 'Name', content: rawDate }],
          ...(parsed.begin_of_the_begin ? { begin_of_the_begin: parsed.begin_of_the_begin } : {}),
          ...(parsed.end_of_the_end ? { end_of_the_end: parsed.end_of_the_end } : {}),
        };
        break;
      }
      case 'encounter_place': {
        for (const v of values) {
          encounterPlaces.push({
            id: interpolateUriTemplate(`${config.baseUri}/place/{slug}`, {
              baseUri: config.baseUri,
              slug: slugify(v),
            }),
            type: 'Place',
            _label: v,
          });
        }
        break;
      }
      case 'encounter_date': {
        const rawDate = values[0];
        const parsed = parseMuseumDate(rawDate);
        encounterTimespan = {
          type: 'TimeSpan',
          identified_by: [{ type: 'Name', content: rawDate }],
          ...(parsed.begin_of_the_begin ? { begin_of_the_begin: parsed.begin_of_the_begin } : {}),
          ...(parsed.end_of_the_end ? { end_of_the_end: parsed.end_of_the_end } : {}),
        };
        break;
      }
      case 'encounter_agent': {
        for (const v of values) {
          encounterAgents.push({
            id: interpolateUriTemplate(`${config.baseUri}/agent/{slug}`, {
              baseUri: config.baseUri,
              slug: slugify(v),
            }),
            type: 'Person',
            _label: v,
          });
        }
        break;
      }
      case 'homepage': {
        for (const url of values) {
          subjectOf.push({
            type: 'LinguisticObject',
            _label: label ? `Web Page for ${label}` : 'Catalog Web Page',
            classified_as: [
              {
                id: aatUri || 'https://vocab.getty.edu/aat/300264578',
                type: 'Type',
                _label: aatLabel || 'Web Page',
              },
            ],
            digitally_carried_by: [
              {
                type: 'DigitalObject',
                format: 'text/html',
                access_point: [{ id: url, type: 'DigitalObject' }],
              },
            ],
          });
        }
        break;
      }
      case 'representation_image': {
        for (const v of values) {
          representation.push({
            id: v,
            type: 'VisualItem',
            _label: label ? `Image of ${label}` : 'Object Representation',
          });
        }
        break;
      }
      case 'iiif_manifest': {
        const manifestUri = values[0];
        subjectOf.push({
          id: manifestUri,
          type: 'DigitalObject',
          _label: label ? `IIIF Manifest for ${label}` : 'IIIF Presentation Manifest',
          format: 'application/ld+json',
          conforms_to: [
            {
              id: 'http://iiif.io/api/presentation/3/context.json',
              type: 'InformationObject',
            },
          ],
        });
        break;
      }
      case 'iiif_image_service': {
        for (const serviceUri of values) {
          representation.push({
            id: `${serviceUri.replace(/\/+$/, '')}/full/max/0/default.jpg`,
            type: 'VisualItem',
            _label: label ? `IIIF Image of ${label}` : 'IIIF Image Representation',
            digitally_shown_by: [
              {
                type: 'DigitalObject',
                format: 'image/jpeg',
                access_point: [{ id: serviceUri, type: 'DigitalObject' }],
                conforms_to: [
                  {
                    id: 'http://iiif.io/api/image',
                    type: 'InformationObject',
                  },
                ],
              },
            ],
          });
        }
        break;
      }
    }
  }

  // Fallback _label from first title if _label wasn't mapped
  if (!label) {
    const firstTitle = identifiedBy.find((i) => i.type === 'Name');
    if (firstTitle) label = firstTitle.content;
  }

  // Build object URI from idTemplate
  let finalId = '';
  if (objectIdSeed) {
    if (isValidHttpUri(objectIdSeed)) {
      finalId = objectIdSeed;
    } else {
      finalId = interpolateUriTemplate(config.idTemplate || '{baseUri}/object/{id}', {
        baseUri: config.baseUri || 'https://collection.example.org',
        id: objectIdSeed,
        slug: slugify(objectIdSeed),
      });
    }
  }

  const doc: LinkedArtObject = {
    '@context': LINKED_ART_CONTEXT,
    id: finalId,
    type: entityType,
    _label: label,
  };

  if (equivalent.length > 0) doc.equivalent = equivalent;
  if (identifiedBy.length > 0) doc.identified_by = identifiedBy;
  if (classifiedAs.length > 0) doc.classified_as = classifiedAs;
  if (madeOf.length > 0) doc.made_of = madeOf;
  if (dimensions.length > 0) doc.dimension = dimensions;
  if (numberOfParts !== undefined) doc.number_of_parts = numberOfParts;
  if (partOf.length > 0) doc.part_of = partOf;
  if (carries.length > 0) doc.carries = carries;

  if (depicts.length > 0) {
    shows.push({
      type: 'VisualItem',
      _label: label ? `Visual Content of ${label}` : 'Depicted Subject',
      represents: depicts,
    });
  }
  if (shows.length > 0) doc.shows = shows;

  if (referredToBy.length > 0) doc.referred_to_by = referredToBy;

  if (productionPlaceCoords) {
    if (tookPlaceAt.length > 0) tookPlaceAt[0].defined_by = productionPlaceCoords;
    else tookPlaceAt.push({ type: 'Place', _label: 'Production Place', defined_by: productionPlaceCoords });
  }
  if (currentLocationCoords) {
    if (currentLocation) currentLocation.defined_by = currentLocationCoords;
    else currentLocation = { type: 'Place', _label: 'Current Location', defined_by: currentLocationCoords };
  }
  if (acquisitionPlaceCoords) {
    if (acquisitionPlaces.length > 0) acquisitionPlaces[0].defined_by = acquisitionPlaceCoords;
    else acquisitionPlaces.push({ type: 'Place', _label: 'Acquisition Place', defined_by: acquisitionPlaceCoords });
  }
  if (encounterPlaceCoords) {
    if (encounterPlaces.length > 0) encounterPlaces[0].defined_by = encounterPlaceCoords;
    else encounterPlaces.push({ type: 'Place', _label: 'Findspot', defined_by: encounterPlaceCoords });
  }

  if (
    carriedOutBy.length > 0 ||
    tookPlaceAt.length > 0 ||
    timespan ||
    techniques.length > 0 ||
    influencedBy.length > 0
  ) {
    doc.produced_by = {
      type: 'Production',
      ...(carriedOutBy.length > 0 ? { carried_out_by: carriedOutBy } : {}),
      ...(tookPlaceAt.length > 0 ? { took_place_at: tookPlaceAt } : {}),
      ...(timespan ? { timespan } : {}),
      ...(techniques.length > 0 ? { technique: techniques } : {}),
      ...(influencedBy.length > 0 ? { influenced_by: influencedBy } : {}),
    };
  }

  if (destroyedBy) doc.destroyed_by = destroyedBy;
  if (currentOwner.length > 0) doc.current_owner = currentOwner;
  if (currentKeeper.length > 0) doc.current_keeper = currentKeeper;
  if (currentLocation) doc.current_location = currentLocation;
  if (currentPermanentLocation) doc.current_permanent_location = currentPermanentLocation;
  if (subjectTo.length > 0) doc.subject_to = subjectTo;
  if (memberOf.length > 0) doc.member_of = memberOf;

  if (
    acquisitionSources.length > 0 ||
    acquisitionRecipients.length > 0 ||
    acquisitionMethods.length > 0 ||
    acquisitionPlaces.length > 0 ||
    acquisitionTimespan
  ) {
    const acq: LinkedArtAcquisition = {
      type: 'Acquisition',
      ...(acquisitionMethods.length > 0 ? { classified_as: acquisitionMethods } : {}),
      ...(acquisitionSources.length > 0 ? { transferred_title_from: acquisitionSources } : {}),
      ...(acquisitionRecipients.length > 0 ? { transferred_title_to: acquisitionRecipients } : {}),
      ...(acquisitionPlaces.length > 0 ? { took_place_at: acquisitionPlaces } : {}),
      ...(acquisitionTimespan ? { timespan: acquisitionTimespan } : {}),
    };
    doc.changed_ownership_through = [acq];
  }

  if (
    custodyFrom.length > 0 ||
    custodyTo.length > 0 ||
    custodyPlaces.length > 0 ||
    custodyTypes.length > 0 ||
    custodyTimespan
  ) {
    const toc: LinkedArtTransferOfCustody = {
      type: 'TransferOfCustody',
      ...(custodyTypes.length > 0 ? { classified_as: custodyTypes } : {}),
      ...(custodyFrom.length > 0 ? { transferred_custody_from: custodyFrom } : {}),
      ...(custodyTo.length > 0 ? { transferred_custody_to: custodyTo } : {}),
      ...(custodyPlaces.length > 0 ? { took_place_at: custodyPlaces } : {}),
      ...(custodyTimespan ? { timespan: custodyTimespan } : {}),
    };
    doc.changed_custody_through = [toc];
  }

  if (moveFrom || moveTo || moveActors.length > 0 || moveTypes.length > 0 || moveTimespan) {
    const mv: LinkedArtMove = {
      type: 'Move',
      ...(moveTypes.length > 0 ? { classified_as: moveTypes } : {}),
      ...(moveFrom ? { moved_from: moveFrom } : {}),
      ...(moveTo ? { moved_to: moveTo } : {}),
      ...(moveActors.length > 0 ? { carried_out_by: moveActors } : {}),
      ...(moveTimespan ? { timespan: moveTimespan } : {}),
    };
    doc.moved_by = [mv];
  }

  if (encounterPlaces.length > 0 || encounterAgents.length > 0 || encounterTimespan) {
    const enc: LinkedArtEncounter = {
      type: 'Encounter',
      ...(encounterAgents.length > 0 ? { carried_out_by: encounterAgents } : {}),
      ...(encounterPlaces.length > 0 ? { took_place_at: encounterPlaces } : {}),
      ...(encounterTimespan ? { timespan: encounterTimespan } : {}),
    };
    doc.encountered_by = [enc];
  }

  if (subjectOf.length > 0) doc.subject_of = subjectOf;
  if (representation.length > 0) doc.representation = representation;

  const validationWarnings = validateLinkedArtObject(doc, recordIndex);
  warnings.push(...validationWarnings);

  return { document: doc, warnings };
}

const ACQUISITION_METHOD_AAT: Record<string, string> = {
  purchase: 'https://vocab.getty.edu/aat/300077989',
  gift: 'https://vocab.getty.edu/aat/300417637',
  bequest: 'https://vocab.getty.edu/aat/300417638',
  loan: 'https://vocab.getty.edu/aat/300417645',
  excavation: 'https://vocab.getty.edu/aat/300053700',
};

/**
 * Normalizes spatial coordinates for Linked Art `Place.defined_by`:
 * - Passes through WKT (`POINT(...)`, `POLYGON(...)`) or GeoJSON (`{...}`) as-is.
 * - Converts `"lat, lon"` pairs (e.g. `"51.5194, -0.1270"`) into WKT `"POINT(-0.1270 51.5194)"`.
 */
function normalizeSpatialCoords(raw: string): string {
  const trimmed = raw.trim();
  if (/^(POINT|LINESTRING|POLYGON|MULTIPOINT|MULTIPOLYGON)\s*\(/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return trimmed;
  }
  const latLon = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)$/);
  if (latLon) {
    const [, lat, lon] = latLon;
    return `POINT(${lon} ${lat})`;
  }
  return trimmed;
}

function extractPairedIds(record: Record<string, unknown>, rule: FieldMappingRule): string[] {
  if (!rule.idSourcePath || rule.idSourcePath.trim() === '') return [];
  let ids = extractPathValues(record, rule.idSourcePath.trim())
    .map(stringifyLeaf)
    .map((s) => s.trim())
    .filter(Boolean);

  if (rule.multiValue && rule.splitDelimiter) {
    const delim = rule.splitDelimiter;
    ids = ids.flatMap((v) =>
      v
        .split(delim)
        .map((s) => s.trim())
        .filter(Boolean)
    );
  }
  return ids;
}

function resolvePairedUri(
  index: number,
  idValues: string[],
  config: MappingConfig,
  rule: FieldMappingRule
): string | undefined {
  const rawId = idValues[index] ?? (index === 0 ? idValues[0] : undefined);
  if (!rawId) return undefined;
  if (isValidHttpUri(rawId)) return rawId;
  if (rule.idUriTemplate && rule.idUriTemplate.trim() !== '') {
    return interpolateUriTemplate(rule.idUriTemplate.trim(), {
      baseUri: config.baseUri || 'https://collection.example.org',
      id: rawId,
      slug: slugify(rawId),
    });
  }
  return undefined;
}

function resolveEntityUri(
  labelValue: string,
  index: number,
  idValues: string[],
  defaultTemplate: string,
  config: MappingConfig,
  rule: FieldMappingRule
): string {
  const rawId = idValues[index] ?? (index === 0 ? idValues[0] : undefined);
  const baseUri = config.baseUri || 'https://collection.example.org';
  if (rawId) {
    if (isValidHttpUri(rawId)) return rawId;
    const tpl = rule.idUriTemplate?.trim() || defaultTemplate.replace('{slug}', '{id}');
    return interpolateUriTemplate(tpl, {
      baseUri,
      id: rawId,
      slug: slugify(rawId),
    });
  }
  return interpolateUriTemplate(rule.idUriTemplate?.trim() || defaultTemplate, {
    baseUri,
    id: labelValue,
    slug: slugify(labelValue),
  });
}

function evaluateRule(
  record: Record<string, unknown>,
  rule: FieldMappingRule,
  config: MappingConfig,
  warnings: ValidationWarning[],
  recordIndex?: number
): string[] {
  const validPaths = rule.sourcePaths.filter((p) => p.trim() !== '');
  let extracted: string[] = [];

  if (validPaths.length === 1) {
    const rawValues = extractPathValues(record, validPaths[0]);
    if (rawValues.length === 0 && recordIndex === 0) {
      // Only warn about unresolvable path if the key isn't present at all
      if (!Object.prototype.hasOwnProperty.call(record, validPaths[0])) {
        warnings.push({
          severity: 'warning',
          code: 'UNRESOLVED_PATH',
          field: rule.target,
          message: `Source path "${validPaths[0]}" returned no value on this record.`,
          recordIndex,
        });
      }
    }
    extracted = rawValues.map(stringifyLeaf).filter((s) => s.trim() !== '');
  } else if (validPaths.length > 1) {
    const parts: string[] = [];
    for (const p of validPaths) {
      const vals = extractPathValues(record, p)
        .map(stringifyLeaf)
        .filter((s) => s.trim() !== '');
      if (vals.length > 0) {
        parts.push(vals.join(', '));
      }
    }
    if (parts.length > 0) {
      const delim = rule.combineDelimiter ?? ' ';
      extracted = [parts.join(delim)];
    }
  }

  // Split delimited strings if configured
  if (rule.multiValue && rule.splitDelimiter) {
    const delim = rule.splitDelimiter;
    extracted = extracted.flatMap((v) =>
      v
        .split(delim)
        .map((s) => s.trim())
        .filter(Boolean)
    );
  }

  // Apply transforms
  if (extracted.length > 0 && rule.transforms.length > 0) {
    extracted = applyTransforms(extracted, rule.transforms, { baseUri: config.baseUri });
  }

  // Apply fallback value if empty
  if (extracted.length === 0 && rule.fallbackValue) {
    extracted = [rule.fallbackValue];
  }

  // Required check
  if (extracted.length === 0 && rule.required) {
    warnings.push({
      severity: 'error',
      code: 'MISSING_REQUIRED_FIELD',
      field: rule.target,
      message: `Required target "${rule.target}" is empty (source: ${validPaths.join(', ') || 'none'}).`,
      recordIndex,
    });
  }

  return extracted;
}
