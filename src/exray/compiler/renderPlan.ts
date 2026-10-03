import type {
  ChangeIndicatorElement,
  ChangeState,
  ConnectorElement,
  LabelElement,
  NodeElement,
  RenderSpec,
  ScenePhase,
  SceneSpec,
} from '../contracts';
import {isRenderSpecConsistent} from '../contracts/render';
import {getCategoryStyle, type StylePack} from '../style';
import {createRng, type Rng} from '../utils/seed';
import {buildTexture, type PlannedTexture} from './texture';

/**
 * Render planner: SceneSpec + RenderSpec + StylePack -> RenderPlan.
 *
 * The RenderPlan is the compiler's complete set of visual decisions as plain
 * data: coordinates, sizes, colours, fonts, a phased timeline and, when the
 * pack asks for it, an explicit texture point list. It is pure (no Motion
 * Canvas, no DOM, no randomness other than the seeded `Rng`), which makes
 * determinism testable in Node and keeps the emitter a mechanical translation.
 *
 * Every seed-driven decision is recorded in `plan.decisions`. Semantic
 * decisions draw from per-element forks; the texture draws from its own
 * `texture` fork, so neither can reshuffle the other.
 *
 * A single-phase scene (Milestone 1 stories) produces exactly the Milestone 1
 * timeline; multi-phase scenes schedule each phase back to back.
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
  /** Explicit shadow; absent keeps the primitive default. */
  shadow?: {color: string; blur: number; offsetY: number};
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
  pill?: {fill: string; padding: [number, number]; radius: number; stroke?: string; lineWidth?: number; shadow?: 'none'};
  revealAt: number;
  revealDuration: number;
  /** When set, the label fades out again (captions of a finished phase). */
  hideAt?: number;
  hideDuration?: number;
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

export interface PlannedTextSegment {
  id: string;
  text: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  revealAt: number;
  revealDuration: number;
}

export interface PlannedTextRow {
  id: string;
  space: 'world';
  x: number;
  y: number;
  align: 'left' | 'center' | 'right';
  gap: number;
  segments: PlannedTextSegment[];
}

export interface PlannedTraveller {
  id: string;
  radius: number;
  fill: string;
  stroke: string;
  lineWidth: number;
  label?: {text: string; fontSize: number; fontWeight: number; color: string; offsetY: number};
  fade: number;
  segments: Array<{connectorId: string; at: number; duration: number}>;
}

export interface PlannedOpacityStep {
  targetId: string;
  targetKind: 'node' | 'connector';
  at: number;
  duration: number;
  level: number;
}

export interface PlannedCamera {
  enter: {x: number; y: number; scale: number};
  focus?: {x: number; y: number; scale: number; at: number; duration: number};
}

export interface PlannedPhase {
  id: string;
  intent: ScenePhase['intent'];
  start: number;
  end: number;
  contentEnd: number;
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
  phases: PlannedPhase[];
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
  textRows: PlannedTextRow[];
  travellers: PlannedTraveller[];
  opacitySteps: PlannedOpacityStep[];
  texture?: PlannedTexture;
  timeline: PlannedTimeline;
  decisions: VisualDecision[];
  warnings: string[];
}

/** How far a focused element drifts toward the frame centre (0 = stays put, 1 = centred). */
const FOCUS_PULL = 0.15;
/** Pause between phases of a single-phase scene, as a fraction of the node stagger. */
const PHASE_PAUSE = 0.8;
/** Seconds after a later phase starts before its structure reveals begin. */
const LATE_REVEAL_LEAD = 0.1;
/** Caption fade in Milestone 1 scenes. */
const CAPTION_REVEAL = 0.5;

