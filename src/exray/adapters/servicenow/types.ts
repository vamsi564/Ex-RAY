/**
 * Bounded native input for the ServiceNow schema adapter (M3-B1).
 *
 * Caller-supplied exported rows only. Two record sets are accepted:
 * `sys_db_object` (tables) and `sys_dictionary` (dictionary entries). Nothing
 * else about the platform is modelled here.
 *
 * Evidence boundary: public documentation supports that `sys_db_object` holds
 * one record per table, `sys_dictionary` defines tables/fields, `super_class`
 * (Extends table) expresses inheritance, and the Table API returns a reference
 * field's sys_id as its value. The exact raw `name` / `element` input shapes and
 * the empty-`element` treatment are adapter assumptions to revalidate before
 * any live capture; they are not claimed as live-verified.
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

/** Already-captured native rows only; snapshot metadata comes from `SnapshotContext`. */
export interface ServiceNowSchemaInput {
  tables: readonly SysDbObjectRow[];
  dictionary: readonly SysDictionaryRow[];
}
