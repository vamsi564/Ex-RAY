import type {StylePack} from '../stylePack';

/**
 * "neutral" v1: a newly designed, cool-neutral pack for reproducible renders.
 * Both font stacks point at the bundled alias "ExrayInter" and nothing else, so
 * a missing font registration fails the font gate instead of substituting a
 * system face. Values here were chosen fresh for this pack; they are not taken
 * from stone-light or any sibling material.
 */
export const neutralV1: StylePack = {
  name: 'neutral',
  version: '1',
  frame: {width: 1920, height: 1080, safeInset: 64},
  background: '#F3F4F6',
  font: {
    sans: 'ExrayInter',
    mono: 'ExrayInter',
  },
  text: {
    title: '#111827',
    subtitle: '#6B7280',
    caption: '#374151',
    marker: '#9CA3AF',
  },
  node: {
    width: 360,
    height: 120,
    radius: 16,
    gap: 160,
    minGap: 64,
    lineWidth: 1.5,
    accentBar: 5,
    titleSize: 27,
    subtitleSize: 16,
    flowY: 48,
    shadowColor: 'rgba(17,24,39,0.07)',
    shadowBlur: 24,
    shadowOffsetY: 6,
  },
  categories: {
    default: {accent: '#4B5563', fill: '#FFFFFF', stroke: '#D1D5DB'},
    gateway: {accent: '#2563EB', fill: '#FFFFFF', stroke: '#C7D2FE'},
    service: {accent: '#7C3AED', fill: '#FFFFFF', stroke: '#DDD6FE'},
    runtime: {accent: '#0891B2', fill: '#FFFFFF', stroke: '#BAE6FD'},
    datastore: {accent: '#B45309', fill: '#FFFFFF', stroke: '#FDE68A'},
    queue: {accent: '#059669', fill: '#FFFFFF', stroke: '#A7F3D0'},
    external: {accent: '#64748B', fill: '#FFFFFF', stroke: '#CBD5E1'},
    unknown: {accent: '#9CA3AF', fill: '#FFFFFF', stroke: '#E5E7EB'},
  },
  connector: {
    stroke: '#374151',
    lineWidth: 2,
    arrowSize: 10,
    dash: [7, 7],
    inset: 6,
  },
  caption: {
    y: -466,
    fontSize: 27,
    fill: '#FFFFFF',
    textColor: '#374151',
    padding: [14, 32],
    radius: 14,
  },
  change: {
    added: {color: '#15803D', badgeFill: '#DCFCE7', badgeText: '#166534'},
    modified: {color: '#C2410C', badgeFill: '#FFEDD5', badgeText: '#9A3412'},
    removed: {color: '#B91C1C', badgeFill: '#FEE2E2', badgeText: '#991B1B'},
  },
  indicator: {
    padding: 12,
    lineWidth: 2.5,
    badgeFontSize: 13,
    badgePadding: [4, 10],
    badgeRadius: 6,
    detailFontSize: 17,
    detailColor: '#374151',
    gap: 20,
  },
  motion: {
    nodeReveal: 0.5,
    nodeStagger: 0.4,
    connectorDraw: 0.45,
    indicatorReveal: 0.4,
    pulseDuration: 0.6,
    focusDuration: 1.0,
    minHold: 1.2,
  },
  variation: {
    nodeJitter: 5,
    staggerJitter: 0.05,
    pulseCount: [2, 3],
    pulseScale: [1.02, 1.05],
  },
};
