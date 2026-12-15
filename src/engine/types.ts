export const LINKED_ART_CONTEXT = 'https://linked.art/ns/v1/linked-art.json' as const;

export type SourceFormat = 'csv' | 'json' | 'jsonl' | 'xml' | 'schema' | 'api' | 'iiif';

export interface SourceField {
  path: string;
  inferredType: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'date' | 'unknown';
  sampleValues: string[];
  nonEmptyCount: number;
  description?: string;
}

export type TransformStep =
  | { type: 'trim' }
  | { type: 'lowercase' }
  | { type: 'uppercase' }
  | { type: 'split'; delimiter: string }
  | { type: 'join'; delimiter: string }
  | { type: 'prefix'; value: string }
  | { type: 'suffix'; value: string }
  | { type: 'replace'; search: string; replace: string; regex?: boolean }
  | { type: 'date_normalize' }
  | { type: 'lookup'; table: Record<string, string>; fallback?: string }
  | { type: 'uri_template'; template: string };

export type LinkedArtTargetPattern =
  // Identity & Core
  | 'id'
  | '_label'
  | 'title'
  | 'alternate_title'
  | 'accession_number'
  | 'other_identifier'
  | 'equivalent'
  // Classification, Physical & Content
  | 'classification'
  | 'material'
  | 'number_of_parts'
  | 'part_of'
  | 'carries'
  | 'shows'
  | 'depicts'
  | 'dimension_height'
  | 'dimension_width'
  | 'dimension_depth'
  | 'dimension_weight'
  // Statements (referred_to_by)
  | 'dimension_statement'
  | 'materials_statement'
  | 'credit_line'
  | 'description'
  | 'inscription'
  | 'mark_statement'
  | 'condition_statement'
  | 'provenance'
  | 'bibliography'
  | 'rights_statement'
  // Production & Lifecycle
  | 'producer_person'
  | 'producer_group'
  | 'production_date'
  | 'production_place'
  | 'production_place_coords'
  | 'production_technique'
  | 'production_influenced_by'
  | 'destroyed_date'
  // Location, Custody & Rights
  | 'current_owner'
  | 'current_keeper'
  | 'current_location'
  | 'current_location_coords'
  | 'current_permanent_location'
  | 'subject_to_right'
  // Events, Provenance & Sets
  | 'member_of'
  | 'exhibition_name'
  | 'acquisition_source'
  | 'acquisition_recipient'
  | 'acquisition_date'
  | 'acquisition_place'
  | 'acquisition_place_coords'
  | 'acquisition_method'
  | 'move_from'
  | 'move_to'
  | 'move_date'
  | 'move_actor'
  | 'move_type'
  | 'custody_from'
  | 'custody_to'
  | 'custody_date'
  | 'custody_place'
  | 'custody_type'
  | 'encounter_place'
  | 'encounter_place_coords'
  | 'encounter_date'
  | 'encounter_agent'
  // IIIF, Digital & Web
  | 'representation_image'
  | 'iiif_manifest'
  | 'iiif_image_service'
  | 'homepage';

export type TargetPatternGroup =
  | 'Identity & Core'
  | 'Classification, Physical & Content'
  | 'Statements'
  | 'Production & Lifecycle'
  | 'Location, Custody & Rights'
  | 'Events, Provenance & Sets'
  | 'IIIF, Digital & Web';

export interface TargetPatternMeta {
  id: LinkedArtTargetPattern;
  label: string;
  group: TargetPatternGroup;
  description: string;
  supportsMultiValue: boolean;
  defaultAatUri?: string;
  defaultAatLabel?: string;
}

export const TARGET_PATTERN_GROUPS: TargetPatternGroup[] = [
  'Identity & Core',
  'Classification, Physical & Content',
  'Statements',
  'Production & Lifecycle',
  'Location, Custody & Rights',
  'Events, Provenance & Sets',
  'IIIF, Digital & Web',
];

