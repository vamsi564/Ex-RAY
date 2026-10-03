// Runs the pure compiler pipeline in Node (bundled with esbuild, the same way
// the tests are) to learn what the scene will render: seed, duration, fonts
// and fingerprints of the fixture inputs and of the plan.
import {build} from 'esbuild';
import path from 'node:path';

export async function readPlanInfo(root, fixture, {includePlan = false} = {}) {
  const contents = `
    const includePlan = ${includePlan ? 'true' : 'false'};
    import {planStory} from './src/exray/compiler';
    import * as fixtures from './src/exray/fixtures';
    import {fingerprint, stableStringify} from './src/exray/utils';
    const bundle = fixtures[${JSON.stringify(fixture.bundle)}];
    const story = fixtures[${JSON.stringify(fixture.story)}];
    const render = fixtures[${JSON.stringify(fixture.render)}];
    if (!bundle || !story || !render) throw new Error('unknown fixture export');
    const {plans} = planStory({bundle, story, render});
    const plan = plans[0];
    globalThis.__exrayPlanInfo = {
      sceneId: plan.sceneId,
      seed: plan.seed,
      variant: plan.variant,
      stylePack: plan.stylePack,
      durationSeconds: plan.duration,
      fonts: plan.font,
      fixtureFingerprint: fingerprint({bundle, story, render}),
      planFingerprint: fingerprint(plan),
      planBytes: stableStringify(plan).length,
      decisions: plan.decisions,
      warnings: plan.warnings,
      texture: plan.texture ? {algorithm: plan.texture.algorithm, envelope: plan.texture.envelope, envelopeSource: plan.texture.envelopeSource, resolved: plan.texture.resolved, pointCount: plan.texture.points.length} : undefined,
      phases: plan.timeline.phases,
      plan: includePlan ? plan : undefined,
    };
  `;
  const result = await build({
    stdin: {contents, resolveDir: root, loader: 'ts'},
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
    logLevel: 'silent',
  });
  // eslint-disable-next-line no-new-func
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(
    (await import('node:module')).createRequire(path.join(root, 'package.json')),
    {exports: {}},
    {},
  );
  const info = globalThis.__exrayPlanInfo;
  delete globalThis.__exrayPlanInfo;
  return info;
}
