import {combine32, fnv1a32, mix32} from './hash';

/**
 * Deterministic seed engine.
 *
 * The Ex-RAY rendering path never uses platform randomness. Every visual decision
 * that is allowed to vary (positional jitter, timing micro-variation, pulse
 * counts, selections) draws from an `Rng` created here, and every `Rng` is
 * fully determined by a `SeedIdentity`.
 *
 * Guarantees:
 *   - identical identity -> identical seed -> identical value sequence;
 *   - `fork(label)` yields an independent sub-stream that depends only on the
 *     parent seed and the label, never on how many values were drawn before,
 *     so adding one element to a scene does not reshuffle every other one.
 */

/** The five identity fields that define an effective seed. */
export interface SeedIdentity {
  customerId: string;
  storyId: string;
  snapshotId: string;
  styleVersion: string;
  variant: string;
}

/** Bumping this changes every derived seed on purpose (a visible break). */
export const SEED_SCHEME = 'exray-seed-v1';

const IDENTITY_FIELDS: ReadonlyArray<keyof SeedIdentity> = [
  'customerId',
  'storyId',
  'snapshotId',
  'styleVersion',
  'variant',
];

/**
 * The canonical text a seed is derived from. Fields are escaped so that no
 * two different identities can collide on the separator.
 */
export function canonicalSeedString(identity: SeedIdentity): string {
  const parts = [SEED_SCHEME];
  for (const field of IDENTITY_FIELDS) {
    const value = identity[field];
    if (typeof value !== 'string' || value.length === 0) {
      throw new Error(`SeedIdentity.${field} must be a non-empty string`);
    }
    parts.push(value.replace(/\\/g, '\\\\').replace(/\|/g, '\\|'));
  }
  return parts.join('|');
}

/** Effective seed: an unsigned 32-bit integer derived from the identity. */
export function deriveSeed(identity: SeedIdentity): number {
  return fnv1a32(canonicalSeedString(identity));
}

export interface Jitter {
  x: number;
  y: number;
}

/** A deterministic pseudo-random stream. */
export interface Rng {
  /** The seed this stream was created from. */
  readonly seed: number;
  /** Human-readable path of forks, e.g. "root/scene-1/node:runtime". */
  readonly label: string;
  /** Uniform float in [0, 1). */
  float(): number;
  /** Uniform float in [min, max). */
  range(min: number, max: number): number;
  /** Uniform integer in [min, max], both inclusive. */
  int(min: number, max: number): number;
  /** One element of a non-empty list. */
  pick<T>(items: readonly T[]): T;
  /** +1 or -1. */
  sign(): 1 | -1;
  /** A positional offset with each axis in [-amplitude, amplitude]. */
  jitter(amplitude: number): Jitter;
  /** An independent sub-stream keyed by `label` (order-independent). */
  fork(label: string): Rng;
}

/**
 * Creates an `Rng` from a 32-bit seed. The generator is mulberry32: small,
 * fast, statistically adequate for visual jitter, and trivially portable.
 */
export function createRng(seed: number, label = 'root'): Rng {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new Error(`seed must be an unsigned 32-bit integer, got ${seed}`);
  }
  let state = mix32(seed);

  const float = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const rng: Rng = {
    seed,
    label,
    float,
    range(min, max) {
      if (!(max >= min)) {
        throw new Error(`range: max (${max}) must be >= min (${min})`);
      }
      return min + float() * (max - min);
    },
    int(min, max) {
      if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
        throw new Error(`int: expected integers with max >= min, got ${min}..${max}`);
      }
      return min + Math.floor(float() * (max - min + 1));
    },
    pick(items) {
      if (items.length === 0) {
        throw new Error('pick: cannot pick from an empty list');
      }
      return items[Math.floor(float() * items.length)];
    },
    sign() {
      return float() < 0.5 ? -1 : 1;
    },
    jitter(amplitude) {
      if (!(amplitude >= 0)) {
        throw new Error(`jitter: amplitude must be >= 0, got ${amplitude}`);
      }
      return {
        x: (float() * 2 - 1) * amplitude,
        y: (float() * 2 - 1) * amplitude,
      };
    },
    fork(childLabel) {
      return createRng(combine32(seed, fnv1a32(childLabel)), `${label}/${childLabel}`);
    },
  };
  return rng;
}

/** Convenience: an `Rng` straight from a `SeedIdentity`. */
export function createSeededRng(identity: SeedIdentity): Rng {
  return createRng(deriveSeed(identity));
}
