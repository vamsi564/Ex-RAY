// Pure InspectionViewModel -> HTML/SVG renderer for the M3-D2 provenance inspection.
// Grammar: "Ex-RAY original, grounded" (D-16), continuing the M3-C2 treatment.
// Layout, type and colour are display decisions made here; every fact, state,
// changed field, value, snapshot identity and source ref is read from the view
// model (itself derived from the real divergence and provenance trace). No fixture
// facts live in this file. Palette values are copied from the accepted M3-C2
// renderer for visual continuity; this file does not import the style pack
// (diagnostic harness, not production rendering).
//
// Encoding (colour is never the only channel; each state also has a glyph, a
// word and a line/outline treatment):
//   observedOnly        teal   "+"  solid outline / solid line
//   absentFromObserved  clay   "−"  dashed outline / dashed line
//   modified            violet "Δ"  corner brackets around the fact
// An evidence side with no evidence is a dashed, empty panel that says so.
import type {AnchorView, DivergenceState, InspectionView, InspectionViewModel, SideView} from './viewModel';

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
const STATE: Readonly<Record<DivergenceState, StateStyle>> = {
  observedOnly: {color: C.teal, glyph: '+', word: 'OBSERVED ONLY'},
  absentFromObserved: {color: C.clay, glyph: '−', word: 'ABSENT FROM OBSERVED'},
  modified: {color: C.violet, glyph: 'Δ', word: 'MODIFIED'},
};

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r1 = (n: number): string => (Math.round(n * 10) / 10).toString();
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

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
.node.s-context{background:${C.bg}}
.node.s-observedOnly{border:2px solid ${C.teal};background:${C.pane}}
.node.s-absentFromObserved{border:2px dashed ${C.clay};background:${C.bg}}
.node.s-modified{border:1.5px solid ${C.violet};background:${C.pane}}
.nid{font-size:15px;font-weight:600;letter-spacing:0.08em;white-space:nowrap}
.nname{font-size:25px;font-weight:600;margin-top:6px;white-space:nowrap;overflow:hidden}
.elabel{position:absolute;transform:translate(-50%,-50%);background:${C.bg};padding:2px 10px;font-size:16px;white-space:nowrap}
.elabel b{font-weight:600;letter-spacing:0.08em;margin-right:8px}
.panel{position:absolute;background:${C.pane};border:1.2px solid ${C.edge};border-radius:14px;overflow:hidden;padding:18px 24px}
.panel.empty{background:transparent;border:2px dashed ${C.quiet}}
.panel.s-observedOnly,.panel.s-modified{border-color:${C.edge}}
.src{font-size:19px;padding:5px 0;white-space:nowrap;overflow:hidden}
.meta{font-size:15px;color:${C.raw};white-space:nowrap;overflow:hidden;padding-left:18px}
.vrow{padding:8px 0;border-top:1px solid ${C.edge}}
.vn{font-size:15px;font-weight:600;letter-spacing:0.08em;color:${C.violet}}
.vv{font-size:20px;font-weight:600;overflow-wrap:anywhere}
.cell{position:absolute;overflow:hidden;border-bottom:1px solid ${C.edge};padding:10px 16px}
`;

const head = (): string => `<meta charset="utf-8"><style>/*FONT_FACE*/${CSS}</style>`;
const page = (body: string): string => `<!doctype html><html><head>${head()}</head><body>${body}</body></html>`;

function header(title: string, subtitle: string): string {
  return `
<div class="abs" style="left:64px;top:36px;width:1400px"><div class="t1 fit">${esc(title)}</div><div class="t2 fit" style="margin-top:4px">${esc(subtitle)}</div></div>
<div class="abs badge" style="right:64px;top:44px">ILLUSTRATIVE · PROTOTYPE FICTION</div>`;
}

const NOTE =
  'State is read only from divergence membership and evidence only from the provenance trace. Source refs are evidence linkage, not a causal claim. No risk, severity, impact, confidence or rename is implied.';

function footer(vm: InspectionViewModel): string {
  return `