export const TARGET_PATTERNS: TargetPatternMeta[] = [
  // Identity & Core
  {
    id: 'id',
    label: 'Object ID / URI Seed',
    group: 'Identity & Core',
    description: 'Unique record or accession ID used to populate the URI template for `id`.',
    supportsMultiValue: false,
  },
  {
    id: '_label',
    label: 'Primary Label (_label)',
    group: 'Identity & Core',
    description: 'Human-readable display label for the entity.',
    supportsMultiValue: false,
  },
  {
    id: 'title',
    label: 'Primary Title (Name)',
    group: 'Identity & Core',
    description: 'Primary title in `identified_by` as a `Name` (AAT 300404670).',
    supportsMultiValue: true,
    defaultAatUri: 'https://vocab.getty.edu/aat/300404670',
    defaultAatLabel: 'Primary Name',
  },
  {
    id: 'alternate_title',
    label: 'Alternate / Former Title (Name)',
    group: 'Identity & Core',
    description: 'Alternate or former title in `identified_by` (AAT 300404672).',
    supportsMultiValue: true,
    defaultAatUri: 'https://vocab.getty.edu/aat/300404672',
    defaultAatLabel: 'Alternate Name',
  },
  {
    id: 'accession_number',
    label: 'Accession / Inventory Number',
    group: 'Identity & Core',
    description: 'Object accession number in `identified_by` as an `Identifier` (AAT 300312355).',
    supportsMultiValue: false,
    defaultAatUri: 'https://vocab.getty.edu/aat/300312355',
    defaultAatLabel: 'Accession Number',
  },
  {
    id: 'other_identifier',
    label: 'Other Identifier (Catalog / System ID)',
    group: 'Identity & Core',
    description: 'Additional catalog or system identifier in `identified_by` (AAT 300404626).',
    supportsMultiValue: true,
    defaultAatUri: 'https://vocab.getty.edu/aat/300404626',
    defaultAatLabel: 'Identification Number',
  },
  {
    id: 'equivalent',
    label: 'Equivalent External URI (Wikidata / Getty)',
    group: 'Identity & Core',
    description: 'External authority URI in `equivalent` (e.g., Wikidata, ULAN, AAT, TGN).',
    supportsMultiValue: true,
  },

  // Classification, Physical & Content
  {
    id: 'classification',
    label: 'Object Type / Classification (classified_as)',
    group: 'Classification, Physical & Content',
    description: 'Object work type in `classified_as` (supports AAT URI lookup).',
    supportsMultiValue: true,
  },
  {
    id: 'material',
    label: 'Materials / Medium (made_of)',
    group: 'Classification, Physical & Content',
    description: 'Physical materials in `made_of` (supports splitting delimited values).',
    supportsMultiValue: true,
  },
  {
    id: 'dimension_height',
    label: 'Height (Structured Dimension, cm)',
    group: 'Classification, Physical & Content',
    description: 'Numeric height in `dimension` (`Dimension`, AAT 300055644, unit cm).',
    supportsMultiValue: false,
    defaultAatUri: 'https://vocab.getty.edu/aat/300055644',
    defaultAatLabel: 'Height',
  },
  {
    id: 'dimension_width',
    label: 'Width (Structured Dimension, cm)',
    group: 'Classification, Physical & Content',
    description: 'Numeric width in `dimension` (`Dimension`, AAT 300055647, unit cm).',
    supportsMultiValue: false,
    defaultAatUri: 'https://vocab.getty.edu/aat/300055647',
    defaultAatLabel: 'Width',
  },
  {
    id: 'dimension_depth',
    label: 'Depth (Structured Dimension, cm)',
    group: 'Classification, Physical & Content',
    description: 'Numeric depth in `dimension` (`Dimension`, AAT 300072633, unit cm).',
    supportsMultiValue: false,
    defaultAatUri: 'https://vocab.getty.edu/aat/300072633',
    defaultAatLabel: 'Depth',
  },
  {
    id: 'dimension_weight',
    label: 'Weight (Structured Dimension, kg)',
    group: 'Classification, Physical & Content',
    description: 'Numeric weight in `dimension` (`Dimension`, AAT 300056240, unit kg).',
    supportsMultiValue: false,
    defaultAatUri: 'https://vocab.getty.edu/aat/300056240',
    defaultAatLabel: 'Weight',
  },
  {
    id: 'number_of_parts',
    label: 'Number of Parts',
    group: 'Classification, Physical & Content',
    description: 'Integer count of physical parts in `number_of_parts`.',
    supportsMultiValue: false,
  },
  {
    id: 'part_of',
    label: 'Part Of (Parent Object)',
    group: 'Classification, Physical & Content',
    description: 'Parent object URI or label in `part_of` (`HumanMadeObject`).',
    supportsMultiValue: true,
  },
  {
    id: 'carries',
    label: 'Carries Text / Work (carries)',
    group: 'Classification, Physical & Content',
    description: 'Textual or intellectual work carried by the object (`LinguisticObject`).',
    supportsMultiValue: true,
  },
  {
    id: 'shows',
    label: 'Shows Visual Work (shows)',
    group: 'Classification, Physical & Content',
    description: 'Visual work shown on the object (`VisualItem`).',
    supportsMultiValue: true,
  },
  {
    id: 'depicts',
    label: 'Depicts / Subject / Iconography',
    group: 'Classification, Physical & Content',
    description: 'Subject or concept depicted via `shows` → `VisualItem` → `represents`.',
    supportsMultiValue: true,
  },

  // Statements (referred_to_by)
  {
    id: 'dimension_statement',
    label: 'Dimensions Statement',
    group: 'Statements',
    description: 'Descriptive dimensions text in `referred_to_by` (AAT 300435430).',
    supportsMultiValue: false,
    defaultAatUri: 'https://vocab.getty.edu/aat/300435430',
    defaultAatLabel: 'Dimensions Statement',
  },
  {
    id: 'materials_statement',
    label: 'Materials / Medium Statement',
    group: 'Statements',
    description: 'Descriptive medium text in `referred_to_by` (AAT 300435429).',
    supportsMultiValue: false,
    defaultAatUri: 'https://vocab.getty.edu/aat/300435429',
    defaultAatLabel: 'Material Statement',
  },
  {
    id: 'credit_line',
    label: 'Credit Line / Acknowledgment',
    group: 'Statements',
    description: 'Acknowledgment / credit line in `referred_to_by` (AAT 300026687).',
    supportsMultiValue: false,
    defaultAatUri: 'https://vocab.getty.edu/aat/300026687',
    defaultAatLabel: 'Credit Line',
  },
  {
    id: 'description',
    label: 'Description / Physical Note',
    group: 'Statements',
    description: 'General description in `referred_to_by` (AAT 300435416).',
    supportsMultiValue: true,
    defaultAatUri: 'https://vocab.getty.edu/aat/300435416',
    defaultAatLabel: 'Description',
  },
  {
    id: 'inscription',
    label: 'Inscription',
    group: 'Statements',
    description: 'Inscriptions transcription in `referred_to_by` (AAT 300435414).',
    supportsMultiValue: true,
    defaultAatUri: 'https://vocab.getty.edu/aat/300435414',
    defaultAatLabel: 'Inscription',
  },
  {
    id: 'mark_statement',
    label: 'Marks / Signatures / Stamps',
    group: 'Statements',
    description: 'Physical marks or stamps note in `referred_to_by` (AAT 300435415).',
    supportsMultiValue: true,
    defaultAatUri: 'https://vocab.getty.edu/aat/300435415',
    defaultAatLabel: 'Mark',
  },
  {
    id: 'condition_statement',
    label: 'Condition Statement',
    group: 'Statements',
    description: 'Conservation/condition note in `referred_to_by` (AAT 300435425).',
    supportsMultiValue: false,
    defaultAatUri: 'https://vocab.getty.edu/aat/300435425',
    defaultAatLabel: 'Condition Statement',
  },
  {
    id: 'provenance',
    label: 'Provenance Statement',
    group: 'Statements',
    description: 'Ownership history text in `referred_to_by` (AAT 300055863).',
    supportsMultiValue: false,
    defaultAatUri: 'https://vocab.getty.edu/aat/300055863',
    defaultAatLabel: 'Provenance',
  },
  {
    id: 'bibliography',
    label: 'Bibliography / Citation',
    group: 'Statements',
    description: 'Published reference in `referred_to_by` (AAT 300026497).',
    supportsMultiValue: true,
    defaultAatUri: 'https://vocab.getty.edu/aat/300026497',
    defaultAatLabel: 'Bibliography',
  },
  {
    id: 'rights_statement',
    label: 'Rights / Copyright Statement Text',
    group: 'Statements',
    description: 'Human-readable rights note in `referred_to_by` (AAT 300435434).',
    supportsMultiValue: false,
    defaultAatUri: 'https://vocab.getty.edu/aat/300435434',
    defaultAatLabel: 'Rights Statement',
  },

  // Production & Lifecycle
  {
    id: 'producer_person',
    label: 'Creator / Artist (Person)',
    group: 'Production & Lifecycle',
    description: 'Person agent in `produced_by.carried_out_by`.',
    supportsMultiValue: true,
  },
  {
    id: 'producer_group',
    label: 'Creator / Workshop / Culture (Group)',
    group: 'Production & Lifecycle',
    description: 'Group, culture, or workshop in `produced_by.carried_out_by`.',
    supportsMultiValue: true,
  },
  {
    id: 'production_date',
    label: 'Production Date (TimeSpan)',
    group: 'Production & Lifecycle',
    description: 'Date expression in `produced_by.timespan` with ISO range parsing.',
    supportsMultiValue: false,
  },
  {
    id: 'production_place',
    label: 'Production Place',
    group: 'Production & Lifecycle',
    description: 'Geographic origin in `produced_by.took_place_at`.',
    supportsMultiValue: true,
  },
  {
    id: 'production_place_coords',
    label: 'Production Place Coordinates (WKT / GeoJSON)',
    group: 'Production & Lifecycle',
    description: 'WKT (`POINT(lon lat)`), GeoJSON, or `lat, lon` in `produced_by.took_place_at[].defined_by`.',
    supportsMultiValue: false,
  },
  {
    id: 'production_technique',
    label: 'Production Technique',
    group: 'Production & Lifecycle',
    description: 'Technique or process in `produced_by.technique` (`Type`).',
    supportsMultiValue: true,
  },
  {
    id: 'production_influenced_by',
    label: 'Influenced By (Style / Artist / Work)',
    group: 'Production & Lifecycle',
    description: 'Influence reference in `produced_by.influenced_by`.',
    supportsMultiValue: true,
  },
  {
    id: 'destroyed_date',
    label: 'Destruction Date (destroyed_by)',
    group: 'Production & Lifecycle',
    description: 'Destruction event date in `destroyed_by.timespan`.',
    supportsMultiValue: false,
  },

  // Location, Custody & Rights
  {
    id: 'current_owner',
    label: 'Current Owner / Institution',
    group: 'Location, Custody & Rights',
    description: 'Legal owner in `current_owner` (`Group`).',
    supportsMultiValue: false,
  },
  {
    id: 'current_keeper',
    label: 'Current Keeper / Department',
    group: 'Location, Custody & Rights',
    description: 'Custodial department or keeper in `current_keeper` (`Group`).',
    supportsMultiValue: false,
  },
  {
    id: 'current_location',
    label: 'Current Location / Gallery',
    group: 'Location, Custody & Rights',
    description: 'Current gallery, room, or storage in `current_location` (`Place`).',
    supportsMultiValue: false,
  },
  {
    id: 'current_location_coords',
    label: 'Current Location Coordinates (WKT / GeoJSON)',
    group: 'Location, Custody & Rights',
    description: 'WKT (`POINT(lon lat)`), GeoJSON, or `lat, lon` in `current_location.defined_by`.',
    supportsMultiValue: false,
  },
  {
    id: 'current_permanent_location',
    label: 'Permanent / Home Location',
    group: 'Location, Custody & Rights',
    description: 'Permanent holding location in `current_permanent_location` (`Place`).',
    supportsMultiValue: false,
  },
  {
    id: 'subject_to_right',
    label: 'Rights / License URI (subject_to)',
    group: 'Location, Custody & Rights',
    description: 'Structured `Right` in `subject_to` (e.g., CC0 or RightsStatements.org URI).',
    supportsMultiValue: true,
  },

  // Events, Provenance & Sets
  {
    id: 'member_of',
    label: 'Collection / Curated Set (member_of)',
    group: 'Events, Provenance & Sets',
    description: 'Collection or grouping in `member_of` (`Set`).',
    supportsMultiValue: true,
  },
  {
    id: 'exhibition_name',
    label: 'Exhibition (Set classified as Exhibition)',
    group: 'Events, Provenance & Sets',
    description: 'Exhibition grouping in `member_of` (`Set`, AAT 300054766).',
    supportsMultiValue: true,
    defaultAatUri: 'https://vocab.getty.edu/aat/300054766',
    defaultAatLabel: 'Exhibition',
  },
  {
    id: 'acquisition_source',
    label: 'Acquisition Source / Donor',
    group: 'Events, Provenance & Sets',
    description: 'Previous owner or donor in `changed_ownership_through.transferred_title_from`.',
    supportsMultiValue: true,
  },
  {
    id: 'acquisition_recipient',
    label: 'Acquisition Recipient',
    group: 'Events, Provenance & Sets',
    description: 'Receiving institution/agent in `changed_ownership_through.transferred_title_to`.',
    supportsMultiValue: true,
  },
  {
    id: 'acquisition_date',
    label: 'Acquisition Date (ISO TimeSpan)',
    group: 'Events, Provenance & Sets',
    description: 'Date of acquisition in `changed_ownership_through.timespan` with ISO-8601 bounds.',
    supportsMultiValue: false,
  },
  {
    id: 'acquisition_place',
    label: 'Acquisition Place (took_place_at)',
    group: 'Events, Provenance & Sets',
    description: 'Location of ownership transfer in `changed_ownership_through.took_place_at`.',
    supportsMultiValue: true,
  },
  {
    id: 'acquisition_place_coords',
    label: 'Acquisition Place Coordinates (WKT / GeoJSON)',
    group: 'Events, Provenance & Sets',
    description: 'WKT (`POINT(lon lat)`), GeoJSON, or `lat, lon` in `changed_ownership_through.took_place_at[].defined_by`.',
    supportsMultiValue: false,
  },
  {
    id: 'acquisition_method',
    label: 'Acquisition Method (Gift / Purchase / Bequest)',
    group: 'Events, Provenance & Sets',
    description: 'Acquisition type in `changed_ownership_through.classified_as`.',
    supportsMultiValue: false,
  },
  {
    id: 'move_from',
    label: 'Move From Location (Move.moved_from)',
    group: 'Events, Provenance & Sets',
    description: 'Origin location of a `Move` event in `moved_by.moved_from` (`Place`).',
    supportsMultiValue: false,
  },
  {
    id: 'move_to',
    label: 'Move To Location (Move.moved_to)',
    group: 'Events, Provenance & Sets',
    description: 'Destination location of a `Move` event in `moved_by.moved_to` (`Place`).',
    supportsMultiValue: false,
  },
  {
    id: 'move_date',
    label: 'Move Date (Move.timespan)',
    group: 'Events, Provenance & Sets',
    description: 'Date of `Move` event in `moved_by.timespan` with ISO-8601 bounds.',
    supportsMultiValue: false,
  },
  {
    id: 'move_actor',
    label: 'Move Actor (Move.carried_out_by)',
    group: 'Events, Provenance & Sets',
    description: 'Agent/institution responsible for the `Move` event.',
    supportsMultiValue: true,
  },
  {
    id: 'move_type',
    label: 'Move Event Type (Move.classified_as)',
    group: 'Events, Provenance & Sets',
    description: 'Classification term for `Move` event (e.g., loan, exhibition transfer).',
    supportsMultiValue: false,
  },
  {
    id: 'custody_from',
    label: 'Custody Transferred From (TransferOfCustody)',
    group: 'Events, Provenance & Sets',
    description: 'Previous custodian in `changed_custody_through.transferred_custody_from`.',
    supportsMultiValue: true,
  },
  {
    id: 'custody_to',
    label: 'Custody Transferred To (TransferOfCustody)',
    group: 'Events, Provenance & Sets',
    description: 'Receiving custodian in `changed_custody_through.transferred_custody_to`.',
    supportsMultiValue: true,
  },
  {
    id: 'custody_date',
    label: 'Custody Transfer Date (ISO TimeSpan)',
    group: 'Events, Provenance & Sets',
    description: 'Date of custody transfer in `changed_custody_through.timespan`.',
    supportsMultiValue: false,
  },
  {
    id: 'custody_place',
    label: 'Custody Transfer Place (took_place_at)',
    group: 'Events, Provenance & Sets',
    description: 'Location of custody transfer in `changed_custody_through.took_place_at`.',
    supportsMultiValue: true,
  },
  {
    id: 'custody_type',
    label: 'Custody Transfer Type (classified_as)',
    group: 'Events, Provenance & Sets',
    description: 'Classification term for `TransferOfCustody` (e.g., long-term loan, deposit).',
    supportsMultiValue: false,
  },
  {
    id: 'encounter_place',
    label: 'Findspot / Discovery Place',
    group: 'Events, Provenance & Sets',
    description: 'Excavation or discovery location in `encountered_by.took_place_at`.',
    supportsMultiValue: true,
  },
  {
    id: 'encounter_place_coords',
    label: 'Findspot Coordinates (WKT / GeoJSON)',
    group: 'Events, Provenance & Sets',
    description: 'WKT (`POINT(lon lat)`), GeoJSON, or `lat, lon` in `encountered_by.took_place_at[].defined_by`.',
    supportsMultiValue: false,
  },
  {
    id: 'encounter_date',
    label: 'Discovery / Encounter Date',
    group: 'Events, Provenance & Sets',
    description: 'Date of excavation or encounter in `encountered_by.timespan`.',
    supportsMultiValue: false,
  },
  {
    id: 'encounter_agent',
    label: 'Excavator / Finder (encountered_by)',
    group: 'Events, Provenance & Sets',
    description: 'Person or expedition in `encountered_by.carried_out_by`.',
    supportsMultiValue: true,
  },

  // IIIF, Digital & Web
  {
    id: 'representation_image',
    label: 'Image / Representation URL',
    group: 'IIIF, Digital & Web',
    description: 'Digital image URI in `representation` (`VisualItem`).',
    supportsMultiValue: true,
  },
  {
    id: 'iiif_manifest',
    label: 'IIIF Presentation Manifest URL',
    group: 'IIIF, Digital & Web',
    description: 'Links a IIIF Manifest in `subject_of` (`DigitalObject`) per Linked Art IIIF profile.',
    supportsMultiValue: false,
  },
  {
    id: 'iiif_image_service',
    label: 'IIIF Image API Service URL',
    group: 'IIIF, Digital & Web',
    description: 'Links a IIIF Image service in `representation` → `digitally_shown_by`.',
    supportsMultiValue: true,
  },
  {
    id: 'homepage',
    label: 'Web Page / Catalog URL (subject_of)',
    group: 'IIIF, Digital & Web',
    description: 'Online catalog web page in `subject_of` (`LinguisticObject`, AAT 300264578).',
    supportsMultiValue: true,
    defaultAatUri: 'https://vocab.getty.edu/aat/300264578',
    defaultAatLabel: 'Web Page',
  },
];

