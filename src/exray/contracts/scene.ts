import type {ChangeState} from './evidence';

/**
 * SceneSpec: visual instructions, still free of pixels.
 *
 * A SceneSpec says WHAT appears in one scene and in what semantic role:
 * nodes in a flow order, connectors between them, labels, change indicators,
 * a camera intention and transitions. It never contains coordinates, colours,
 * fonts or Motion Canvas objects. The compiler decides all of that.
 */

/** Scene types the compiler knows how to render. One for this milestone. */
export type SceneType = 'architecture-change';

export interface NodeElement {
  type: 'node';
  id: string;
  title: string;
  subtitle?: string;
  /** A style category key (resolved by the style pack), e.g. "gateway". */
  category: string;
  /** Position in the flow, 0-based. Layout follows this order. */
  order: number;
  emphasis: 'focus' | 'context';
}

export interface ConnectorElement {
  type: 'connector';
  id: string;
  from: string;
  to: string;
  lineStyle: 'solid' | 'dashed';
  arrow: boolean;
  label?: string;
}

export type LabelRole = 'title' | 'caption' | 'marker' | 'annotation';

export interface LabelElement {
  type: 'label';
  id: string;
  text: string;
  role: LabelRole;
  /** Element id this label belongs to (annotations only). */
  attachTo?: string;
  /** Phase id a caption belongs to (captions only). */
  phase?: string;
}

export interface ChangeIndicatorElement {
  type: 'change-indicator';
  id: string;
  /** Node element id. */
  target: string;
  state: ChangeState;
  /** Short badge text, e.g. "MODIFIED". */
  text: string;
  /** Optional one-line explanation shown with the indicator. */
  detail?: string;
  /** The attribute that changed and its values, when the evidence states them. */
  attribute?: string;
  before?: string;
  after?: string;
}

export type SceneElement = NodeElement | ConnectorElement | LabelElement | ChangeIndicatorElement;

export interface SceneCamera {
  /** `fit` frames everything; `focus` eases toward one element. */
  framing: 'fit' | 'focus';
  focusElementId?: string;
  /** Scale factor for `focus`, e.g. 1.08. */
  zoom?: number;
}

export interface SceneTransition {
  kind: 'fade' | 'none';
  /** Seconds. */
  duration: number;
}

export interface SceneTransitions {
  enter: SceneTransition;
  exit: SceneTransition;
}

export type PhaseIntent = 'establish' | 'follow' | 'reveal-change' | 'return-to-context';

/**
 * One phase of a scene's timeline, in semantic terms: what it is for, how long
 * it lasts, which elements it brings in. No timing offsets, no pixels.
 */
export interface ScenePhase {
  id: string;
  intent: PhaseIntent;
  /** Seconds. */
  duration: number;
  /** Id of the caption label element that states this phase. */
  captionId: string;
  focus: string[];
  reveals: {nodes: string[]; connectors: string[]; indicators: string[]};
  /** `follow` only: connector ids in travel order (a single directed chain). */
  path?: string[];
  /** `follow` only: label for what travels. */
  flowLabel?: string;
}

export interface SceneSpec {
  id: string;
  type: SceneType;
  /** Seconds, total, including transitions. Equals the sum of phase durations. */
  duration: number;
  camera: SceneCamera;
  elements: SceneElement[];
  /** At least one phase. A single-phase scene behaves as in Milestone 1. */
  phases: ScenePhase[];
  transitions: SceneTransitions;
}
