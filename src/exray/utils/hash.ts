/**
 * Pure 32-bit hashing helpers for the deterministic seed engine.
 *
 * Everything here is integer arithmetic on strings and numbers: no Date, no
 * platform randomness, no platform-dependent behaviour. The same input yields the
 * same output in Node, in the Motion Canvas editor and in a headless render.
 */

/** FNV-1a, 32-bit, over UTF-16 code units. Returns an unsigned integer. */
export function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** MurmurHash3 32-bit finaliser: spreads the bits of a seed before use. */
export function mix32(value: number): number {
  let x = value >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

/** Combines two 32-bit values into one, order-sensitive. */
export function combine32(a: number, b: number): number {
  return mix32(((a >>> 0) ^ Math.imul(b >>> 0, 0x9e3779b1)) >>> 0);
}

/** Unsigned 32-bit hash rendered as fixed-width hex, for reports and logs. */
export function hex32(value: number): string {
  return (value >>> 0).toString(16).padStart(8, '0');
}
