import {fnv1a32, hex32} from './hash';

/**
 * JSON serialisation with sorted object keys, so two structurally equal
 * values always produce the same text. Used to fingerprint render plans.
 */
export function stableStringify(value: unknown, indent = 0): string {
  return JSON.stringify(sortKeys(value), null, indent);
}

/** Short, stable fingerprint of any JSON-serialisable value. */
export function fingerprint(value: unknown): string {
  return hex32(fnv1a32(stableStringify(value)));
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeys);
  }
  if (value && typeof value === 'object') {
    const source = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(source).sort()) {
      sorted[key] = sortKeys(source[key]);
    }
    return sorted;
  }
  return value;
}
