import {Line, Node, Rect, makeScene2D} from '@motion-canvas/2d';
import {
  all,
  createRef,
  delay,
  easeInOutCubic,
  easeInOutSine,
  easeOutCubic,
  waitFor,
  type Reference,
  type ThreadGenerator,
} from '@motion-canvas/core';
import {ArchitectureNode, ChangeIndicator, Connector, Label} from '../primitives';
import type {PlannedIndicator, RenderPlan} from './renderPlan';

/**
 * Motion Canvas emitter: RenderPlan -> scene description.
 *
 * A mechanical translation. Every number and colour comes from the plan;
 * this file adds nothing of its own except the Motion Canvas mechanics
 * (refs, tween calls, the world/overlay split). Keeping it this thin is what
 * lets fixture changes flow to the screen without touching rendering code.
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

    const worldLabels = plan.labels.filter(l => l.space === 'world');
    const screenLabels = plan.labels.filter(l => l.space === 'screen');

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
      steps.push(delay(l.revealAt, labelRefs.get(l.id)!().opacity(1, l.revealDuration, easeOutCubic)));
    }
    for (const i of plan.indicators) {
      steps.push(delay(i.revealAt, indicate(indicatorRefs.get(i.id)!, i)));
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

function refMap<T>(ids: string[]): Map<string, Reference<T>> {
  return new Map(ids.map(id => [id, createRef<T>()]));
}
