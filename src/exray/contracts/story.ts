/**
 * StorySpec: narrative decisions only.
 *
 * Which facts from an EvidenceBundle are told, in what order, to whom, with
 * which statement. A story references evidence by id; it never restates the
 * facts and never says how anything should look.
 */

export type Audience = 'engineer' | 'architect' | 'consultant' | 'executive';

/**
 * What a beat is for. The scene builder maps each intent to a scene type.
 * This milestone implements `reveal-change` only.
 */
export type BeatIntent = 'establish' | 'reveal-change' | 'synthesize';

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
