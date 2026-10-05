// Pure view model -> HTML/SVG renderer for the M3-B2 inspection board.
// Layout, labels and colours are display-only decisions made here; every graph
// fact comes from the InspectionViewModel (itself derived from the executed
// snapshot). Palette values are copied from editorial-light@1 for visual
// continuity; this file does not import the style pack (diagnostic harness,
// not production rendering).
import type {AnchorView, EntityView, InspectionViewModel, RelationshipView} from './viewModel';

export const FRAME = {width: 1920, height: 1080};

const C = {
  ink: '#15161A',
  body: '#2A2D34',
  slate: '#5B6470',
  slateDeep: '#3D4451',
  line: '#C9CED6',
  faint: '#9AA1AC',
  page: '#FBF8F3',
  paper: '#FFFFFF',
  indigo: '#3E44B8',
  indigoWash: '#E8E9F8',
  warn: '#8A5A12',
  warnWash: '#F6EBD6',
};

export const FONT_FAMILY = 'ExrayInter';

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Display-only: keeps both ends of a sys_id so rows stay distinguishable. */
const shortId = (id: string): string => (id.length > 12 ? `${id.slice(0, 4)}…${id.slice(-4)}` : id);

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${FRAME.width}px;height:${FRAME.height}px;overflow:hidden;background:${C.page};}
body{position:relative;font-family:"${FONT_FAMILY}",sans-serif;color:${C.body};font-size:19px;line-height:1.3;-webkit-font-smoothing:antialiased}
.abs{position:absolute}
.title{font-size:40px;font-weight:650;color:${C.ink};letter-spacing:-0.01em}
.sub{font-size:21px;color:${C.slate}}
.badge{border:1.5px solid ${C.warn};background:${C.warnWash};color:${C.warn};font-weight:650;font-size:17px;letter-spacing:0.06em;padding:8px 16px;border-radius:8px;white-space:nowrap}
.zone-h{font-size:17px;font-weight:650;letter-spacing:0.12em;text-transform:uppercase;color:${C.slate}}
.zone-s{font-size:17px;color:${C.slate}}
.card{background:${C.paper};border:1.5px solid ${C.line};border-radius:10px}
.card-h{font-size:17px;font-weight:650;color:${C.slateDeep};padding:12px 18px;border-bottom:1.5px solid ${C.line};letter-spacing:0.02em}
.row{padding:11px 18px;border-bottom:1px solid #E6E9EE}
.row:last-child{border-bottom:none}
.rn{font-size:20px;font-weight:600;color:${C.ink}}
.rm{font-size:17px;color:${C.slate}}
.id{font-size:17px;color:${C.slateDeep};font-weight:500}
.skip{color:${C.warn}}
.chip{display:inline-block;white-space:nowrap;font-size:15px;font-weight:650;letter-spacing:0.06em;text-transform:uppercase;padding:3px 9px;border-radius:5px;border:1.2px solid ${C.line};color:${C.slateDeep};background:#F2F4F7}
.chip.ind{border-color:${C.indigo};color:${C.indigo};background:${C.indigoWash}}
.node{position:absolute;background:${C.paper};border:1.5px solid ${C.line};border-radius:10px;padding:10px 16px}
.node.table{border-left:5px solid ${C.slateDeep}}
.node.field{border-left:5px solid ${C.faint}}
.nn{font-size:22px;font-weight:650;color:${C.ink}}
.fp{font-variant-numeric:tabular-nums;font-size:22px;font-weight:600;color:${C.ink};letter-spacing:0.02em;word-break:break-all}
.seam{background:${C.paper};border:1.5px dashed ${C.slate};border-radius:10px}
.lh{display:grid;grid-template-columns:180px 1fr 340px;gap:14px;align-items:center}
.mono-ids{font-size:17px;color:${C.slateDeep}}
.tag-ok{color:${C.indigo};font-weight:650}
`;

function head(): string {
  // @font-face is injected by the generator (bundled Inter bytes as a data URL).
  return `<meta charset="utf-8"><style>/*FONT_FACE*/${CSS}</style>`;
}

function header(title: string, subtitle: string): string {
  return `
<div class="abs" style="left:64px;top:40px;width:1400px"><div class="title">${esc(title)}</div><div class="sub" style="margin-top:6px">${esc(subtitle)}</div></div>
<div class="abs badge" style="right:64px;top:48px">ILLUSTRATIVE · PROTOTYPE FICTION</div>`;
}

function footer(vm: InspectionViewModel, extra: string): string {
  return `
<div class="abs" style="left:64px;top:1038px;width:1792px;font-size:16px;color:${C.slate}">
  Diagnostic review artifact — not customer-facing UI. All source rows are invented fixture data. ${esc(extra)}
  <span style="float:right">snapshot ${esc(vm.metadata.snapshotId)} · ${esc(vm.metadata.schema)}</span>
</div>`;
}

function anchorText(a: AnchorView, full: boolean): string {
  return `${esc(a.nativeType)} ${esc(full ? a.nativeId : shortId(a.nativeId))}${a.resolved ? '' : ' (UNRESOLVED)'}`;
}

const entityById = (vm: InspectionViewModel, id: string): EntityView | undefined => vm.entities.find(e => e.id === id);

// ---------------------------------------------------------------- overview

function sourceZone(vm: InspectionViewModel): string {
  const nameById = new Map(vm.sourceTables.map(t => [t.sysId, t.name]));
  const referenced = new Set<string>();
  for (const e of vm.entities) for (const a of e.anchors) referenced.add(a.nativeId);
  for (const r of vm.relationships) for (const a of r.anchors) referenced.add(a.nativeId);

  const tables = vm.sourceTables
    .map(t => {
      const parent = t.superClassSysId
        ? `<div class="rm">super_class → ${esc(shortId(t.superClassSysId))} <span style="color:${C.slateDeep}">(${esc(nameById.get(t.superClassSysId) ?? 'unresolved')})</span></div>`
        : `<div class="rm">super_class — (none)</div>`;
      return `<div class="row"><div class="rn">${esc(t.name)}${t.label ? ` <span class="rm" style="font-weight:400">“${esc(t.label)}”</span>` : ''}</div>
<div class="id">sys_id ${esc(shortId(t.sysId))}</div>${parent}</div>`;
    })
    .join('');

  const dict = vm.sourceDictionary
    .map(d => {
      const skipped = !referenced.has(d.sysId);
      const el = d.element.trim().length === 0 ? '(empty element)' : d.element;
      return `<div class="row"><div class="rn${skipped ? ' skip' : ''}">${esc(d.name)} · ${esc(el)}${d.label ? ` <span class="rm" style="font-weight:400">“${esc(d.label)}”</span>` : ''}</div>
<div class="id">sys_id ${esc(shortId(d.sysId))}${skipped ? ` <span class="skip">— yields no canonical fact (collection row)</span>` : ''}</div></div>`;
    })
    .join('');

  return `
<div class="abs zone-h" style="left:64px;top:158px">1 · Source records</div>
<div class="abs zone-s" style="left:64px;top:184px">ServiceNow-shaped, caller-supplied rows</div>
<div class="abs card" style="left:64px;top:222px;width:520px"><div class="card-h">sys_db_object · ${vm.sourceTables.length} rows</div>${tables}</div>
<div class="abs card" style="left:64px;top:${222 + 54 + vm.sourceTables.length * 90 + 28}px;width:520px"><div class="card-h">sys_dictionary · ${vm.sourceDictionary.length} rows</div>${dict}</div>`;
}

function seamZone(): string {
  return `
<div class="abs zone-h" style="left:628px;top:158px">2 · Adapter seam</div>
<div class="abs zone-s" style="left:628px;top:184px">source-specific boundary</div>
<div class="abs seam" style="left:628px;top:222px;width:236px;height:470px;padding:18px">
  <div class="rn" style="font-size:21px">serviceNow<wbr>Schema<wbr>Adapter</div>
  <div class="rm" style="margin-top:8px">Maps native rows to a vendor-neutral graph draft. The only place ServiceNow names appear.</div>
  <div class="rm" style="margin-top:18px;color:${C.slateDeep}">↓ executeAdapter</div>
  <div class="rm">Shared executor: envelope, normalisation, fingerprint.</div>
  <div style="margin-top:22px;border-top:1.5px solid ${C.line};padding-top:14px" class="rm">Capture and network access are <b>outside</b> this artifact. Rows were supplied; nothing was fetched.</div>
</div>
<svg class="abs" style="left:0;top:0" width="${FRAME.width}" height="${FRAME.height}" viewBox="0 0 ${FRAME.width} ${FRAME.height}">
  <defs><marker id="ah" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.slateDeep}"/></marker></defs>
  <line x1="590" y1="432" x2="622" y2="432" stroke="${C.slateDeep}" stroke-width="2" marker-end="url(#ah)"/>
  <line x1="870" y1="432" x2="898" y2="432" stroke="${C.slateDeep}" stroke-width="2" marker-end="url(#ah)"/>
</svg>`;
}

interface Placed {
  e: EntityView;
  x: number;
  y: number;
  w: number;
  h: number;
}

function canonicalZone(vm: InspectionViewModel): string {
  const X0 = 904;
  const Y0 = 222;
  const tableW = 320;
  const fieldW = 330;
  const fieldX = X0 + 560;
  const fieldH = 82;
  const fieldGap = 12;

  const tables = vm.entities.filter(e => e.kind === 'table');
  const containsOf = (t: EntityView) =>
    vm.relationships.filter(r => r.kind === 'contains-field' && r.from === t.id).map(r => entityById(vm, r.to)).filter((e): e is EntityView => !!e);

  // extends depth: parents first (display ordering only)
  const parentOf = new Map<string, string>();
  for (const r of vm.relationships) if (r.kind === 'extends') parentOf.set(r.from, r.to);
  const depth = (id: string, seen = new Set<string>()): number => {
    const p = parentOf.get(id);
    if (!p || seen.has(id)) return 0;
    seen.add(id);
    return 1 + depth(p, seen);
  };
  const ordered = [...tables].sort((a, b) => depth(a.id) - depth(b.id));

  const placed = new Map<string, Placed>();
  let y = Y0;
  const blockGap = 78;
  for (const t of ordered) {
    const fields = containsOf(t);
    const blockH = Math.max(fields.length, 1) * fieldH + Math.max(fields.length - 1, 0) * fieldGap;
    const nodeH = 90;
    const top = y + Math.max(0, (blockH - nodeH) / 2);
    placed.set(t.id, {e: t, x: X0, y: top, w: tableW, h: nodeH});
    fields.forEach((f, i) => placed.set(f.id, {e: f, x: fieldX, y: y + i * (fieldH + fieldGap), w: fieldW, h: fieldH}));
    y += Math.max(blockH, nodeH) + blockGap;
  }
  const graphBottom = y - blockGap;

  const nodeHtml = [...placed.values()]
    .map(p => {
      const a = p.e.anchors[0];
      return `<div class="node ${p.e.kind === 'table' ? 'table' : 'field'}" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px">
<div style="display:flex;align-items:center;gap:10px"><span class="chip${p.e.kind === 'table' ? ' ind' : ''}">${esc(p.e.kind)}</span><span class="nn">${esc(p.e.name)}</span></div>
<div class="mono-ids" style="margin-top:6px">← ${a ? anchorText(a, false) : 'no anchor'}</div></div>`;
    })
    .join('');

  const lines: string[] = [];
  const labels: string[] = [];
  for (const r of vm.relationships) {
    const a = placed.get(r.from);
    const b = placed.get(r.to);
    if (!a || !b) continue;
    if (r.kind === 'contains-field') {
      const x1 = a.x + a.w;
      const y1 = a.y + a.h / 2;
      const x2 = b.x;
      const y2 = b.y + b.h / 2;
      const mx = (x1 + x2) / 2;
      lines.push(`<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2 - 2},${y2}" fill="none" stroke="${C.slate}" stroke-width="2" marker-end="url(#ah)"/>`);
    } else if (r.kind === 'extends') {
      // child sits below its parent in this layout: arrow runs child top -> parent bottom
      const x = a.x + a.w / 2 - 40;
      const upward = a.y > b.y;
      const y1 = upward ? a.y : a.y + a.h;
      const y2 = upward ? b.y + b.h + 2 : b.y - 2;
      lines.push(`<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${C.indigo}" stroke-width="2.5" marker-end="url(#ahi)"/>`);
      labels.push(`<div class="abs" style="left:${x + 14}px;top:${(y1 + y2) / 2 - 14}px"><span class="chip ind">extends</span> <span class="rm">${esc(a.e.name)} → ${esc(b.e.name)}</span></div>`);
    }
  }
  // contains-field labels: one chip centred in the connector column
  labels.push(`<div class="abs" style="left:${X0 + tableW + 38}px;top:${Y0 - 6}px"><span class="chip">contains-field</span></div>`);

  // ledger
  const ledgerTop = Math.max(graphBottom + 38, 560);
  const rows = vm.relationships
    .map(r => {
      const from = entityById(vm, r.from)?.name ?? r.from;
      const to = entityById(vm, r.to)?.name ?? r.to;
      return `<div class="row lh"><div><span class="chip${r.kind === 'extends' ? ' ind' : ''}">${esc(r.kind)}</span></div>
<div class="rn" style="font-size:18px">${esc(from)} → ${esc(to)}</div>
<div class="mono-ids">${r.anchors.map(a => anchorText(a, false)).join('<br>')}</div></div>`;
    })
    .join('');

  return `
<div class="abs zone-h" style="left:${X0}px;top:158px">3 · CanonicalSnapshot</div>
<div class="abs zone-s" style="left:${X0}px;top:184px">${vm.entities.length} entities · ${vm.relationships.length} relationships · vendor-neutral kinds · provenance kept as data</div>
<svg class="abs" style="left:0;top:0" width="${FRAME.width}" height="${FRAME.height}" viewBox="0 0 ${FRAME.width} ${FRAME.height}">
  <defs><marker id="ahi" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.indigo}"/></marker></defs>
  ${lines.join('\n')}
</svg>
${nodeHtml}
${labels.join('\n')}
<div class="abs card" style="left:${X0}px;top:${ledgerTop}px;width:952px"><div class="card-h">Relationship ledger · each fact with its source anchor(s)</div>${rows}</div>`;
}

