import { describe, expect, it } from 'vitest';
import { parseCsvText } from '../adapters/csvAdapter';
import { parseJsonOrJsonlText } from '../adapters/jsonAdapter';
import { parseSchemaDefinition } from '../adapters/schemaAdapter';
import { isIiifPayload, parseIiifText } from '../adapters/iiifAdapter';
import { suggestMappings } from './autoMapper';
import { mapRecordToLinkedArt } from './mapper';
import { serializeMappingConfig } from './mappingIO';
import { parseMuseumDate } from './transforms';
import { runBatchMapping } from '../workers/runBatch';
import {
  CIIM_JSON_MAPPING,
  CMA_CSV_MAPPING,
  IIIF_MANIFEST_MAPPING,
  MET_CSV_MAPPING,
  NESTED_JSON_MAPPING,
  NGA_CSV_MAPPING,
  SAMPLE_CIIM_JSON,
  SAMPLE_CMA_CSV,
  SAMPLE_IIIF_V3_MANIFEST,
  SAMPLE_JSON_SCHEMA,
  SAMPLE_MET_CSV,
  SAMPLE_MUSEUM_CSV,
  SAMPLE_NESTED_JSON,
  SAMPLE_NGA_CSV,
  SAMPLE_SMG_CSV,
  SMG_CSV_MAPPING,
  TMS_CSV_MAPPING,
} from '../samples/presets';
import { LINKED_ART_CONTEXT } from './types';

