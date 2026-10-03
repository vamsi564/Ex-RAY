/**
 * Registers the bundled font alias from the font's bytes.
 *
 * A face declared only in CSS is backed by a network resource that Chrome may
 * drop under memory pressure and re-fetch on demand; while that happens, canvas
 * text silently falls back to a generic font. A FontFace built from an
 * ArrayBuffer keeps its data in the FontFace object itself, so it can be neither
 * unloaded nor re-fetched mid-render. Projects that must render reproducibly
 * import this module; the harness waits for `fontsReady` through the FontFaceSet.
 */
export const FONT_ALIAS = 'ExrayInter';
const FONT_URL = '/fonts/inter/InterVariable.woff2';

function findRegistered(): FontFace | undefined {
  let found: FontFace | undefined;
  document.fonts.forEach(face => {
    if (!found && face.family.replace(/^["']|["']$/g, '') === FONT_ALIAS) {
      found = face;
    }
  });
  return found;
}

export const fontsReady: Promise<FontFace> = (async () => {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') {
    throw new Error('fonts: no document; the alias can only be registered in a browser');
  }
  const existing = findRegistered();
  if (existing) {
    await existing.load();
    return existing;
  }
  const response = await fetch(FONT_URL, {cache: 'no-store'});
  if (!response.ok) {
    throw new Error(`fonts: ${FONT_URL} responded ${response.status}`);
  }
  const face = new FontFace(FONT_ALIAS, await response.arrayBuffer(), {weight: '100 900', style: 'normal', display: 'block'});
  document.fonts.add(face);
  await face.load();
  return face;
})();

// Surface a failed registration in the console; the harness gate turns it into a hard error.
fontsReady.catch(error => console.error(String(error)));
