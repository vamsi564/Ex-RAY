// Pure ChangeViewModel -> HTML/SVG renderer for the M3-C2 change inspection.
// Grammar: "Ex-RAY original, grounded" (D-16), used as a starting grammar, not a
// template. Layout, type and colour are display decisions made here; every
// entity, relationship, state, changed field, value and anchor is read from the
// view model (itself derived from the real diff). No fixture facts live in this
// file. Palette values are copied from the accepted M3-B2R "exray" concept for
// visual continuity; this file does not import the style pack (diagnostic
// harness, not production rendering).
//
// Encoding (colour is never the only channel; each state also has a glyph, a
// word and a line/outline treatment):
//   added      teal   "+"  solid outline / solid line
//   removed    clay   "−"  dashed outline / dashed line
//   modified   violet "Δ"  corner brackets around the entity (aperture)
//   unchanged  slate  ""   quiet outline, no emphasis
// Beams from each entity to its source ref are provenance, not decoration.
import type {AnchorView, ChangeState, ChangeViewModel, Counts, EdgeView, ModifiedDetailView, NodeView} from './viewModel';

export const FRAME = {width: 1920, height: 1080};
export const FONT_FAMILY = 'ExrayInter';

const C = {
  bg: '#0E1316',
  pane: '#151C20',
  edge: '#34424A',
  raw: '#8E9BA3',
  bone: '#E7E2D6',
  teal: '#7FB5AD',
  clay: '#D08C6B',
  violet: '#A9A2EE',
  warn: '#C99A4A',
  quiet: '#6F7C84',
};

interface StateStyle {
  color: string;
  glyph: string;
  word: string;
}
const STATE: Readonly<Record<ChangeState, StateStyle>> = {
  added: {color: C.teal, glyph: '+', word: 'ADDED'},
  removed: {color: C.clay, glyph: '−', word: 'REMOVED'},
  modified: {color: C.violet, glyph: 'Δ', word: 'MODIFIED'},
  unchanged: {color: C.quiet, glyph: '', word: 'UNCHANGED'},
};
const STATES: ChangeState[] = ['added', 'removed', 'modified', 'unchanged'];

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r1 = (n: number): string => (Math.round(n * 10) / 10).toString();

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${FRAME.width}px;height:${FRAME.height}px;overflow:hidden;background:${C.bg}}
body{position:relative;font-family:"${FONT_FAMILY}",sans-serif;color:${C.bone};font-size:19px;line-height:1.3;-webkit-font-smoothing:antialiased}
.abs{position:absolute}
svg{position:absolute;left:0;top:0}
.t1{font-size:34px;font-weight:600;color:${C.bone}}
.t2{font-size:19px;color:${C.raw}}
.cap{font-size:14px;font-weight:600;letter-spacing:0.16em;text-transform:uppercase;color:${C.raw}}
.val{font-size:22px;font-weight:600;color:${C.bone}}
.dim{color:${C.raw}}
.fit{white-space:nowrap;overflow:hidden}
.badge{border:1.5px solid ${C.warn};color:${C.warn};font-weight:600;font-size:16px;letter-spacing:0.08em;padding:8px 16px;border-radius:8px;white-space:nowrap}
.node{position:absolute;padding:12px 16px;border:1.5px solid ${C.edge};background:${C.pane};border-radius:6px;overflow:hidden}
.node.s-added{border:2px solid ${C.teal}}
.node.s-removed{border:2px dashed ${C.clay};background:transparent}
.node.s-modified{border:1.5px solid ${C.violet}}
.node.s-unchanged{background:transparent}
.nid{font-size:15px;font-weight:600;letter-spacing:0.08em;white-space:nowrap}
.nname{font-size:27px;font-weight:600;margin-top:6px;white-space:nowrap;overflow:hidden}
.nkind{font-size:16px;color:${C.raw};margin-top:2px;white-space:nowrap}
.nchg{font-size:15px;margin-top:6px;white-space:nowrap}
.elabel{position:absolute;transform:translate(-50%,-50%);background:${C.bg};padding:2px 10px;font-size:16px;white-space:nowrap}
.elabel b{font-weight:600;letter-spacing:0.08em;margin-right:8px}
.anchor{position:absolute;font-size:16px;color:${C.raw};white-space:nowrap;overflow:hidden}
.panel{position:absolute;background:${C.pane};border:1.2px solid ${C.edge};border-radius:14px;overflow:hidden}
.grid{display:grid;grid-template-columns:200px 1fr 1fr;column-gap:24px}
.frow{padding:12px 16px 12px 20px;border-bottom:1px solid ${C.edge};border-left:4px solid transparent}
.frow.changed{border-left-color:${C.violet}}
.frow.same{opacity:0.62}
.fn{font-size:18px;font-weight:600;letter-spacing:0.06em}
.fv{font-size:21px;overflow-wrap:anywhere}
.old{color:${C.raw};text-decoration:line-through;text-decoration-color:${C.clay}}
.new{color:${C.bone};font-weight:600}
.krow{padding:7px 16px 7px 44px;border-bottom:1px solid ${C.edge};border-left:4px solid ${C.violet}}
.krow.same{opacity:0.62;border-left-color:transparent}
.krow .fv{font-size:19px}
.rrow{padding:12px 20px;border-bottom:1px solid ${C.edge}}
.src{font-size:19px;padding:5px 0;white-space:nowrap}
`;

const head = (): string => `<meta charset="utf-8"><style>/*FONT_FACE*/${CSS}</style>`;

function header(title: string, subtitle: string): string {
  return `