describe('Linked Art Generator Engine', () => {
  it('parses museum CSV and maps to valid Linked Art HumanMadeObject', () => {
    const parsed = parseCsvText(SAMPLE_MUSEUM_CSV);
    expect(parsed.records.length).toBe(5);
    expect(parsed.fields.some((f) => f.path === 'accession_number')).toBe(true);

    const { document, warnings } = mapRecordToLinkedArt(parsed.records[0], TMS_CSV_MAPPING, 0);
    expect(document['@context']).toBe(LINKED_ART_CONTEXT);
    expect(document.type).toBe('HumanMadeObject');
    expect(document.id).toBe('https://collection.example.org/object/1001');
    expect(document._label).toBe('Still Life with Quinces and Lemons');
    expect(document.classified_as?.[0]?.id).toBe('https://vocab.getty.edu/aat/300033618');
    expect(document.made_of?.map((m) => m._label)).toEqual(['oil paint', 'canvas']);
    expect(document.produced_by?.carried_out_by?.[0]?._label).toBe('Clara Peeters');
    expect(document.produced_by?.timespan?.begin_of_the_begin).toBe('1621-01-01T00:00:00Z');
    expect(warnings.filter((w) => w.severity === 'error')).toHaveLength(0);
  });

  it('extracts nested JSON paths and wildcard arrays', () => {
    const parsed = parseJsonOrJsonlText(SAMPLE_NESTED_JSON, 'items');
    expect(parsed.records.length).toBe(2);

    const { document } = mapRecordToLinkedArt(parsed.records[0], NESTED_JSON_MAPPING, 0);
    expect(document._label).toBe('Portrait of a Scholar');
    expect(document.produced_by?.carried_out_by?.[0]?._label).toBe('Sofonisba Anguissola');
    expect(document.made_of?.map((m) => m._label)).toEqual(['oil paint', 'linen canvas']);
  });

  it('parses JSON Schema definitions offline', () => {
    const parsed = parseSchemaDefinition(SAMPLE_JSON_SCHEMA);
    expect(parsed.fields.length).toBeGreaterThanOrEqual(8);
    expect(parsed.records.length).toBe(1);
    expect(parsed.records[0].accession_no).toBe('2025.14.2');
  });

  it('parses diverse museum date formats', () => {
    expect(parseMuseumDate('ca. 1780').begin_of_the_begin).toBe('1780-01-01T00:00:00Z');
    expect(parseMuseumDate('1879-1880').end_of_the_end).toBe('1880-12-31T23:59:59Z');
    expect(parseMuseumDate('1940s').end_of_the_end).toBe('1949-12-31T23:59:59Z');
    expect(parseMuseumDate('12th century').begin_of_the_begin).toBe('1100-01-01T00:00:00Z');
  });

  it('strips secret query params when exporting portable mapping JSON', () => {
    const json = serializeMappingConfig({
      ...TMS_CSV_MAPPING,
      apiConfig: {
        url: 'https://museum.example.org/api/objects',
        method: 'GET',
        rootPath: 'data',
        paginationStrategy: 'page',
        queryParams: [
          { key: 'api_key', value: 'super-secret-123' },
          { key: 'collection', value: 'paintings' },
        ],
        authPlaceholder: { type: 'bearer' },
      },
    });
    expect(json).not.toContain('super-secret-123');
    expect(json).toContain('<YOUR_SECRET_HERE>');
    expect(json).toContain('paintings');
  });

  it('runs batch mapping and produces summary metrics', async () => {
    const parsed = parseCsvText(SAMPLE_MUSEUM_CSV);
    const { documents, summary } = await runBatchMapping(parsed.records, TMS_CSV_MAPPING);
    expect(documents.length).toBe(5);
    expect(summary.processedRecords).toBe(5);
    expect(summary.errorCount).toBe(0);
  });

  it('parses IIIF v3 Manifest and maps locations, events, and IIIF links', () => {
    expect(isIiifPayload(JSON.parse(SAMPLE_IIIF_V3_MANIFEST))).toBe(true);
    const parsed = parseIiifText(SAMPLE_IIIF_V3_MANIFEST);
    expect(parsed.records.length).toBe(1);

    const { document, warnings } = mapRecordToLinkedArt(parsed.records[0], IIIF_MANIFEST_MAPPING, 0);
    expect(document._label).toBe('View of Toledo at Twilight');
    expect(document.current_location?._label).toBe('Gallery 615, European Paintings');
    expect(document.current_keeper?.[0]?._label).toBe('Department of European Paintings');
    expect(document.member_of?.[0]?._label).toBe('El Greco and the Spanish Golden Age');
    expect(document.changed_ownership_through?.[0]?.transferred_title_from?.[0]?._label).toBe(
      'H. O. Havemeyer Estate'
    );
    expect(document.changed_ownership_through?.[0]?.timespan?.begin_of_the_begin).toBe(
      '1929-01-01T00:00:00Z'
    );
    expect(document.subject_of?.[0]?.id).toBe('https://iiif.example.org/manifest/2021-88-1');
    expect(document.representation?.[0]?.digitally_shown_by?.[0]?.access_point?.[0]?.id).toBe(
      'https://images.example.org/iiif/2021-88-1'
    );
    expect(warnings.filter((w) => w.severity === 'error')).toHaveLength(0);
  });

  it('auto-suggests Linked Art mappings from detected source fields', () => {
    const parsed = parseCsvText(SAMPLE_MUSEUM_CSV);
    const suggestions = suggestMappings(parsed.fields);
    const targets = suggestions.map((s) => s.rule.target);
    expect(targets).toContain('id');
    expect(targets).toContain('_label');
    expect(targets).toContain('title');
    expect(targets).toContain('accession_number');
    expect(targets).toContain('material');
    expect(targets).toContain('producer_person');
    const materialSuggestion = suggestions.find((s) => s.rule.target === 'material');
    expect(materialSuggestion?.rule.splitDelimiter).toBe('|');
  });

  it('maps paired Entity ID / URI source paths and URI templates onto locations and types', () => {
    const { document } = mapRecordToLinkedArt(
      {
        id: 'obj-1',
        title: 'Test Vase',
        gallery_name: 'Gallery 204',
        gallery_id: 'GAL-204',
        origin_name: 'Florence',
        origin_tgn: 'https://vocab.getty.edu/tgn/7000457',
      },
      {
        schemaVersion: '1.0',
        name: 'Paired ID Test',
        baseUri: 'https://museum.example.org',
        idTemplate: '{baseUri}/object/{id}',
        entityType: 'HumanMadeObject',
        rules: [
          { id: '1', target: 'id', sourcePaths: ['id'], transforms: [] },
          { id: '2', target: '_label', sourcePaths: ['title'], transforms: [] },
          {
            id: '3',
            target: 'current_location',
            sourcePaths: ['gallery_name'],
            idSourcePath: 'gallery_id',
            idUriTemplate: '{baseUri}/place/{id}',
            transforms: [],
          },
          {
            id: '4',
            target: 'production_place',
            sourcePaths: ['origin_name'],
            idSourcePath: 'origin_tgn',
            transforms: [],
          },
        ],
      },
      0
    );

    expect(document.current_location).toEqual({
      id: 'https://museum.example.org/place/GAL-204',
      type: 'Place',
      _label: 'Gallery 204',
    });
    expect(document.produced_by?.took_place_at?.[0]).toEqual({
      id: 'https://vocab.getty.edu/tgn/7000457',
      type: 'Place',
      _label: 'Florence',
    });
  });

  it('maps real museum open-data snapshots (50 Met CSV, 50 CMA CSV, CIIM JSON) with zero errors', () => {
    const met = parseCsvText(SAMPLE_MET_CSV);
    expect(met.records.length).toBe(50);
    const metRes = mapRecordToLinkedArt(met.records[0], MET_CSV_MAPPING, 0);
    expect(metRes.document.id).toContain('https://www.metmuseum.org/art/collection/search/');
    expect(metRes.warnings.filter((w) => w.severity === 'error')).toHaveLength(0);

    const cma = parseCsvText(SAMPLE_CMA_CSV);
    expect(cma.records.length).toBe(50);
    const cmaRes = mapRecordToLinkedArt(cma.records[0], CMA_CSV_MAPPING, 0);
    expect(cmaRes.document._label).toBe('Fishmarket');
    expect(cmaRes.warnings.filter((w) => w.severity === 'error')).toHaveLength(0);

    const ciim = parseJsonOrJsonlText(SAMPLE_CIIM_JSON);
    const ciimRes = mapRecordToLinkedArt(ciim.records[0], CIIM_JSON_MAPPING, 0);
    expect(ciimRes.document.current_location?.id).toBe(
      'https://collection.example-museum.org/place/loc-gal-4'
    );
    expect(ciimRes.warnings.filter((w) => w.severity === 'error')).toHaveLength(0);

    const smg = parseCsvText(SAMPLE_SMG_CSV);
    expect(smg.records.length).toBe(50);
    const smgRes = mapRecordToLinkedArt(smg.records[0], SMG_CSV_MAPPING, 0);
    expect(smgRes.document.id).toContain('https://collection.sciencemuseumgroup.org.uk/objects/');
    expect(smgRes.warnings.filter((w) => w.severity === 'error')).toHaveLength(0);

    const nga = parseCsvText(SAMPLE_NGA_CSV);
    expect(nga.records.length).toBe(50);
    const ngaRes = mapRecordToLinkedArt(nga.records[0], NGA_CSV_MAPPING, 0);
    expect(ngaRes.document.id).toContain('https://www.nga.gov/collection/art-object-page.');
    expect(ngaRes.warnings.filter((w) => w.severity === 'error')).toHaveLength(0);
  });

  it('maps Acquisition, Move, and TransferOfCustody provenance events with ISO TimeSpans and locations', () => {
    const { document, warnings } = mapRecordToLinkedArt(
      {
        id: 'prov-1',
        title: 'Bronze Shield',
        donor: 'Private Collection, London',
        recipient: 'British Museum',
        acq_date: '1924',
        acq_place: 'London',
        moved_from: 'Gallery 12',
        moved_to: 'Gallery 50',
        move_date: '2022-05-10',
        custody_from: 'Department of Britain, Europe and Prehistory',
        custody_to: 'Touring Exhibitions Unit',
        custody_date: '2023',
      },
      {
        schemaVersion: '1.0',
        name: 'Provenance Test',
        baseUri: 'https://museum.example.org',
        idTemplate: '{baseUri}/object/{id}',
        entityType: 'HumanMadeObject',
        rules: [
          { id: '1', target: 'id', sourcePaths: ['id'], transforms: [] },
          { id: '2', target: '_label', sourcePaths: ['title'], transforms: [] },
          { id: '3', target: 'acquisition_source', sourcePaths: ['donor'], transforms: [] },
          { id: '4', target: 'acquisition_recipient', sourcePaths: ['recipient'], transforms: [] },
          { id: '5', target: 'acquisition_date', sourcePaths: ['acq_date'], transforms: [] },
          { id: '6', target: 'acquisition_place', sourcePaths: ['acq_place'], transforms: [] },
          { id: '7', target: 'move_from', sourcePaths: ['moved_from'], transforms: [] },
          { id: '8', target: 'move_to', sourcePaths: ['moved_to'], transforms: [] },
          { id: '9', target: 'move_date', sourcePaths: ['move_date'], transforms: [] },
          { id: '10', target: 'custody_from', sourcePaths: ['custody_from'], transforms: [] },
          { id: '11', target: 'custody_to', sourcePaths: ['custody_to'], transforms: [] },
          { id: '12', target: 'custody_date', sourcePaths: ['custody_date'], transforms: [] },
        ],
      },
      0
    );

    expect(document.changed_ownership_through?.[0]?.took_place_at?.[0]?._label).toBe('London');
    expect(document.changed_ownership_through?.[0]?.timespan?.begin_of_the_begin).toBe('1924-01-01T00:00:00Z');
    expect(document.moved_by?.[0]?.moved_from?._label).toBe('Gallery 12');
    expect(document.moved_by?.[0]?.moved_to?._label).toBe('Gallery 50');
    expect(document.moved_by?.[0]?.timespan?.begin_of_the_begin).toBe('2022-05-10T00:00:00Z');
    expect(document.changed_custody_through?.[0]?.transferred_custody_from?.[0]?._label).toBe(
      'Department of Britain, Europe and Prehistory'
    );
    expect(document.changed_custody_through?.[0]?.timespan?.begin_of_the_begin).toBe('2023-01-01T00:00:00Z');
    expect(warnings.filter((w) => w.severity === 'error')).toHaveLength(0);
  });

  it('maps WKT/GeoJSON Place.defined_by coordinates, numeric dimensions, and classified acquisition methods', () => {
    const { document, warnings } = mapRecordToLinkedArt(
      {
        id: 'geo-1',
        title: 'Rosetta Stone',
        place: 'Rashid, Egypt',
        coords: '31.4044, 30.4164',
        height: '112.3 cm',
        acq_method: 'Gift',
      },
      {
        schemaVersion: '1.0',
        name: 'Geo & Dimensions Test',
        baseUri: 'https://museum.example.org',
        idTemplate: '{baseUri}/object/{id}',
        entityType: 'HumanMadeObject',
        rules: [
          { id: '1', target: 'id', sourcePaths: ['id'], transforms: [] },
          { id: '2', target: '_label', sourcePaths: ['title'], transforms: [] },
          { id: '3', target: 'production_place', sourcePaths: ['place'], transforms: [] },
          { id: '4', target: 'production_place_coords', sourcePaths: ['coords'], transforms: [] },
          { id: '5', target: 'dimension_height', sourcePaths: ['height'], transforms: [] },
          { id: '6', target: 'acquisition_method', sourcePaths: ['acq_method'], transforms: [] },
        ],
      },
      0
    );

    expect(document.produced_by?.took_place_at?.[0]?.defined_by).toBe('POINT(30.4164 31.4044)');
    expect(document.dimension?.[0]?.value).toBe(112.3);
    expect(document.changed_ownership_through?.[0]?.classified_as?.[0]?.id).toBe(
      'https://vocab.getty.edu/aat/300417637'
    );
    expect(warnings.filter((w) => w.severity === 'error')).toHaveLength(0);
  });
});
