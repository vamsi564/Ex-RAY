// M3-B2R visual-language exploration. Three deliberately different 1920x1080
// treatments of the SAME InspectionViewModel (itself derived from the real
// M3-B1 adapter run through the shared executor). Every entity, relationship,
// anchor and the fingerprint is read from the view model; this file only
// decides geometry, type and colour for review. Diagnostic harness: it does
// not import the style pack and is not production rendering.
import type {EntityView, InspectionViewModel} from './viewModel';

const W = 1920;
const H = 1080;
export const CONCEPT_FONT = 'ExrayInter';

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Display-only: keeps both ends of a sys_id so rows stay distinguishable. */
const shortId = (id: string): string => (id.length > 12 ? `${id.slice(0, 4)}…${id.slice(-4)}` : id);
const r1 = (n: number): string => (Math.round(n * 10) / 10).toString();

// ------------------------------------------------------------ shared data

interface SourceRow {
  type: 'sys_db_object' | 'sys_dictionary';
  sysId: string;
  /** Primary text: table name or dictionary element. */
  title: string;
  /** Owning table name (dictionary rows) or label (table rows). */
  note: string;
  entity?: EntityView;
}

interface Prepared {
  tables: EntityView[];
  fieldsOf: Map<string, EntityView[]>;
  /** child table id -> parent table id (from `extends` relationships) */
  parentOf: Map<string, string>;
  rows: SourceRow[];
  byId: Map<string, EntityView>;
  extendsPairs: Array<{from: EntityView; to: EntityView; anchor: string}>;
  skipped: number;
}

function prepare(vm: InspectionViewModel): Prepared {
  const byId = new Map(vm.entities.map(e => [e.id, e]));
  const parentOf = new Map<string, string>();
  for (const r of vm.relationships) if (r.kind === 'extends') parentOf.set(r.from, r.to);
  const depth = (id: string, seen = new Set<string>()): number => {
    const p = parentOf.get(id);
    if (!p || seen.has(id)) return 0;
    seen.add(id);
    return 1 + depth(p, seen);
  };
  const tables = vm.entities.filter(e => e.kind === 'table').sort((a, b) => depth(a.id) - depth(b.id));
  const fieldsOf = new Map<string, EntityView[]>();
  for (const t of tables) {
    fieldsOf.set(
      t.id,
      vm.relationships
        .filter(r => r.kind === 'contains-field' && r.from === t.id)
        .map(r => byId.get(r.to))
        .filter((e): e is EntityView => !!e),
    );
  }
  const entityOfRow = new Map<string, EntityView>();
  for (const e of vm.entities) for (const a of e.anchors) entityOfRow.set(`${a.nativeType}:${a.nativeId}`, e);

  // Source rows grouped by owning table so provenance reads left to right.
  const rows: SourceRow[] = [];
  const used = new Set<string>();
  for (const t of tables) {
    const tr = vm.sourceTables.find(s => s.name === t.name);
    if (tr) {
      rows.push({type: 'sys_db_object', sysId: tr.sysId, title: tr.name, note: tr.label ?? '', entity: entityOfRow.get(`sys_db_object:${tr.sysId}`)});
      used.add(tr.sysId);
    }
    for (const d of vm.sourceDictionary.filter(x => x.name === t.name)) {
      rows.push({type: 'sys_dictionary', sysId: d.sysId, title: d.element.trim().length ? d.element : '(empty element)', note: d.name, entity: entityOfRow.get(`sys_dictionary:${d.sysId}`)});
      used.add(d.sysId);
    }
  }
  for (const s of vm.sourceTables) if (!used.has(s.sysId)) rows.push({type: 'sys_db_object', sysId: s.sysId, title: s.name, note: s.label ?? '', entity: entityOfRow.get(`sys_db_object:${s.sysId}`)});
  for (const d of vm.sourceDictionary) if (!used.has(d.sysId)) rows.push({type: 'sys_dictionary', sysId: d.sysId, title: d.element.trim().length ? d.element : '(empty element)', note: d.name, entity: entityOfRow.get(`sys_dictionary:${d.sysId}`)});

  const extendsPairs = vm.relationships
    .filter(r => r.kind === 'extends')
    .map(r => ({from: byId.get(r.from), to: byId.get(r.to), anchor: r.anchors[0]?.nativeId ?? ''}))
    .filter((p): p is {from: EntityView; to: EntityView; anchor: string} => !!p.from && !!p.to);
  return {tables, fieldsOf, parentOf, rows, byId, extendsPairs, skipped: rows.filter(r => !r.entity).length};
}