<div class="abs" style="left:64px;top:36px;width:1400px"><div class="t1 fit">${esc(title)}</div><div class="t2 fit" style="margin-top:4px">${esc(subtitle)}</div></div>
<div class="abs badge" style="right:64px;top:44px">ILLUSTRATIVE · PROTOTYPE FICTION</div>`;
}

function refs(vm: ChangeViewModel): string {
  const block = (x: number, role: string, r: {snapshotId: string; fingerprint: string}) => `
<div class="abs" style="left:${x}px;top:152px;width:430px"><div class="cap">${role}</div>
<div class="val fit" style="margin-top:4px">${esc(r.snapshotId)}</div>
<div class="t2 fit">fingerprint ${esc(r.fingerprint)}</div></div>`;
  return `${block(64, 'Baseline snapshot N', vm.before)}
<div class="abs" style="left:500px;top:176px;font-size:30px;color:${C.raw}">→</div>
${block(560, 'Target snapshot N+1', vm.after)}
<div class="abs" style="right:64px;top:152px;text-align:right"><div class="cap">Diff schema</div><div class="val" style="margin-top:4px">${esc(vm.diffSchema)}</div><div class="t2">computed by diffSnapshots</div></div>`;
}

function legend(vm: ChangeViewModel): string {
  const cell = (s: ChangeState, i: number) => {
    const st = STATE[s];
    const e: Counts = vm.entityCounts;
    const r: Counts = vm.relationshipCounts;
    return `<div class="abs" style="left:${64 + i * 448}px;top:258px;width:430px;white-space:nowrap">
<span style="color:${st.color};font-weight:600;letter-spacing:0.08em">${st.glyph ? st.glyph + ' ' : '· '}${st.word}</span>
<span class="dim" style="margin-left:12px">entities ${e[s]} · relationships ${r[s]}</span></div>`;
  };
  return `<div class="abs" style="left:64px;right:64px;top:250px;height:1px;background:${C.edge}"></div>
${STATES.map(cell).join('')}
<div class="abs" style="left:64px;right:64px;top:294px;height:1px;background:${C.edge}"></div>`;
}

function footer(vm: ChangeViewModel, note: string): string {
  return `
