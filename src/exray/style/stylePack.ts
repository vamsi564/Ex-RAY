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
