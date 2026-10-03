import type {TexturePolicy, TextureEnvelope} from '../style';
import type {Rng} from '../utils/seed';

/**
 * Deterministic texture planner: `stipple-field/1`.
 *
 * Produces an explicit point list once per plan from the texture policy, the
 * variant and a dedicated rng sub-stream. Nothing here touches semantic
 * elements, and the semantic planner never touches this stream, so a texture
 * change cannot reshuffle node decisions and vice versa.
 */

export interface StipplePoint {
  x: number;
  y: number;
  r: number;
  a: number;
}

export interface PlannedTexture {
  algorithm: 'stipple-field/1';
  envelope: string;
  envelopeSource: 'variant-map' | 'seeded';
  /** The rng fork the points were drawn from. */
  stream: string;
  color: string;
  frame: {width: number; height: number};
  resolved: {
    requestedCount: number;
    count: number;
    radius: [number, number];
    alpha: [number, number];
    distribution: TextureEnvelope['distribution'];
    clear?: {rx: number; ry: number};
    edgeBias?: number;
    margin: number;
  };
  points: StipplePoint[];
}

export interface TextureDecision {
  decision: string;
  value: unknown;
  stream: string;
}

export function validateTexturePolicy(policy: TexturePolicy): void {
  if (policy.algorithm !== 'stipple-field/1') {
    throw new Error(`texture: unknown algorithm "${policy.algorithm}"`);
  }
  const names = Object.keys(policy.envelopes);
  if (names.length === 0) {
    throw new Error('texture: policy has no envelopes');
  }
  for (const [name, env] of Object.entries(policy.envelopes)) {
    if (env.count[1] > policy.limits.maxPoints || env.count[0] < 0 || env.count[0] > env.count[1]) {
      throw new Error(`texture: envelope "${name}" count ${JSON.stringify(env.count)} breaks limit maxPoints=${policy.limits.maxPoints}`);
    }
    if (env.alpha[1] > policy.limits.maxAlpha || env.alpha[0] < 0 || env.alpha[0] > env.alpha[1]) {
      throw new Error(`texture: envelope "${name}" alpha ${JSON.stringify(env.alpha)} breaks limit maxAlpha=${policy.limits.maxAlpha}`);
    }
    if (env.radius[1] > policy.limits.maxRadius || env.radius[0] <= 0 || env.radius[0] > env.radius[1]) {
      throw new Error(`texture: envelope "${name}" radius ${JSON.stringify(env.radius)} breaks limit maxRadius=${policy.limits.maxRadius}`);
    }
    if (env.distribution === 'peripheral' && (!env.clear || !(env.edgeBias! >= 1))) {
      throw new Error(`texture: envelope "${name}" is peripheral but lacks clear/edgeBias`);
    }
  }
  for (const [variant, name] of Object.entries(policy.variantEnvelopes)) {
    if (!policy.envelopes[name]) {
      throw new Error(`texture: variant "${variant}" maps to unknown envelope "${name}"`);
    }
  }
}

export function buildTexture(
  policy: TexturePolicy,
  frame: {width: number; height: number},
  variant: string,
  rng: Rng,
): {texture: PlannedTexture; decisions: TextureDecision[]} {
  validateTexturePolicy(policy);
  const decisions: TextureDecision[] = [];

  // 1. which envelope: the explicit variant map first, a seeded pick otherwise
  let envelopeName = policy.variantEnvelopes[variant];
  let envelopeSource: PlannedTexture['envelopeSource'] = 'variant-map';
  if (!envelopeName) {
    const pickStream = rng.fork('envelope');
    envelopeName = pickStream.pick(Object.keys(policy.envelopes).sort());
    envelopeSource = 'seeded';
    decisions.push({decision: 'envelope', value: {name: envelopeName, source: envelopeSource}, stream: pickStream.label});
  } else {
    decisions.push({decision: 'envelope', value: {name: envelopeName, source: envelopeSource}, stream: rng.label});
  }
  const env = policy.envelopes[envelopeName];

  // 2. resolved parameters inside the envelope
  const paramStream = rng.fork(`params:${envelopeName}`);
  const requestedCount = paramStream.int(env.count[0], env.count[1]);
  const radius: [number, number] = [round(paramStream.range(env.radius[0], env.radius[1]), 2), round(paramStream.range(env.radius[0], env.radius[1]), 2)].sort((a, b) => a - b) as [number, number];
  const alpha: [number, number] = [round(paramStream.range(env.alpha[0], env.alpha[1]), 3), round(paramStream.range(env.alpha[0], env.alpha[1]), 3)].sort((a, b) => a - b) as [number, number];
  decisions.push({decision: 'texture-count', value: requestedCount, stream: paramStream.label});
  decisions.push({decision: 'texture-radius', value: radius, stream: paramStream.label});
  decisions.push({decision: 'texture-alpha', value: alpha, stream: paramStream.label});

  // 3. the points
  const pointStream = rng.fork(`points:${envelopeName}`);
  const halfW = frame.width / 2 - policy.margin;
  const halfH = frame.height / 2 - policy.margin;
  const points: StipplePoint[] = [];
  const maxAttempts = requestedCount * 12;
  let attempts = 0;
  let eMax = 1;
  if (env.distribution === 'peripheral') {
    eMax = Math.sqrt((halfW / env.clear!.rx) ** 2 + (halfH / env.clear!.ry) ** 2);
  }
  while (points.length < requestedCount && attempts < maxAttempts) {
    attempts++;
    const x = pointStream.range(-halfW, halfW);
    const y = pointStream.range(-halfH, halfH);
    if (env.distribution === 'peripheral') {
      const e = Math.sqrt((x / env.clear!.rx) ** 2 + (y / env.clear!.ry) ** 2);
      if (e < 1) {
        continue; // the clear reading area
      }
      const density = Math.min(1, (e - 1) / (eMax - 1)) ** env.edgeBias!;
      if (pointStream.float() > density) {
        continue;
      }
    }
    points.push({
      x: round(x, 1),
      y: round(y, 1),
      r: round(pointStream.range(radius[0], radius[1]), 2),
      a: round(pointStream.range(alpha[0], alpha[1]), 3),
    });
  }
  decisions.push({decision: 'texture-points', value: {count: points.length, attempts}, stream: pointStream.label});

  return {
    texture: {
      algorithm: 'stipple-field/1',
      envelope: envelopeName,
      envelopeSource,
      stream: pointStream.label,
      color: policy.color,
      frame: {width: frame.width, height: frame.height},
      resolved: {
        requestedCount,
        count: points.length,
        radius,
        alpha,
        distribution: env.distribution,
        clear: env.clear,
        edgeBias: env.edgeBias,
        margin: policy.margin,
      },
      points,
    },
    decisions,
  };
}

function round(value: number, places: number): number {
  const f = 10 ** places;
  const r = Math.round(value * f) / f;
  return r === 0 ? 0 : r; // never -0
}