<div class="abs" style="left:64px;top:984px;width:1792px;font-size:16px;color:${C.raw}">${esc(note)}</div>
<div class="abs" style="left:64px;top:1030px;width:1792px;font-size:16px;color:${C.warn}">ILLUSTRATIVE · PROTOTYPE FICTION — invented fixture data. Diagnostic review artifact, not customer-facing UI.
<span style="float:right;color:${C.raw}">${esc(vm.before.snapshotId)} → ${esc(vm.after.snapshotId)} · ${esc(vm.diffSchema)}</span></div>`;
}

const page = (body: string): string =>
  `<!doctype html><html><head>${head()}</head><body>${body}</body></html>`;

const SEMANTICS_NOTE =
  'State is read only from the diff’s added / removed / modified collections; unchanged facts are quiet context. No risk, severity, impact or rename is implied.';

// ---------------------------------------------------------------- overview

const NODE_TOP = 600;
const NODE_H = 150;

function overview(vm: ChangeViewModel): string {
  const n = Math.max(vm.nodes.length, 1);
  const L = 64;
  const slot = (1920 - 2 * L) / n;
  const boxW = Math.min(380, slot - 48);
  const index = new Map(vm.nodes.map((nd, i) => [nd.id, i]));
  const cx = (i: number) => L + slot * (i + 0.5);

  // Deterministic attachment slots so edges sharing an entity do not overlap.
  const incident = new Map<string, string[]>();
  for (const e of vm.edges) {
    for (const end of [e.from, e.to]) incident.set(end, [...(incident.get(end) ?? []), e.id]);
  }
  const offset = (nodeId: string, edgeId: string): number => {
    const ids = [...(incident.get(nodeId) ?? [])].sort();
    const k = ids.length;
    const step = Math.min(34, (boxW - 60) / Math.max(k, 1));
    return (ids.indexOf(edgeId) - (k - 1) / 2) * step;
  };

  const maxSpan = Math.max(1, ...vm.edges.map((e) => Math.abs((index.get(e.to) ?? 0) - (index.get(e.from) ?? 0))));
  const svg: string[] = [];
  svg.push(
    `<defs>${STATES.map(
      (s) =>
        `<marker id="ah-${s}" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M2,2 L12,7 L2,12" fill="none" stroke="${STATE[s].color}" stroke-width="2"/></marker>`,
    ).join('')}</defs>`,
  );

  const labels: string[] = [];
  // quiet context is drawn first so changed lines sit on top
  const edgeSorted: EdgeView[] = [...vm.edges.filter((e) => e.state === 'unchanged'), ...vm.edges.filter((e) => e.state !== 'unchanged')];
  for (const e of edgeSorted) {
    const fi = index.get(e.from);
    const ti = index.get(e.to);
    if (fi === undefined || ti === undefined) continue;
    const st = STATE[e.state];
    const x1 = cx(fi) + offset(e.from, e.id);
    const x2 = cx(ti) + offset(e.to, e.id);
    const span = Math.max(Math.abs(ti - fi), 0.6);
    const h = 70 + (200 * (span - 0.6)) / Math.max(maxSpan - 0.6, 1);
    const k = (h * 4) / 3;
    const dash = e.state === 'removed' ? ' stroke-dasharray="9 7"' : '';
    const w = e.state === 'unchanged' ? 1.6 : 3;
    svg.push(
      `<path d="M${r1(x1)},${NODE_TOP} C${r1(x1)},${r1(NODE_TOP - k)} ${r1(x2)},${r1(NODE_TOP - k)} ${r1(x2)},${NODE_TOP - 4}" fill="none" stroke="${st.color}" stroke-width="${w}"${dash} marker-end="url(#ah-${e.state})"/>`,
    );
    labels.push(
      `<div class="elabel" style="left:${r1((x1 + x2) / 2)}px;top:${r1(NODE_TOP - h)}px;color:${e.state === 'unchanged' ? C.raw : C.bone}"><b style="color:${st.color}">${st.glyph ? st.glyph + ' ' : ''}${st.word}</b>${esc(e.id)} · ${esc(e.kind)}</div>`,
    );
  }

  const nodesHtml: string[] = [];
  const beams: string[] = [];
  vm.nodes.forEach((nd: NodeView, i) => {
    const st = STATE[nd.state];
    const left = cx(i) - boxW / 2;
    nodesHtml.push(`<div class="node s-${nd.state}" style="left:${r1(left)}px;top:${NODE_TOP}px;width:${r1(boxW)}px;height:${NODE_H}px">
