import {Line, Node, Rect, Txt, makeScene2D} from '@motion-canvas/2d';
import {
  all,
  createRef,
  createSignal,
  delay,
  easeInOutCubic,
  easeInOutSine,
  easeOutCubic,
  waitFor,
  type Reference,
  type ThreadGenerator,
} from '@motion-canvas/core';
import {ArchitectureNode, ChangeIndicator, Connector, Label, StippleField, TextRow, Traveller} from '../primitives';
import type {PlannedIndicator, PlannedTraveller, RenderPlan} from './renderPlan';

/**
 * Motion Canvas emitter: RenderPlan -> scene description.
 *
 * A mechanical translation. Every number and colour comes from the plan;
 * this file adds nothing of its own except the Motion Canvas mechanics
 * (refs, tween calls, the texture/world/overlay split). Optional plan parts
 * (texture, text rows, travellers, opacity steps, label hiding, shadows)
 * are emitted only when present, so plans from earlier packs render as before.
 */
export type CompiledScene = ReturnType<typeof makeScene2D>;

export function compileScene(plan: RenderPlan): CompiledScene {
  return makeScene2D(function* (view) {
    view.fill(plan.background);

    const world = createRef<Node>();
    const overlay = createRef<Node>();
    const nodeRefs = refMap<Rect>(plan.nodes.map(n => n.id));
    const connectorRefs = refMap<Line>(plan.connectors.map(c => c.id));
    const indicatorRefs = refMap<Rect>(plan.indicators.map(i => i.id));
    const labelRefs = refMap<Rect>(plan.labels.map(l => l.id));
    const segmentRefs = refMap<Txt>(plan.textRows.flatMap(r => r.segments.map(s => s.id)));
    const travellerRefs = refMap<Rect>(plan.travellers.map(t => t.id));

    const worldLabels = plan.labels.filter(l => l.space === 'world');
    const screenLabels = plan.labels.filter(l => l.space === 'screen');

    if (plan.texture) {
      view.add(<StippleField points={plan.texture.points} color={plan.texture.color} width={plan.texture.frame.width} height={plan.texture.frame.height} cache />);
    }

    // traveller position: a point along the active connector
    const travellerState = new Map<string, {segment: ReturnType<typeof createSignal<number>>; progress: ReturnType<typeof createSignal<number>>}>();
    for (const t of plan.travellers) {
      travellerState.set(t.id, {segment: createSignal(0), progress: createSignal(0)});
    }
    const travellerPosition = (t: PlannedTraveller) => () => {
      const state = travellerState.get(t.id)!;
      const seg = t.segments[Math.min(state.segment(), t.segments.length - 1)];
      return connectorRefs.get(seg.connectorId)!().getPointAtPercentage(state.progress()).position;
    };

    view.add(
      <Node
        ref={world}
        position={[plan.camera.enter.x, plan.camera.enter.y]}
        scale={plan.camera.enter.scale}
        opacity={plan.timeline.enterKind === 'fade' ? 0 : 1}
      >
        {plan.connectors.map(c => (
          <Connector
            ref={connectorRefs.get(c.id)}
            points={c.points}
            stroke={c.stroke}
            lineWidth={c.lineWidth}
            dashed={c.dashed}
            dash={plan.connectorDash}
            arrow={c.arrow}
            arrowSize={c.arrowSize}
            end={0}
          />
        ))}
        {plan.nodes.map(n => (
          <ArchitectureNode
            ref={nodeRefs.get(n.id)}
            position={[n.x, n.y]}
            width={n.width}
            height={n.height}
            radius={n.radius}
            fill={n.fill}
            stroke={n.stroke}
            lineWidth={n.lineWidth}
            accent={n.accent}
            title={n.title}
            subtitle={n.subtitle}
            font={plan.font.sans}
            titleSize={n.titleSize}
            subtitleSize={n.subtitleSize}
            titleColor={n.titleColor}
            subtitleColor={n.subtitleColor}
            opacity={0}
            scale={0.96}
            {...(n.shadow ? {shadowColor: n.shadow.color, shadowBlur: n.shadow.blur, shadowOffset: [0, n.shadow.offsetY] as [number, number]} : {})}
          />
        ))}
        {plan.indicators.map(i => (
          <ChangeIndicator
            ref={indicatorRefs.get(i.id)}
            position={[i.x, i.y]}
            width={i.width}
            height={i.height}
            radius={i.radius}
            color={i.color}
            lineWidth={i.lineWidth}
            font={plan.font.sans}
            badge={i.badge}
            opacity={0}
          />
        ))}
        {worldLabels.map(l => (
          <Label
            ref={labelRefs.get(l.id)}
            position={[l.x, l.y]}
            align={l.align}
            text={l.text}
            font={plan.font.sans}
            fontSize={l.fontSize}
            fontWeight={l.fontWeight}
            letterSpacing={l.letterSpacing}
            color={l.color}
            pill={l.pill}
            opacity={0}
          />
        ))}
        {plan.textRows.map(r => (
          <TextRow
            position={[r.x, r.y]}
            align={r.align}
            gap={r.gap}
            font={plan.font.sans}
            segments={r.segments.map(s => ({text: s.text, fontSize: s.fontSize, fontWeight: s.fontWeight, color: s.color, opacity: 0, ref: segmentRefs.get(s.id)}))}
          />
        ))}
        {plan.travellers.map(t => (
          <Traveller
            ref={travellerRefs.get(t.id)}
            radius={t.radius}
            fill={t.fill}
            stroke={t.stroke}
            lineWidth={t.lineWidth}
            font={plan.font.sans}
            label={t.label}
            opacity={0}
            position={travellerPosition(t)}
          />
        ))}
      </Node>,
    );
    view.add(
      <Node ref={overlay}>
        {screenLabels.map(l => (
          <Label
            ref={labelRefs.get(l.id)}
            position={[l.x, l.y]}
            align={l.align}
            text={l.text}
            font={plan.font.sans}
            fontSize={l.fontSize}
            fontWeight={l.fontWeight}
            letterSpacing={l.letterSpacing}
            color={l.color}
            pill={l.pill}
            opacity={0}
          />
        ))}
      </Node>,
    );

    // ---- timeline: every reveal is scheduled at its planned time ----
    const steps: ThreadGenerator[] = [];
    if (plan.timeline.enterKind === 'fade') {
      steps.push(world().opacity(1, plan.timeline.enterDuration, easeOutCubic));
    }
    for (const n of plan.nodes) {
      const ref = nodeRefs.get(n.id)!;
      steps.push(delay(n.revealAt, all(ref().opacity(1, n.revealDuration, easeOutCubic), ref().scale(1, n.revealDuration, easeOutCubic))));
    }
    for (const c of plan.connectors) {
      steps.push(delay(c.revealAt, connectorRefs.get(c.id)!().end(1, c.drawDuration, easeInOutCubic)));
    }
    for (const l of plan.labels) {
      const ref = labelRefs.get(l.id)!;
      steps.push(delay(l.revealAt, ref().opacity(1, l.revealDuration, easeOutCubic)));
      if (l.hideAt !== undefined) {
        steps.push(delay(l.hideAt, ref().opacity(0, l.hideDuration ?? l.revealDuration, easeInOutCubic)));
      }
    }
    for (const i of plan.indicators) {
      steps.push(delay(i.revealAt, indicate(indicatorRefs.get(i.id)!, i)));
    }
    for (const r of plan.textRows) {
      for (const s of r.segments) {
        steps.push(delay(s.revealAt, segmentRefs.get(s.id)!().opacity(1, s.revealDuration, easeOutCubic)));
      }
    }
    for (const step of plan.opacitySteps) {
      const ref = step.targetKind === 'node' ? nodeRefs.get(step.targetId)! : connectorRefs.get(step.targetId)!;
      steps.push(delay(step.at, ref().opacity(step.level, step.duration, easeInOutCubic)));
    }
    for (const t of plan.travellers) {
      const ref = travellerRefs.get(t.id)!;
      const state = travellerState.get(t.id)!;
      const first = t.segments[0];
      const last = t.segments[t.segments.length - 1];
      steps.push(delay(first.at - t.fade, ref().opacity(1, t.fade, easeOutCubic)));
      t.segments.forEach((seg, k) => {
        steps.push(delay(seg.at, travel(state, k, seg.duration)));
      });
      steps.push(delay(last.at + last.duration, ref().opacity(0, t.fade, easeInOutCubic)));
    }
    if (plan.camera.focus) {
      const f = plan.camera.focus;
      steps.push(delay(f.at, all(world().scale(f.scale, f.duration, easeInOutCubic), world().position([f.x, f.y], f.duration, easeInOutCubic))));
    }
    yield* all(...steps);

    yield* waitFor(plan.timeline.holdDuration);

    if (plan.timeline.exitKind === 'fade') {
      yield* all(world().opacity(0, plan.timeline.exitDuration, easeInOutCubic), overlay().opacity(0, plan.timeline.exitDuration, easeInOutCubic));
    }
  });
}

function* indicate(ref: Reference<Rect>, i: PlannedIndicator): ThreadGenerator {
  yield* ref().opacity(1, i.revealDuration, easeOutCubic);
  for (let k = 0; k < i.pulses; k++) {
    yield* ref().scale(i.pulseScale, i.pulseDuration / 2, easeInOutSine).to(1, i.pulseDuration / 2, easeInOutSine);
  }
}

function* travel(state: {segment: ReturnType<typeof createSignal<number>>; progress: ReturnType<typeof createSignal<number>>}, k: number, duration: number): ThreadGenerator {
  state.segment(k);
  state.progress(0);
  yield* state.progress(1, duration, easeInOutSine);
}

function refMap<T>(ids: string[]): Map<string, Reference<T>> {
  return new Map(ids.map(id => [id, createRef<T>()]));
}
