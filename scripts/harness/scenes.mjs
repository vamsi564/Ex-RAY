// Registry of renderable scenes: which project file hosts them, which meta
// file carries the explicit render settings, and which fixture exports feed
// the plan. The harness refuses anything not listed here.
export const SCENES = {
  'smoke-a': {
    project: './src/smoke.ts',
    meta: 'src/smoke.meta',
    fixture: {bundle: 'smokeEvidence', story: 'smokeStory', render: 'smokeRenderA'},
  },
};

/** Render settings the harness insists on; the meta file must match exactly. */
export const REQUIRED_RENDER_SETTINGS = {
  size: {x: 1920, y: 1080},
  fps: 30,
  resolutionScale: 1,
  colorSpace: 'srgb',
  exporter: '@motion-canvas/core/image-sequence',
  fileType: 'image/png',
  groupByScene: false,
};
