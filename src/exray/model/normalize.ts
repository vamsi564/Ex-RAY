import {fingerprint, stableStringify} from '../utils';
import {
  SNAPSHOT_SCHEMA,
  type CanonicalSnapshot,
  type Entity,
  type JsonObject,
  type JsonValue,
  type Relationship,
  type SourceRef,
} from './snapshot';

/** Thrown for any contract violation; the message names the offending item. */
export class SnapshotValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotValidationError';
  }
}

function fail(message: string): never {
  throw new SnapshotValidationError(message);
}

function requireText(value: unknown, what: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    fail(`${what} must be a non-empty string`);
  }
  return value;
}

/** Deep copy with sorted object keys; arrays keep their order. Rejects non-JSON values. */
function canonicalJson(value: unknown, where: string): JsonValue {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      fail(`${where}: numbers must be finite`);
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item, i) => canonicalJson(item, `${where}[${i}]`));
  }
  if (typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const source = value as Record<string, unknown>;
    const out: {[key: string]: JsonValue} = {};
    for (const key of Object.keys(source).sort()) {
      out[key] = canonicalJson(source[key], `${where}.${key}`);
    }
    return out;
  }
  return fail(`${where}: value is not JSON-compatible`);
}

function canonicalAttributes(value: unknown, where: string): JsonObject {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    fail(`${where} must be an object`);
  }
  return canonicalJson(value, where) as JsonObject;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function normalizeSources(sources: unknown, where: string): SourceRef[] {
  if (!Array.isArray(sources) || sources.length === 0) {
    fail(`${where} must have at least one source reference`);
  }
  const refs = sources.map((raw: Partial<SourceRef> | null, i) => {
    const at = `${where}.sources[${i}]`;
    if (raw === null || typeof raw !== 'object') {
      fail(`${at} must be an object`);
    }
    const ref: SourceRef = {sourceId: requireText(raw.sourceId, `${at}.sourceId`)};
    if (raw.nativeType !== undefined) ref.nativeType = requireText(raw.nativeType, `${at}.nativeType`);
    if (raw.nativeId !== undefined) ref.nativeId = requireText(raw.nativeId, `${at}.nativeId`);
    return ref;
  });
  // Source references are an unordered set of anchors: order by canonical text.
  return refs
    .map(ref => ({text: stableStringify(ref), ref}))
    .sort((a, b) => compareText(a.text, b.text))
    .map(item => item.ref);
}

function byId<T extends {id: string}>(a: T, b: T): number {
  return compareText(a.id, b.id);
}

/**
 * Validates a snapshot and returns its canonical form: entities and
 * relationships ordered by id, object keys sorted, source references ordered,
 * attribute arrays untouched. Pure; the input is not mutated.
 */
export function normalizeSnapshot(input: CanonicalSnapshot): CanonicalSnapshot {
  const meta = input.metadata;
  if (!meta) fail('metadata is required');
  if (meta.schema !== SNAPSHOT_SCHEMA) fail(`metadata.schema must be "${SNAPSHOT_SCHEMA}"`);
  const metadata = {
    schema: SNAPSHOT_SCHEMA,
    snapshotId: requireText(meta.snapshotId, 'metadata.snapshotId'),
    scopeId: requireText(meta.scopeId, 'metadata.scopeId'),
    sourceSystem: requireText(meta.sourceSystem, 'metadata.sourceSystem'),
    capturedAt: requireText(meta.capturedAt, 'metadata.capturedAt'),
  } as const;

  const entityIds = new Set<string>();
  const entities: Entity[] = (input.entities ?? []).map(raw => {
    const id = requireText(raw.id, 'entity id');
    if (entityIds.has(id)) fail(`duplicate entity id "${id}"`);
    entityIds.add(id);
    const entity: Entity = {
      id,
      kind: requireText(raw.kind, `entity "${id}" kind`),
      name: requireText(raw.name, `entity "${id}" name`),
      attributes: canonicalAttributes(raw.attributes ?? {}, `entity "${id}" attributes`),
      sources: normalizeSources(raw.sources, `entity "${id}"`),
    };
    if (raw.description !== undefined) entity.description = String(raw.description);
    return entity;
  });

  const relationshipIds = new Set<string>();
  const relationships: Relationship[] = (input.relationships ?? []).map(raw => {
    const id = requireText(raw.id, 'relationship id');
    if (relationshipIds.has(id)) fail(`duplicate relationship id "${id}"`);
    relationshipIds.add(id);
    const from = requireText(raw.from, `relationship "${id}" from`);
    const to = requireText(raw.to, `relationship "${id}" to`);
    if (!entityIds.has(from)) fail(`relationship "${id}" has dangling from "${from}"`);
    if (!entityIds.has(to)) fail(`relationship "${id}" has dangling to "${to}"`);
    const rel: Relationship = {
      id,
      kind: requireText(raw.kind, `relationship "${id}" kind`),
      from,
      to,
      sources: normalizeSources(raw.sources, `relationship "${id}"`),
    };
    if (raw.attributes !== undefined) {
      rel.attributes = canonicalAttributes(raw.attributes, `relationship "${id}" attributes`);
    }
    return rel;
  });

  return {metadata, entities: entities.sort(byId), relationships: relationships.sort(byId)};
}

/**
 * Deterministic identity/change signal over the normalized snapshot.
 * Not a cryptographic digest and carries no security claim.
 */
export function snapshotFingerprint(snapshot: CanonicalSnapshot): string {
  return fingerprint(normalizeSnapshot(snapshot));
}
