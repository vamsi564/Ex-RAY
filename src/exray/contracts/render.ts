import {deriveSeed, type SeedIdentity} from '../utils/seed';

/**
 * RenderSpec: which story, for which customer and snapshot, in which style,
 * and the effective seed all variable visual decisions derive from.
 */
export interface RenderSpec extends SeedIdentity {
  storyId: string;
  customerId: string;
  snapshotId: string;
  /** Style pack name, e.g. "stone-light". */
  stylePack: string;
  /** Style pack version, e.g. "1". Part of the seed identity on purpose. */
  styleVersion: string;
  /** Controlled variation key. Changing only this changes only seeded decisions. */
  variant: string;
  /**
   * Effective seed. Always derived from the five identity fields with
   * `deriveSeed`; never typed by hand. The compiler rejects a RenderSpec
   * whose seed does not match its identity.
   */
  seed: number;
}

export type RenderIdentity = Omit<RenderSpec, 'seed'>;

/** The only supported way to build a RenderSpec. */
export function createRenderSpec(identity: RenderIdentity): RenderSpec {
  return {...identity, seed: deriveSeed(identity)};
}

/** True when `spec.seed` is the seed its identity derives to. */
export function isRenderSpecConsistent(spec: RenderSpec): boolean {
  return spec.seed === deriveSeed(spec);
}