<div class="abs" style="left:64px;top:1030px;width:1792px;font-size:16px;color:${C.warn}">ILLUSTRATIVE · PROTOTYPE FICTION — invented fixture data. Diagnostic review artifact, not customer-facing UI.
<span style="float:right;color:${C.raw}">${esc(vm.reference.snapshotId)} ⇄ ${esc(vm.observed.snapshotId)} · ${esc(vm.divergenceSchema)} · ${esc(vm.provenanceSchema)}</span></div>`;
}

const noteLine = (): string => `<div class="abs" style="left:64px;top:992px;width:1792px;font-size:16px;color:${C.raw}">${esc(NOTE)}</div>`;

function anchorLine(a: AnchorView): string {
  const parts = [a.sourceId, a.nativeType, a.nativeId].filter((p): p is string => p !== undefined);
  const [first, ...rest] = parts;
  return `<div class="src"><span class="dim">${esc(first ?? '')}</span>${rest.map((p) => ` · ${esc(p)}`).join('')}</div>${
    a.metadata !== undefined ? `<div class="meta">metadata ${esc(a.metadata)}</div>` : ''
  }`;
}

function evidencePanel(v: InspectionView, s: SideView, left: number, top: number, width: number, height: number): string {
  const title = `${cap(s.side)} evidence`;
  const identity = `<div class="cap">${title}</div>
<div class="val fit" style="margin-top:4px">${esc(s.snapshot.snapshotId)}</div>
<div class="t2 fit">fingerprint ${esc(s.snapshot.fingerprint)}</div>`;
  const pos = `left:${left}px;top:${top}px;width:${width}px;height:${height}px`;
  if (!s.present) {
    return `<div class="panel empty" style="${pos}">${identity}
<div class="val" style="margin-top:22px;color:${C.raw}">No evidence on this side</div>
<div class="t2" style="margin-top:6px">${esc(v.factId)} is not present in ${esc(s.snapshot.snapshotId)}, so no source ref exists to show.</div></div>`;
  }
  const values =
    s.values.length > 0
      ? `<div class="cap" style="margin-top:16px">Changed fields · ${esc(s.side)} value</div>${s.values
          .map((x) => `<div class="vrow"><div class="vn">Δ ${esc(x.field)}</div><div class="vv">${esc(s.side === 'reference' ? x.reference : x.observed)}</div></div>`)
          .join('')}`
      : '';
  return `<div class="panel s-${v.state}" style="${pos}">${identity}
<div class="cap" style="margin-top:16px">Source refs · as carried by the canonical fact (${s.anchors.length})</div>
${s.anchors.map(anchorLine).join('')}${values}</div>`;
}

// ------------------------------------------------------------ one inspection

const NODE_TOP = 372;
const NODE_H = 112;
const PANEL_TOP = 580;
const PANEL_H = 392;

function inspection(vm: InspectionViewModel, v: InspectionView): string {
  const st = STATE[v.state];
  const n = Math.max(v.context.nodes.length, 1);
  const L = 64;
  const slot = (FRAME.width - 2 * L) / n;
  const boxW = Math.min(340, slot - 48);
  const index = new Map(v.context.nodes.map((nd, i) => [nd.id, i]));
  const cx = (i: number) => L + slot * (i + 0.5);
  const subjectNode = v.factKind === 'entity' ? index.get(v.factId) : undefined;

  const svg: string[] = [];
  const labels: string[] = [];
  const nodes: string[] = [];
  const maxSpan = Math.max(1, ...v.context.edges.map((e) => Math.abs((index.get(e.to) ?? 0) - (index.get(e.from) ?? 0))));
  svg.push(
    `<defs>${(['context', 'observedOnly', 'absentFromObserved', 'modified'] as const)
      .map((s) => {
        const color = s === 'context' ? C.quiet : STATE[s].color;
        return `<marker id="ah-${s}" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M2,2 L12,7 L2,12" fill="none" stroke="${color}" stroke-width="2"/></marker>`;
      })
      .join('')}</defs>`,
  );

  // Panels: reference left, observed right, always in this order.
  const PW = 880;
  const panelX = [64, 976];
  let subjectX: number | undefined = subjectNode !== undefined ? cx(subjectNode) : undefined;
  let subjectY = NODE_TOP + NODE_H + (v.state === 'modified' ? 9 : 0);

  // quiet context first so the subject sits on top
  const edgeSorted = [...v.context.edges.filter((e) => e.id !== v.factId), ...v.context.edges.filter((e) => e.id === v.factId)];
  for (const e of edgeSorted) {
    const fi = index.get(e.from);
    const ti = index.get(e.to);
    if (fi === undefined || ti === undefined) continue;
    const subject = e.id === v.factId && v.factKind === 'relationship';
    const color = subject ? st.color : C.quiet;
    const span = Math.max(Math.abs(ti - fi), 0.6);
    const h = 56 + (92 * (span - 0.6)) / Math.max(maxSpan - 0.6, 1);
    const k = (h * 4) / 3;
    const x1 = cx(fi);
    const x2 = cx(ti);
    const dash = subject && v.state === 'absentFromObserved' ? ' stroke-dasharray="9 7"' : '';
    svg.push(
      `<path d="M${r1(x1)},${NODE_TOP} C${r1(x1)},${r1(NODE_TOP - k)} ${r1(x2)},${r1(NODE_TOP - k)} ${r1(x2)},${NODE_TOP - 4}" fill="none" stroke="${color}" stroke-width="${subject ? 3 : 1.6}"${dash} marker-end="url(#ah-${subject ? v.state : 'context'})"/>`,
    );
    const lx = (x1 + x2) / 2;
    const ly = NODE_TOP - h;
    labels.push(
      `<div class="elabel" style="left:${r1(lx)}px;top:${r1(ly)}px;color:${subject ? C.bone : C.raw}">${
        subject ? `<b style="color:${st.color}">${st.glyph} ${st.word}</b>` : ''
      }${esc(e.id)} · ${esc(e.kind)}</div>`,
    );
    if (subject) {
      subjectX = lx;
      subjectY = ly + 14;
    }
  }

  v.context.nodes.forEach((nd, i) => {
    const isSubject = i === subjectNode;
    const cls = isSubject ? v.state : 'context';
    const left = cx(i) - boxW / 2;
    nodes.push(`<div class="node s-${cls}" style="left:${r1(left)}px;top:${NODE_TOP}px;width:${r1(boxW)}px;height:${NODE_H}px">
