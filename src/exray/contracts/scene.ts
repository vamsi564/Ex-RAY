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

export interface SceneSpec {
  id: string;
  type: SceneType;
  /** Seconds, total, including transitions. */
  duration: number;
  camera: SceneCamera;
  elements: SceneElement[];
  transitions: SceneTransitions;
}
