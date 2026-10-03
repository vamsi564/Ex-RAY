import type {
  ChangeIndicatorElement,
  ConnectorElement,
  EvidenceBundle,
  EvidenceChange,
  EvidenceEntity,
  EvidenceRelationship,
  LabelElement,
  NodeElement,
  PhaseIntent,
  SceneElement,
  ScenePhase,
  SceneSpec,
  StoryBeat,
  StorySpec,
} from '../contracts';

/**
 * Scene builder: StorySpec + EvidenceBundle -> SceneSpec[].
 *
 * The only place where business facts (evidence) and narrative decisions
 * (story beats) meet. Consecutive beats that share a `scene` key become the
 * phases of one scene (one stable composition); a beat without a key is a
 * scene of its own, exactly as in Milestone 1. It resolves ids, validates what
 * each intent needs, and emits semantic elements and phases. It decides
 * nothing about pixels, colours, timing offsets or Motion Canvas.
 */

const DEFAULT_TRANSITION_SECONDS = 0.6;
const SUPPORTED_INTENTS: ReadonlySet<string> = new Set<PhaseIntent>(['establish', 'follow', 'reveal-change', 'return-to-context']);

export function buildSceneSpecs(story: StorySpec, bundle: EvidenceBundle): SceneSpec[] {
  if (story.evidenceBundleId !== bundle.metadata.bundleId) {
    throw new Error(
      `Story "${story.id}" is told from bundle "${story.evidenceBundleId}" but received "${bundle.metadata.bundleId}"`,
    );
  }
  if (story.beats.length === 0) {
    throw new Error(`Story "${story.id}" has no beats`);
  }
  const index = indexBundle(bundle);
  const groups: StoryBeat[][] = [];
  for (const beat of story.beats) {
    const last = groups[groups.length - 1];
    if (beat.scene && last && last[0].scene === beat.scene) {
      last.push(beat);
    } else {
      groups.push([beat]);
    }
  }
  return groups.map(group => buildScene(group, story, bundle, index));
}

interface BundleIndex {
  entities: Map<string, EvidenceEntity>;
  relationships: Map<string, EvidenceRelationship>;
  changes: Map<string, EvidenceChange>;
}

function indexBundle(bundle: EvidenceBundle): BundleIndex {
  return {
    entities: toMap(bundle.entities, 'entity'),
    relationships: toMap(bundle.relationships, 'relationship'),
    changes: toMap(bundle.changes, 'change'),
  };
}

function toMap<T extends {id: string}>(items: T[], what: string): Map<string, T> {
  const map = new Map<string, T>();
  for (const item of items) {
    if (map.has(item.id)) {
      throw new Error(`Duplicate ${what} id "${item.id}" in evidence bundle`);
    }
    map.set(item.id, item);
  }
  return map;
}

function lookup<T>(map: Map<string, T>, id: string, what: string, beatId: string): T {
  const found = map.get(id);
  if (!found) {
    throw new Error(`Beat "${beatId}" references unknown ${what} "${id}"`);
  }
  return found;
}

function addUnique(list: string[], id: string): void {
  if (!list.includes(id)) {
    list.push(id);
  }
}

