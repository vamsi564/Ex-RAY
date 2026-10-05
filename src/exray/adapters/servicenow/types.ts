/**
 * Bounded native input for the ServiceNow schema adapter (M3-B1).
 *
 * Caller-supplied exported rows only. Two record sets are accepted:
 * `sys_db_object` (tables) and `sys_dictionary` (dictionary entries). Nothing
 * else about the platform is modelled here.
 */

/**
 * A reference value as exported: either the bare value (a sys_id) or a
 * Table-API-style object whose `value` carries it. `link` and `display_value`
 * are accepted but never used for resolution.
 */
export type ServiceNowReference = string | {value: string; link?: string; display_value?: string};

/** Exported `sys_db_object` row. */
export interface SysDbObjectRow {
  sys_id: string;
  /** Table name. */
  name: string;
  label?: string;
  /** Reference (sys_id) to the extended table's `sys_db_object` row. Empty means none. */
  super_class?: ServiceNowReference;
}

/** Exported `sys_dictionary` row. */
export interface SysDictionaryRow {
  sys_id: string;
  /** Owning table name. */
  name: string;
  /** Field / column name. Empty marks a collection row and yields no field. */
  element: string;
  column_label?: string;
}

/** Metadata is supplied by the caller and preserved verbatim. */
export interface ServiceNowSchemaMetadata {
  snapshotId: string;
  scopeId: string;
  capturedAt: string;
}

export interface ServiceNowSchemaInput {
  metadata: ServiceNowSchemaMetadata;
  tables: readonly SysDbObjectRow[];
  dictionary: readonly SysDictionaryRow[];
}
