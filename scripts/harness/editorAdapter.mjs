// The only file that knows the Motion Canvas editor's DOM. Selectors observed
// on @motion-canvas/ui 3.17.2: the render control is `button#render` whose
// text reads "Render" while idle. Everything else in the harness talks to
// this adapter, so an editor upgrade touches one place.
export const RENDER_BUTTON = 'button#render';

export async function waitForEditor(page, {timeoutMs}) {
  await page.waitForSelector('canvas', {timeout: timeoutMs});
  await page.waitForSelector(RENDER_BUTTON, {timeout: timeoutMs});
}

export async function renderButtonText(page) {
  return page.$eval(RENDER_BUTTON, el => el.textContent.trim());
}

export async function startRender(page) {
  const before = await renderButtonText(page);
  if (before !== 'Render') {
    throw new Error(`editor adapter: render control reads "${before}", expected "Render" (is a render already running?)`);
  }
  await page.click(RENDER_BUTTON);
  return {control: RENDER_BUTTON, textBefore: before};
}

/** True once the control reads "Render" again (the editor restores it when the renderer stops). */
export async function isRenderIdle(page) {
  return (await renderButtonText(page)) === 'Render';
}
