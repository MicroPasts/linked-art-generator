import React, { useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Download,
  Upload,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Wand2,
  Check,
  X,
} from 'lucide-react';
import { suggestMappings, type SuggestedMapping } from '../engine/autoMapper';
import {
  TARGET_PATTERNS,
  TARGET_PATTERN_GROUPS,
  type FieldMappingRule,
  type LinkedArtEntityType,
  type LinkedArtTargetPattern,
  type MappingConfig,
  type SourceField,
  type TransformStep,
} from '../engine/types';
import { parseMappingConfig, serializeMappingConfig } from '../engine/mappingIO';
import { triggerBlobDownload } from '../exporters/exportDumps';

interface MappingPanelProps {
  fields: SourceField[];
  config: MappingConfig;
  onChange: (config: MappingConfig) => void;
}

export const MappingPanel: React.FC<MappingPanelProps> = ({ fields, config, onChange }) => {
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestedMapping[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleRunAutoMap = () => {
    const proposed = suggestMappings(fields);
    setSuggestions(proposed);
  };

  const handleAcceptSuggestion = (sug: SuggestedMapping) => {
    onChange({
      ...config,
      rules: [...config.rules, sug.rule],
    });
    setSuggestions((prev) => (prev ? prev.filter((s) => s.id !== sug.id) : null));
  };

  const handleAcceptAllSuggestions = () => {
    if (!suggestions || suggestions.length === 0) return;
    onChange({
      ...config,
      rules: [...config.rules, ...suggestions.map((s) => s.rule)],
    });
    setSuggestions(null);
  };

  const mappedPaths = new Set(config.rules.flatMap((r) => r.sourcePaths));

  const addRule = (sourcePath = '', target: LinkedArtTargetPattern = 'description') => {
    const newRule: FieldMappingRule = {
      id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      target,
      sourcePaths: sourcePath ? [sourcePath] : [''],
      transforms: [{ type: 'trim' }],
    };
    onChange({ ...config, rules: [...config.rules, newRule] });
    setExpandedRuleId(newRule.id);
  };

  const updateRule = (id: string, patch: Partial<FieldMappingRule>) => {
    onChange({
      ...config,
      rules: config.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const removeRule = (id: string) => {
    onChange({
      ...config,
      rules: config.rules.filter((r) => r.id !== id),
    });
  };

  const handleDownloadMapping = () => {
    const json = serializeMappingConfig(config);
    const slug = (config.name || 'collection')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    triggerBlobDownload(blob, `${slug || 'mapping'}.linkedart-mapping.json`);
  };

  const handleImportMapping = async (file: File) => {
    setImportError(null);
    try {
      const text = await file.text();
      const imported = parseMappingConfig(text);
      onChange(imported);
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Invalid mapping file.');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Detected Source Fields */}
      <div
        data-tour="source-fields"
        className="lg:col-span-4 rounded-xl border border-stone-200 bg-white shadow-sm dark:border-[#2d2547] dark:bg-[#18132b]"
      >
        <div className="border-b border-stone-200 px-4 py-3 dark:border-[#2d2547]">
          <h3 className="text-sm font-semibold text-stone-900 dark:text-[#f3f1fa]">
            Source Fields ({fields.length})
          </h3>
          <p className="text-xs text-stone-500 dark:text-[#a89fc4]">
            Click <span className="font-semibold">+</span> to add a field to your Linked Art mapping.
          </p>
        </div>
        <div className="max-h-[600px] divide-y divide-stone-100 overflow-y-auto dark:divide-[#2d2547]">
          {fields.length === 0 ? (
            <p className="p-4 text-xs text-stone-500">No source fields detected yet. Load data in Step 1.</p>
          ) : (
            fields.map((field) => {
              const isMapped = mappedPaths.has(field.path);
              return (
                <div
                  key={field.path}
                  className="flex items-start justify-between gap-2 px-3.5 py-2.5 hover:bg-stone-50 dark:hover:bg-[#251d42]/50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <code className="truncate font-mono text-xs font-medium text-stone-900 dark:text-[#f3f1fa]">
                        {field.path}
                      </code>
                      <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-500 dark:bg-[#251d42] dark:text-[#a89fc4]">
                        {field.inferredType}
                      </span>
                      {isMapped ? (
                        <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                          mapped
                        </span>
                      ) : (
                        <span className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-500 dark:bg-[#251d42] dark:text-[#a89fc4]">
                          unmapped
                        </span>
                      )}
                    </div>
                    {field.sampleValues.length > 0 && (
                      <p className="mt-0.5 truncate text-[11px] text-stone-500 dark:text-[#a89fc4]">
                        e.g. {field.sampleValues[0]}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => addRule(field.path)}
                    title={`Map ${field.path}`}
                    className="rounded-md border border-stone-200 p-1 text-stone-600 hover:border-[#2c1f6d] dark:hover:border-[#a78bfa] hover:text-[#2c1f6d] dark:text-[#ffd4cb] dark:border-[#3c3163] dark:text-[#d1c9e8]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Center: Mapping Rules & Config */}
      <div className="lg:col-span-8 space-y-4">
        {/* Portable Mapping Header */}
        <div
          data-tour="mapping-config"
          className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-[#2d2547] dark:bg-[#18132b]"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-[#f3f1fa]">
                Mapping Configuration
              </h3>
              <p className="flex items-center gap-1 text-xs text-stone-500 dark:text-[#a89fc4]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Exported <code className="font-mono">*.linkedart-mapping.json</code> files strip all auth tokens.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={fields.length === 0}
                onClick={handleRunAutoMap}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2c1f6d]/30 bg-[#2c1f6d]/10 px-3 py-1.5 text-xs font-medium text-[#2c1f6d] hover:bg-[#2c1f6d]/15 disabled:opacity-40 dark:border-[#5b48b8] dark:bg-[#2c1f6d]/50 dark:text-[#ffd4cb] dark:hover:bg-[#2c1f6d]/80"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Auto-Map Fields
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-[#3c3163] dark:text-[#e4dff5] dark:hover:bg-[#251d42]"
              >
                <Upload className="h-3.5 w-3.5" />
                Load Mapping
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImportMapping(f);
                }}
              />
              <button
                type="button"
                onClick={handleDownloadMapping}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2c1f6d] dark:bg-[#5b48b8] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1f1550] dark:hover:bg-[#6e5ad0]"
              >
                <Download className="h-3.5 w-3.5" />
                Download Mapping JSON
              </button>
            </div>
          </div>

          {importError && (
            <p className="mb-3 rounded bg-red-50 px-3 py-1.5 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {importError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                Mapping Name
              </label>
              <input
                type="text"
                value={config.name}
                onChange={(e) => onChange({ ...config, name: e.target.value })}
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#3c3163] dark:bg-[#120e22]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                Linked Art Entity Type
              </label>
              <select
                value={config.entityType || 'HumanMadeObject'}
                onChange={(e) =>
                  onChange({ ...config, entityType: e.target.value as LinkedArtEntityType })
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#3c3163] dark:bg-[#120e22]"
              >
                {[
                  'HumanMadeObject',
                  'Person',
                  'Group',
                  'Place',
                  'Activity',
                  'Set',
                  'LinguisticObject',
                  'VisualItem',
                  'DigitalObject',
                  'Type',
                ].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                Base URI
              </label>
              <input
                type="url"
                value={config.baseUri}
                onChange={(e) => onChange({ ...config, baseUri: e.target.value })}
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#3c3163] dark:bg-[#120e22]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600 dark:text-[#a89fc4]">
                Object ID URI Template
              </label>
              <input
                type="text"
                value={config.idTemplate}
                onChange={(e) => onChange({ ...config, idTemplate: e.target.value })}
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#3c3163] dark:bg-[#120e22]"
              />
            </div>
          </div>
        </div>

        {/* Suggested Auto-Mappings Review Drawer */}
        {suggestions !== null && (
          <div className="rounded-xl border border-[#2c1f6d]/30 bg-[#9cc2cb]/20 p-4 shadow-sm dark:border-[#4b3d80] dark:bg-[#1e173a]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="flex items-center gap-1.5 text-sm font-semibold text-stone-900 dark:text-[#f3f1fa]">
                  <Wand2 className="h-4 w-4 text-[#2c1f6d] dark:text-[#ffd4cb]" />
                  Suggested Linked Art Mappings ({suggestions.length})
                </h4>
                <p className="text-xs text-stone-600 dark:text-[#a89fc4]">
                  Review proposed rules below. Accept all or pick individual rules, then customize any rule in the editor.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {suggestions.length > 0 && (
                  <button
                    type="button"
                    onClick={handleAcceptAllSuggestions}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#2c1f6d] dark:bg-[#5b48b8] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1f1550] dark:hover:bg-[#6e5ad0]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Accept All ({suggestions.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSuggestions(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 dark:border-[#3c3163] dark:bg-[#18132b] dark:text-[#d1c9e8]"
                >
                  <X className="h-3.5 w-3.5" />
                  Dismiss
                </button>
              </div>
            </div>

            {suggestions.length === 0 ? (
              <p className="text-xs text-stone-500">
                No automatic matches found for these field names. You can map fields manually using the + buttons.
              </p>
            ) : (
              <div className="max-h-64 divide-y divide-amber-200/70 overflow-y-auto rounded-lg border border-amber-200 bg-white dark:divide-[#2d2547] dark:border-[#2d2547] dark:bg-[#18132b]">
                {suggestions.map((sug) => (
                  <div
                    key={sug.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <code className="font-mono font-medium text-stone-900 dark:text-[#f3f1fa]">
                          {sug.rule.sourcePaths.join(', ')}
                        </code>
                        <ArrowRight className="h-3 w-3 text-stone-400" />
                        <span className="font-medium text-[#2c1f6d] dark:text-[#ffd4cb]">
                          {sug.rule.target}
                        </span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                            sug.confidence === 'high'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                              : 'bg-stone-100 text-stone-600 dark:bg-[#251d42] dark:text-[#a89fc4]'
                          }`}
                        >
                          {sug.confidence}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-500 dark:text-[#a89fc4]">
                        {sug.reason}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleAcceptSuggestion(sug)}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3 w-3" />
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSuggestions((prev) => (prev ? prev.filter((s) => s.id !== sug.id) : null))
                        }
                        className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-[#251d42]"
                        title="Ignore suggestion"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Field Rules List */}
        <div
          data-tour="mapping-rules"
          className="rounded-xl border border-stone-200 bg-white shadow-sm dark:border-[#2d2547] dark:bg-[#18132b]"
        >
          <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3 dark:border-[#2d2547]">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-[#f3f1fa]">
              Field Mapping Rules ({config.rules.length})
            </h3>
            <button
              type="button"
              onClick={() => addRule()}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-[#3c3163] dark:text-[#e4dff5] dark:hover:bg-[#251d42]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Rule
            </button>
          </div>

          <div className="divide-y divide-stone-100 dark:divide-[#2d2547]">
            {config.rules.length === 0 ? (
              <p className="p-6 text-center text-xs text-stone-500">
                No mapping rules yet. Click <span className="font-semibold">+</span> next to a source field or{' '}
                <span className="font-semibold">Add Rule</span>.
              </p>
            ) : (
              config.rules.map((rule) => {
                const isExpanded = expandedRuleId === rule.id;
                const lookupStep = rule.transforms.find((t) => t.type === 'lookup') as
                  | Extract<TransformStep, { type: 'lookup' }>
                  | undefined;

                return (
                  <div key={rule.id} className="p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Source Path */}
                      <div className="min-w-[160px] flex-1">
                        <input
                          type="text"
                          list="source-fields-datalist"
                          value={rule.sourcePaths.join(', ')}
                          onChange={(e) =>
                            updateRule(rule.id, {
                              sourcePaths: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            })
                          }
                          placeholder="Source path (e.g. record.title)"
                          className="w-full rounded-md border border-stone-300 bg-stone-50 px-2.5 py-1.5 font-mono text-xs dark:border-[#3c3163] dark:bg-[#120e22]"
                        />
                      </div>

                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-stone-400" />

                      {/* Target Linked Art Pattern */}
                      <div className="min-w-[190px] flex-1">
                        <select
                          value={rule.target}
                          onChange={(e) =>
                            updateRule(rule.id, {
                              target: e.target.value as LinkedArtTargetPattern,
                            })
                          }
                          className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#3c3163] dark:bg-[#120e22]"
                        >
                          {TARGET_PATTERN_GROUPS.map(
                            (group) => (
                              <optgroup key={group} label={group}>
                                {TARGET_PATTERNS.filter((p) => p.group === group).map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.label}
                                  </option>
                                ))}
                              </optgroup>
                            )
                          )}
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedRuleId(isExpanded ? null : rule.id)}
                        className="rounded-md border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-100 dark:border-[#3c3163] dark:hover:bg-[#251d42]"
                        title="Advanced rule options"
                      >
                        {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => removeRule(rule.id)}
                        className="rounded-md p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                        title="Delete rule"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 grid grid-cols-1 gap-3 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs sm:grid-cols-3 dark:border-[#2d2547] dark:bg-[#120e22]">
                        <div>
                          <label className="mb-1 block font-medium text-stone-600 dark:text-[#a89fc4]">
                            Entity ID / URI Source Path
                          </label>
                          <input
                            type="text"
                            list="source-fields-datalist"
                            value={rule.idSourcePath || ''}
                            onChange={(e) => updateRule(rule.id, { idSourcePath: e.target.value })}
                            placeholder="e.g. location_id or place_tgn_uri"
                            className="w-full rounded border border-stone-300 bg-white px-2 py-1 font-mono dark:border-[#3c3163] dark:bg-[#18132b]"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block font-medium text-stone-600 dark:text-[#a89fc4]">
                            Entity URI Template (optional if ID is not a full URL)
                          </label>
                          <input
                            type="text"
                            value={rule.idUriTemplate || ''}
                            onChange={(e) => updateRule(rule.id, { idUriTemplate: e.target.value })}
                            placeholder="e.g. {baseUri}/place/{id} or https://vocab.getty.edu/tgn/{id}"
                            className="w-full rounded border border-stone-300 bg-white px-2 py-1 font-mono dark:border-[#3c3163] dark:bg-[#18132b]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-medium text-stone-600 dark:text-[#a89fc4]">
                            Split Delimiter (multi-value)
                          </label>
                          <input
                            type="text"
                            value={rule.splitDelimiter || ''}
                            onChange={(e) =>
                              updateRule(rule.id, {
                                splitDelimiter: e.target.value,
                                multiValue: Boolean(e.target.value),
                              })
                            }
                            placeholder="e.g. | or ; or ,"
                            className="w-full rounded border border-stone-300 bg-white px-2 py-1 font-mono dark:border-[#3c3163] dark:bg-[#18132b]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-medium text-stone-600 dark:text-[#a89fc4]">
                            Fallback Value
                          </label>
                          <input
                            type="text"
                            value={rule.fallbackValue || ''}
                            onChange={(e) => updateRule(rule.id, { fallbackValue: e.target.value })}
                            placeholder="Default if empty"
                            className="w-full rounded border border-stone-300 bg-white px-2 py-1 dark:border-[#3c3163] dark:bg-[#18132b]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-medium text-stone-600 dark:text-[#a89fc4]">
                            Getty AAT URI Override
                          </label>
                          <input
                            type="text"
                            value={rule.aatUri || ''}
                            onChange={(e) => updateRule(rule.id, { aatUri: e.target.value })}
                            placeholder="https://vocab.getty.edu/aat/..."
                            className="w-full rounded border border-stone-300 bg-white px-2 py-1 font-mono dark:border-[#3c3163] dark:bg-[#18132b]"
                          />
                        </div>
                        <div className="flex items-center gap-4 sm:col-span-3">
                          <label className="inline-flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={Boolean(rule.required)}
                              onChange={(e) => updateRule(rule.id, { required: e.target.checked })}
                              className="rounded border-stone-300 text-[#2c1f6d] dark:text-[#ffd4cb]"
                            />
                            <span>Required field</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={Boolean(rule.multiValue)}
                              onChange={(e) => updateRule(rule.id, { multiValue: e.target.checked })}
                              className="rounded border-stone-300 text-[#2c1f6d] dark:text-[#ffd4cb]"
                            />
                            <span>Multi-value</span>
                          </label>
                        </div>
                        {lookupStep && (
                          <div className="sm:col-span-3">
                            <label className="mb-1 block font-medium text-stone-600 dark:text-[#a89fc4]">
                              Lookup Table (JSON key -&gt; AAT URI)
                            </label>
                            <textarea
                              rows={3}
                              defaultValue={JSON.stringify(lookupStep.table, null, 2)}
                              onBlur={(e) => {
                                try {
                                  const parsed = JSON.parse(e.target.value);
                                  updateRule(rule.id, {
                                    transforms: rule.transforms.map((t) =>
                                      t.type === 'lookup' ? { ...t, table: parsed } : t
                                    ),
                                  });
                                } catch {
                                  // ignore invalid JSON while typing
                                }
                              }}
                              className="w-full rounded border border-stone-300 bg-white p-2 font-mono text-[11px] dark:border-[#3c3163] dark:bg-[#18132b]"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <datalist id="source-fields-datalist">
        {fields.map((f) => (
          <option key={f.path} value={f.path} />
        ))}
      </datalist>
    </div>
  );
};
