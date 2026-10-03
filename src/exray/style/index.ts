import type {StylePack} from './stylePack';
import {stoneLightV1} from './packs/stoneLight';
import {neutralV1} from './packs/neutral';
import {editorialLightV1} from './packs/editorialLight';

export type {StylePack, CategoryStyle, ChangeStyle, CameraPolicy, PhasePolicy, TexturePolicy, TextureEnvelope} from './stylePack';
export {stoneLightV1} from './packs/stoneLight';
export {neutralV1} from './packs/neutral';
export {editorialLightV1} from './packs/editorialLight';

const PACKS: ReadonlyArray<StylePack> = [stoneLightV1, neutralV1, editorialLightV1];

/** Resolves a style pack by name and version; unknown packs are an error, not a fallback. */
export function getStylePack(name: string, version: string): StylePack {
  const pack = PACKS.find(p => p.name === name && p.version === version);
  if (!pack) {
    const known = PACKS.map(p => `${p.name}@${p.version}`).join(', ');
    throw new Error(`Unknown style pack "${name}@${version}". Known: ${known}`);
  }
  return pack;
}

/** Resolves a category to its colours, falling back to `default`. */
export function getCategoryStyle(pack: StylePack, category: string) {
  return pack.categories[category] ?? pack.categories.default;
}