export interface FieldMappingRule {
  id: string;
  target: LinkedArtTargetPattern;
  sourcePaths: string[];
  idSourcePath?: string;
  idUriTemplate?: string;
  combineDelimiter?: string;
  fallbackValue?: string;
  required?: boolean;
  multiValue?: boolean;
  splitDelimiter?: string;
  transforms: TransformStep[];
  aatUri?: string;
  aatLabel?: string;
  notes?: string;
}

export type PaginationStrategy = 'none' | 'page' | 'offset' | 'cursor';

export interface ApiConnectionMetadata {
  url: string;
  method: 'GET' | 'POST';
  rootPath: string;
  paginationStrategy: PaginationStrategy;
  pageParam?: string;
  pageSizeParam?: string;
  pageSize?: number;
  offsetParam?: string;
  limitParam?: string;
  cursorParam?: string;
  nextCursorPath?: string;
  maxPages?: number;
  delayMs?: number;
  queryParams: Array<{ key: string; value: string }>;
  authPlaceholder?: {
    type: 'none' | 'bearer' | 'api_key';
    headerName?: string;
    note?: string;
  };
}

export interface ApiRuntimeSecrets {
  bearerToken?: string;
  apiKey?: string;
  customHeaders?: Array<{ key: string; value: string }>;
}