function page(bg: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>/*FONT_FACE*/
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:${bg}}
svg{display:block;font-family:"${CONCEPT_FONT}",sans-serif;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
</style></head><body><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg></body></html>`;
}

const txt = (x: number, y: number, s: string, size: number, fill: string, o: {w?: number; anchor?: 'start' | 'middle' | 'end'; ls?: number; op?: number; caps?: boolean} = {}): string =>
  `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" font-weight="${o.w ?? 400}" fill="${fill}" text-anchor="${o.anchor ?? 'start'}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.op !== undefined ? ` opacity="${o.op}"` : ''}>${esc(o.caps ? s.toUpperCase() : s)}</text>`;

// =========================================================== 1 · ATLAS
// A single plate. Tables are bodies; the fields a table contains sit ON its
// boundary ring (containment is geometry, not a line); inheritance is the one
// drawn axis. Source anchors are small marginalia beside each name.

function atlas(vm: InspectionViewModel): string {
  const p = prepare(vm);
  const INK = '#23201B';
  const MUTE = '#7C746A';
  const HAIR = '#B9B0A2';
  const ACC = '#2F5F5B';
  const WARN = '#8A5A12';
  const n = p.tables.length;
  const ring = 170;
  const pos = new Map<string, {x: number; y: number}>();
  p.tables.forEach((t, i) => {
    const x = n === 1 ? 960 : 560 + (i * 760) / (n - 1);
    const y = n === 1 ? 520 : 400 + (i * 300) / (n - 1);
    pos.set(t.id, {x, y});
  });

  const g: string[] = [];
  // plate frame
  g.push(`<rect x="56.5" y="56.5" width="${W - 113}" height="${H - 113}" fill="none" stroke="${HAIR}" stroke-width="1"/>`);
  g.push(`<rect x="68.5" y="68.5" width="${W - 137}" height="${H - 137}" fill="none" stroke="${HAIR}" stroke-width="0.5"/>`);

  p.tables.forEach((t, ti) => {
    const c = pos.get(t.id)!;
    const fields = p.fieldsOf.get(t.id) ?? [];
    if (fields.length) g.push(`<circle cx="${c.x}" cy="${c.y}" r="${ring}" fill="none" stroke="${HAIR}" stroke-width="1.2"/>`);
    g.push(`<circle cx="${c.x}" cy="${c.y}" r="46" fill="${INK}"/>`);
    const a = t.anchors[0];
    const below = c.y + 84;
    g.push(txt(c.x, below, t.name, 30, INK, {w: 600, anchor: 'middle'}));
    g.push(txt(c.x, below + 24, a ? `${a.nativeType} ${shortId(a.nativeId)}${a.resolved ? '' : ' (UNRESOLVED)'}` : 'no anchor', 17, MUTE, {anchor: 'middle'}));
    const faceRight = ti === n - 1 && n > 1;
    fields.forEach((f, fi) => {
      const spread = 70;
      const ang = ((faceRight ? 0 : 180) + (fi - (fields.length - 1) / 2) * spread) * (Math.PI / 180);
      const fx = c.x + Math.cos(ang) * ring;
      const fy = c.y + Math.sin(ang) * ring;
      g.push(`<circle cx="${r1(fx)}" cy="${r1(fy)}" r="11" fill="${ACC}"/>`);
      const fa = f.anchors[0];
      const left = Math.cos(ang) < 0;
      const tx = fx + (left ? -26 : 26);
      g.push(txt(tx, fy + 2, f.name, 24, ACC, {w: 600, anchor: left ? 'end' : 'start'}));
      g.push(txt(tx, fy + 26, fa ? `${fa.nativeType} ${shortId(fa.nativeId)}${fa.resolved ? '' : ' (UNRESOLVED)'}` : 'no anchor', 16, MUTE, {anchor: left ? 'end' : 'start'}));
    });
  });

  // inheritance axis: child -> parent, trimmed to the table discs
  for (const e of p.extendsPairs) {
    const a = pos.get(e.from.id);
    const b = pos.get(e.to.id);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const x1 = a.x + ux * 56;
    const y1 = a.y + uy * 56;
    const x2 = b.x - ux * 58;
    const y2 = b.y - uy * 58;
    g.push(`<defs><marker id="ax" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1,1 L11,6 L1,11" fill="none" stroke="${INK}" stroke-width="1.6"/></marker></defs>`);
    g.push(`<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${INK}" stroke-width="1.6" marker-end="url(#ax)"/>`);
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    g.push(txt(mx + 34, my - 34, 'extends', 18, INK, {w: 500, ls: 1.6, caps: true}));
    g.push(txt(mx + 34, my - 10, `${e.from.name} → ${e.to.name}`, 17, MUTE));
  }

  // source rows that yielded no canonical fact: a hollow, unconnected body
  if (p.skipped > 0) {
    const sk = p.rows.filter(r => !r.entity);
    sk.forEach((r, i) => {
      const x = 200;
      const y = 700 + i * 70;
      g.push(`<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${WARN}" stroke-width="1.6" stroke-dasharray="3 3"/>`);
      g.push(txt(x + 28, y + 1, `${r.type} ${shortId(r.sysId)} — no canonical fact`, 18, WARN));
    });
  }

  // legend + plate caption (negative space preserved elsewhere)
  g.push(txt(120, 140, 'Canonical Atlas', 30, INK, {w: 600}));
  g.push(txt(120, 172, 'What was understood from the supplied rows', 19, MUTE));
  g.push(`<g transform="translate(120,860)">
    <circle cx="10" cy="0" r="9" fill="${INK}"/>${txt(32, 6, 'table', 17, MUTE)}
    <circle cx="10" cy="34" r="6" fill="${ACC}"/>${txt(32, 40, 'field, placed on the ring of the table that contains it', 17, MUTE)}
    <line x1="0" y1="68" x2="22" y2="68" stroke="${INK}" stroke-width="1.6"/>${txt(32, 74, 'extends (child → parent)', 17, MUTE)}
  </g>`);
  g.push(txt(W - 120, 140, `Snapshot ${vm.fingerprint}`, 22, INK, {w: 600, anchor: 'end'}));
  g.push(txt(W - 120, 172, `${vm.entities.length} entities · ${vm.relationships.length} relationships · ${vm.metadata.snapshotId}`, 17, MUTE, {anchor: 'end'}));
  g.push(txt(120, H - 96, 'ILLUSTRATIVE · PROTOTYPE FICTION — invented fixture rows, diagnostic artifact, not customer-facing UI', 16, WARN, {w: 500, ls: 0.6}));
  return page('#F5F1E9', g.join(''));
}

