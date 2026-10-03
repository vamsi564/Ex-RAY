/**
 * StorySpec: narrative decisions only.
 *
 * Which facts from an EvidenceBundle are told, in what order, to whom, with
 * which statement. A story references evidence by id; it never restates the
 * facts and never says how anything should look.
 */

export type Audience = 'engineer' | 'architect' | 'consultant' | 'executive';

/**
 * What a beat is for. Beats that share a `scene` key become phases of one
 * composition; the scene builder validates what each intent needs:
 *   establish          - show the included structure
 *   follow             - one illustrated flow travels the included relationships (a chain)
 *   reveal-change      - call out the included changes
 *   return-to-context  - settle: everything visible, changed elements clear
 * `synthesize` is reserved and not supported.
 */
export type BeatIntent = 'establish' | 'follow' | 'reveal-change' | 'return-to-context' | 'synthesize';

export interface BeatSelection {
  /** Entity ids to show, in narrative order. */
  entities: string[];
  /** Relationship ids to show. Both ends must be among `entities`. */
  relationships: string[];
  /** Change ids to call out. Each target must be among `entities`. */
  changes: string[];
}

export interface StoryBeat {
  id: string;
  intent: BeatIntent;
  /** The one sentence the viewer should take away from this beat. */
  statement: string;
  /** Entity ids the viewer's attention should land on (may be empty). */
  focus: string[];
  includes: BeatSelection;
  emphasis?: 'low' | 'normal' | 'high';
  /** Seconds. */
  targetDuration: number;
  /**
   * Consecutive beats with the same key are phases of one scene (one stable
   * composition). Absent: the beat is a scene of its own.
   */
  scene?: string;
  /** For `follow` beats: what travels along the relationships, in the viewer's words. */
  flow?: {label: string};
}

export interface StorySpec {
  id: string;
  title: string;
  audience: Audience;
  /** Seconds, for the whole story. */
  targetDuration: number;
  /** The EvidenceBundle this story is told from. */
  evidenceBundleId: string;
  beats: StoryBeat[];
}
