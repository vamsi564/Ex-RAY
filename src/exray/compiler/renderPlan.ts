import type {
  ChangeIndicatorElement,
  ChangeState,
  ConnectorElement,
  LabelElement,
  NodeElement,
  RenderSpec,
  SceneSpec,
} from '../contracts';
import {isRenderSpecConsistent} from '../contracts/render';
import {getCategoryStyle, type StylePack} from '../style';
import {createRng, type Rng} from '../utils/seed';

/**
 * Render planner: SceneSpec + RenderSpec + StylePack -> RenderPlan.
 *
 * The RenderPlan is the compiler's complete set of visual decisions as plain
 * data: coordinates, sizes, colours, fonts and a timeline. It is pure (no
 * Motion Canvas, no DOM, no randomness other than the seeded `Rng`), which
 * makes determinism testable in Node and keeps the Motion Canvas emitter a
 * mechanical translation.
 *
 * Every seed-driven decision is recorded in `plan.decisions`, so a report can
 * show exactly what a variant changed.
 */

export interface PlannedNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  fill: string;
  stroke: string;
  lineWidth: number;
  accent: string;
  title: string;
  subtitle?: string;
  titleSize: number;
  subtitleSize: number;
  titleColor: string;
  subtitleColor: string;
  revealAt: number;
  revealDuration: number;
}

export interface PlannedConnector {
  id: string;
  points: Array<[number, number]>;
  stroke: string;
  lineWidth: number;
  dashed: boolean;
  arrow: boolean;
  arrowSize: number;
  revealAt: number;
  drawDuration: number;
}

export interface PlannedLabel {
  id: string;
  text: string;
  /** `screen` labels sit outside the camera; `world` labels move with it. */
  space: 'screen' | 'world';
  x: number;
  y: number;
  align: 'left' | 'center' | 'right';
  fontSize: number;
  fontWeight: number;
  letterSpacing: number;
  color: string;
  pill?: {fill: string; padding: [number, number]; radius: number};
  revealAt: number;
  revealDuration: number;
}

export interface PlannedIndicator {
  id: string;
  targetId: string;
  state: ChangeState;
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  color: string;
  lineWidth: number;
  badge: {
    text: string;
    offsetY: number;
    fill: string;
    textColor: string;
    fontSize: number;
    padding: [number, number];
    radius: number;
  };
  revealAt: number;
  revealDuration: number;
  pulses: number;
  pulseScale: number;
  pulseDuration: number;
}

export interface PlannedCamera {
  enter: {x: number; y: number; scale: number};
  focus?: {x: number; y: number; scale: number; at: number; duration: number};
}

export interface PlannedTimeline {
  enterKind: 'fade' | 'none';
  enterDuration: number;
  /** When the last reveal/pulse/camera move ends. */
  contentEnd: number;
  holdDuration: number;
  exitAt: number;
  exitKind: 'fade' | 'none';
  exitDuration: number;
}

export interface VisualDecision {
  element: string;
  decision: string;
  value: unknown;
  /** The rng fork the value came from. */
  stream: string;
}

export interface RenderPlan {
  sceneId: string;
  sceneType: SceneSpec['type'];
  stylePack: {name: string; version: string};
  seed: number;
  variant: string;
  frame: {width: number; height: number};
  background: string;
  font: {sans: string; mono: string};
  connectorDash: number[];
  duration: number;
  camera: PlannedCamera;
  nodes: PlannedNode[];
  connectors: PlannedConnector[];
  labels: PlannedLabel[];
  indicators: PlannedIndicator[];
  timeline: PlannedTimeline;
  decisions: VisualDecision[];
  warnings: string[];
}

/** How far a focused element drifts toward the frame centre (0 = stays put, 1 = centred). */
const FOCUS_PULL = 0.15;
/** Pause between phases, as a fraction of the node stagger. */
const PHASE_PAUSE = 0.8;