export type LinkedArtEntityType =
  | 'HumanMadeObject'
  | 'Person'
  | 'Group'
  | 'Place'
  | 'Activity'
  | 'Set'
  | 'LinguisticObject'
  | 'VisualItem'
  | 'DigitalObject'
  | 'Type';

export interface MappingConfig {
  schemaVersion: '1.0';
  name: string;
  description?: string;
  sourceFormat?: SourceFormat;
  baseUri: string;
  idTemplate: string;
  entityType: LinkedArtEntityType;
  xmlItemTag?: string;
  rules: FieldMappingRule[];
  apiConfig?: ApiConnectionMetadata;
  createdAt?: string;
  updatedAt?: string;
}

// --- Linked Art JSON-LD Target Model ---

export interface LinkedArtTypeRef {
  id?: string;
  type: 'Type';
  _label: string;
}

export interface LinkedArtMaterialRef {
  id?: string;
  type: 'Material';
  _label: string;
}

export interface LinkedArtIdentifier {
  type: 'Name' | 'Identifier';
  content: string;
  classified_as?: LinkedArtTypeRef[];
}

export interface LinkedArtLinguisticObject {
  type: 'LinguisticObject';
  content: string;
  classified_as?: LinkedArtTypeRef[];
}

export interface LinkedArtAgent {
  id?: string;
  type: 'Person' | 'Group';
  _label: string;
}

