import type { MappingConfig, SourceFormat } from '../engine/types';
import metSample50Csv from './met-sample-50.csv?raw';
import cmaSample50Csv from './cma-sample-50.csv?raw';
import smgSample50Csv from './smg-sample-50.csv?raw';
import ngaSample50Csv from './nga-sample-50.csv?raw';

export interface SamplePreset {
  id: string;
  name: string;
  format: SourceFormat;
  badge: string;
  description: string;
  rawData?: string;
  mapping: MappingConfig;
}

export const SAMPLE_MUSEUM_CSV = `object_id,accession_number,title,object_type,materials,artist_name,production_date,production_place,dimensions,credit_line,description,image_url
1001,1984.12.1,"Still Life with Quinces and Lemons",Painting,"oil paint|canvas","Clara Peeters","1621","Antwerp, Belgium","45.5 x 62.2 cm (17 15/16 x 24 1/2 in.)","Gift of the Friends of European Art","Tabletop still life depicting citrus fruits and pewter vessels against a dark ground.","https://images.example.org/iiif/1001/full/max/0/default.jpg"
1002,1992.45.3,"Edo Period Tea Caddy (Chaire)",Ceramic,"stoneware|iron glaze|ivory lid","Unknown Kyoto Potter","ca. 1780","Kyoto, Japan","H. 8.4 cm, Diam. 6.1 cm","Purchase, Asian Art Acquisition Fund","Glazed stoneware tea container with rich dark brown drip glaze.","https://images.example.org/iiif/1002/full/max/0/default.jpg"
1003,2005.8.14,"Harbor at Dusk",Print,"ink|wove paper","James McNeill Whistler","1879-1880","Venice, Italy","Plate: 20.1 x 29.4 cm; Sheet: 24.5 x 33.8 cm","Bequest of Margaret L. Vance","Etching and drypoint showing Venetian lagoon silhouettes at twilight.","https://images.example.org/iiif/1003/full/max/0/default.jpg"
1004,1971.3.9,"Ceremonial Bronze Vessel (Ding)",Sculpture,"bronze","Shang Dynasty Workshop","12th century","Anyang, China","H. 23.8 cm, W. 18.2 cm","Gift of Dr. Arthur Chen","Tripod ritual vessel cast with taotie mask motifs.","https://images.example.org/iiif/1004/full/max/0/default.jpg"
1005,2018.104.2,"Untitled (Geometric Study IV)",Drawing,"graphite|gouache|rag paper","Anni Albers","1940s","Black Mountain, North Carolina","31.0 x 24.0 cm","Museum Purchase, Modern Works on Paper Fund","Preliminary textile design study in ochre, slate blue, and graphite.","https://images.example.org/iiif/1005/full/max/0/default.jpg"`;

export const SAMPLE_NESTED_JSON = JSON.stringify(
  {
    meta: { institution: 'Metropolitan Archive Demo', total: 3 },
    items: [
      {
        id: 'obj-901',
        inventoryNumber: '2014.77.1',
        record: {
          title: 'Portrait of a Scholar',
          classification: 'Painting',
          summary: 'Three-quarter length portrait in dark velvet robes.',
        },
        creators: [{ name: 'Sofonisba Anguissola', role: 'Painter' }],
        production: {
          dateDisplay: 'ca. 1558',
          place: 'Cremona, Italy',
        },
        materials: ['oil paint', 'linen canvas'],
        measurements: '98.4 x 76.2 cm',
        credit: 'Acquired through the Renaissance Art Endowment',
      },
      {
        id: 'obj-902',
        inventoryNumber: '1965.21.4',
        record: {
          title: 'Navajo Chief Blanket (Second Phase)',
          classification: 'Textile',
          summary: 'Handspun wool blanket with terraced indigo and cochineal bands.',
        },
        creators: [{ name: 'Diné (Navajo) Weaver', role: 'Weaver' }],
        production: {
          dateDisplay: '1855-1865',
          place: 'American Southwest',
        },
        materials: ['wool', 'indigo dye', 'cochineal dye'],
        measurements: '142.0 x 183.0 cm',
        credit: 'Gift of the Textiles Committee',
      },
    ],
  },
  null,
  2
);

export const SAMPLE_LIDO_XML = `<?xml version="1.0" encoding="UTF-8"?>
<lido:lidoWrap xmlns:lido="http://www.lido-schema.org">
  <lido:lido>
    <lido:lidoRecID>lido-401</lido:lidoRecID>
    <lido:descriptiveMetadata>
      <lido:objectClassificationWrap>
        <lido:objectWorkTypeWrap>
          <lido:objectWorkType>
            <lido:term>Photograph</lido:term>
          </lido:objectWorkType>
        </lido:objectWorkTypeWrap>
      </lido:objectClassificationWrap>
      <lido:objectIdentificationWrap>
        <lido:titleWrap>
          <lido:titleSet>
            <lido:appellationValue>Moonrise over the Sierra</lido:appellationValue>
          </lido:titleSet>
        </lido:titleWrap>
        <lido:repositoryWrap>
          <lido:repositorySet>
            <lido:workID>PH.1988.14</lido:workID>
          </lido:repositorySet>
        </lido:repositoryWrap>
        <lido:objectMeasurementsWrap>
          <lido:objectMeasurementsSet>
            <lido:displayObjectMeasurements>39.4 x 49.5 cm (gelatin silver print)</lido:displayObjectMeasurements>
          </lido:objectMeasurementsSet>
        </lido:objectMeasurementsWrap>
      </lido:objectIdentificationWrap>
      <lido:eventWrap>
        <lido:eventSet>
          <lido:event>
            <lido:eventActor>
              <lido:displayActorInRole>Ansel Adams</lido:displayActorInRole>
            </lido:eventActor>
            <lido:eventDate>
              <lido:displayDate>1944</lido:displayDate>
            </lido:eventDate>
            <lido:eventPlace>
              <lido:displayPlace>Yosemite, California</lido:displayPlace>
            </lido:eventPlace>
          </lido:event>
        </lido:eventSet>
      </lido:eventWrap>
    </lido:descriptiveMetadata>
  </lido:lido>
</lido:lidoWrap>`;

