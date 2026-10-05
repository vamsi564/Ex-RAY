import type {SnapshotEntity, SnapshotRelationship, SourceRef} from '../../model';
import type {CanonicalGraphDraft, SourceAdapter} from '../types';
import type {ServiceNowReference, ServiceNowSchemaInput, SysDbObjectRow, SysDictionaryRow} from './types';

export const SERVICENOW_SOURCE_ID = 'servicenow';
const TABLE_TYPE = 'sys_db_object';
const DICTIONARY_TYPE = 'sys_dictionary';

/** Thrown for unusable, duplicate or unresolvable input rows. */
export class ServiceNowIngestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ServiceNowIngestError';
  }
}

/**
 * Canonical ids derive only from native names, never from row order or sys_ids.
 * MVP 0.1: source namespace + native semantic names. Cross-source entity
 * resolution / identity matching is FUTURE and is not claimed here.
 */
export const tableEntityId = (table: string): string => `servicenow:table:${table}`;
export const fieldEntityId = (table: string, element: string): string => `servicenow:field:${table}.${element}`;
export const containsFieldId = (table: string, element: string): string =>
  `servicenow:contains-field:${table}.${element}`;
export const extendsId = (child: string, parent: string): string => `servicenow:extends:${child}->${parent}`;

function str(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ServiceNowIngestError(`${path} must be a non-empty, non-blank string`);
  }
  return value;
}

function optStr(value: unknown, path: string): string | undefined {
  return value === undefined ? undefined : str(value, path);
}

/** Returns the referenced sys_id, or undefined when the reference is empty. */
function referenceValue(ref: ServiceNowReference | undefined, path: string): string | undefined {
  if (ref === undefined || ref === null) return undefined;
  let raw: unknown = ref;
  if (typeof ref === 'object') {
    raw = (ref as {value?: unknown}).value;
    if (raw === undefined || raw === null) return undefined;
  }
  if (typeof raw !== 'string') {
    throw new ServiceNowIngestError(`${path} must be a string or an object with a string "value"`);
  }
  return raw.trim().length === 0 ? undefined : raw;
}

function uniqueSysIds(rows: readonly {sys_id: string}[], type: string): void {
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.sys_id)) throw new ServiceNowIngestError(`duplicate ${type} sys_id "${row.sys_id}"`);
    seen.add(row.sys_id);
  }
}

function addUnique<T extends {id: string}>(into: Map<string, T>, item: T): void {
  if (into.has(item.id)) throw new ServiceNowIngestError(`canonical id collision "${item.id}"`);
  into.set(item.id, item);
}

function validateTable(row: SysDbObjectRow, i: number): void {
  str(row?.sys_id, `tables[${i}].sys_id`);
  str(row.name, `tables[${i}].name`);
  optStr(row.label, `tables[${i}].label`);
}

function validateDictionary(row: SysDictionaryRow, i: number): void {
  str(row?.sys_id, `dictionary[${i}].sys_id`);
  str(row.name, `dictionary[${i}].name`);
  if (typeof row.element !== 'string') throw new ServiceNowIngestError(`dictionary[${i}].element must be a string`);
  optStr(row.column_label, `dictionary[${i}].column_label`);
}

/**
 * Maps caller-supplied `sys_db_object` / `sys_dictionary` rows to a
 * `CanonicalGraphDraft`. Pure and synchronous; the input is only read.
 *
 * Mapping: table row -> `table` entity; non-empty dictionary element -> `field`
 * entity plus a table -> field `contains-field` relationship; `super_class`
 * resolving (by sys_id) to a supplied table -> child -> parent `extends`.
 *
 * Treatment of empty `element` rows: the row is validated (its owning table
 * must still resolve) and then skipped; it yields no entity or relationship.
 *
 * Fails with `ServiceNowIngestError` on: invalid rows, duplicate sys_ids,
 * duplicate table names, duplicate (table, element) pairs or any other
 * canonical id collision, an owning table that was not supplied, and a
 * non-empty `super_class` that does not resolve to a supplied table (including
 * a table extending itself). Reference fields, ownership, ACLs and other
 * relationships are not modelled.
 */