function buildScene(beats: StoryBeat[], story: StorySpec, bundle: EvidenceBundle, index: BundleIndex): SceneSpec {
  const first = beats[0];
  const sceneKey = first.scene ?? first.id;

  // ---- per-beat validation and the union of everything shown ----
  const entityIds: string[] = [];
  const relationshipIds: string[] = [];
  const changeIds: string[] = [];
  const paths = new Map<string, string[]>();
  let sawRevealChange = false;
  for (const beat of beats) {
    if (!SUPPORTED_INTENTS.has(beat.intent)) {
      throw new Error(
        `Beat "${beat.id}": intent "${beat.intent}" is not supported in this milestone (supported: establish, follow, reveal-change, return-to-context)`,
      );
    }
    if (!(beat.targetDuration > 0)) {
      throw new Error(`Beat "${beat.id}": targetDuration must be > 0`);
    }
    for (const id of beat.includes.entities) {
      lookup(index.entities, id, 'entity', beat.id);
      addUnique(entityIds, id);
    }
    const included = new Set(beat.includes.entities);
    for (const focusId of beat.focus) {
      if (!included.has(focusId)) {
        throw new Error(`Beat "${beat.id}": focus "${focusId}" is not among the included entities`);
      }
    }
    for (const relId of beat.includes.relationships) {
      const rel = lookup(index.relationships, relId, 'relationship', beat.id);
      for (const end of [rel.from, rel.to]) {
        if (!included.has(end)) {
          throw new Error(`Beat "${beat.id}": relationship "${rel.id}" touches "${end}", which is not included`);
        }
      }
      addUnique(relationshipIds, relId);
    }
    for (const changeId of beat.includes.changes) {
      const change = lookup(index.changes, changeId, 'change', beat.id);
      if (!included.has(change.target)) {
        if (index.relationships.has(change.target)) {
          throw new Error(`Beat "${beat.id}": change "${change.id}" targets a relationship; not supported in this milestone`);
        }
        throw new Error(`Beat "${beat.id}": change "${change.id}" targets "${change.target}", which is not included`);
      }
      addUnique(changeIds, changeId);
    }
    switch (beat.intent) {
      case 'reveal-change':
        if (beat.includes.changes.length === 0) {
          throw new Error(`Beat "${beat.id}": a reveal-change beat must include at least one change`);
        }
        sawRevealChange = true;
        break;
      case 'follow':
        if (beat.includes.relationships.length === 0) {
          throw new Error(`Beat "${beat.id}": a follow beat must include at least one relationship`);
        }
        paths.set(beat.id, chainOf(beat.includes.relationships, index, beat.id));
        break;
      case 'return-to-context':
        if (!sawRevealChange) {
          throw new Error(`Beat "${beat.id}": return-to-context must follow a reveal-change beat in the same scene`);
        }
        break;
    }
  }

  const focusAll = new Set(beats.flatMap(b => b.focus));
  const elements: SceneElement[] = [];

  // Story identity and evidence class are always visible.
  const title: LabelElement = {type: 'label', id: `${sceneKey}:title`, role: 'title', text: story.title};
  elements.push(title);
  const marker = evidenceMarker(bundle, sceneKey);
  if (marker) {
    elements.push(marker);
  }

  entityIds.forEach((entityId, order) => {
    const entity = index.entities.get(entityId)!;
    const node: NodeElement = {
      type: 'node',
      id: entity.id,
      title: entity.name,
      subtitle: entity.description,
      category: entity.kind,
      order,
      emphasis: focusAll.has(entity.id) ? 'focus' : 'context',
    };
    elements.push(node);
  });
  for (const relId of relationshipIds) {
    const rel = index.relationships.get(relId)!;
    const connector: ConnectorElement = {
      type: 'connector',
      id: rel.id,
      from: rel.from,
      to: rel.to,
      lineStyle: rel.kind === 'depends-on' ? 'dashed' : 'solid',
      arrow: rel.kind !== 'contains',
      label: rel.label,
    };
    elements.push(connector);
  }
  for (const changeId of changeIds) {
    const change = index.changes.get(changeId)!;
    const indicator: ChangeIndicatorElement = {
      type: 'change-indicator',
      id: change.id,
      target: change.target,
      state: change.state,
      text: change.state.toUpperCase(),
      detail: change.summary,
      attribute: change.attribute,
      before: change.before,
      after: change.after,
    };
    elements.push(indicator);
  }
  for (const beat of beats) {
    const caption: LabelElement = {type: 'label', id: `${beat.id}:caption`, role: 'caption', text: beat.statement, phase: beat.id};
    elements.push(caption);
  }

  const phases: ScenePhase[] = beats.map(beat => ({
    id: beat.id,
    intent: beat.intent as PhaseIntent,
    duration: beat.targetDuration,
    captionId: `${beat.id}:caption`,
    focus: [...beat.focus],
    reveals: {
      nodes: [...beat.includes.entities],
      connectors: [...beat.includes.relationships],
      indicators: [...beat.includes.changes],
    },
    ...(paths.has(beat.id) ? {path: paths.get(beat.id)} : {}),
    ...(beat.flow ? {flowLabel: beat.flow.label} : {}),
  }));

  const focusBeat = beats.find(b => b.focus.length > 0);
  const endsInContext = beats.length > 1 && beats[beats.length - 1].intent === 'return-to-context';
  return {
    id: `${story.id}--${sceneKey}`,
    type: 'architecture-change',
    duration: beats.reduce((sum, b) => sum + b.targetDuration, 0),
    camera: focusBeat
      ? {framing: 'focus', focusElementId: focusBeat.focus[0], zoom: focusBeat.emphasis === 'high' ? 1.1 : 1.06}
      : {framing: 'fit'},
    elements,
    phases,
    transitions: {
      enter: {kind: 'fade', duration: DEFAULT_TRANSITION_SECONDS},
      // a scene that ends in context stays readable; it does not fade away
      exit: endsInContext ? {kind: 'none', duration: 0} : {kind: 'fade', duration: DEFAULT_TRANSITION_SECONDS},
    },
  };
}

/** Orders relationships into one directed chain, or explains why they are not one. */
function chainOf(relIds: string[], index: BundleIndex, beatId: string): string[] {
  const rels = relIds.map(id => index.relationships.get(id)!);
  const byFrom = new Map<string, EvidenceRelationship>();
  const tos = new Set<string>();
  for (const rel of rels) {
    if (byFrom.has(rel.from)) {
      throw new Error(`Beat "${beatId}": follow path branches at "${rel.from}"; a follow beat needs one directed chain`);
    }
    byFrom.set(rel.from, rel);
    tos.add(rel.to);
  }
  const starts = rels.filter(rel => !tos.has(rel.from));
  if (starts.length !== 1) {
    throw new Error(`Beat "${beatId}": follow path must have exactly one start; found ${starts.length}`);
  }
  const path: string[] = [];
  const visited = new Set<string>();
  let current: EvidenceRelationship | undefined = starts[0];
  while (current) {
    if (visited.has(current.id)) {
      throw new Error(`Beat "${beatId}": follow path loops at "${current.id}"`);
    }
    visited.add(current.id);
    path.push(current.id);
    current = byFrom.get(current.to);
  }
  if (path.length !== rels.length) {
    throw new Error(`Beat "${beatId}": follow path covers ${path.length} of ${rels.length} relationships; they do not form one chain`);
  }
  return path;
}

/** Fiction and inference must be visibly marked; facts carry no marker. */
function evidenceMarker(bundle: EvidenceBundle, sceneKey: string): LabelElement | undefined {
  switch (bundle.metadata.evidenceClass) {
    case 'fiction':
      return {type: 'label', id: `${sceneKey}:marker`, role: 'marker', text: 'ILLUSTRATIVE'};
    case 'inference':
      return {type: 'label', id: `${sceneKey}:marker`, role: 'marker', text: 'INFERENCE'};
    case 'fact':
      return undefined;
  }
}