export interface LinkedArtPlace {
  id?: string;
  type: 'Place';
  _label: string;
  defined_by?: string;
}

export interface LinkedArtTimeSpan {
  type: 'TimeSpan';
  identified_by?: Array<{
    type: 'Name';
    content: string;
  }>;
  begin_of_the_begin?: string;
  end_of_the_end?: string;
}

export interface LinkedArtProduction {
  type: 'Production';
  carried_out_by?: LinkedArtAgent[];
  took_place_at?: LinkedArtPlace[];
  timespan?: LinkedArtTimeSpan;
  technique?: LinkedArtTypeRef[];
  influenced_by?: Array<{ id?: string; type: 'HumanMadeObject'; _label: string }>;
}

export interface LinkedArtDimension {
  type: 'Dimension';
  value: number;
  unit: { id: string; type: 'MeasurementUnit'; _label: string };
  classified_as?: LinkedArtTypeRef[];
}

export interface LinkedArtRight {
  type: 'Right';
  classified_as?: LinkedArtTypeRef[];
}

export interface LinkedArtDigitalObject {
  id?: string;
  type: 'DigitalObject';
  _label?: string;
  format?: string;
  conforms_to?: Array<{ id: string; type: 'InformationObject' }>;
  access_point?: Array<{ id: string; type: 'DigitalObject' }>;
}