function mapServiceNowSchema(input: Readonly<ServiceNowSchemaInput>): CanonicalGraphDraft {
  if (!input || !Array.isArray(input.tables) || !Array.isArray(input.dictionary)) {
    throw new ServiceNowIngestError('input requires tables and dictionary arrays');
  }
  input.tables.forEach(validateTable);
  input.dictionary.forEach(validateDictionary);
  uniqueSysIds(input.tables, TABLE_TYPE);
  uniqueSysIds(input.dictionary, DICTIONARY_TYPE);

  const entities = new Map<string, SnapshotEntity>();
  const relationships = new Map<string, SnapshotRelationship>();
  const tableBySysId = new Map<string, SysDbObjectRow>();
  const tableByName = new Map<string, SysDbObjectRow>();

  const tableRef = (t: SysDbObjectRow): SourceRef => ({
    sourceId: SERVICENOW_SOURCE_ID,
    nativeType: TABLE_TYPE,
    nativeId: t.sys_id,
    metadata: {name: t.name},
  });

  for (const t of input.tables) {
    if (tableByName.has(t.name)) throw new ServiceNowIngestError(`duplicate table name "${t.name}"`);
    tableByName.set(t.name, t);
    tableBySysId.set(t.sys_id, t);
    const entity: SnapshotEntity = {
      id: tableEntityId(t.name),
      kind: 'table',
      name: t.name,
      sources: [tableRef(t)],
    };
    if (t.label !== undefined) entity.attributes = {label: t.label};
    addUnique(entities, entity);
  }

  input.tables.forEach((t, i) => {
    const parentSysId = referenceValue(t.super_class, `tables[${i}].super_class`);
    if (parentSysId === undefined) return;
    const parent = tableBySysId.get(parentSysId);
    if (!parent) {
      throw new ServiceNowIngestError(
        `table "${t.name}" extends sys_id "${parentSysId}" which is not in the supplied tables`,
      );
    }
    if (parent === t) throw new ServiceNowIngestError(`table "${t.name}" cannot extend itself`);
    addUnique(relationships, {
      id: extendsId(t.name, parent.name),
      kind: 'extends',
      from: tableEntityId(t.name),
      to: tableEntityId(parent.name),
      sources: [tableRef(t)],
    });
  });

  for (const d of input.dictionary) {
    const table = tableByName.get(d.name);
    if (!table) {
      throw new ServiceNowIngestError(
        `dictionary row "${d.sys_id}" belongs to table "${d.name}" which is not in the supplied tables`,
      );
    }
    if (d.element.trim().length === 0) continue; // collection row: no field

    const dictRef: SourceRef = {
      sourceId: SERVICENOW_SOURCE_ID,
      nativeType: DICTIONARY_TYPE,
      nativeId: d.sys_id,
      metadata: {element: d.element, table: d.name},
    };
    const field: SnapshotEntity = {
      id: fieldEntityId(d.name, d.element),
      kind: 'field',
      name: d.element,
      sources: [dictRef],
    };
    if (d.column_label !== undefined) field.attributes = {label: d.column_label};
    addUnique(entities, field);
    addUnique(relationships, {
      id: containsFieldId(d.name, d.element),
      kind: 'contains-field',
      from: tableEntityId(d.name),
      to: field.id,
      sources: [dictRef, tableRef(table)],
    });
  }

  return {entities: [...entities.values()], relationships: [...relationships.values()]};
}

/**
 * Offline ServiceNow schema adapter. Run it through the shared `executeAdapter`,
 * which owns the snapshot envelope, normalization and fingerprint.
 */
export const serviceNowSchemaAdapter: SourceAdapter<ServiceNowSchemaInput> = {
  sourceId: SERVICENOW_SOURCE_ID,
  map: mapServiceNowSchema,
};