// ====================================================== 2 · CARTOGRAPHY
// A cross-section. Bedrock is the supplied source rows; every canonical fact
// sits at a higher stratum directly above the row it was drawn from, joined by
// a vertical leader (the provenance). Rows that yield nothing end in a hollow
// tick with no leader: absence of evidence is visible.

function cartography(vm: InspectionViewModel): string {
  const p = prepare(vm);
  const INK = '#14202B';
  const MUTE = '#5D6B78';
  const HAIR = '#C4CCD4';
  const BAND = '#EDF1F4';
  const ACC = '#1F4E79';
  const WARN = '#8A5A12';
  const left = 330;
  const right = W - 210;
  const m = Math.max(p.rows.length, 1);
  const step = m > 1 ? (right - left) / (m - 1) : 0;
  const xOf = (i: number) => left + i * step;
  const yRel = 250;
  const yEnt = 470;
  const yFld = 640;
  const yBase = 840;

  const g: string[] = [];
  // strata bands (semantic: three evidence layers)
  g.push(`<rect x="64" y="${yRel - 80}" width="${W - 128}" height="150" fill="${BAND}"/>`);
  g.push(`<rect x="64" y="${yFld - 80}" width="${W - 128}" height="${yFld - yEnt + 70 + 10}" fill="none"/>`);
  g.push(`<rect x="64" y="${yBase}" width="${W - 128}" height="170" fill="${BAND}"/>`);
  g.push(txt(64 + 20, yRel - 50, 'Relationships', 15, MUTE, {w: 600, ls: 1.8, caps: true}));
  g.push(txt(64 + 20, yEnt - 46, 'Entities', 15, MUTE, {w: 600, ls: 1.8, caps: true}));
  g.push(txt(64 + 20, yBase + 156, 'Supplied rows (bedrock)', 15, MUTE, {w: 600, ls: 1.8, caps: true}));
  g.push(`<line x1="64" y1="${yBase}" x2="${W - 64}" y2="${yBase}" stroke="${INK}" stroke-width="1.6"/>`);

  const xOfEntity = new Map<string, number>();
  p.rows.forEach((r, i) => {
    const x = xOf(i);
    if (r.entity) xOfEntity.set(r.entity.id, x);
    // tick
    if (r.entity) {
      g.push(`<line x1="${r1(x)}" y1="${yBase}" x2="${r1(x)}" y2="${yBase + 22}" stroke="${INK}" stroke-width="2"/>`);
    } else {
      g.push(`<line x1="${r1(x)}" y1="${yBase}" x2="${r1(x)}" y2="${yBase + 22}" stroke="${WARN}" stroke-width="1.6" stroke-dasharray="3 3"/>`);
    }
    const c = r.entity ? INK : WARN;
    g.push(txt(x, yBase + 56, r.title, 22, c, {w: 600, anchor: 'middle'}));
    g.push(txt(x, yBase + 82, r.type, 16, MUTE, {anchor: 'middle'}));
    g.push(txt(x, yBase + 104, shortId(r.sysId), 16, MUTE, {anchor: 'middle'}));
    if (!r.entity) g.push(txt(x, yBase + 130, 'no canonical fact', 15, WARN, {anchor: 'middle', w: 500}));
  });

  const yOf = (e: EntityView) => (e.kind === 'table' ? yEnt : yFld);
  // leaders (provenance): entity -> its source row
  for (const [id, x] of xOfEntity) {
    const e = p.byId.get(id)!;
    const a = e.anchors[0];
    g.push(`<line x1="${r1(x)}" y1="${yOf(e) + 12}" x2="${r1(x)}" y2="${yBase}" stroke="${a?.resolved === false ? WARN : HAIR}" stroke-width="1.4" ${a?.resolved === false ? 'stroke-dasharray="4 4"' : ''}/>`);
  }
  // contains-field: short diagonal hairlines table -> field
  for (const t of p.tables) {
    const tx = xOfEntity.get(t.id);
    if (tx === undefined) continue;
    for (const f of p.fieldsOf.get(t.id) ?? []) {
      const fx = xOfEntity.get(f.id);
      if (fx === undefined) continue;
      g.push(`<path d="M${r1(tx)},${yEnt + 12} C${r1(tx)},${(yEnt + yFld) / 2 + 20} ${r1(fx)},${(yEnt + yFld) / 2 - 20} ${r1(fx)},${yFld - 12}" fill="none" stroke="${ACC}" stroke-width="1.6"/>`);
    }
  }
  // entity marks + labels
  for (const e of vm.entities) {
    const x = xOfEntity.get(e.id);
    if (x === undefined) continue;
    const y = yOf(e);
    if (e.kind === 'table') {
      g.push(`<rect x="${r1(x - 12)}" y="${y - 12}" width="24" height="24" fill="${INK}"/>`);
      g.push(txt(x, y - 30, e.name, 24, INK, {w: 600, anchor: 'middle'}));
    } else {
      g.push(`<circle cx="${r1(x)}" cy="${y}" r="9" fill="${ACC}"/>`);
      g.push(txt(x + 20, y + 7, e.name, 21, ACC, {w: 600}));
    }
  }
  // extends: arc in the relationship stratum, child -> parent
  for (const e of p.extendsPairs) {
    const a = xOfEntity.get(e.from.id);
    const b = xOfEntity.get(e.to.id);
    if (a === undefined || b === undefined) continue;
    const top = yRel + 10;
    g.push(`<defs><marker id="cx" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1,1 L11,6 L1,11" fill="none" stroke="${ACC}" stroke-width="1.8"/></marker></defs>`);
    g.push(`<path d="M${r1(a)},${yEnt - 54} V${top + 30} Q${r1(a)},${top} ${r1(a + (b - a) / 2)},${top} Q${r1(b)},${top} ${r1(b)},${top + 30} V${yEnt - 62}" fill="none" stroke="${ACC}" stroke-width="1.8" marker-end="url(#cx)"/>`);
    g.push(txt((a + b) / 2, top - 14, `extends · ${e.from.name} → ${e.to.name}`, 18, ACC, {w: 600, anchor: 'middle'}));
    g.push(txt((a + b) / 2, top + 24, `source: sys_db_object ${shortId(e.anchor)} super_class`, 15, MUTE, {anchor: 'middle'}));
  }

  g.push(txt(64, 130, 'Evidence Cartography', 30, INK, {w: 600}));
  g.push(txt(64, 162, `Section through the supplied rows. ${p.rows.length - p.skipped} of ${p.rows.length} rows yield canonical facts; every fact reaches bedrock.`, 19, MUTE));
  g.push(txt(W - 64, 130, `Snapshot ${vm.fingerprint}`, 22, INK, {w: 600, anchor: 'end'}));
  g.push(txt(W - 64, 162, vm.metadata.snapshotId, 17, MUTE, {anchor: 'end'}));
  g.push(txt(64, H - 40, 'ILLUSTRATIVE · PROTOTYPE FICTION — invented fixture rows, diagnostic artifact, not customer-facing UI', 16, WARN, {w: 500, ls: 0.6}));
  return page('#FAFBFC', g.join(''));
}