interface PhaseEntry {
  phase: ScenePhase;
  index: number;
  start: number;
  end: number;
  ends: number[];
}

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
  if (!scene.phases || scene.phases.length === 0) {
    throw new Error(`Scene "${scene.id}" has no phases`);
  }
  const phaseSum = round(scene.phases.reduce((sum, p) => sum + p.duration, 0));
  if (phaseSum !== round(scene.duration)) {
    throw new Error(`Scene "${scene.id}": phase durations sum to ${phaseSum}s but the scene duration is ${scene.duration}s`);
  }
  const multiPhase = scene.phases.length > 1;
  const phasePolicy = style.phases;
  if (multiPhase && !phasePolicy) {
    throw new Error(`Style "${style.name}@${style.version}" has no phases policy; it cannot render the ${scene.phases.length}-phase scene "${scene.id}"`);
  }

  const rng = createRng(render.seed).fork(scene.id);
  const decisions: VisualDecision[] = [];
  const warnings: string[] = [];
  const record = (element: string, decision: string, value: unknown, stream: Rng | string) =>
    decisions.push({element, decision, value, stream: typeof stream === 'string' ? stream : stream.label});

  const nodeElements = scene.elements.filter((e): e is NodeElement => e.type === 'node').sort((a, b) => a.order - b.order);
  const connectorElements = scene.elements.filter((e): e is ConnectorElement => e.type === 'connector');
  const labelElements = scene.elements.filter((e): e is LabelElement => e.type === 'label');
  const indicatorElements = scene.elements.filter((e): e is ChangeIndicatorElement => e.type === 'change-indicator');

  const enterDuration = scene.transitions.enter.kind === 'fade' ? scene.transitions.enter.duration : 0;
  const exitDuration = scene.transitions.exit.kind === 'fade' ? scene.transitions.exit.duration : 0;
  const phasePause = style.motion.nodeStagger * PHASE_PAUSE;

  // ---- phase schedule: back to back ----
  const schedule: PhaseEntry[] = [];
  let cursor = 0;
  scene.phases.forEach((phase, index) => {
    const start = round(cursor);
    cursor = round(cursor + phase.duration);
    schedule.push({phase, index, start, end: cursor, ends: []});
  });
  const entryRevealing = (predicate: (p: ScenePhase) => boolean): PhaseEntry => schedule.find(e => predicate(e.phase)) ?? schedule[0];
  const entryById = (id: string): PhaseEntry => schedule.find(e => e.phase.id === id)!;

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
    const entry = entryRevealing(p => p.reveals.nodes.includes(el.id));
    const base = entry.index === 0 ? nodeStart : entry.start + LATE_REVEAL_LEAD;
    const revealAt = round(base + i * style.motion.nodeStagger + timing);
    entry.ends.push(revealAt + style.motion.nodeReveal);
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
      revealAt,
      revealDuration: style.motion.nodeReveal,
      ...(style.node.shadow ? {shadow: {...style.node.shadow}} : {}),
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
    const entry = entryRevealing(p => p.reveals.connectors.includes(el.id));
    const revealAt = round(Math.max(entry.start, Math.max(from.revealAt, to.revealAt) + style.motion.nodeReveal * 0.5));
    entry.ends.push(revealAt + style.motion.connectorDraw);
    return {
      id: el.id,
      points,
      stroke: style.connector.stroke,
      lineWidth: style.connector.lineWidth,
      dashed: el.lineStyle === 'dashed',
      arrow: el.arrow,
      arrowSize: style.connector.arrowSize,
      revealAt,
      drawDuration: style.motion.connectorDraw,
    };
  });
  const connectorById = new Map(connectors.map(c => [c.id, c]));

  const structureEnd = Math.max(
    ...nodes.map(node => node.revealAt + node.revealDuration),
    ...connectors.map(c => c.revealAt + c.drawDuration),
  );

  // ---- change indicators: ring + badge on the target node, then pulses ----
  const indicatorPhaseCounter = new Map<string, number>();
  const indicators: PlannedIndicator[] = indicatorElements.map(el => {
    const target = needNode(el.target, `change indicator "${el.id}"`);
    const stream = rng.fork(`indicator:${el.id}`);
    const pulses = stream.int(style.variation.pulseCount[0], style.variation.pulseCount[1]);
    const pulseScale = round(stream.range(style.variation.pulseScale[0], style.variation.pulseScale[1]), 4);
    record(el.id, 'pulse-count', pulses, stream);
    record(el.id, 'pulse-scale', pulseScale, stream);
    const change = style.change[el.state];
    const pad = style.indicator.padding;
    const entry = entryRevealing(p => p.reveals.indicators.includes(el.id));
    const i = indicatorPhaseCounter.get(entry.phase.id) ?? 0;
    indicatorPhaseCounter.set(entry.phase.id, i + 1);
    const base = entry.index === 0 ? structureEnd + phasePause : entry.start + (phasePolicy?.indicatorLead ?? phasePause);
    const revealAt = round(base + i * style.motion.nodeStagger);
    entry.ends.push(revealAt + style.motion.indicatorReveal + pulses * style.motion.pulseDuration);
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
      revealAt,
      revealDuration: style.motion.indicatorReveal,
      pulses,
      pulseScale,
      pulseDuration: style.motion.pulseDuration,
    };
  });
  const indicatorById = new Map(indicators.map(ind => [ind.id, ind]));

  // ---- labels ----
  const labels: PlannedLabel[] = [];
  const textRows: PlannedTextRow[] = [];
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
      case 'caption': {
        const entry = el.phase ? entryById(el.phase) : schedule[0];
        const isFirst = entry.index === 0;
        const revealAt = isFirst ? nodeStart + 0.2 : entry.start;
        const revealDuration = isFirst ? CAPTION_REVEAL : phasePolicy!.captionCrossfade;
        const planned: PlannedLabel = {
          ...label(el, 'screen', 0, style.caption.y, 'center', style.caption.fontSize, 400, 0, style.caption.textColor, revealAt, revealDuration),
          pill: {
            fill: style.caption.fill,
            padding: style.caption.padding,
            radius: style.caption.radius,
            ...(style.caption.stroke ? {stroke: style.caption.stroke, lineWidth: style.caption.lineWidth ?? 1} : {}),
            ...(style.caption.shadow ? {shadow: style.caption.shadow} : {}),
          },
        };
        const next = schedule[entry.index + 1];
        if (next) {
          planned.hideAt = round(next.start - phasePolicy!.captionCrossfade);
          planned.hideDuration = phasePolicy!.captionCrossfade;
        }
        entry.ends.push(revealAt + revealDuration);
        labels.push(planned);
        break;
      }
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
  // Each indicator explains itself under its ring: an attribute before -> after row when the
  // evidence states the values (and the pack knows how to show them), else the summary line.
  for (const ind of indicatorElements) {
    const planned = indicatorById.get(ind.id)!;
    const entry = entryRevealing(p => p.reveals.indicators.includes(ind.id));
    const y = round(planned.y + planned.height / 2 + style.indicator.gap);
    const detailAt = round(planned.revealAt + planned.revealDuration * 0.5);
    if (ind.attribute && ind.before !== undefined && ind.after !== undefined && phasePolicy) {
      const d = phasePolicy.changeDetail;
      const step = d.revealStep;
      const segments: PlannedTextSegment[] = [
        {id: `${ind.id}:attribute`, text: ind.attribute, fontSize: d.attributeSize, fontWeight: 400, color: d.attributeColor, revealAt: detailAt, revealDuration: 0.35},
        {id: `${ind.id}:before`, text: ind.before, fontSize: d.valueSize, fontWeight: 400, color: d.beforeColor, revealAt: round(detailAt + step), revealDuration: 0.35},
        {id: `${ind.id}:arrow`, text: d.arrow, fontSize: d.valueSize, fontWeight: 400, color: d.arrowColor, revealAt: round(detailAt + 2 * step), revealDuration: 0.35},
        {id: `${ind.id}:after`, text: ind.after, fontSize: d.valueSize, fontWeight: d.afterWeight, color: d.afterColor, revealAt: round(detailAt + 2 * step), revealDuration: 0.35},
      ];
      textRows.push({id: `${ind.id}:detail`, space: 'world', x: planned.x, y: round(y + d.valueSize / 2), align: 'center', gap: d.gap, segments});
      entry.ends.push(detailAt + 2 * step + 0.35);
    } else if (ind.detail) {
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
          detailAt,
          0.4,
        ),
      );
      entry.ends.push(detailAt + 0.4);
    }
  }

  // ---- phase behaviour: quieting, the flow traveller ----
  const opacitySteps: PlannedOpacityStep[] = [];
  const travellers: PlannedTraveller[] = [];
  if (phasePolicy) {
    const changedSoFar = new Set<string>();
    for (const entry of schedule) {
      const {phase} = entry;
      if (phase.intent === 'reveal-change') {
        const targets = new Set(phase.reveals.indicators.map(id => indicatorById.get(id)?.targetId).filter((t): t is string => !!t));
        for (const t of targets) changedSoFar.add(t);
        quietAll(nodes, connectors, targets, entry.start, phasePolicy.quietDuration, phasePolicy.quietLevel, opacitySteps);
        entry.ends.push(entry.start + phasePolicy.quietDuration);
      } else if (phase.intent === 'return-to-context') {
        quietAll(nodes, connectors, changedSoFar, entry.start, phasePolicy.quietDuration, phasePolicy.contextLevel, opacitySteps);
        entry.ends.push(entry.start + phasePolicy.quietDuration);
      } else if (phase.intent === 'follow') {
        const path = phase.path ?? [];
        if (path.length === 0) {
          throw new Error(`Scene "${scene.id}": follow phase "${phase.id}" has no path`);
        }
        for (const id of path) {
          if (!connectorById.has(id)) {
            throw new Error(`Scene "${scene.id}": follow phase "${phase.id}" references unknown connector "${id}"`);
          }
        }
        const tp = phasePolicy.traveller;
        const available = phase.duration - 2 * tp.fade - 0.2;
        if (available <= 0) {
          throw new Error(`Scene "${scene.id}": follow phase "${phase.id}" (${phase.duration}s) is too short for the traveller`);
        }
        const segmentDuration = round(Math.min(tp.segmentDuration, available / path.length));
        const segments = path.map((connectorId, k) => ({connectorId, at: round(entry.start + tp.fade + k * segmentDuration), duration: segmentDuration}));
        const last = segments[segments.length - 1];
        travellers.push({
          id: `${phase.id}:traveller`,
          radius: tp.radius,
          fill: tp.fill,
          stroke: tp.stroke,
          lineWidth: tp.lineWidth,
          ...(phase.flowLabel ? {label: {...tp.label, text: phase.flowLabel}} : {}),
          fade: tp.fade,
          segments,
        });
        entry.ends.push(last.at + last.duration + tp.fade);
      }
    }
  } else if (scene.phases.some(p => p.intent === 'follow')) {
    throw new Error(`Style "${style.name}@${style.version}" has no phases policy; it cannot render a follow phase`);
  }

  // ---- camera ----
  const camera: PlannedCamera = {enter: {x: 0, y: 0, scale: 1}};
  if (scene.camera.framing === 'focus' && style.camera?.mode !== 'fixed') {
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
    const entry = indicators.length > 0 ? entryRevealing(p => p.reveals.indicators.includes(indicatorElements[0].id)) : schedule[0];
    entry.ends.push(camera.focus.at + camera.focus.duration);
  }

  // ---- texture (its own rng stream; never touches semantic forks) ----
  let texture: PlannedTexture | undefined;
  if (style.texture) {
    const built = buildTexture(style.texture, {width: style.frame.width, height: style.frame.height}, render.variant, rng.fork('texture'));
    texture = built.texture;
    for (const d of built.decisions) {
      record('texture', d.decision, d.value, d.stream);
    }
  }

  // ---- timeline ----
  const phases: PlannedPhase[] = schedule.map(entry => ({
    id: entry.phase.id,
    intent: entry.phase.intent,
    start: entry.start,
    end: entry.end,
    contentEnd: round(Math.max(entry.start, ...entry.ends)),
  }));
  for (const planned of phases.slice(0, -1)) {
    if (planned.contentEnd > planned.end + 1e-6) {
      throw new Error(`Scene "${scene.id}": phase "${planned.id}" (${round(planned.end - planned.start)}s) is too short; its content needs ${round(planned.contentEnd - planned.start)}s`);
    }
  }
  const contentEnd = round(Math.max(enterDuration, ...phases.map(p => p.contentEnd)));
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
    textRows,
    travellers,
    opacitySteps,
    ...(texture ? {texture} : {}),
    timeline: {
      enterKind: scene.transitions.enter.kind,
      enterDuration,
      contentEnd,
      holdDuration,
      exitAt,
      exitKind: scene.transitions.exit.kind,
      exitDuration,
      phases,
    },
    decisions,
    warnings,
  };
}

function quietAll(
  nodes: PlannedNode[],
  connectors: PlannedConnector[],
  keepClear: Set<string>,
  at: number,
  duration: number,
  level: number,
  out: PlannedOpacityStep[],
): void {
  for (const node of nodes) {
    if (!keepClear.has(node.id)) {
      out.push({targetId: node.id, targetKind: 'node', at, duration, level});
    }
  }
  for (const c of connectors) {
    out.push({targetId: c.id, targetKind: 'connector', at, duration, level});
  }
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
  const r = Math.round(value * f) / f;
  return r === 0 ? 0 : r; // never -0
}