function fingerprintPanel(vm: InspectionViewModel, top: number): string {
  return `
<div class="abs card" style="left:904px;top:${top}px;width:952px;padding:14px 18px;border-color:${C.indigo}">
  <div class="zone-h" style="color:${C.indigo}">Deterministic snapshot fingerprint</div>
  <div class="fp" style="margin-top:6px">${esc(vm.fingerprint)}</div>
</div>`;
}

function overviewHtml(vm: InspectionViewModel): string {
  return `<!doctype html><html><head>${head()}</head><body>
${header('Source → Canonical inspection', 'What Ex-RAY understood from the supplied ServiceNow-shaped rows · M3-B2 diagnostic board')}
${sourceZone(vm)}${seamZone()}${canonicalZone(vm)}${fingerprintPanel(vm, 928)}
<div class="abs rm" style="left:64px;top:930px;width:780px;font-size:17px;color:${C.slate}">Short ids (e.g. f000…0001) keep both ends of the native sys_id. Full ids: detail page. Orange rows are accepted source rows that yield no canonical fact.</div>
${footer(vm, 'Graph facts are read from executeAdapter output.')}
</body></html>`;
}

// ------------------------------------------------------------------ detail

function traceRow(top: number, label: string, left: string, right: string): string {
  return `
<div class="abs zone-h" style="left:64px;top:${top}px">${esc(label)}</div>
<div class="abs card" style="left:64px;top:${top + 30}px;width:860px;padding:14px 20px">${left}</div>
<svg class="abs" style="left:924px;top:${top + 30}px" width="72" height="40"><defs><marker id="ah2" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.slateDeep}"/></marker></defs><line x1="10" y1="20" x2="62" y2="20" stroke="${C.slateDeep}" stroke-width="2" marker-end="url(#ah2)"/></svg>
<div class="abs card" style="left:996px;top:${top + 30}px;width:860px;padding:14px 20px;border-color:${C.indigo}">${right}</div>`;
}