// ===================================================== 3 · EX-RAY (grounded)
// Seeing through. The raw rows run as quiet text along the left, one line per
// source row. A single aperture reveals the canonical structure at the SAME
// height as the row it came from: the beam is the provenance. Containment is
// indentation plus an elbow; inheritance is the bracket on the right edge.

function exray(vm: InspectionViewModel): string {
  const p = prepare(vm);
  const BG = '#0E1316';
  const PANE = '#151C20';
  const EDGE = '#34424A';
  const RAW = '#8E9BA3';
  const BONE = '#E7E2D6';
  const TEAL = '#7FB5AD';
  const WARN = '#C99A4A';
  const m = Math.max(p.rows.length, 1);
  const y0 = 322;
  const gap = Math.min(110, 600 / m);
  const yOfRow = (i: number) => y0 + i * gap;
  const apL = 800;
  const apR = 1800;
  const g: string[] = [];

  g.push(`<rect x="${apL}" y="210" width="${apR - apL}" height="${r1(y0 + (m - 1) * gap - 210 + 100)}" rx="22" fill="${PANE}" stroke="${EDGE}" stroke-width="1.2"/>`);
  g.push(txt(apL + 40, 256, 'Canonical structure', 15, RAW, {w: 600, ls: 1.8, caps: true}));
  g.push(txt(120, 256, 'Supplied rows', 15, RAW, {w: 600, ls: 1.8, caps: true}));

  const rowY = new Map<string, number>();
  const tableX = apL + 80;
  const fieldX = apL + 190;
  const markX = (e: EntityView) => (e.kind === 'table' ? tableX : fieldX);
  p.rows.forEach((r, i) => {
    const y = yOfRow(i);
    if (r.entity) rowY.set(r.entity.id, y);
    const op = r.entity ? 0.9 : 0.55;
    g.push(txt(120, y + 6, r.type, 18, RAW, {op, ls: 0.4}));
    g.push(txt(300, y + 6, `${r.title}`, 24, r.entity ? BONE : WARN, {w: 500, op: r.entity ? 0.55 : 0.9}));
    g.push(txt(620, y + 6, shortId(r.sysId), 18, RAW, {op, anchor: 'end'}));
    if (r.entity) {
      const mx = markX(r.entity);
      g.push(`<line x1="640" y1="${y}" x2="${mx - 18}" y2="${y}" stroke="${TEAL}" stroke-width="1" opacity="0.55"/>`);
    } else {
      g.push(`<line x1="640" y1="${y}" x2="${apL - 8}" y2="${y}" stroke="${WARN}" stroke-width="1" stroke-dasharray="3 5" opacity="0.7"/>`);
      g.push(txt(apL + 40, y + 6, 'accepted, but yields no canonical fact', 18, WARN, {op: 0.9}));
    }
  });

  // containment elbows (drawn first, under marks)
  for (const t of p.tables) {
    const ty = rowY.get(t.id);
    if (ty === undefined) continue;
    for (const f of p.fieldsOf.get(t.id) ?? []) {
      const fy = rowY.get(f.id);
      if (fy === undefined) continue;
      g.push(`<path d="M${tableX},${ty + 14} V${fy} H${fieldX - 14}" fill="none" stroke="${EDGE}" stroke-width="1.6"/>`);
    }
  }
  for (const e of vm.entities) {
    const y = rowY.get(e.id);
    if (y === undefined) continue;
    const x = markX(e);
    const a = e.anchors[0];
    if (e.kind === 'table') {
      g.push(`<rect x="${x - 10}" y="${y - 10}" width="20" height="20" fill="${BONE}"/>`);
      g.push(txt(x + 34, y + 2, e.name, 32, BONE, {w: 600}));
    } else {
      g.push(`<circle cx="${x}" cy="${y}" r="7" fill="${TEAL}"/>`);
      g.push(txt(x + 28, y + 2, e.name, 28, TEAL, {w: 500}));
    }
    g.push(txt(x + (e.kind === 'table' ? 34 : 28), y + 28, a ? `← ${a.nativeType} ${shortId(a.nativeId)}${a.resolved ? '' : ' (UNRESOLVED)'}` : 'no anchor', 16, RAW));
  }
  // inheritance bracket on the right edge
  for (const e of p.extendsPairs) {
    const a = rowY.get(e.from.id);
    const b = rowY.get(e.to.id);
    if (a === undefined || b === undefined) continue;
    const bx = apR - 70;
    const up = a > b;
    g.push(`<defs><marker id="ex" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1,1 L11,6 L1,11" fill="none" stroke="${BONE}" stroke-width="1.6"/></marker></defs>`);
    g.push(`<path d="M${bx - 150},${a} H${bx} V${b + (up ? 6 : -6)} H${bx - 150}" fill="none" stroke="${BONE}" stroke-width="1.6" marker-end="url(#ex)"/>`);
    g.push(txt(bx - 14, (a + b) / 2 - 8, 'extends', 18, BONE, {w: 600, ls: 1.6, caps: true, anchor: 'end'}));
    g.push(txt(bx - 14, (a + b) / 2 + 18, `${e.from.name} → ${e.to.name}`, 16, RAW, {anchor: 'end'}));
  }

  g.push(txt(120, 118, 'Ex-RAY', 30, BONE, {w: 600}));
  g.push(txt(120, 150, 'The structure already present in the rows.', 19, RAW));
  g.push(txt(apR, 118, `Snapshot ${vm.fingerprint}`, 22, BONE, {w: 600, anchor: 'end'}));
  g.push(txt(apR, 150, `${vm.entities.length} entities · ${vm.relationships.length} relationships · ${vm.metadata.snapshotId}`, 17, RAW, {anchor: 'end'}));
  g.push(txt(120, H - 56, 'ILLUSTRATIVE · PROTOTYPE FICTION — invented fixture rows, diagnostic artifact, not customer-facing UI', 16, WARN, {w: 500, ls: 0.6}));
  return page(BG, g.join(''));
}