export interface LinkedArtVisualItem {
  id?: string;
  type: 'VisualItem';
  _label?: string;
  represents?: Array<{ id?: string; type: 'Type'; _label: string }>;
  digitally_shown_by?: LinkedArtDigitalObject[];
}

export interface LinkedArtSet {
  id?: string;
  type: 'Set';
  _label: string;
  classified_as?: LinkedArtTypeRef[];
}

export interface LinkedArtAcquisition {
  type: 'Acquisition';
  classified_as?: LinkedArtTypeRef[];
  transferred_title_from?: LinkedArtAgent[];
  transferred_title_to?: LinkedArtAgent[];
  took_place_at?: LinkedArtPlace[];
  timespan?: LinkedArtTimeSpan;
}

export interface LinkedArtMove {
  type: 'Move';
  classified_as?: LinkedArtTypeRef[];
  moved_from?: LinkedArtPlace;
  moved_to?: LinkedArtPlace;
  carried_out_by?: LinkedArtAgent[];
  timespan?: LinkedArtTimeSpan;
}

export interface LinkedArtTransferOfCustody {
  type: 'TransferOfCustody';
  classified_as?: LinkedArtTypeRef[];
  transferred_custody_from?: LinkedArtAgent[];
  transferred_custody_to?: LinkedArtAgent[];
  took_place_at?: LinkedArtPlace[];
  timespan?: LinkedArtTimeSpan;
}