<div class="nid" style="color:${st.color}">${st.glyph ? st.glyph + ' ' : ''}${esc(nd.id)} · ${st.word}</div>
<div class="nname" style="color:${nd.state === 'unchanged' ? C.raw : C.bone}">${esc(nd.name)}</div>
<div class="nkind">${esc(nd.kind)}</div>
${nd.changedFields.length > 0 ? `<div class="nchg" style="color:${st.color}">changed: ${esc(nd.changedFields.join(', '))}</div>` : ''}</div>`);
    if (nd.state === 'modified') {
      const x0 = left - 9;
      const x1 = left + boxW + 9;
      const y0 = NODE_TOP - 9;
      const y1 = NODE_TOP + NODE_H + 9;
      const a = 22;
      svg.push(
        `<path d="M${r1(x0)},${y0 + a} V${y0} H${r1(x0 + a)} M${r1(x1 - a)},${y0} H${r1(x1)} V${y0 + a} M${r1(x1)},${y1 - a} V${y1} H${r1(x1 - a)} M${r1(x0 + a)},${y1} H${r1(x0)} V${y1 - a}" fill="none" stroke="${C.violet}" stroke-width="3"/>`,
      );
    }
    const beamColor = nd.state === 'unchanged' ? C.edge : st.color;
    const dash = nd.state === 'removed' ? ' stroke-dasharray="6 5"' : '';
    beams.push(`<line x1="${r1(cx(i))}" y1="${NODE_TOP + NODE_H}" x2="${r1(cx(i))}" y2="812" stroke="${beamColor}" stroke-width="1.6"${dash}/>`);
    nd.anchors.slice(0, 3).forEach((a: AnchorView, j) => {
      nodesHtml.push(
        `<div class="anchor" style="left:${r1(left)}px;top:${822 + j * 24}px;width:${r1(boxW)}px">← ${esc(a.nativeType)} ${esc(a.nativeId)}</div>`,
      );
    });
    nodesHtml.push(`<div class="anchor" style="left:${r1(left)}px;top:${822 + Math.min(nd.anchors.length, 3) * 24}px;width:${r1(boxW)}px;color:${C.quiet}">${esc(nd.anchors[0]?.sourceId ?? '')}</div>`);
  });

  return page(`
${header('Ex-RAY · Change inspection', 'Canonical snapshot N → N+1, as computed by diffSnapshots')}
${refs(vm)}
${legend(vm)}
<svg width="${FRAME.width}" height="${FRAME.height}" viewBox="0 0 ${FRAME.width} ${FRAME.height}">${svg.join('')}${beams.join('')}</svg>
${labels.join('')}
${nodesHtml.join('')}
<div class="abs cap" style="left:64px;top:900px">Provenance · each beam ends at the source ref carried by that canonical fact (removed facts: baseline; others: target)</div>
${footer(vm, SEMANTICS_NOTE)}`);
}

// ------------------------------------------------------------------ detail

function anchorLine(a: AnchorView): string {
  return `<div class="src fit"><span class="dim">${esc(a.sourceId)}</span> · ${esc(a.nativeType)} · ${esc(a.nativeId)}</div>`;
}

function detailBody(vm: ChangeViewModel, d: ModifiedDetailView): string {
  const rows = d.fields
    .map((f) => {
      const cls = f.changed ? 'changed' : 'same';
      const main = `<div style="display:contents">
<div class="frow ${cls}"><div class="fn" style="color:${f.changed ? C.violet : C.raw}">${f.changed ? 'Δ ' : ''}${esc(f.field)}</div></div>
<div class="frow ${cls}"><div class="fv ${f.changed ? 'old' : ''}">${esc(f.before)}</div></div>
<div class="frow ${cls}"><div class="fv ${f.changed ? 'new' : ''}">${f.changed ? esc(f.after) : '= same'}</div></div></div>`;
      const keys = (f.attributeKeys ?? [])
        .map(
          (k) => `<div class="krow ${k.changed ? '' : 'same'}"><div class="fv dim">${esc(k.key)}</div></div>
<div class="krow ${k.changed ? '' : 'same'}"><div class="fv ${k.changed ? 'old' : ''}">${esc(k.before)}</div></div>
<div class="krow ${k.changed ? '' : 'same'}"><div class="fv ${k.changed ? 'new' : ''}">${k.changed ? esc(k.after) : '= same'}</div></div>`,
        )
        .join('');
      return main + keys;
    })
    .join('');

  const incident = d.incident
    .map((e) => {
      const st = STATE[e.state];
      return `<div class="rrow"><div style="color:${st.color};font-weight:600;letter-spacing:0.06em;font-size:16px">${st.glyph ? st.glyph + ' ' : ''}${st.word}</div>