export const SAMPLE_JSON_SCHEMA = JSON.stringify(
  {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'Museum Collection Export Schema',
    type: 'object',
    properties: {
      catalog_id: { type: 'string', example: 'CAT-2025-001', description: 'Unique system ID' },
      accession_no: { type: 'string', example: '2025.14.2', description: 'Museum accession number' },
      primary_title: { type: 'string', example: 'Landscape with Cypresses', description: 'Display title' },
      work_type: { type: 'string', example: 'Painting', description: 'Object classification' },
      medium_list: { type: 'string', example: 'oil paint; canvas', description: 'Semicolon-delimited materials' },
      creator_name: { type: 'string', example: 'Vincent van Gogh', description: 'Artist full name' },
      date_created: { type: 'string', example: '1889', description: 'Creation date expression' },
      origin_place: { type: 'string', example: 'Saint-Rémy-de-Provence, France', description: 'Place of production' },
      dimensions_text: { type: 'string', example: '73.0 x 93.4 cm', description: 'Physical dimensions' },
      credit_line: { type: 'string', example: 'Purchase, Museum Endowment', description: 'Credit line' },
    },
  },
  null,
  2
);

export const TMS_CSV_MAPPING: MappingConfig = {
  schemaVersion: '1.0',
  name: 'TMS Museum CSV -> Linked Art',
  description: 'Maps standard museum CSV exports with pipe-delimited materials and AAT classification lookups.',
  sourceFormat: 'csv',
  baseUri: 'https://collection.example.org',
  idTemplate: '{baseUri}/object/{id}',
  entityType: 'HumanMadeObject',
  rules: [
    { id: 'r1', target: 'id', sourcePaths: ['object_id'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'r2', target: '_label', sourcePaths: ['title'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'r3', target: 'title', sourcePaths: ['title'], transforms: [{ type: 'trim' }] },
    { id: 'r4', target: 'accession_number', sourcePaths: ['accession_number'], transforms: [{ type: 'trim' }] },
    {
      id: 'r5',
      target: 'classification',
      sourcePaths: ['object_type'],
      transforms: [
        { type: 'trim' },
        {
          type: 'lookup',
          table: {
            painting: 'https://vocab.getty.edu/aat/300033618',
            ceramic: 'https://vocab.getty.edu/aat/300151343',
            print: 'https://vocab.getty.edu/aat/300041273',
            sculpture: 'https://vocab.getty.edu/aat/300047090',
            drawing: 'https://vocab.getty.edu/aat/300033973',
          },
        },
      ],
    },
    {
      id: 'r6',
      target: 'material',
      sourcePaths: ['materials'],
      multiValue: true,
      splitDelimiter: '|',
      transforms: [{ type: 'trim' }],
    },
    { id: 'r7', target: 'producer_person', sourcePaths: ['artist_name'], transforms: [{ type: 'trim' }] },
    { id: 'r8', target: 'production_date', sourcePaths: ['production_date'], transforms: [{ type: 'trim' }] },
    { id: 'r9', target: 'production_place', sourcePaths: ['production_place'], transforms: [{ type: 'trim' }] },
    { id: 'r10', target: 'dimension_statement', sourcePaths: ['dimensions'], transforms: [{ type: 'trim' }] },
    { id: 'r11', target: 'credit_line', sourcePaths: ['credit_line'], transforms: [{ type: 'trim' }] },
    { id: 'r12', target: 'description', sourcePaths: ['description'], transforms: [{ type: 'trim' }] },
    { id: 'r13', target: 'representation_image', sourcePaths: ['image_url'], transforms: [{ type: 'trim' }] },
  ],
};

export const NESTED_JSON_MAPPING: MappingConfig = {
  schemaVersion: '1.0',
  name: 'Nested Museum JSON -> Linked Art',
  description: 'Demonstrates dot/bracket path extraction (`record.title`, `creators[0].name`, `materials`).',
  sourceFormat: 'json',
  baseUri: 'https://collection.example.org',
  idTemplate: '{baseUri}/object/{id}',
  entityType: 'HumanMadeObject',
  rules: [
    { id: 'j1', target: 'id', sourcePaths: ['id'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'j2', target: '_label', sourcePaths: ['record.title'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'j3', target: 'title', sourcePaths: ['record.title'], transforms: [{ type: 'trim' }] },
    { id: 'j4', target: 'accession_number', sourcePaths: ['inventoryNumber'], transforms: [{ type: 'trim' }] },
    { id: 'j5', target: 'classification', sourcePaths: ['record.classification'], transforms: [{ type: 'trim' }] },
    { id: 'j6', target: 'material', sourcePaths: ['materials'], multiValue: true, transforms: [{ type: 'trim' }] },
    { id: 'j7', target: 'producer_person', sourcePaths: ['creators[].name'], multiValue: true, transforms: [{ type: 'trim' }] },
    { id: 'j8', target: 'production_date', sourcePaths: ['production.dateDisplay'], transforms: [{ type: 'trim' }] },
    { id: 'j9', target: 'production_place', sourcePaths: ['production.place'], transforms: [{ type: 'trim' }] },
    { id: 'j10', target: 'dimension_statement', sourcePaths: ['measurements'], transforms: [{ type: 'trim' }] },
    { id: 'j11', target: 'credit_line', sourcePaths: ['credit'], transforms: [{ type: 'trim' }] },
    { id: 'j12', target: 'description', sourcePaths: ['record.summary'], transforms: [{ type: 'trim' }] },
  ],
};

export const LIDO_XML_MAPPING: MappingConfig = {
  schemaVersion: '1.0',
  name: 'LIDO XML -> Linked Art',
  description: 'Maps LIDO XML repeating `lido:lido` nodes to Linked Art HumanMadeObject.',
  sourceFormat: 'xml',
  xmlItemTag: 'lido:lido',
  baseUri: 'https://collection.example.org',
  idTemplate: '{baseUri}/object/{id}',
  entityType: 'HumanMadeObject',
  rules: [
    { id: 'x1', target: 'id', sourcePaths: ['lido:lidoRecID'], required: true, transforms: [{ type: 'trim' }] },
    {
      id: 'x2',
      target: '_label',
      sourcePaths: ['lido:descriptiveMetadata.lido:objectIdentificationWrap.lido:titleWrap.lido:titleSet.lido:appellationValue'],
      required: true,
      transforms: [{ type: 'trim' }],
    },
    {
      id: 'x3',
      target: 'title',
      sourcePaths: ['lido:descriptiveMetadata.lido:objectIdentificationWrap.lido:titleWrap.lido:titleSet.lido:appellationValue'],
      transforms: [{ type: 'trim' }],
    },
    {
      id: 'x4',
      target: 'accession_number',
      sourcePaths: ['lido:descriptiveMetadata.lido:objectIdentificationWrap.lido:repositoryWrap.lido:repositorySet.lido:workID'],
      transforms: [{ type: 'trim' }],
    },
    {
      id: 'x5',
      target: 'classification',
      sourcePaths: ['lido:descriptiveMetadata.lido:objectClassificationWrap.lido:objectWorkTypeWrap.lido:objectWorkType.lido:term'],
      transforms: [{ type: 'trim' }],
    },
    {
      id: 'x6',
      target: 'producer_person',
      sourcePaths: ['lido:descriptiveMetadata.lido:eventWrap.lido:eventSet.lido:event.lido:eventActor.lido:displayActorInRole'],
      transforms: [{ type: 'trim' }],
    },
    {
      id: 'x7',
      target: 'production_date',
      sourcePaths: ['lido:descriptiveMetadata.lido:eventWrap.lido:eventSet.lido:event.lido:eventDate.lido:displayDate'],
      transforms: [{ type: 'trim' }],
    },
    {
      id: 'x8',
      target: 'production_place',
      sourcePaths: ['lido:descriptiveMetadata.lido:eventWrap.lido:eventSet.lido:event.lido:eventPlace.lido:displayPlace'],
      transforms: [{ type: 'trim' }],
    },
    {
      id: 'x9',
      target: 'dimension_statement',
      sourcePaths: ['lido:descriptiveMetadata.lido:objectIdentificationWrap.lido:objectMeasurementsWrap.lido:objectMeasurementsSet.lido:displayObjectMeasurements'],
      transforms: [{ type: 'trim' }],
    },
  ],
};

export const VAM_API_MAPPING: MappingConfig = {
  schemaVersion: '1.0',
  name: 'Victoria & Albert Museum API v2 -> Linked Art',
  description: 'Live CORS-enabled public museum API (api.vam.ac.uk) with IIIF Manifests, Image API & gallery locations.',
  sourceFormat: 'api',
  baseUri: 'https://collections.vam.ac.uk/item',
  idTemplate: '{baseUri}/{id}',
  entityType: 'HumanMadeObject',
  apiConfig: {
    url: 'https://api.vam.ac.uk/v2/objects/search',
    method: 'GET',
    rootPath: 'records',
    paginationStrategy: 'page',
    pageParam: 'page',
    pageSizeParam: 'page_size',
    pageSize: 10,
    maxPages: 2,
    delayMs: 250,
    queryParams: [{ key: 'images_exist', value: '1' }],
    authPlaceholder: { type: 'none' },
  },
  rules: [
    { id: 'v1', target: 'id', sourcePaths: ['systemNumber'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'v2', target: '_label', sourcePaths: ['_primaryTitle', 'objectType'], combineDelimiter: ' — ', required: true, transforms: [{ type: 'trim' }] },
    { id: 'v3', target: 'title', sourcePaths: ['_primaryTitle'], transforms: [{ type: 'trim' }] },
    { id: 'v4', target: 'accession_number', sourcePaths: ['accessionNumber'], transforms: [{ type: 'trim' }] },
    { id: 'v5', target: 'classification', sourcePaths: ['objectType'], transforms: [{ type: 'trim' }] },
    { id: 'v6', target: 'producer_person', sourcePaths: ['_primaryMaker.name'], transforms: [{ type: 'trim' }] },
    { id: 'v7', target: 'production_date', sourcePaths: ['_primaryDate'], transforms: [{ type: 'trim' }] },
    { id: 'v8', target: 'production_place', sourcePaths: ['_primaryPlace'], transforms: [{ type: 'trim' }] },
    {
      id: 'v9',
      target: 'current_location',
      sourcePaths: ['_currentLocation.displayName'],
      idSourcePath: '_currentLocation.id',
      idUriTemplate: 'https://collections.vam.ac.uk/place/{id}',
      transforms: [{ type: 'trim' }],
    },
    { id: 'v10', target: 'iiif_manifest', sourcePaths: ['_images._iiif_presentation_url'], transforms: [{ type: 'trim' }] },
    { id: 'v11', target: 'iiif_image_service', sourcePaths: ['_images._iiif_image_base_url'], transforms: [{ type: 'trim' }] },
  ],
};

export const SAMPLE_IIIF_V3_MANIFEST = JSON.stringify(
  {
    '@context': 'http://iiif.io/api/presentation/3/context.json',
    id: 'https://iiif.example.org/manifest/2021-88-1',
    type: 'Manifest',
    label: { en: ['View of Toledo at Twilight'] },
    summary: { en: ['Oil painting on canvas depicting storm clouds over Toledo.'] },
    requiredStatement: {
      label: { en: ['Credit Line'] },
      value: { en: ['Gift of the H. O. Havemeyer Collection, 1929'] },
    },
    metadata: [
      { label: { en: ['Accession Number'] }, value: { en: ['29.100.6'] } },
      { label: { en: ['Artist'] }, value: { en: ['El Greco (Domenikos Theotokopoulos)'] } },
      { label: { en: ['Date'] }, value: { en: ['1596-1600'] } },
      { label: { en: ['Place'] }, value: { en: ['Toledo, Spain'] } },
      { label: { en: ['Medium'] }, value: { en: ['oil paint|canvas'] } },
      { label: { en: ['Dimensions'] }, value: { en: ['121.3 x 108.6 cm'] } },
      { label: { en: ['Current Location'] }, value: { en: ['Gallery 615, European Paintings'] } },
      { label: { en: ['Department'] }, value: { en: ['Department of European Paintings'] } },
      { label: { en: ['Exhibition'] }, value: { en: ['El Greco and the Spanish Golden Age'] } },
      { label: { en: ['Acquisition Source'] }, value: { en: ['H. O. Havemeyer Estate'] } },
      { label: { en: ['Acquisition Date'] }, value: { en: ['1929'] } },
    ],
    items: [
      {
        id: 'https://iiif.example.org/canvas/2021-88-1/p1',
        type: 'Canvas',
        items: [
          {
            id: 'https://iiif.example.org/canvas/2021-88-1/p1/page',
            type: 'AnnotationPage',
            items: [
              {
                id: 'https://iiif.example.org/canvas/2021-88-1/p1/anno',
                type: 'Annotation',
                motivation: 'painting',
                body: {
                  id: 'https://images.example.org/iiif/2021-88-1/full/max/0/default.jpg',
                  type: 'Image',
                  format: 'image/jpeg',
                  service: [
                    {
                      id: 'https://images.example.org/iiif/2021-88-1',
                      type: 'ImageService3',
                      profile: 'level2',
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
    ],
  },
  null,
  2
);

export const IIIF_MANIFEST_MAPPING: MappingConfig = {
  schemaVersion: '1.0',
  name: 'IIIF v3 Manifest -> Linked Art (with Locations & Events)',
  description: 'Maps IIIF Manifest metadata, gallery location, acquisition event, exhibition set, and IIIF Image API service.',
  sourceFormat: 'iiif',
  baseUri: 'https://collection.example.org',
  idTemplate: '{baseUri}/object/{id}',
  entityType: 'HumanMadeObject',
  rules: [
    { id: 'i1', target: 'id', sourcePaths: ['metadata.Accession Number'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'i2', target: '_label', sourcePaths: ['label'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'i3', target: 'title', sourcePaths: ['label'], transforms: [{ type: 'trim' }] },
    { id: 'i4', target: 'accession_number', sourcePaths: ['metadata.Accession Number'], transforms: [{ type: 'trim' }] },
    { id: 'i5', target: 'producer_person', sourcePaths: ['metadata.Artist'], transforms: [{ type: 'trim' }] },
    { id: 'i6', target: 'production_date', sourcePaths: ['metadata.Date'], transforms: [{ type: 'trim' }] },
    { id: 'i7', target: 'production_place', sourcePaths: ['metadata.Place'], transforms: [{ type: 'trim' }] },
    { id: 'i8', target: 'material', sourcePaths: ['metadata.Medium'], multiValue: true, splitDelimiter: '|', transforms: [{ type: 'trim' }] },
    { id: 'i9', target: 'dimension_statement', sourcePaths: ['metadata.Dimensions'], transforms: [{ type: 'trim' }] },
    { id: 'i10', target: 'credit_line', sourcePaths: ['requiredStatement'], transforms: [{ type: 'trim' }] },
    { id: 'i11', target: 'description', sourcePaths: ['summary'], transforms: [{ type: 'trim' }] },
    { id: 'i12', target: 'current_location', sourcePaths: ['metadata.Current Location'], transforms: [{ type: 'trim' }] },
    { id: 'i13', target: 'current_keeper', sourcePaths: ['metadata.Department'], transforms: [{ type: 'trim' }] },
    { id: 'i14', target: 'member_of', sourcePaths: ['metadata.Exhibition'], transforms: [{ type: 'trim' }] },
    { id: 'i15', target: 'acquisition_source', sourcePaths: ['metadata.Acquisition Source'], transforms: [{ type: 'trim' }] },
    { id: 'i16', target: 'acquisition_date', sourcePaths: ['metadata.Acquisition Date'], transforms: [{ type: 'trim' }] },
    { id: 'i17', target: 'iiif_manifest', sourcePaths: ['manifest_url'], transforms: [{ type: 'trim' }] },
    { id: 'i18', target: 'iiif_image_service', sourcePaths: ['image_services'], multiValue: true, transforms: [{ type: 'trim' }] },
  ],
};

export const SAMPLE_MET_CSV = metSample50Csv;

export const SAMPLE_CMA_CSV = cmaSample50Csv;

export const CMA_CSV_MAPPING: MappingConfig = {
  schemaVersion: '1.0',
  name: 'Cleveland Museum of Art Open Access CSV (50 records) -> Linked Art',
  description: '50 real records sampled from ClevelandMuseumArt/openaccess data.csv.',
  sourceFormat: 'csv',
  baseUri: 'https://clevelandart.org',
  idTemplate: '{baseUri}/art/{id}',
  entityType: 'HumanMadeObject',
  rules: [
    { id: 'cmac1', target: 'id', sourcePaths: ['accession_number'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'cmac2', target: '_label', sourcePaths: ['title'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'cmac3', target: 'title', sourcePaths: ['title'], transforms: [{ type: 'trim' }] },
    { id: 'cmac4', target: 'accession_number', sourcePaths: ['accession_number'], transforms: [{ type: 'trim' }] },
    { id: 'cmac5', target: 'classification', sourcePaths: ['type'], transforms: [{ type: 'trim' }] },
    { id: 'cmac6', target: 'materials_statement', sourcePaths: ['technique'], transforms: [{ type: 'trim' }] },
    { id: 'cmac7', target: 'producer_person', sourcePaths: ['creators'], multiValue: true, splitDelimiter: ';', transforms: [{ type: 'trim' }] },
    { id: 'cmac8', target: 'production_date', sourcePaths: ['creation_date'], transforms: [{ type: 'trim' }] },
    { id: 'cmac9', target: 'dimension_statement', sourcePaths: ['measurements'], transforms: [{ type: 'trim' }] },
    { id: 'cmac10', target: 'credit_line', sourcePaths: ['creditline'], transforms: [{ type: 'trim' }] },
    { id: 'cmac11', target: 'description', sourcePaths: ['description'], transforms: [{ type: 'trim' }] },
    { id: 'cmac12', target: 'inscription', sourcePaths: ['inscriptions'], transforms: [{ type: 'trim' }] },
    { id: 'cmac13', target: 'provenance', sourcePaths: ['provenance'], transforms: [{ type: 'trim' }] },
    { id: 'cmac14', target: 'current_location', sourcePaths: ['current_location'], transforms: [{ type: 'trim' }] },
    { id: 'cmac15', target: 'current_keeper', sourcePaths: ['department'], transforms: [{ type: 'trim' }] },
    { id: 'cmac16', target: 'member_of', sourcePaths: ['collection'], transforms: [{ type: 'trim' }] },
    { id: 'cmac17', target: 'encounter_place', sourcePaths: ['find_spot'], transforms: [{ type: 'trim' }] },
    { id: 'cmac18', target: 'representation_image', sourcePaths: ['image_web'], transforms: [{ type: 'trim' }] },
    { id: 'cmac19', target: 'homepage', sourcePaths: ['url'], transforms: [{ type: 'trim' }] },
  ],
};

export const MET_CSV_MAPPING: MappingConfig = {
  schemaVersion: '1.0',
  name: 'Met Museum Open Access CSV -> Linked Art',
  description: 'Real Metropolitan Museum of Art MetObjects.csv schema with Getty ULAN artist URIs.',
  sourceFormat: 'csv',
  baseUri: 'https://www.metmuseum.org/art/collection',
  idTemplate: '{baseUri}/search/{id}',
  entityType: 'HumanMadeObject',
  rules: [
    { id: 'met1', target: 'id', sourcePaths: ['Object ID'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'met2', target: '_label', sourcePaths: ['Title'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'met3', target: 'title', sourcePaths: ['Title'], transforms: [{ type: 'trim' }] },
    { id: 'met4', target: 'accession_number', sourcePaths: ['Object Number'], transforms: [{ type: 'trim' }] },
    { id: 'met5', target: 'classification', sourcePaths: ['Classification'], transforms: [{ type: 'trim' }] },
    { id: 'met6', target: 'materials_statement', sourcePaths: ['Medium'], transforms: [{ type: 'trim' }] },
    {
      id: 'met7',
      target: 'producer_person',
      sourcePaths: ['Artist Display Name'],
      idSourcePath: 'Artist ULAN URL',
      transforms: [{ type: 'trim' }],
    },
    { id: 'met8', target: 'production_date', sourcePaths: ['Object Date'], transforms: [{ type: 'trim' }] },
    { id: 'met9', target: 'production_place', sourcePaths: ['Country'], transforms: [{ type: 'trim' }] },
    { id: 'met10', target: 'dimension_statement', sourcePaths: ['Dimensions'], transforms: [{ type: 'trim' }] },
    { id: 'met11', target: 'credit_line', sourcePaths: ['Credit Line'], transforms: [{ type: 'trim' }] },
    { id: 'met12', target: 'current_keeper', sourcePaths: ['Department'], transforms: [{ type: 'trim' }] },
    { id: 'met13', target: 'current_owner', sourcePaths: ['Repository'], transforms: [{ type: 'trim' }] },
    { id: 'met14', target: 'homepage', sourcePaths: ['Link Resource'], transforms: [{ type: 'trim' }] },
  ],
};

export const SAMPLE_CMA_JSON = JSON.stringify(
  {
    info: { total: 2, source: 'Cleveland Museum of Art Open Access (CC0)' },
    data: [
      {
        id: 94979,
        accession_number: '1916.1034',
        share_license_status: 'CC0',
        title: 'Twilight in the Wilderness',
        creation_date: '1860',
        technique: 'oil on canvas',
        department: 'American Painting and Sculpture',
        collection: 'American - Painting',
        type: 'Painting',
        measurements: 'Framed: 132.1 x 193.0 x 14.0 cm; Unframed: 101.6 x 162.6 cm',
        creditline: 'Mr. and Mrs. William H. Marlatt Fund',
        current_location: '211 American Landscapes',
        culture: ['America, 19th century'],
        creators: [{ id: 4050, description: 'Frederic Edwin Church (American, 1826–1900)', role: 'artist' }],
        images: {
          web: { url: 'https://openaccess-cdn.clevelandart.org/1916.1034/1916.1034_web.jpg' },
        },
        url: 'https://clevelandart.org/art/1916.1034',
      },
      {
        id: 147228,
        accession_number: '1965.233',
        share_license_status: 'CC0',
        title: 'The Burning of the Houses of Lords and Commons, October 16, 1834',
        creation_date: '1835',
        technique: 'oil on canvas',
        department: 'European Painting and Sculpture',
        collection: 'MOD - Painting',
        type: 'Painting',
        measurements: 'Framed: 123.5 x 154.0 x 14.0 cm; Unframed: 92.0 x 123.2 cm',
        creditline: 'Bequest of John L. Severance',
        current_location: '203 British Art',
        culture: ['England, 19th century'],
        creators: [{ id: 1205, description: 'Joseph Mallord William Turner (British, 1775–1851)', role: 'artist' }],
        images: {
          web: { url: 'https://openaccess-cdn.clevelandart.org/1965.233/1965.233_web.jpg' },
        },
        url: 'https://clevelandart.org/art/1965.233',
      },
    ],
  },
  null,
  2
);

export const CMA_JSON_MAPPING: MappingConfig = {
  schemaVersion: '1.0',
  name: 'Cleveland Museum of Art Open Access JSON -> Linked Art',
  description: 'Real Cleveland Museum of Art Open Access JSON schema with gallery locations and creator IDs.',
  sourceFormat: 'json',
  baseUri: 'https://clevelandart.org',
  idTemplate: '{baseUri}/art/{id}',
  entityType: 'HumanMadeObject',
  rules: [
    { id: 'cma1', target: 'id', sourcePaths: ['accession_number'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'cma2', target: '_label', sourcePaths: ['title'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'cma3', target: 'title', sourcePaths: ['title'], transforms: [{ type: 'trim' }] },
    { id: 'cma4', target: 'accession_number', sourcePaths: ['accession_number'], transforms: [{ type: 'trim' }] },
    { id: 'cma5', target: 'classification', sourcePaths: ['type'], transforms: [{ type: 'trim' }] },
    { id: 'cma6', target: 'materials_statement', sourcePaths: ['technique'], transforms: [{ type: 'trim' }] },
    {
      id: 'cma7',
      target: 'producer_person',
      sourcePaths: ['creators[].description'],
      idSourcePath: 'creators[].id',
      idUriTemplate: '{baseUri}/artists/{id}',
      multiValue: true,
      transforms: [{ type: 'trim' }],
    },
    { id: 'cma8', target: 'production_date', sourcePaths: ['creation_date'], transforms: [{ type: 'trim' }] },
    { id: 'cma9', target: 'dimension_statement', sourcePaths: ['measurements'], transforms: [{ type: 'trim' }] },
    { id: 'cma10', target: 'credit_line', sourcePaths: ['creditline'], transforms: [{ type: 'trim' }] },
    { id: 'cma11', target: 'current_location', sourcePaths: ['current_location'], transforms: [{ type: 'trim' }] },
    { id: 'cma12', target: 'current_keeper', sourcePaths: ['department'], transforms: [{ type: 'trim' }] },
    { id: 'cma13', target: 'member_of', sourcePaths: ['collection'], transforms: [{ type: 'trim' }] },
    { id: 'cma14', target: 'representation_image', sourcePaths: ['images.web.url'], transforms: [{ type: 'trim' }] },
    { id: 'cma15', target: 'homepage', sourcePaths: ['url'], transforms: [{ type: 'trim' }] },
  ],
};

export const SAMPLE_CIIM_JSON = JSON.stringify(
  {
    data: [
      {
        '@datatype': { base: 'object', actual: 'object' },
        '@admin': { uid: 'object-104921', source: 'CIIM' },
        identifier: [{ type: 'accession number', value: 'A.1924.112' }],
        summary: { title: 'Roman Samian Ware Bowl (Dragendorff Form 37)' },
        classification: [{ value: 'Ceramic Vessel' }],
        materials: [{ summary: { title: 'terracotta' } }, { summary: { title: 'red slip glaze' } }],
        measurements: { display: 'H. 11.2 cm, Diam. 21.8 cm' },
        department: { value: 'Antiquities' },
        location: { current: { '@admin': { uid: 'loc-gal-4' }, summary: { title: 'Gallery 4: Roman Britain' } } },
        lifecycle: {
          creation: [
            {
              maker: [{ '@admin': { uid: 'agent-cinnamus' }, summary: { title: 'Workshop of Cinnamus' } }],
              date: [{ value: '140-170' }],
              place: [{ '@admin': { uid: 'place-lezoux' }, summary: { title: 'Lezoux, Gaul' } }],
            },
          ],
          acquisition: [
            {
              method: 'Excavation Find',
              date: [{ value: '1924' }],
              source: [{ summary: { title: 'Corbridge Excavation Committee' } }],
            },
          ],
        },
        description: [{ value: 'Mould-decorated hemispherical bowl with hunting scenes in relief.' }],
      },
    ],
  },
  null,
  2
);

export const CIIM_JSON_MAPPING: MappingConfig = {
  schemaVersion: '1.0',
  name: 'Knowledge Integration CIIM JSON -> Linked Art',
  description: 'Maps Knowledge Integration CIIM nested object exports (lifecycle, location, materials, acquisition).',
  sourceFormat: 'json',
  baseUri: 'https://collection.example-museum.org',
  idTemplate: '{baseUri}/object/{id}',
  entityType: 'HumanMadeObject',
  rules: [
    { id: 'ciim1', target: 'id', sourcePaths: ['@admin.uid'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'ciim2', target: '_label', sourcePaths: ['summary.title'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'ciim3', target: 'title', sourcePaths: ['summary.title'], transforms: [{ type: 'trim' }] },
    { id: 'ciim4', target: 'accession_number', sourcePaths: ['identifier[0].value'], transforms: [{ type: 'trim' }] },
    { id: 'ciim5', target: 'classification', sourcePaths: ['classification[].value'], multiValue: true, transforms: [{ type: 'trim' }] },
    { id: 'ciim6', target: 'material', sourcePaths: ['materials[].summary.title'], multiValue: true, transforms: [{ type: 'trim' }] },
    {
      id: 'ciim7',
      target: 'producer_group',
      sourcePaths: ['lifecycle.creation[0].maker[].summary.title'],
      idSourcePath: 'lifecycle.creation[0].maker[].@admin.uid',
      idUriTemplate: '{baseUri}/agent/{id}',
      multiValue: true,
      transforms: [{ type: 'trim' }],
    },
    { id: 'ciim8', target: 'production_date', sourcePaths: ['lifecycle.creation[0].date[0].value'], transforms: [{ type: 'trim' }] },
    {
      id: 'ciim9',
      target: 'production_place',
      sourcePaths: ['lifecycle.creation[0].place[].summary.title'],
      idSourcePath: 'lifecycle.creation[0].place[].@admin.uid',
      idUriTemplate: '{baseUri}/place/{id}',
      multiValue: true,
      transforms: [{ type: 'trim' }],
    },
    { id: 'ciim10', target: 'dimension_statement', sourcePaths: ['measurements.display'], transforms: [{ type: 'trim' }] },
    { id: 'ciim11', target: 'current_keeper', sourcePaths: ['department.value'], transforms: [{ type: 'trim' }] },
    {
      id: 'ciim12',
      target: 'current_location',
      sourcePaths: ['location.current.summary.title'],
      idSourcePath: 'location.current.@admin.uid',
      idUriTemplate: '{baseUri}/place/{id}',
      transforms: [{ type: 'trim' }],
    },
    { id: 'ciim13', target: 'acquisition_date', sourcePaths: ['lifecycle.acquisition[0].date[0].value'], transforms: [{ type: 'trim' }] },
    { id: 'ciim14', target: 'acquisition_source', sourcePaths: ['lifecycle.acquisition[0].source[0].summary.title'], transforms: [{ type: 'trim' }] },
    { id: 'ciim15', target: 'acquisition_method', sourcePaths: ['lifecycle.acquisition[0].method'], transforms: [{ type: 'trim' }] },
    { id: 'ciim16', target: 'description', sourcePaths: ['description[0].value'], transforms: [{ type: 'trim' }] },
  ],
};

export const SAMPLE_SMG_CSV = smgSample50Csv;

export const SMG_CSV_MAPPING: MappingConfig = {
  schemaVersion: '1.0',
  name: 'Science Museum Group CSV (50 records) -> Linked Art',
  description: '50 real records sampled from Science Museum Group open dataset.',
  sourceFormat: 'csv',
  baseUri: 'https://collection.sciencemuseumgroup.org.uk',
  idTemplate: '{baseUri}/objects/{id}',
  entityType: 'HumanMadeObject',
  rules: [
    { id: 'smg1', target: 'id', sourcePaths: ['uid'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'smg2', target: '_label', sourcePaths: ['title', 'object_name'], combineDelimiter: ' — ', required: true, transforms: [{ type: 'trim' }] },
    { id: 'smg3', target: 'title', sourcePaths: ['title'], transforms: [{ type: 'trim' }] },
    { id: 'smg4', target: 'accession_number', sourcePaths: ['identifier'], transforms: [{ type: 'trim' }] },
    { id: 'smg5', target: 'classification', sourcePaths: ['category'], transforms: [{ type: 'trim' }] },
    { id: 'smg6', target: 'material', sourcePaths: ['material'], multiValue: true, splitDelimiter: ';', transforms: [{ type: 'trim' }] },
    { id: 'smg7', target: 'producer_person', sourcePaths: ['maker'], multiValue: true, splitDelimiter: ';', transforms: [{ type: 'trim' }] },
    { id: 'smg8', target: 'production_date', sourcePaths: ['date'], transforms: [{ type: 'trim' }] },
    { id: 'smg9', target: 'production_place', sourcePaths: ['place'], multiValue: true, splitDelimiter: ';', transforms: [{ type: 'trim' }] },
    { id: 'smg10', target: 'description', sourcePaths: ['description'], transforms: [{ type: 'trim' }] },
    { id: 'smg11', target: 'representation_image', sourcePaths: ['image'], transforms: [{ type: 'trim' }] },
  ],
};

export const SAMPLE_NGA_CSV = ngaSample50Csv;

export const NGA_CSV_MAPPING: MappingConfig = {
  schemaVersion: '1.0',
  name: 'National Gallery of Art Open Data CSV (50 records) -> Linked Art',
  description: '50 real records sampled from NationalGalleryOfArt/opendata objects.csv.',
  sourceFormat: 'csv',
  baseUri: 'https://www.nga.gov/collection',
  idTemplate: '{baseUri}/art-object-page.{id}.html',
  entityType: 'HumanMadeObject',
  rules: [
    { id: 'nga1', target: 'id', sourcePaths: ['objectid'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'nga2', target: '_label', sourcePaths: ['title'], required: true, transforms: [{ type: 'trim' }] },
    { id: 'nga3', target: 'title', sourcePaths: ['title'], transforms: [{ type: 'trim' }] },
    { id: 'nga4', target: 'accession_number', sourcePaths: ['accessionnum'], transforms: [{ type: 'trim' }] },
    { id: 'nga5', target: 'other_identifier', sourcePaths: ['uuid'], transforms: [{ type: 'trim' }] },
    { id: 'nga6', target: 'classification', sourcePaths: ['classification'], transforms: [{ type: 'trim' }] },
    { id: 'nga7', target: 'materials_statement', sourcePaths: ['medium'], transforms: [{ type: 'trim' }] },
    { id: 'nga8', target: 'producer_person', sourcePaths: ['attribution'], transforms: [{ type: 'trim' }] },
    { id: 'nga9', target: 'production_date', sourcePaths: ['displaydate'], transforms: [{ type: 'trim' }] },
    { id: 'nga10', target: 'dimension_statement', sourcePaths: ['dimensions'], transforms: [{ type: 'trim' }] },
    { id: 'nga11', target: 'inscription', sourcePaths: ['inscription'], transforms: [{ type: 'trim' }] },
    { id: 'nga12', target: 'mark_statement', sourcePaths: ['markings'], transforms: [{ type: 'trim' }] },
    { id: 'nga13', target: 'provenance', sourcePaths: ['provenancetext'], transforms: [{ type: 'trim' }] },
    { id: 'nga14', target: 'credit_line', sourcePaths: ['creditline'], transforms: [{ type: 'trim' }] },
    { id: 'nga15', target: 'current_keeper', sourcePaths: ['departmentabbr'], transforms: [{ type: 'trim' }] },
    {
      id: 'nga16',
      target: 'equivalent',
      sourcePaths: ['wikidataid'],
      transforms: [{ type: 'trim' }, { type: 'prefix', value: 'https://www.wikidata.org/entity/' }],
    },
  ],
};

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'smg-csv',
    name: 'Science Museum Group (50)',
    format: 'csv',
    badge: 'SMG CSV',
    description: '50 real UK Science Museum Group records (uid, maker, material, date, image).',
    rawData: SAMPLE_SMG_CSV,
    mapping: SMG_CSV_MAPPING,
  },
  {
    id: 'nga-csv',
    name: 'National Gallery of Art (50)',
    format: 'csv',
    badge: 'NGA CSV',
    description: '50 real NGA open-data records with provenance, inscriptions & Wikidata IDs.',
    rawData: SAMPLE_NGA_CSV,
    mapping: NGA_CSV_MAPPING,
  },
  {
    id: 'met-csv',
    name: 'Met Museum Open Access (50)',
    format: 'csv',
    badge: 'Met CSV',
    description: '50 real records sampled from MetObjects.csv (54 cols) with Getty ULAN URIs.',
    rawData: SAMPLE_MET_CSV,
    mapping: MET_CSV_MAPPING,
  },
  {
    id: 'cma-csv',
    name: 'Cleveland Museum of Art (50)',
    format: 'csv',
    badge: 'CMA CSV',
    description: '50 real records sampled from CMA data.csv (49 cols) with provenance & images.',
    rawData: SAMPLE_CMA_CSV,
    mapping: CMA_CSV_MAPPING,
  },
  {
    id: 'ciim-json',
    name: 'Knowledge Integration CIIM',
    format: 'json',
    badge: 'CIIM JSON',
    description: 'Nested CIIM object export with lifecycle, location UIDs & acquisition.',
    rawData: SAMPLE_CIIM_JSON,
    mapping: CIIM_JSON_MAPPING,
  },
  {
    id: 'iiif-v3',
    name: 'IIIF v3 Manifest',
    format: 'iiif',
    badge: 'IIIF',
    description: 'IIIF Manifest with gallery location, acquisition event, exhibition set & Image API.',
    rawData: SAMPLE_IIIF_V3_MANIFEST,
    mapping: IIIF_MANIFEST_MAPPING,
  },
  {
    id: 'tms-csv',
    name: 'Museum CSV (TMS-style)',
    format: 'csv',
    badge: 'CSV',
    description: '5 museum artworks with pipe-delimited materials, AAT lookup table, and dates.',
    rawData: SAMPLE_MUSEUM_CSV,
    mapping: TMS_CSV_MAPPING,
  },
  {
    id: 'nested-json',
    name: 'Nested Museum JSON',
    format: 'json',
    badge: 'JSON',
    description: 'Nested objects & arrays (`record.title`, `creators[].name`, `materials`).',
    rawData: SAMPLE_NESTED_JSON,
    mapping: NESTED_JSON_MAPPING,
  },
  {
    id: 'lido-xml',
    name: 'LIDO XML Export',
    format: 'xml',
    badge: 'XML',
    description: 'LIDO XML repeating `lido:lido` nodes parsed client-side with DOMParser.',
    rawData: SAMPLE_LIDO_XML,
    mapping: LIDO_XML_MAPPING,
  },
  {
    id: 'json-schema',
    name: 'Schema-Only Template',
    format: 'schema',
    badge: 'Schema',
    description: 'Author and download a mapping offline from a JSON Schema before having data.',
    rawData: SAMPLE_JSON_SCHEMA,
    mapping: {
      schemaVersion: '1.0',
      name: 'Schema-First Museum Mapping',
      sourceFormat: 'schema',
      baseUri: 'https://collection.example.org',
      idTemplate: '{baseUri}/object/{id}',
      entityType: 'HumanMadeObject',
      rules: [
        { id: 's1', target: 'id', sourcePaths: ['catalog_id'], required: true, transforms: [{ type: 'trim' }] },
        { id: 's2', target: '_label', sourcePaths: ['primary_title'], required: true, transforms: [{ type: 'trim' }] },
        { id: 's3', target: 'title', sourcePaths: ['primary_title'], transforms: [{ type: 'trim' }] },
        { id: 's4', target: 'accession_number', sourcePaths: ['accession_no'], transforms: [{ type: 'trim' }] },
        { id: 's5', target: 'material', sourcePaths: ['medium_list'], multiValue: true, splitDelimiter: ';', transforms: [{ type: 'trim' }] },
      ],
    },
  },
];