export interface LinkedArtEncounter {
  type: 'Encounter';
  carried_out_by?: LinkedArtAgent[];
  took_place_at?: LinkedArtPlace[];
  timespan?: LinkedArtTimeSpan;
}

export interface LinkedArtDestruction {
  type: 'Destruction';
  timespan?: LinkedArtTimeSpan;
}

export interface LinkedArtSubjectOf {
  id?: string;
  type: 'DigitalObject' | 'LinguisticObject';
  _label?: string;
  format?: string;
  classified_as?: LinkedArtTypeRef[];
  conforms_to?: Array<{ id: string; type: 'InformationObject' }>;
  digitally_carried_by?: LinkedArtDigitalObject[];
}

export interface LinkedArtObject {
  '@context': typeof LINKED_ART_CONTEXT;
  id: string;
  type: LinkedArtEntityType;
  _label: string;
  equivalent?: Array<{ id: string; type: LinkedArtEntityType }>;
  identified_by?: LinkedArtIdentifier[];
  classified_as?: LinkedArtTypeRef[];
  made_of?: LinkedArtMaterialRef[];
  dimension?: LinkedArtDimension[];
  number_of_parts?: number;
  part_of?: Array<{ id?: string; type: 'HumanMadeObject'; _label: string }>;
  carries?: Array<{ type: 'LinguisticObject'; _label: string }>;
  shows?: LinkedArtVisualItem[];
  referred_to_by?: LinkedArtLinguisticObject[];
  produced_by?: LinkedArtProduction;
  destroyed_by?: LinkedArtDestruction;
  current_owner?: LinkedArtAgent[];
  current_keeper?: LinkedArtAgent[];
  current_location?: LinkedArtPlace;
  current_permanent_location?: LinkedArtPlace;
  subject_to?: LinkedArtRight[];
  member_of?: LinkedArtSet[];
  changed_ownership_through?: LinkedArtAcquisition[];
  changed_custody_through?: LinkedArtTransferOfCustody[];
  moved_by?: LinkedArtMove[];
  encountered_by?: LinkedArtEncounter[];
  subject_of?: LinkedArtSubjectOf[];
  representation?: LinkedArtVisualItem[];
}

export interface ValidationWarning {
  severity: 'error' | 'warning';
  code: string;
  field?: string;
  message: string;
  recordIndex?: number;
}

export interface MappingResult {
  document: LinkedArtObject;
  warnings: ValidationWarning[];
}

export interface BatchSummary {
  totalRecords: number;
  processedRecords: number;
  validRecords: number;
  recordsWithWarnings: number;
  recordsWithErrors: number;
  errorCount: number;
  warningCount: number;
  durationMs: number;
  cancelled: boolean;
  warningsSample: ValidationWarning[];
}
