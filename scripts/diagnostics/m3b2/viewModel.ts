// M3-B2 diagnostic view model. Every graph fact (entities, relationships,
// provenance anchors, fingerprint) is read from the AdapterResult produced by
// executeAdapter(serviceNowSchemaAdapter, ...). Nothing is re-declared here.
import type {AdapterResult} from '../../../src/exray/adapters';
import type {SourceRef} from '../../../src/exray/model';
import type {ServiceNowSchemaInput, SysDbObjectRow, SysDictionaryRow} from '../../../src/exray/adapters/servicenow';

export interface AnchorView {
  nativeType: string;
  nativeId: string;
  /** True when the anchor resolves to a row in the supplied input. */
  resolved: boolean;
}

export interface EntityView {
  id: string;
  kind: string;
  name: string;
  label?: string;
  anchors: AnchorView[];
}

export interface RelationshipView {
  id: string;
  kind: string;
  from: string;
  to: string;
  anchors: AnchorView[];
}

export interface SourceTableView {
  sysId: string;
  name: string;
  label?: string;
  superClassSysId?: string;
}

export interface SourceDictionaryView {
  sysId: string;
  name: string;
  element: string;
  label?: string;
}

export interface InspectionViewModel {
  metadata: AdapterResult['snapshot']['metadata'];
  fingerprint: string;
  sourceTables: SourceTableView[];
  sourceDictionary: SourceDictionaryView[];
  entities: EntityView[];
  relationships: RelationshipView[];
}

function superClassValue(row: SysDbObjectRow): string | undefined {
  const ref = row.super_class;
  if (ref === undefined || ref === null) return undefined;
  const v = typeof ref === 'string' ? ref : ref.value;
  return v && v.trim().length > 0 ? v : undefined;
}

export function buildInspectionViewModel(input: Readonly<ServiceNowSchemaInput>, result: AdapterResult): InspectionViewModel {
  const known = new Set<string>();
  for (const t of input.tables) known.add(`sys_db_object:${t.sys_id}`);
  for (const d of input.dictionary) known.add(`sys_dictionary:${d.sys_id}`);

  const anchors = (sources: readonly SourceRef[]): AnchorView[] =>
    sources.map(s => ({
      nativeType: s.nativeType ?? '',
      nativeId: s.nativeId ?? '',
      resolved: known.has(`${s.nativeType}:${s.nativeId}`),
    }));

  const {snapshot, snapshotFingerprint} = result;
  return {
    metadata: snapshot.metadata,
    fingerprint: snapshotFingerprint,
    sourceTables: input.tables.map((t: SysDbObjectRow) => ({
      sysId: t.sys_id,
      name: t.name,
      label: t.label,
      superClassSysId: superClassValue(t),
    })),
    sourceDictionary: input.dictionary.map((d: SysDictionaryRow) => ({
      sysId: d.sys_id,
      name: d.name,
      element: d.element,
      label: d.column_label,
    })),
    entities: snapshot.entities.map(e => ({
      id: e.id,
      kind: e.kind,
      name: e.name,
      label: typeof e.attributes?.label === 'string' ? e.attributes.label : undefined,
      anchors: anchors(e.sources),
    })),
    relationships: snapshot.relationships.map(r => ({
      id: r.id,
      kind: r.kind,
      from: r.from,
      to: r.to,
      anchors: anchors(r.sources),
    })),
  };
}