<div class="nid" style="color:${isSubject ? st.color : C.quiet}">${isSubject ? `${st.glyph} ` : ''}${esc(nd.id)}${isSubject ? ` · ${st.word}` : ''}</div>
<div class="nname" style="color:${isSubject ? C.bone : C.raw}">${esc(nd.name)}</div></div>`);
    if (isSubject && v.state === 'modified') {
      const x0 = left - 9;
      const x1 = left + boxW + 9;
      const y0 = NODE_TOP - 9;
      const y1 = NODE_TOP + NODE_H + 9;
      const a = 22;
      svg.push(
        `<path d="M${r1(x0)},${y0 + a} V${y0} H${r1(x0 + a)} M${r1(x1 - a)},${y0} H${r1(x1)} V${y0 + a} M${r1(x1)},${y1 - a} V${y1} H${r1(x1 - a)} M${r1(x0 + a)},${y1} H${r1(x0)} V${y1 - a}" fill="none" stroke="${C.violet}" stroke-width="3"/>`,
      );
    }
  });

  // Beams: from the subject to each side that actually carries evidence.
  const beams: string[] = [];
  if (subjectX !== undefined) {
    const y0 = subjectY;
    v.sides.forEach((s, i) => {
      if (!s.present) return;
      const tx = panelX[i] + PW - 120; // lands clear of the evidence caption
      const dash = v.state === 'absentFromObserved' ? ' stroke-dasharray="6 5"' : '';
      beams.push(
        `<path d="M${r1(subjectX!)},${y0} V${NODE_TOP + NODE_H + 44} H${r1(tx)} V${PANEL_TOP}" fill="none" stroke="${st.color}" stroke-width="2"${dash}/>`,
      );
    });
  }

  const panels = v.sides.map((s, i) => evidencePanel(v, s, panelX[i], PANEL_TOP, PW, PANEL_H)).join('');
  const subjectWord = v.factKind === 'entity' ? 'entity' : 'relationship';
  const fields = v.changedFields.length > 0 ? `<span class="dim" style="margin-left:14px">changedFields: ${esc(v.changedFields.join(', '))}</span>` : '';

  return page(`
