import {fingerprint} from '../utils';
import {
  SNAPSHOT_SCHEMA,
  type CanonicalSnapshot,
  type JsonObject,
  type JsonValue,
  type SnapshotEntity,
  type SnapshotRelationship,
  type SourceRef,
} from './snapshot';

/** Thrown for any invalid snapshot; the message names the offending field. */
export class SnapshotValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotValidationError';
  }
}

function requireString(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new SnapshotValidationError(`${path} must be a non-empty, non-blank string`);
  }
  return value;
}

function optionalString(value: unknown, path: string): string | undefined {
  return value === undefined ? undefined : requireString(value, path);
}

/** Deep copy with object keys sorted; array order preserved; JSON-only. */
function canonicalJson(value: unknown, path: string): JsonValue {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new SnapshotValidationError(`${path} must be a finite number`);
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item, i) => canonicalJson(item, `${path}[${i}]`));
  }
  if (typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      throw new SnapshotValidationError(`${path} must be a plain JSON object`);
    }
    const source = value as Record<string, unknown>;
    const out: JsonObject = {};
    for (const key of Object.keys(source).sort()) {
      if (source[key] === undefined) {
        throw new SnapshotValidationError(`${path}.${key} must not be undefined`);
      }
      out[key] = canonicalJson(source[key], `${path}.${key}`);
    }
    return out;
  }
  throw new SnapshotValidationError(`${path} is not JSON-compatible`);
}

function normalizeObject(value: JsonObject | undefined, path: string): JsonObject | undefined {
  return value === undefined ? undefined : (canonicalJson(value, path) as JsonObject);
}

function normalizeSources(sources: SourceRef[] | undefined, path: string): SourceRef[] {
  if (!Array.isArray(sources) || sources.length === 0) {
    throw new SnapshotValidationError(`${path} must contain at least one source reference`);
  }
  return sources.map((s, i) => {
    const p = `${path}[${i}]`;
    const out: SourceRef = {sourceId: requireString(s?.sourceId, `${p}.sourceId`)};
    const nativeType = optionalString(s.nativeType, `${p}.nativeType`);
    const nativeId = optionalString(s.nativeId, `${p}.nativeId`);
    const metadata = normalizeObject(s.metadata, `${p}.metadata`);
    if (nativeType !== undefined) out.nativeType = nativeType;
    if (nativeId !== undefined) out.nativeId = nativeId;
    if (metadata !== undefined) out.metadata = metadata;
    return out;
  });
}

function byId<T extends {id: string}>(a: T, b: T): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Validates a snapshot and returns its canonical form: entities and
 * relationships ordered by id, object keys sorted, arrays preserved. Pure; the
 * input is never mutated and nothing is generated.
 */
export function normalizeSnapshot(input: CanonicalSnapshot): CanonicalSnapshot {
  const m = input?.metadata;
  if (!m) throw new SnapshotValidationError('metadata is required');
  const metadata = {
    schema: requireString(m.schema, 'metadata.schema'),
    snapshotId: requireString(m.snapshotId, 'metadata.snapshotId'),
    scopeId: requireString(m.scopeId, 'metadata.scopeId'),
    sourceId: requireString(m.sourceId, 'metadata.sourceId'),
    capturedAt: requireString(m.capturedAt, 'metadata.capturedAt'),
  };
  if (metadata.schema !== SNAPSHOT_SCHEMA) {
    throw new SnapshotValidationError(`metadata.schema must be "${SNAPSHOT_SCHEMA}", got "${metadata.schema}"`);
  }
  if (!Array.isArray(input.entities) || !Array.isArray(input.relationships)) {
    throw new SnapshotValidationError('entities and relationships must be arrays');
  }

  const entityIds = new Set<string>();
  const entities = input.entities.map((e, i): SnapshotEntity => {
    const p = `entities[${i}]`;
    const id = requireString(e?.id, `${p}.id`);
    if (entityIds.has(id)) throw new SnapshotValidationError(`duplicate entity id "${id}"`);
    entityIds.add(id);
    const out: SnapshotEntity = {
      id,
      kind: requireString(e.kind, `${p}.kind`),
      name: requireString(e.name, `${p}.name`),
      sources: normalizeSources(e.sources, `${p}.sources`),
    };
    const description = optionalString(e.description, `${p}.description`);
    const attributes = normalizeObject(e.attributes, `${p}.attributes`);
    if (description !== undefined) out.description = description;
    if (attributes !== undefined) out.attributes = attributes;
    return out;
  });

  const relationshipIds = new Set<string>();
  const relationships = input.relationships.map((r, i): SnapshotRelationship => {
    const p = `relationships[${i}]`;
    const id = requireString(r?.id, `${p}.id`);
    if (relationshipIds.has(id)) throw new SnapshotValidationError(`duplicate relationship id "${id}"`);
    relationshipIds.add(id);
    const from = requireString(r.from, `${p}.from`);
    const to = requireString(r.to, `${p}.to`);
    if (!entityIds.has(from)) {
      throw new SnapshotValidationError(`relationship "${id}" has dangling from "${from}"`);
    }
    if (!entityIds.has(to)) {
      throw new SnapshotValidationError(`relationship "${id}" has dangling to "${to}"`);
    }
    const out: SnapshotRelationship = {
      id,
      kind: requireString(r.kind, `${p}.kind`),
      from,
      to,
      sources: normalizeSources(r.sources, `${p}.sources`),
    };
    const attributes = normalizeObject(r.attributes, `${p}.attributes`);
    if (attributes !== undefined) out.attributes = attributes;
    return out;
  });

  return {metadata, entities: entities.sort(byId), relationships: relationships.sort(byId)};
}

/**
 * Deterministic identity / change signal for a snapshot (32-bit, via the shared
 * stable-JSON fingerprint). Not a cryptographic or security claim.
 */
export function snapshotFingerprint(snapshot: CanonicalSnapshot): string {
  return fingerprint(normalizeSnapshot(snapshot));
}