export function buildRenderPlan(scene: SceneSpec, render: RenderSpec, style: StylePack): RenderPlan {
  if (!isRenderSpecConsistent(render)) {
    throw new Error(`RenderSpec for story "${render.storyId}" has a seed that does not match its identity; build it with createRenderSpec()`);
  }
  if (render.stylePack !== style.name || render.styleVersion !== style.version) {
    throw new Error(`RenderSpec asks for ${render.stylePack}@${render.styleVersion} but received ${style.name}@${style.version}`);
  }
  if (scene.type !== 'architecture-change') {
    throw new Error(`Scene type "${scene.type}" is not supported by this compiler`);
  }
  if (style.variation.staggerJitter * 2 >= style.motion.nodeStagger) {
    throw new Error(`Style "${style.name}@${style.version}": staggerJitter must be < nodeStagger / 2 so reveal order is stable`);
  }

  const rng = createRng(render.seed).fork(scene.id);
  const decisions: VisualDecision[] = [];
  const warnings: string[] = [];
  const record = (element: string, decision: string, value: unknown, stream: Rng) =>
    decisions.push({element, decision, value, stream: stream.label});

  const nodeElements = scene.elements.filter((e): e is NodeElement => e.type === 'node').sort((a, b) => a.order - b.order);
  const connectorElements = scene.elements.filter((e): e is ConnectorElement => e.type === 'connector');
  const labelElements = scene.elements.filter((e): e is LabelElement => e.type === 'label');
  const indicatorElements = scene.elements.filter((e): e is ChangeIndicatorElement => e.type === 'change-indicator');

  const enterDuration = scene.transitions.enter.kind === 'fade' ? scene.transitions.enter.duration : 0;
  const exitDuration = scene.transitions.exit.kind === 'fade' ? scene.transitions.exit.duration : 0;
  const phasePause = style.motion.nodeStagger * PHASE_PAUSE;

  // ---- nodes: one horizontal flow row, in narrative order ----
  const n = nodeElements.length;
  if (n === 0) {
    throw new Error(`Scene "${scene.id}" has no nodes`);
  }
  const usable = style.frame.width - 2 * style.frame.safeInset;
  const minRowWidth = n * style.node.width + (n - 1) * style.node.minGap;
  if (minRowWidth > usable) {
    throw new Error(`Scene "${scene.id}": ${n} nodes need at least ${minRowWidth}px but only ${usable}px fit in one row (multi-row layout is a later milestone)`);
  }
  const fittedGap = n > 1 ? Math.min(style.node.gap, Math.floor((usable - n * style.node.width) / (n - 1))) : style.node.gap;
  if (fittedGap < style.node.gap) {
    warnings.push(`node gap compressed from ${style.node.gap}px to ${fittedGap}px to fit ${n} nodes in one row`);
  }
  const spacing = style.node.width + fittedGap;
  const firstX = -((n - 1) / 2) * spacing;
  const nodeStart = enterDuration * 0.5;

  const nodes: PlannedNode[] = nodeElements.map((el, i) => {
    const stream = rng.fork(`node:${el.id}`);
    const jitter = stream.jitter(style.variation.nodeJitter);
    const timing = stream.range(-style.variation.staggerJitter, style.variation.staggerJitter);
    record(el.id, 'position-jitter', {x: round(jitter.x), y: round(jitter.y)}, stream);
    record(el.id, 'reveal-offset', round(timing), stream);
    const colors = getCategoryStyle(style, el.category);
    return {
      id: el.id,
      x: round(firstX + i * spacing + jitter.x),
      y: round(style.node.flowY + jitter.y),
      width: style.node.width,
      height: style.node.height,
      radius: style.node.radius,
      fill: colors.fill,
      stroke: colors.stroke,
      lineWidth: style.node.lineWidth,
      accent: colors.accent,
      title: el.title,
      subtitle: el.subtitle,
      titleSize: style.node.titleSize,
      subtitleSize: style.node.subtitleSize,
      titleColor: style.text.title,
      subtitleColor: style.text.subtitle,
      revealAt: round(nodeStart + i * style.motion.nodeStagger + timing),
      revealDuration: style.motion.nodeReveal,
    };
  });
  const nodeById = new Map(nodes.map(node => [node.id, node]));
  const needNode = (id: string, what: string): PlannedNode => {
    const node = nodeById.get(id);
    if (!node) {
      throw new Error(`Scene "${scene.id}": ${what} references unknown node "${id}"`);
    }
    return node;
  };

  // ---- connectors: edge to edge, drawn once both ends are visible ----
  const connectors: PlannedConnector[] = connectorElements.map(el => {
    const from = needNode(el.from, `connector "${el.id}"`);
    const to = needNode(el.to, `connector "${el.id}"`);
    const half = style.node.width / 2 + style.connector.inset;
    let points: Array<[number, number]>;
    if (to.x > from.x) {
      points = [[round(from.x + half), from.y], [round(to.x - half), to.y]];
    } else if (to.x < from.x) {
      points = [[round(from.x - half), from.y], [round(to.x + half), to.y]];
    } else {
      const vhalf = style.node.height / 2 + style.connector.inset;
      const down = to.y > from.y ? 1 : -1;
      points = [[from.x, round(from.y + down * vhalf)], [to.x, round(to.y - down * vhalf)]];
    }
    return {
      id: el.id,
      points,
      stroke: style.connector.stroke,
      lineWidth: style.connector.lineWidth,
      dashed: el.lineStyle === 'dashed',
      arrow: el.arrow,
      arrowSize: style.connector.arrowSize,
      revealAt: round(Math.max(from.revealAt, to.revealAt) + style.motion.nodeReveal * 0.5),
      drawDuration: style.motion.connectorDraw,
    };
  });

  const structureEnd = Math.max(
    ...nodes.map(node => node.revealAt + node.revealDuration),
    ...connectors.map(c => c.revealAt + c.drawDuration),
  );

  // ---- change indicators: ring + badge on the target node, then pulses ----
  const indicators: PlannedIndicator[] = indicatorElements.map((el, i) => {
    const target = needNode(el.target, `change indicator "${el.id}"`);
    const stream = rng.fork(`indicator:${el.id}`);
    const pulses = stream.int(style.variation.pulseCount[0], style.variation.pulseCount[1]);
    const pulseScale = round(stream.range(style.variation.pulseScale[0], style.variation.pulseScale[1]), 4);
    record(el.id, 'pulse-count', pulses, stream);
    record(el.id, 'pulse-scale', pulseScale, stream);
    const change = style.change[el.state];
    const pad = style.indicator.padding;
    return {
      id: el.id,
      targetId: target.id,
      state: el.state,
      x: target.x,
      y: target.y,
      width: target.width + 2 * pad,
      height: target.height + 2 * pad,
      radius: target.radius + pad,
      color: change.color,
      lineWidth: style.indicator.lineWidth,
      badge: {
        text: el.text,
        offsetY: round(-(target.height / 2 + pad + style.indicator.gap)),
        fill: change.badgeFill,
        textColor: change.badgeText,
        fontSize: style.indicator.badgeFontSize,
        padding: style.indicator.badgePadding,
        radius: style.indicator.badgeRadius,
      },
      revealAt: round(structureEnd + phasePause + i * style.motion.nodeStagger),
      revealDuration: style.motion.indicatorReveal,
      pulses,
      pulseScale,
      pulseDuration: style.motion.pulseDuration,
    };
  });

  // ---- labels ----
  const labels: PlannedLabel[] = [];
  const left = -style.frame.width / 2 + style.frame.safeInset;
  const right = style.frame.width / 2 - style.frame.safeInset;
  const top = -style.frame.height / 2 + style.frame.safeInset;
  for (const el of labelElements) {
    switch (el.role) {
      case 'title':
        labels.push(label(el, 'screen', left, top, 'left', 20, 600, 0, style.text.subtitle, 0, 0.4));
        break;
      case 'marker':
        labels.push(label(el, 'screen', right, top, 'right', 12, 700, 1.4, style.text.marker, 0, 0.4));
        break;
      case 'caption':
        labels.push({
          ...label(el, 'screen', 0, style.caption.y, 'center', style.caption.fontSize, 400, 0, style.caption.textColor, nodeStart + 0.2, 0.5),
          pill: {fill: style.caption.fill, padding: style.caption.padding, radius: style.caption.radius},
        });
        break;
      case 'annotation': {
        if (!el.attachTo) {
          throw new Error(`Scene "${scene.id}": annotation "${el.id}" has no attachTo`);
        }
        const target = needNode(el.attachTo, `annotation "${el.id}"`);
        const y = round(target.y + target.height / 2 + style.indicator.padding + style.indicator.gap);
        labels.push(label(el, 'world', target.x, y, 'center', style.indicator.detailFontSize, 400, 0, style.indicator.detailColor, target.revealAt + target.revealDuration, 0.4));
        break;
      }
    }
  }
  // Each indicator's detail line is a world label under its ring.
  for (const ind of indicatorElements) {
    if (!ind.detail) {
      continue;
    }
    const planned = indicators.find(p => p.id === ind.id)!;
    const y = round(planned.y + planned.height / 2 + style.indicator.gap);
    labels.push(
      label(
        {type: 'label', id: `${ind.id}:detail`, role: 'annotation', text: ind.detail},
        'world',
        planned.x,
        y,
        'center',
        style.indicator.detailFontSize,
        400,
        0,
        style.indicator.detailColor,
        planned.revealAt + planned.revealDuration * 0.5,
        0.4,
      ),
    );
  }

  // ---- camera ----
  const camera: PlannedCamera = {enter: {x: 0, y: 0, scale: 1}};
  if (scene.camera.framing === 'focus') {
    if (!scene.camera.focusElementId) {
      throw new Error(`Scene "${scene.id}": camera.focus needs focusElementId`);
    }
    const target = needNode(scene.camera.focusElementId, 'camera focus');
    const zoom = scene.camera.zoom ?? 1.06;
    // screen(p) = p * zoom + position; we want screen(p) = p * (1 - FOCUS_PULL)
    const at = indicators.length > 0 ? indicators[0].revealAt : structureEnd + phasePause;
    camera.focus = {
      x: round(target.x * (1 - FOCUS_PULL - zoom)),
      y: round(target.y * (1 - FOCUS_PULL - zoom)),
      scale: zoom,
      at: round(at),
      duration: style.motion.focusDuration,
    };
  }

  // ---- timeline ----
  const ends: number[] = [
    enterDuration,
    structureEnd,
    ...indicators.map(ind => ind.revealAt + ind.revealDuration + ind.pulses * ind.pulseDuration),
    ...labels.map(l => l.revealAt + l.revealDuration),
  ];
  if (camera.focus) {
    ends.push(camera.focus.at + camera.focus.duration);
  }
  const contentEnd = round(Math.max(...ends));
  const exitAt = round(scene.duration - exitDuration);
  const holdDuration = round(exitAt - contentEnd);
  if (holdDuration < 0) {
    throw new Error(`Scene "${scene.id}": duration ${scene.duration}s is too short; content needs ${round(contentEnd + exitDuration)}s`);
  }
  if (holdDuration < style.motion.minHold) {
    warnings.push(`hold of ${holdDuration}s is shorter than the style minimum of ${style.motion.minHold}s`);
  }

  return {
    sceneId: scene.id,
    sceneType: scene.type,
    stylePack: {name: style.name, version: style.version},
    seed: render.seed,
    variant: render.variant,
    frame: {width: style.frame.width, height: style.frame.height},
    background: style.background,
    font: {sans: style.font.sans, mono: style.font.mono},
    connectorDash: style.connector.dash,
    duration: scene.duration,
    camera,
    nodes,
    connectors,
    labels,
    indicators,
    timeline: {
      enterKind: scene.transitions.enter.kind,
      enterDuration,
      contentEnd,
      holdDuration,
      exitAt,
      exitKind: scene.transitions.exit.kind,
      exitDuration,
    },
    decisions,
    warnings,
  };
}

function label(
  el: LabelElement,
  space: PlannedLabel['space'],
  x: number,
  y: number,
  align: PlannedLabel['align'],
  fontSize: number,
  fontWeight: number,
  letterSpacing: number,
  color: string,
  revealAt: number,
  revealDuration: number,
): PlannedLabel {
  return {id: el.id, text: el.text, space, x, y, align, fontSize, fontWeight, letterSpacing, color, revealAt: round(revealAt), revealDuration};
}

function round(value: number, places = 3): number {
  const f = 10 ** places;
  return Math.round(value * f) / f;
}
