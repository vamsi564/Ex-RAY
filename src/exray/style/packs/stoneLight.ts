import type {StylePack} from '../stylePack';

/**
 * "stone-light" v1: the light, product-native, warm-stone look shared by the
 * existing explainer films. Colour values match the sibling kit's theme so a
 * compiled Ex-RAY scene sits beside hand-built scenes without a visible seam.
 */
export const stoneLightV1: StylePack = {
  name: 'stone-light',
  version: '1',
  frame: {width: 1920, height: 1080, safeInset: 60},
  background: '#EBE9E5',
  font: {
    sans: 'Inter, Helvetica Neue, Arial, sans-serif',
    mono: 'JetBrains Mono, Menlo, Consolas, monospace',
  },
  text: {
    title: '#1A1D24',
    subtitle: '#6B7280',
    caption: '#4A4A4A',
    marker: '#A39D94',
  },
  node: {
    width: 340,
    height: 112,
    radius: 22,
    gap: 150,
    minGap: 60,
    lineWidth: 2,
    accentBar: 4,
    titleSize: 26,
    subtitleSize: 16,
    flowY: 40,
    shadowColor: 'rgba(70,62,52,0.08)',
    shadowBlur: 28,
    shadowOffsetY: 8,
  },
  categories: {
    default: {accent: '#5E5850', fill: '#F7F6F3', stroke: '#E1DDD6'},
    gateway: {accent: '#3B6FE0', fill: '#F2F5FA', stroke: '#DCE2EB'},
    service: {accent: '#4A5FC1', fill: '#F4F6FC', stroke: '#DDE2EF'},
    runtime: {accent: '#3F5F9E', fill: '#F1F2F5', stroke: '#BCCBEA'},
    datastore: {accent: '#8A6A4A', fill: '#F5F0EA', stroke: '#DCCDBB'},
    queue: {accent: '#3F8D87', fill: '#F2F5FA', stroke: '#DCE2EB'},
    external: {accent: '#6B7489', fill: '#F3F4F7', stroke: '#D5D9E3'},
    unknown: {accent: '#A39D94', fill: '#F4F2EE', stroke: '#E1DDD6'},
  },
  connector: {
    stroke: '#5E5850',
    lineWidth: 2.5,
    arrowSize: 11,
    dash: [8, 8],
    inset: 4,
  },
  caption: {
    y: -470,
    fontSize: 28,
    fill: 'rgba(255,255,255,0.86)',
    textColor: '#4A4A4A',
    padding: [16, 38],
    radius: 28,
  },
  change: {
    added: {color: '#2E8B57', badgeFill: '#E3F2E9', badgeText: '#2E8B57'},
    modified: {color: '#E8833A', badgeFill: '#FBE7D5', badgeText: '#B5601F'},
    removed: {color: '#C4533F', badgeFill: '#FBE9E6', badgeText: '#C4533F'},
  },
  indicator: {
    padding: 14,
    lineWidth: 3,
    badgeFontSize: 14,
    badgePadding: [5, 12],
    badgeRadius: 10,
    detailFontSize: 18,
    detailColor: '#4A4A4A',
    gap: 22,
  },
  motion: {
    nodeReveal: 0.55,
    nodeStagger: 0.45,
    connectorDraw: 0.5,
    indicatorReveal: 0.45,
    pulseDuration: 0.7,
    focusDuration: 1.1,
    minHold: 1.5,
  },
  variation: {
    nodeJitter: 6,
    staggerJitter: 0.06,
    pulseCount: [2, 3],
    pulseScale: [1.025, 1.06],
  },
};
