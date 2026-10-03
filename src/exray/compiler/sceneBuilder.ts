import type {
  ChangeIndicatorElement,
  ConnectorElement,
  EvidenceBundle,
  EvidenceChange,
  EvidenceEntity,
  EvidenceRelationship,
  LabelElement,
  NodeElement,
  SceneElement,
  SceneSpec,
  StoryBeat,
  StorySpec,
} from '../contracts';

/**
 * Scene builder: StorySpec + EvidenceBundle -> SceneSpec[].
 *
 * This is the only place where business facts (evidence) and narrative
 * decisions (story beats) meet. It resolves the ids a beat references and
 * turns them into semantic scene elements. It decides nothing about pixels,
 * colours, timing or Motion Canvas; that is the render planner's job.
 *
 * Milestone scope: beat intent `reveal-change` -> scene type
 * `architecture-change`. Any other intent is an explicit error.
 */

const DEFAULT_TRANSITION_SECONDS = 0.6;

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
  return story.beats.map(beat => buildScene(beat, story, bundle, index));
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

function buildScene(beat: StoryBeat, story: StorySpec, bundle: EvidenceBundle, index: BundleIndex): SceneSpec {
  if (beat.intent !== 'reveal-change') {
    throw new Error(`Beat "${beat.id}": intent "${beat.intent}" is not supported in this milestone (only "reveal-change")`);
  }
  if (!(beat.targetDuration > 0)) {
    throw new Error(`Beat "${beat.id}": targetDuration must be > 0`);
  }

  const elements: SceneElement[] = [];

  // Story identity and evidence class are always visible.
  const title: LabelElement = {type: 'label', id: `${beat.id}:title`, role: 'title', text: story.title};
  elements.push(title);
  const marker = evidenceMarker(bundle, beat);
  if (marker) {
    elements.push(marker);
  }

  // Nodes, in the narrative order the beat lists them.
  const included = new Set(beat.includes.entities);
  beat.includes.entities.forEach((entityId, order) => {
    const entity = lookup(index.entities, entityId, 'entity', beat.id);
    const node: NodeElement = {
      type: 'node',
      id: entity.id,
      title: entity.name,
      subtitle: entity.description,
      category: entity.kind,
      order,
      emphasis: beat.focus.includes(entity.id) ? 'focus' : 'context',
    };
    elements.push(node);
  });
  for (const focusId of beat.focus) {
    if (!included.has(focusId)) {
      throw new Error(`Beat "${beat.id}": focus "${focusId}" is not among the included entities`);
    }
  }

  // Connectors, only between included nodes.
  for (const relId of beat.includes.relationships) {
    const rel = lookup(index.relationships, relId, 'relationship', beat.id);
    for (const end of [rel.from, rel.to]) {
      if (!included.has(end)) {
        throw new Error(`Beat "${beat.id}": relationship "${rel.id}" touches "${end}", which is not included`);
      }
    }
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

  // Change indicators, only on included nodes (relationship changes: later milestone).
  for (const changeId of beat.includes.changes) {
    const change = lookup(index.changes, changeId, 'change', beat.id);
    if (!included.has(change.target)) {
      if (index.relationships.has(change.target)) {
        throw new Error(`Beat "${beat.id}": change "${change.id}" targets a relationship; not supported in this milestone`);
      }
      throw new Error(`Beat "${beat.id}": change "${change.id}" targets "${change.target}", which is not included`);
    }
    const indicator: ChangeIndicatorElement = {
      type: 'change-indicator',
      id: change.id,
      target: change.target,
      state: change.state,
      text: change.state.toUpperCase(),
      detail: change.summary,
    };
    elements.push(indicator);
  }

  // The beat's statement is the scene caption.
  const caption: LabelElement = {type: 'label', id: `${beat.id}:caption`, role: 'caption', text: beat.statement};
  elements.push(caption);

  return {
    id: `${story.id}--${beat.id}`,
    type: 'architecture-change',
    duration: beat.targetDuration,
    camera:
      beat.focus.length > 0
        ? {framing: 'focus', focusElementId: beat.focus[0], zoom: beat.emphasis === 'high' ? 1.1 : 1.06}
        : {framing: 'fit'},
    elements,
    transitions: {
      enter: {kind: 'fade', duration: DEFAULT_TRANSITION_SECONDS},
      exit: {kind: 'fade', duration: DEFAULT_TRANSITION_SECONDS},
    },
  };
}

/** Fiction and inference must be visibly marked; facts carry no marker. */
function evidenceMarker(bundle: EvidenceBundle, beat: StoryBeat): LabelElement | undefined {
  switch (bundle.metadata.evidenceClass) {
    case 'fiction':
      return {type: 'label', id: `${beat.id}:marker`, role: 'marker', text: 'ILLUSTRATIVE'};
    case 'inference':
      return {type: 'label', id: `${beat.id}:marker`, role: 'marker', text: 'INFERENCE'};
    case 'fact':
      return undefined;
  }
}