${header(`Ex-RAY · Provenance inspection · ${v.factId}`, `${subjectWord} · ${v.kind} · ${v.label} — state from divergence membership, evidence from the provenance trace`)}
<div class="abs" style="left:64px;top:140px;white-space:nowrap;font-size:22px"><span style="color:${st.color};font-weight:600;letter-spacing:0.08em">${st.glyph} ${st.word}</span>${fields}</div>
<div class="abs" style="left:64px;right:64px;top:184px;height:1px;background:${C.edge}"></div>
<svg width="${FRAME.width}" height="${FRAME.height}" viewBox="0 0 ${FRAME.width} ${FRAME.height}">${svg.join('')}${beams.join('')}</svg>
${labels.join('')}
${nodes.join('')}
<div class="abs cap" style="left:64px;top:546px">Evidence · source refs carried by ${esc(v.factId)} on each side</div>
${panels}
${noteLine()}
${footer(vm)}`);
}

// ----------------------------------------------------------- comparison sheet

function sideCell(v: InspectionView, s: SideView): string {
  if (!s.present) return `<div class="dim" style="border:1.5px dashed ${C.quiet};padding:8px 12px;border-radius:6px">No evidence on this side</div>`;
  return s.anchors.map(anchorLine).join('');
}

function comparison(vm: InspectionViewModel): string {
  const labelW = 250;
  const L = 64;
  const colW = (FRAME.width - 2 * L - labelW) / Math.max(vm.views.length, 1);
  const rows: Array<{name: string; top: number; h: number; render: (v: InspectionView) => string}> = [
    {name: 'Fact', top: 240, h: 110, render: (v) => `<div class="val fit">${esc(v.factId)}</div><div class="t2 fit">${esc(v.factKind)} · ${esc(v.kind)}</div><div class="t2 fit">${esc(v.label)}</div>`},
    {
      name: 'State',
      top: 350,
      h: 76,
      render: (v) => `<div style="color:${STATE[v.state].color};font-weight:600;letter-spacing:0.06em;font-size:21px">${STATE[v.state].glyph} ${STATE[v.state].word}</div>`,
    },
    {name: 'Reference evidence', top: 426, h: 172, render: (v) => sideCell(v, v.sides[0])},
    {name: 'Observed evidence', top: 598, h: 172, render: (v) => sideCell(v, v.sides[1])},
    {
      name: 'changedFields',
      top: 770,
      h: 100,
      render: (v) =>
        v.changedFields.length > 0
          ? `<div class="vn">Δ ${esc(v.changedFields.join(', '))}</div>`
          : `<div class="dim">— (only modified facts carry changedFields)</div>`,
    },
    {
      name: 'Sides carrying evidence',
      top: 870,
      h: 100,
      render: (v) => `<div class="val">${v.sides.filter((s) => s.present).map((s) => s.side).join(' + ')}</div>`,
    },
  ];
  const cells = rows
    .map((r) => {
      const label = `<div class="cell cap" style="left:${L}px;top:${r.top}px;width:${labelW}px;height:${r.h}px">${esc(r.name)}</div>`;
      const body = vm.views
        .map((v, i) => `<div class="cell" style="left:${L + labelW + i * colW}px;top:${r.top}px;width:${r1(colW)}px;height:${r.h}px">${r.render(v)}</div>`)
        .join('');
      return label + body;
    })
    .join('');
  const ids = `<div class="abs" style="left:64px;top:140px;width:1792px"><div class="cap">Snapshots</div>
<div class="fit" style="margin-top:6px;font-size:21px"><span class="val">reference</span> ${esc(vm.reference.snapshotId)} <span class="dim">fingerprint ${esc(vm.reference.fingerprint)}</span>
<span style="margin:0 24px;color:${C.raw}">⇄</span><span class="val">observed</span> ${esc(vm.observed.snapshotId)} <span class="dim">fingerprint ${esc(vm.observed.fingerprint)}</span></div></div>
<div class="abs" style="left:64px;right:64px;top:216px;height:1px;background:${C.edge}"></div>`;
  return page(`
${header('Ex-RAY · Provenance comparison', 'Three divergent facts, same snapshots — states and evidence sides read from the real contracts')}
${ids}
${cells}
${noteLine()}
${footer(vm)}`);
}

// ---------------------------------------------------------------------- pages

const STATE_SLUG: Readonly<Record<DivergenceState, string>> = {
  modified: 'modified',
  observedOnly: 'observed-only',
  absentFromObserved: 'absent',
};

/** Still names: `<state>-<factKind>`, with the fact id appended on collision. */
export function renderInspectionPages(vm: InspectionViewModel): Record<string, string> {
  const out: Record<string, string> = {};
  const used = new Set<string>();
  for (const v of vm.views) {
    let name = `${STATE_SLUG[v.state]}-${v.factKind}`;
    if (used.has(name)) name += `-${v.factId.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    used.add(name);
    out[name] = inspection(vm, v);
  }
  out.comparison = comparison(vm);
  return out;
}