<div class="val fit" style="margin-top:2px">${esc(e.id)} · ${esc(e.kind)}</div>
<div class="dim fit">${esc(e.from)} → ${esc(e.to)}</div>
${e.anchors.map((a) => `<div class="anchor" style="position:static;margin-top:2px">← ${esc(a.nativeType)} ${esc(a.nativeId)}</div>`).join('')}</div>`;
    })
    .join('');

  const identicalNote = d.sourcesIdentical
    ? 'Source refs are identical in both snapshots.'
    : 'Source refs differ between the snapshots.';
  const total = vm.details.length;

  return `
<div class="panel" style="left:64px;top:318px;width:1150px;height:400px">
<div class="grid" style="padding:14px 0 0 0;height:100%;align-content:start">
<div class="frow" style="border-left-color:transparent"><div class="cap">Semantic field</div></div>
<div class="frow" style="border-left-color:transparent"><div class="cap">Baseline <span style="text-transform:none;letter-spacing:0.02em;font-size:16px">${esc(vm.before.snapshotId)}</span></div></div>
<div class="frow" style="border-left-color:transparent"><div class="cap">Target <span style="text-transform:none;letter-spacing:0.02em;font-size:16px">${esc(vm.after.snapshotId)}</span></div></div>
${rows}</div></div>
<div class="panel" style="left:1238px;top:318px;width:618px;height:400px">
<div class="rrow"><div class="cap">Relationships touching ${esc(d.id)}</div></div>${incident || `<div class="rrow dim">none</div>`}</div>
<div class="panel" style="left:64px;top:742px;width:1792px;height:226px;padding:16px 24px">
<div class="cap">Provenance anchors · preserved from the canonical facts</div>
<div class="abs" style="left:24px;top:48px;width:840px"><div class="dim" style="font-size:16px">Baseline fact</div>${d.beforeAnchors.map(anchorLine).join('')}</div>
<div class="abs" style="left:904px;top:48px;width:840px"><div class="dim" style="font-size:16px">Target fact</div>${d.afterAnchors.map(anchorLine).join('')}</div>
<div class="abs fit" style="left:24px;top:150px;width:1740px;font-size:17px;color:${C.bone}">${esc(identicalNote)} Source refs are carried through but are not a compared field in M3-C1:</div>
<div class="abs fit" style="left:24px;top:176px;width:1740px;font-size:17px;color:${C.bone}">a provenance-only difference is not a structural change, so it would not appear as a modification here.${total > 1 ? ` (Showing 1 of ${total} modified entities.)` : ''}</div>
</div>`;
}

function detail(vm: ChangeViewModel): string {
  const d = vm.details[0];
  if (!d) {
    return page(`
${header('Ex-RAY · Change detail', 'No modified entities in this diff')}
${refs(vm)}
<div class="abs t2" style="left:64px;top:330px">diff.entities.modified is empty.</div>
${footer(vm, SEMANTICS_NOTE)}`);
  }
  return page(`
${header(`Ex-RAY · Change detail · ${d.id}`, `${d.kind} · ${d.name} — matched by canonical id; before/after fields from the diff’s changedFields`)}
${refs(vm)}
<div class="abs" style="left:64px;top:258px;white-space:nowrap"><span style="color:${C.violet};font-weight:600;letter-spacing:0.08em">Δ MODIFIED</span><span class="dim" style="margin-left:12px">changedFields: ${esc(d.fields.filter((f) => f.changed).map((f) => f.field).join(', '))}</span></div>
<div class="abs" style="left:64px;right:64px;top:294px;height:1px;background:${C.edge}"></div>
${detailBody(vm, d)}
${footer(vm, SEMANTICS_NOTE)}`);
}

export interface ChangePages {
  overview: string;
  detail: string;
}

export function renderChangePages(vm: ChangeViewModel): ChangePages {
  return {overview: overview(vm), detail: detail(vm)};
}
