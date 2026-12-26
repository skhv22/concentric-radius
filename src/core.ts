/** Physical corner radii in CSS pixels, ordered clockwise. */
export interface Corner { x: number; y: number }
export interface Radii { tl: Corner; tr: Corner; br: Corner; bl: Corner }
export interface Size { width: number; height: number }
export interface Insets { left: number; top: number; right: number; bottom: number }
export const corners = ['tl', 'tr', 'br', 'bl'] as const;
const finite = (n: number) => Number.isFinite(n) && n >= 0;
const validSize = (s: Size) => finite(s.width) && finite(s.height) && s.width > 0 && s.height > 0;
const validRadii = (r: Radii) => corners.every(k => finite(r[k].x) && finite(r[k].y));
function map(r: Radii, fn: (c: Corner, k: keyof Radii) => Corner): Radii {
  return {tl: fn(r.tl,'tl'), tr: fn(r.tr,'tr'), br: fn(r.br,'br'), bl: fn(r.bl,'bl')};
}
export function normalizeRadii(r: Radii, size: Size): Radii {
  if (!validSize(size) || !validRadii(r)) throw new RangeError('Invalid radius or border-box size');
  const limits = [
    [size.width,r.tl.x+r.tr.x], [size.height,r.tr.y+r.br.y],
    [size.width,r.bl.x+r.br.x], [size.height,r.tl.y+r.bl.y]
  ];
  const factor = Math.min(1, ...limits.filter(([,sum]) => sum > 0).map(([edge,sum]) => edge/sum));
  return map(r, c => ({x:c.x*factor,y:c.y*factor}));
}
export function deriveRadii(source: Radii, sourceSize: Size, targetSize: Size, inset: Insets, minRadius = 0): Radii {
  if (!Object.values(inset).every(finite) || !finite(minRadius)) throw new RangeError('Invalid inset or minimum');
  const r = normalizeRadii(source, sourceSize);
  const out = map(r,(c,k) => {
    const x = Math.max(minRadius,c.x-inset[k === 'tl' || k === 'bl' ? 'left' : 'right']);
    const y = Math.max(minRadius,c.y-inset[k === 'tl' || k === 'tr' ? 'top' : 'bottom']);
    return x === 0 || y === 0 ? {x:0,y:0} : {x,y};
  });
  return normalizeRadii(out,targetSize);
}
export function hasRadius(r: Radii): boolean {
  return corners.some(k => r[k].x > 0 && r[k].y > 0);
}
/** Resolve computed length-percentage values; unsupported syntax returns null. */
export function resolveLength(value: string, basis: number): number | null {
  if (!finite(basis)) return null;
  const s = value.trim().toLowerCase();
  const atom = '(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:px|%)';
  const single = new RegExp('^([+-]?)('+atom+')$');
  function term(t: string): number {
    return t.endsWith('%') ? Number(t.slice(0,-1))*basis/100 : Number(t.slice(0,-2));
  }
  if (s === '0') return 0;
  const m = s.match(single);
  if (m) { const n = (m[1] === '-' ? -1 : 1)*term(m[2]); return finite(n) ? n : null; }
  if (!s.startsWith('calc(') || !s.endsWith(')')) return null;
  const expression = s.slice(5,-1).trim();
  const first = expression.match(new RegExp('^([+-]?)('+atom+')'));
  if (!first) return null;
  let n = (first[1] === '-' ? -1 : 1)*term(first[2]);
  let rest = expression.slice(first[0].length);
  const next = new RegExp('^\\s+([+-])\\s+('+atom+')');
  while (rest.trim()) {
    const part = rest.match(next);
    if (!part) return null;
    n += (part[1] === '-' ? -1 : 1)*term(part[2]);
    rest = rest.slice(part[0].length);
  }
  return Number.isFinite(n) ? Math.max(0,n) : null;
}
export function resolveCorner(value: string, size: Size): Corner | null {
  const tokens = value.trim().match(/calc\([^()]*\)|[^\s]+/g) ?? [];
  if (tokens.length < 1 || tokens.length > 2 || tokens.join(' ').replace(/\s+/g,' ') !== value.trim().replace(/\s+/g,' ')) return null;
  const x = resolveLength(tokens[0]!,size.width), y = resolveLength(tokens[1] ?? tokens[0]!,size.height);
  return x === null || y === null ? null : {x,y};
}