const kv = (k: string, v: string): string => `<div style="display:grid;grid-template-columns:160px 1fr;gap:10px;margin:3px 0"><div class="rm">${esc(k)}</div><div class="id" style="color:${C.ink}">${v}</div></div>`;

function detailHtml(vm: InspectionViewModel): string {
  const rel: RelationshipView | undefined = vm.relationships.find(r => r.kind === 'extends') ?? vm.relationships[0];
  const table = (rel && entityById(vm, rel.from)) ?? vm.entities.find(e => e.kind === 'table');
  const containsRel = vm.relationships.find(r => r.kind === 'contains-field' && table && r.from === table.id) ?? vm.relationships.find(r => r.kind === 'contains-field');
  const field = containsRel ? entityById(vm, containsRel.to) : vm.entities.find(e => e.kind === 'field');

  const srcTable = (sysId?: string) => vm.sourceTables.find(t => t.sysId === sysId);
  const srcDict = (sysId?: string) => vm.sourceDictionary.find(d => d.sysId === sysId);
  const parts: string[] = [];

  if (table) {
    const a = table.anchors[0];
    const s = srcTable(a?.nativeId);
    parts.push(
      traceRow(
        150,
        'Trace A · a table',
        s ? `<div class="chip">sys_db_object</div>${kv('sys_id', esc(s.sysId))}${kv('name', esc(s.name))}${kv('label', esc(s.label ?? '—'))}` : '<div class="skip">source row not found</div>',
        `<div class="chip ind">canonical · ${esc(table.kind)}</div>${kv('entity id', esc(table.id))}${kv('name', esc(table.name))}${kv('anchor', a ? anchorText(a, true) : '—')}`,
      ),
    );
  }
  if (field && containsRel) {
    const a = field.anchors[0];
    const s = srcDict(a?.nativeId);
    parts.push(
      traceRow(
        370,
        'Trace B · a field',
        s ? `<div class="chip">sys_dictionary</div>${kv('sys_id', esc(s.sysId))}${kv('name (table)', esc(s.name))}${kv('element', esc(s.element))}${kv('column_label', esc(s.label ?? '—'))}` : '<div class="skip">source row not found</div>',
        `<div class="chip ind">canonical · ${esc(field.kind)}</div>${kv('entity id', esc(field.id))}${kv('name', esc(field.name))}${kv('anchor', a ? anchorText(a, true) : '—')}${kv('contained by', esc(containsRel.from))}`,
      ),
    );
  }
  if (rel) {
    const a = rel.anchors[0];
    const s = srcTable(a?.nativeId);
    const parent = srcTable(s?.superClassSysId);
    parts.push(
      traceRow(
        620,
        `Trace C · a relationship (${rel.kind})`,
        s
          ? `<div class="chip">sys_db_object</div>${kv('sys_id', esc(s.sysId))}${kv('name', esc(s.name))}${kv('super_class', s.superClassSysId ? esc(s.superClassSysId) : '—')}${kv('resolves to', esc(parent ? `${parent.name} (${parent.sysId})` : '—'))}`
          : '<div class="skip">source row not found</div>',
        `<div class="chip ind">canonical · ${esc(rel.kind)}</div>${kv('relationship id', esc(rel.id))}${kv('from', esc(rel.from))}${kv('to', esc(rel.to))}${kv('anchors', rel.anchors.map(x => anchorText(x, true)).join('<br>'))}`,
      ),
    );
  }

  return `<!doctype html><html><head>${head()}</head><body>
${header('Provenance trace', 'One table, one field and one relationship traced back to their native sys_id · M3-B2 detail')}
${parts.join('\n')}
${fingerprintPanel(vm, 900).replace('left:904px', 'left:64px').replace('width:952px', 'width:1792px')}
${footer(vm, 'Anchors resolve to supplied rows; none resolve to anything outside the input.')}
</body></html>`;
}

export interface InspectionPages {
  overview: string;
  detail: string;
}

export function renderInspectionPages(vm: InspectionViewModel): InspectionPages {
  return {overview: overviewHtml(vm), detail: detailHtml(vm)};
}
