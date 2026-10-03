import type {StylePack} from '../stylePack';

/**
 * "editorial-light" v1: editorial precision. Warm near-white page, near-black
 * type, quiet slate structure, one restrained indigo change accent, generous
 * space, crisp geometry (no shadows, no depth), deliberate pacing, a fixed
 * camera and a static stipple texture behind the content.
 *
 * Semantic jitter is zero on purpose: changing the variant can only change the
 * texture. Values here were chosen fresh for this pack.
 */
const INK = '#15161A';
const BODY = '#2A2D34';
const SLATE = '#5B6470';
const SLATE_DEEP = '#3D4451';
const SLATE_LINE = '#C9CED6';
const FAINT = '#9AA1AC';
const PAGE = '#FBF8F3';
const PAPER = '#FFFFFF';
const INDIGO = '#3E44B8';
const INDIGO_DEEP = '#2F348F';
const INDIGO_WASH = '#E8E9F8';

export const editorialLightV1: StylePack = {
  name: 'editorial-light',
  version: '1',
  frame: {width: 1920, height: 1080, safeInset: 96},
  background: PAGE,
  font: {sans: 'ExrayInter', mono: 'ExrayInter'},
  text: {title: INK, subtitle: SLATE, caption: BODY, marker: FAINT},
  node: {
    width: 420,
    height: 136,
    radius: 10,
    gap: 170,
    minGap: 80,
    lineWidth: 1.5,
    accentBar: 3,
    titleSize: 34,
    subtitleSize: 20,
    flowY: 40,
    shadowColor: 'rgba(0,0,0,0)',
    shadowBlur: 0,
    shadowOffsetY: 0,
    shadow: {color: 'rgba(0,0,0,0)', blur: 0, offsetY: 0},
  },
  categories: {
    default: {accent: SLATE, fill: PAPER, stroke: SLATE_LINE},
    gateway: {accent: SLATE, fill: PAPER, stroke: SLATE_LINE},
    service: {accent: SLATE, fill: PAPER, stroke: SLATE_LINE},
    runtime: {accent: SLATE_DEEP, fill: PAPER, stroke: SLATE_LINE},
    datastore: {accent: '#6E6259', fill: PAPER, stroke: SLATE_LINE},
    queue: {accent: SLATE, fill: PAPER, stroke: SLATE_LINE},
    external: {accent: FAINT, fill: PAPER, stroke: SLATE_LINE},
    unknown: {accent: FAINT, fill: PAPER, stroke: SLATE_LINE},
  },
  connector: {stroke: SLATE_DEEP, lineWidth: 2, arrowSize: 12, dash: [8, 8], inset: 8},
  caption: {y: -452, fontSize: 30, fill: PAPER, textColor: BODY, padding: [14, 28], radius: 8, stroke: SLATE_LINE, lineWidth: 1, shadow: 'none'},
  change: {
    added: {color: INDIGO, badgeFill: INDIGO_WASH, badgeText: INDIGO_DEEP},
    modified: {color: INDIGO, badgeFill: INDIGO_WASH, badgeText: INDIGO_DEEP},
    removed: {color: '#7A2E2E', badgeFill: '#F6E8E8', badgeText: '#7A2E2E'},
  },
  indicator: {
    padding: 14,
    lineWidth: 2.5,
    badgeFontSize: 16,
    badgePadding: [5, 12],
    badgeRadius: 6,
    detailFontSize: 22,
    detailColor: BODY,
    gap: 26,
  },
  motion: {
    nodeReveal: 0.5,
    nodeStagger: 0.35,
    connectorDraw: 0.45,
    indicatorReveal: 0.5,
    pulseDuration: 0,
    focusDuration: 0,
    minHold: 2.0,
  },
  camera: {mode: 'fixed'},
  phases: {
    captionCrossfade: 0.35,
    quietLevel: 0.38,
    contextLevel: 0.62,
    quietDuration: 0.6,
    indicatorLead: 0.4,
    traveller: {
      radius: 9,
      fill: INDIGO,
      stroke: PAGE,
      lineWidth: 2,
      segmentDuration: 1.1,
      fade: 0.3,
      label: {fontSize: 20, fontWeight: 600, color: BODY, offsetY: -28},
    },
    changeDetail: {
      attributeSize: 22,
      attributeColor: SLATE,
      valueSize: 28,
      beforeColor: FAINT,
      afterColor: INDIGO,
      afterWeight: 700,
      arrow: '→',
      arrowColor: FAINT,
      gap: 12,
      revealStep: 0.35,
    },
  },
  texture: {
    algorithm: 'stipple-field/1',
    color: BODY,
    margin: 24,
    limits: {maxPoints: 2400, maxAlpha: 0.16, maxRadius: 2.4},
    envelopes: {
      open: {count: [1100, 1400], radius: [0.8, 1.6], alpha: [0.05, 0.11], distribution: 'uniform'},
      peripheral: {count: [1700, 2100], radius: [0.8, 1.7], alpha: [0.06, 0.13], distribution: 'peripheral', clear: {rx: 640, ry: 300}, edgeBias: 1.6},
    },
    variantEnvelopes: {'1': 'open', '2': 'peripheral'},
  },
  variation: {
    nodeJitter: 0,
    staggerJitter: 0,
    pulseCount: [0, 0],
    pulseScale: [1, 1],
  },
};