// ============================================================ sheet

export interface ConceptPages {
  atlas: string;
  cartography: string;
  exray: string;
}

export function renderConceptPages(vm: InspectionViewModel): ConceptPages {
  return {atlas: atlas(vm), cartography: cartography(vm), exray: exray(vm)};
}

/** Review sheet: the three concept PNGs (as data URLs) side by side with captions. */
export function renderComparisonSheet(vm: InspectionViewModel, urls: Record<keyof ConceptPages, string>): string {
  const items: Array<[keyof ConceptPages, string, string]> = [
    ['atlas', '1 · Canonical Atlas', 'Containment as geometry: fields sit on their table’s ring. One drawn axis: extends.'],
    ['cartography', '2 · Evidence Cartography', 'A section: facts above, source rows below, a leader from every fact to its row.'],
    ['exray', '3 · Ex-RAY (grounded)', 'Seen through: each fact appears at the height of the row it came from.'],
  ];
  const cells = items
    .map(
      ([k, t, d], i) =>
        `<div style="position:absolute;left:${64 + i * 616}px;top:200px;width:576px"><img src="${urls[k]}" width="576" height="324" style="display:block;border:1px solid #C9CED6"><div style="margin-top:20px;font-size:24px;font-weight:600;color:#15161A">${esc(t)}</div><div style="margin-top:8px;font-size:18px;line-height:1.4;color:#5B6470">${esc(d)}</div></div>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>/*FONT_FACE*/
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#FFFFFF}
body{position:relative;font-family:"${CONCEPT_FONT}",sans-serif;-webkit-font-smoothing:antialiased}
</style></head><body>
<div style="position:absolute;left:64px;top:64px;font-size:34px;font-weight:600;color:#15161A">M3-B2R · three concepts, one canonical truth</div>
<div style="position:absolute;left:64px;top:112px;font-size:20px;color:#5B6470">Same executed snapshot ${esc(vm.fingerprint)} (${vm.entities.length} entities, ${vm.relationships.length} relationships) rendered three ways. Downscaled for comparison; full-size stills are the source of record.</div>
${cells}
<div style="position:absolute;left:64px;top:1020px;font-size:16px;color:#8A5A12;font-weight:500">ILLUSTRATIVE · PROTOTYPE FICTION — invented fixture rows, diagnostic artifact, not customer-facing UI. FOUNDER REVIEW REQUIRED.</div>
</body></html>`;
}
