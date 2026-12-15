#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import Papa from 'papaparse';
import { mapRecordToLinkedArt } from '../src/engine/mapper.ts';
import { parseMappingConfig } from '../src/engine/mappingIO.ts';
import type { MappingConfig, ValidationWarning } from '../src/engine/types.ts';

interface CliOptions {
  input: string;
  mapping: string;
  output: string;
  report?: string;
  format: 'auto' | 'csv' | 'jsonl' | 'json';
  limit?: number;
}

function printHelp(): void {
  console.log(`
MicroPasts · Linked Art Generator CLI (Streaming Batch Processor)

Usage:
  npm run cli -- --input <data.csv|jsonl|json> --mapping <file.linkedart-mapping.json> --output <out.jsonl|out.json> [options]

Options:
  -i, --input <path>     Input dataset file (CSV, TSV, JSONL/NDJSON, or JSON)
  -m, --mapping <path>   Portable *.linkedart-mapping.json exported from the web app
  -o, --output <path>    Output file (.jsonl/.ndjson recommended for huge files, or .json)
  -r, --report <path>    Optional path to write validation-report.json
  -f, --format <type>    Input format: auto | csv | jsonl | json (default: auto)
  -l, --limit <n>        Optional max records to process (useful for smoke tests)
  -h, --help             Show this help message
`);
}

function parseArgs(argv: string[]): CliOptions {
  const opts: Partial<CliOptions> = { format: 'auto' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    switch (arg) {
      case '-h':
      case '--help':
        printHelp();
        process.exit(0);
      case '-i':
      case '--input':
        opts.input = next;
        i++;
        break;
      case '-m':
      case '--mapping':
        opts.mapping = next;
        i++;
        break;
      case '-o':
      case '--output':
        opts.output = next;
        i++;
        break;
      case '-r':
      case '--report':
        opts.report = next;
        i++;
        break;
      case '-f':
      case '--format':
        opts.format = next as CliOptions['format'];
        i++;
        break;
      case '-l':
      case '--limit':
        opts.limit = Number(next);
        i++;
        break;
    }
  }

  if (!opts.input || !opts.mapping || !opts.output) {
    console.error('Error: --input, --mapping, and --output are required.\n');
    printHelp();
    process.exit(1);
  }

  return opts as CliOptions;
}

function detectFormat(inputPath: string, override: CliOptions['format']): 'csv' | 'jsonl' | 'json' {
  if (override !== 'auto') return override;
  const ext = path.extname(inputPath).toLowerCase();
  if (ext === '.jsonl' || ext === '.ndjson') return 'jsonl';
  if (ext === '.json') return 'json';
  return 'csv';
}

async function run(): Promise<void> {
  const opts = parseArgs(process.argv.slice(2));
  const start = Date.now();

  const mappingRaw = fs.readFileSync(opts.mapping, 'utf8');
  const config: MappingConfig = parseMappingConfig(mappingRaw);

  const inputFormat = detectFormat(opts.input, opts.format);
  const outputIsJsonArray = path.extname(opts.output).toLowerCase() === '.json';

  fs.mkdirSync(path.dirname(path.resolve(opts.output)), { recursive: true });
  const outStream = fs.createWriteStream(opts.output, { encoding: 'utf8' });

  if (outputIsJsonArray) {
    outStream.write('[\n');
  }

  let processed = 0;
  let validRecords = 0;
  let recordsWithWarnings = 0;
  let recordsWithErrors = 0;
  let errorCount = 0;
  let warningCount = 0;
  const warningsSample: ValidationWarning[] = [];

  const handleRecord = (record: Record<string, unknown>): boolean => {
    if (opts.limit && processed >= opts.limit) return false;

    const result = mapRecordToLinkedArt(record, config, processed);
    const errs = result.warnings.filter((w) => w.severity === 'error');
    const warns = result.warnings.filter((w) => w.severity === 'warning');

    errorCount += errs.length;
    warningCount += warns.length;
    if (errs.length > 0) recordsWithErrors += 1;
    else if (warns.length > 0) recordsWithWarnings += 1;
    else validRecords += 1;

    if (warningsSample.length < 200) {
      for (const w of result.warnings) {
        if (warningsSample.length < 200) warningsSample.push(w);
      }
    }

    if (outputIsJsonArray) {
      outStream.write((processed > 0 ? ',\n' : '') + JSON.stringify(result.document));
    } else {
      outStream.write(JSON.stringify(result.document) + '\n');
    }

    processed += 1;
    if (processed % 10000 === 0) {
      const secs = ((Date.now() - start) / 1000).toFixed(1);
      process.stdout.write(`\rProcessed ${processed.toLocaleString()} records (${secs}s)...`);
    }
    return !opts.limit || processed < opts.limit;
  };

  if (inputFormat === 'csv') {
    await new Promise<void>((resolve, reject) => {
      const readStream = fs.createReadStream(opts.input, { encoding: 'utf8' });
      Papa.parse<Record<string, unknown>>(readStream, {
        header: true,
        skipEmptyLines: 'greedy',
        step: (results, parser) => {
          const row = results.data;
          if (!row || typeof row !== 'object') return;
          const keepGoing = handleRecord(row);
          if (!keepGoing) {
            parser.abort();
            readStream.destroy();
            resolve();
          }
        },
        complete: () => resolve(),
        error: (err) => reject(err),
      });
    });
  } else if (inputFormat === 'jsonl') {
    const rl = readline.createInterface({
      input: fs.createReadStream(opts.input, { encoding: 'utf8' }),
      crlfDelay: Infinity,
    });
    for await (const line of rl) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      if (!handleRecord(obj)) break;
    }
  } else {
    const parsed = JSON.parse(fs.readFileSync(opts.input, 'utf8'));
    const list: Record<string, unknown>[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.data)
        ? parsed.data
        : Array.isArray(parsed?.items)
          ? parsed.items
          : [parsed];
    for (const rec of list) {
      if (!handleRecord(rec)) break;
    }
  }

  if (outputIsJsonArray) {
    outStream.write('\n]\n');
  }

  await new Promise<void>((resolve) => outStream.end(() => resolve()));

  const durationMs = Date.now() - start;
  const summary = {
    input: opts.input,
    mapping: opts.mapping,
    output: opts.output,
    processedRecords: processed,
    validRecords,
    recordsWithWarnings,
    recordsWithErrors,
    errorCount,
    warningCount,
    durationMs,
    warningsSample,
  };

  if (opts.report) {
    fs.writeFileSync(opts.report, JSON.stringify(summary, null, 2));
  }

  console.log(
    `\nDone! Mapped ${processed.toLocaleString()} records in ${(durationMs / 1000).toFixed(2)}s ` +
      `(valid: ${validRecords.toLocaleString()}, warnings: ${warningCount}, errors: ${errorCount}).`
  );
  console.log(`Output written to: ${opts.output}`);
  if (opts.report) console.log(`Report written to: ${opts.report}`);
}

run().catch((err) => {
  console.error('\nCLI Error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
