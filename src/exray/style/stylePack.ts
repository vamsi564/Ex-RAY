import type {ChangeState} from '../contracts/evidence';

/**
 * A StylePack is the complete visual vocabulary of a render: colours, fonts,
 * sizes, motion timings and the variation envelope. It is versioned, and the
 * version is part of the seed identity, so a style change is a visible break
 * rather than a silent drift.
 *
 * Nothing here references business facts or narrative; keys like "gateway"
 * are visual categories a SceneSpec may ask for.
 */

export interface CategoryStyle {
  accent: string;
  fill: string;
  stroke: string;
}

export interface ChangeStyle {
  /** Ring / indicator colour. */
  color: string;
  badgeFill: string;
  badgeText: string;
}

export interface CameraPolicy {
  mode: 'fixed' | 'focus';
}

export interface PhasePolicy {
  /** Seconds a caption takes to fade out before the next one fades in. */
  captionCrossfade: number;
  /** Opacity of unchanged elements while a change is being revealed. */
  quietLevel: number;
  /** Opacity of unchanged elements in the final context. */
  contextLevel: number;
  /** Seconds an opacity change takes. */
  quietDuration: number;
  /** Seconds between a reveal-change phase start and its indicator. */
  indicatorLead: number;
  traveller: {
    radius: number;
    fill: string;
    stroke: string;
    lineWidth: number;
    /** Seconds per connector, capped so the phase is not exceeded. */
    segmentDuration: number;
    fade: number;
    label: {fontSize: number; fontWeight: number; color: string; offsetY: number};
  };
  changeDetail: {
    attributeSize: number;
    attributeColor: string;
    valueSize: number;
    beforeColor: string;
    afterColor: string;
    afterWeight: number;
    arrow: string;
    arrowColor: string;
    gap: number;
    /** Seconds between the attribute, the before value and the after value appearing. */
    revealStep: number;
  };
}

export interface TextureEnvelope {
  count: [number, number];
  radius: [number, number];
  alpha: [number, number];
  distribution: 'uniform' | 'peripheral';
  /** `peripheral` only: the clear central reading area (half-axes in px). */
  clear?: {rx: number; ry: number};
  /** `peripheral` only: how steeply density grows toward the edges (>= 1). */
  edgeBias?: number;
}

export interface TexturePolicy {
  algorithm: 'stipple-field/1';
  color: string;
  /** Distance from the frame edge that stays free of points. */
  margin: number;
  /** Hard limits every envelope must respect; the planner rejects a pack that breaks them. */
  limits: {maxPoints: number; maxAlpha: number; maxRadius: number};
  envelopes: Record<string, TextureEnvelope>;
  /** Explicit variant -> envelope choices; unmapped variants pick a seeded envelope. */
  variantEnvelopes: Record<string, string>;
}

export interface StylePack {
  name: string;
  version: string;
  frame: {
    width: number;
    height: number;
    /** Distance from the frame edge that content keeps clear. */
    safeInset: number;
  };
  background: string;
  font: {
    sans: string;
    mono: string;
  };
  text: {
    title: string;
    subtitle: string;
    caption: string;
    marker: string;
  };
  node: {
    width: number;
    height: number;
    radius: number;
    /** Preferred horizontal gap between neighbouring nodes in a flow. */
    gap: number;
    /** Smallest gap the planner may compress to before reporting overflow. */
    minGap: number;
    lineWidth: number;
    accentBar: number;
    titleSize: number;
    subtitleSize: number;
    /** Baseline y of the flow row in frame coordinates. */
    flowY: number;
    shadowColor: string;
    shadowBlur: number;
    shadowOffsetY: number;
    /**
     * Optional explicit shadow passed to the node primitive. Absent keeps the
     * primitive's built-in shadow (the Milestone 1 packs rely on that and the
     * three fields above are not forwarded; see README known limits).
     */
    shadow?: {color: string; blur: number; offsetY: number};
  };
  /** Must contain a `default` entry. */
  categories: Record<string, CategoryStyle>;
  connector: {
    stroke: string;
    lineWidth: number;
    arrowSize: number;
    dash: number[];
    /** Gap between a node edge and the connector end. */
    inset: number;
  };
  caption: {
    y: number;
    fontSize: number;
    fill: string;
    textColor: string;
    padding: [number, number];
    radius: number;
    /** Optional hairline edge; absent keeps the primitive's default (no stroke). */
    stroke?: string;
    lineWidth?: number;
    /** 'none' removes the primitive's default soft shadow for a crisp pill. */
    shadow?: 'none';
  };
  change: Record<ChangeState, ChangeStyle>;
  indicator: {
    /** Ring padding around the node. */
    padding: number;
    lineWidth: number;
    badgeFontSize: number;
    badgePadding: [number, number];
    badgeRadius: number;
    detailFontSize: number;
    detailColor: string;
    /** Vertical gap from the ring to the badge / detail. */
    gap: number;
  };
  motion: {
    nodeReveal: number;
    nodeStagger: number;
    connectorDraw: number;
    indicatorReveal: number;
    pulseDuration: number;
    focusDuration: number;
    /** A hold shorter than this is reported as a warning in the plan. */
    minHold: number;
  };
  /** Optional: fixed camera (no focus move) or Milestone 1 focus behaviour (default). */
  camera?: CameraPolicy;
  /** Optional: how multi-phase scenes behave (captions, quieting, the flow traveller, change detail). */
  phases?: PhasePolicy;
  /** Optional: a background texture; absent means none. */
  texture?: TexturePolicy;
  /** The variation envelope: the only things a seed is allowed to change. */
  variation: {
    /** Max positional jitter per axis, px. */
    nodeJitter: number;
    /** Max per-node reveal timing offset, seconds. Must be < nodeStagger / 2. */
    staggerJitter: number;
    /** Inclusive range of indicator pulses. */
    pulseCount: [number, number];
    /** Range of the pulse scale peak. */
    pulseScale: [number, number];
  };
}
