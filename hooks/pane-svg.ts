// The desktop drawings of the Pane: the rows hooks/pane-status.ts draws, turned into `<svg>` strings for the
// engine's Svg element. No engine call here, so tests/pane-svg.test.js runs it under plain node.
// docs/90-agent/plans/2026-10-14-pane-svg-design.md is the design; the overview that took in the band's fields
// (2026-11-17, F12) is .fankeel/build/2026-11-17-station-v2/mockup-F12.html.

import { TODO, GUARD, CONNECTED, FLAG, WHERE, INK, RAMP, stageColor, claimsOf, ago, DONE, OUT, TABS, RAILS } from './pane-status.ts'
import type { Entry, Other, Row, Seg, StatusInput, Tab, Fold } from './pane-status.ts'
import { str, list, kilo, ctxPaint, ctxWindowPaint, fivePaint, weekPaint, deviation, elapsed, FIVE_HOURS, limitOf, signed, minutes, secondsLeft, DIM } from './pane-bar.ts'
import type { Context, Limit } from './pane-bar.ts'
import { KEEP_MS } from './pane-shell.ts'
import type { AgentNode, SpendCat, SpendCats } from './pane-agents.ts'
import { say } from './pane-lang.ts'
import type { Lang, Word } from './pane-lang.ts'

// The engine's bound on SvgProps.source, in characters.
export const SVG_MAX = 131072
// One terminal cell in CSS pixels: the Pane's 41 cells are 328px.
const CELL_PX = 8
const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
// The characters a 12px monospace face draws a full em wide: hooks/pane-bar.ts WIDE, and ⚑.
const WIDE_PX = /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦⚑]/

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// The drawn width of `s` at `size` px: a wide character is one em, any other three fifths of one.
const px = (s: string, size = 12): number => [...s].reduce((n, ch) => n + (WIDE_PX.test(ch) ? size : size * 0.6), 0)
const r1 = (n: number): number => Math.round(n * 10) / 10
const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})

// The Pane's pressable targets in four states (.fankeel/build/2026-11-15-pane-states/mockup-a.html, the approved look):
// at rest, under the pointer, held down, and selected. LINE is a target's border: 3.9:1 on the dark Pane ground
// #1f1e1d and 4.1:1 on the light #faf9f5, where DIM was 2.2:1. LIT is the words and border of a target under the
// pointer or held down. Open station, the one filled button, is WHERE_HI under the pointer and WHERE_LO held down or opening.
const LINE = '#7a7a7a'
const LIT = '#e4e4e4'
const WHERE_HI = '#a8a8a8'
const WHERE_LO = '#767676'
// An Svg is drawn as an image and cannot read the theme's colours, but its own <style> sees the colour scheme: on a
// light ground the grey words darken to #616161 (5.9:1) and the lit ones to near-black. `.solid` is Open station's fill, kept.
// TODO (#878787, an empty spend card's words) is 4.6:1 on the dark ground but 3.4:1 on the light, so it darkens too.
const THEME = `<style>@media (prefers-color-scheme: light) { [fill="${WHERE}"]:not(.solid) { fill: #616161; } [stroke="${WHERE}"] { stroke: #616161; } [fill="${TODO}"] { fill: #616161; } [fill="${LIT}"] { fill: #1f1e1d; } [stroke="${LIT}"] { stroke: #1f1e1d; } }</style>`

// The target the pointer is over and the one held down, each as its hit layer's id ('tabs', 'cards', 'foot',
// `fold-${fold}`) and its index in that layer's hits (hooks/pane-tabs.ts reports them, hooks/pane.ts keeps them).
export type Mark = { hover: { id: string; at: number } | null; down: { id: string; at: number } | null }
type State = 'hover' | 'down' | null
// Held down wins over under the pointer: the press is what the user is doing.
const stateOf = (mark: Mark | undefined, id: string, at: number): State =>
  mark?.down && mark.down.id === id && mark.down.at === at ? 'down' : mark?.hover && mark.hover.id === id && mark.hover.at === at ? 'hover' : null
// A target's tint over WHERE: `rest` at rest, 0.2 under the pointer, 0.5 held down; its border `rest`, then WHERE, then LIT.
const tintOf = (state: State, rest: number): number => (state === 'down' ? 0.5 : state === 'hover' ? 0.2 : rest)
const edgeOf = (state: State, rest: string): string => (state === 'down' ? LIT : state === 'hover' ? WHERE : rest)
// Under the pointer a button rides 1px higher, held down 1px lower.
const lift = (state: State): number => (state === 'hover' ? -1 : state === 'down' ? 1 : 0)

// The head of `s` that fits `room` px, ending in an ellipsis when cut.
function fitPx(s: string, room: number): string {
  if (px(s) <= room) return s
  let out = ''
  for (const ch of s) {
    if (px(out + ch + '…') > room) break
    out += ch
  }
  return out + '…'
}

// The tail of `s` that fits: a path is told apart by its end.
function tailPx(s: string, room: number): string {
  if (px(s) <= room) return s
  let out = ''
  for (const ch of [...s].reverse()) {
    if (px('…' + ch + out) > room) break
    out = ch + out
  }
  return '…' + out
}

function svgDoc(w: number, h: number, body: string, extra = ''): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${r1(w)}" height="${r1(h)}" viewBox="0 0 ${r1(w)} ${r1(h)}" font-family="${FONT}" font-size="12"${extra}>${THEME}${body}</svg>`
}

// Text is grey unless `fill` says otherwise: the Svg is drawn as an image and cannot see the theme.
// `title` is the whole text where `s` was cut to fit.
function text(x: number, y: number, s: string, o: { fill?: string; bold?: boolean; anchor?: string; title?: string } = {}): string {
  const a = [`x="${r1(x)}"`, `y="${r1(y)}"`, `fill="${o.fill ?? WHERE}"`]
  if (o.bold) a.push('font-weight="700"')
  if (o.anchor) a.push(`text-anchor="${o.anchor}"`)
  return `<text ${a.join(' ')}>${o.title && o.title !== s ? `<title>${esc(o.title)}</title>` : ''}${esc(s)}</text>`
}

// What an Svg says to a reader that cannot see it: the rows it stands for as the
// terminal draws them, without the rail each row opens with, one line a row.
export function altOf(rows: { text: string; gap?: number }[][]): string {
  return rows.map((segs) => segs.slice(1).map((seg) => ' '.repeat(seg.gap ?? 0) + seg.text).join('')).join('\n')
}

// A meter: a DIM well `w` px wide at (x0, y0), the used part in its paint, then any marks over it.
function well(x0: number, y0: number, w: number, share: number, color: string, marks = ''): string {
  let s = `<rect x="${r1(x0)}" y="${y0 + 6}" width="${r1(w)}" height="10" rx="2" fill="${DIM}"/>`
  const fw = Math.max(0, Math.min(1, share)) * (w - 2)
  if (fw > 0) s += `<rect x="${r1(x0 + 1)}" y="${y0 + 7}" width="${r1(fw)}" height="8" rx="1.5" fill="${color}"/>`
  return s + marks
}

// F12: the gate row that opens the overview, two rows tall, as the band's badge was: a GUARD rail, the countdown
// ring full at the gate's whole wait (from `at` to `until`, the pending file's), the words, and the seconds left
// at the right end. The rows under it in the gate block (the question) stay text.
export function gateSvg(gate: { until: number; at: number | null }, now: number, cols: number, lang?: Lang, inset = 0): string {
  const W = paneW(cols)
  const left = secondsLeft(gate.until, now)
  const whole = gate.at !== null && gate.until > gate.at ? (gate.until - gate.at) / 1000 : left
  const share = whole > 0 ? Math.min(1, left / whole) : 0
  const r = 6.5
  const c = 2 * Math.PI * r
  let b = `<rect x="0" y="6" width="3" height="20" fill="${GUARD}"/>`
  b += `<circle cx="18" cy="16" r="${r}" fill="none" stroke="${DIM}" stroke-width="2.5"/>`
  b += `<circle cx="18" cy="16" r="${r}" fill="none" stroke="${GUARD}" stroke-width="2.5" stroke-dasharray="${r1(c * share)} ${r1(c)}" transform="rotate(-90 18 16)"/>`
  b += `<text x="32" y="20.5" fill="${GUARD}" font-size="13" font-weight="700">${esc(say(lang, 'svg.gate'))}</text>`
  const secs = say(lang, 'band.left', { n: left })
  b += text(W - 4 - inset - px(secs), 20.5, secs, { fill: GUARD, bold: true })
  return svgDoc(W, 2 * ROW_PX, b)
}

// F12: ctx, 5h and 7d in the overview, one 22px row a meter — the band's second row moved into the Pane: a label,
// a well from x 36 that leaves 124px for the figure, then the figure. The band's choices hold: ctx against the
// window where the engine reports one, a grey line at the compact point inside it, else against the threshold,
// with neither the count alone; 5h and 7d carry a thin grey tick at the even pace. '' with nothing to draw.
const LIMIT_ROW = 22
const LIMIT_X = 36
export function limitsSvg(context: Context | null, limits: Limit[], now: number, cols: number, inset = 0): string {
  const W = paneW(cols)
  const LW = Math.max(40, W - LIMIT_X - 124 - inset)
  let b = ''
  let y = 0
  type Said = { s: string; fill?: string; bold?: boolean; gap?: number }
  const meter = (label: string, share: number | null, color: string, marks: string, said: Said[]): void => {
    b += text(10, y + 15, label)
    let x = LIMIT_X
    if (share !== null) {
      b += well(x, y, LW, share, color, marks)
      x += LW + 6
    }
    for (const p of said) {
      b += text(x + (p.gap ?? 0), y + 15, p.s, { fill: p.fill, bold: p.bold })
      x += (p.gap ?? 0) + px(p.s)
    }
    y += LIMIT_ROW
  }
  const pace = (share: number): string => `<rect x="${r1(LIMIT_X + 1 + share * (LW - 2) - 0.75)}" y="${y + 3}" width="1.5" height="16" fill="${WHERE}"/>`
  const warn = (mark: string, color: string): Said[] => (mark ? [{ s: mark, fill: color, bold: true, gap: 6 }] : [])
  if (context) {
    const window = context.window
    const sized = typeof window === 'number' && Number.isFinite(window) && window > 0
    const finite = Number.isFinite(context.at)
    const paint = sized ? ctxWindowPaint(context.tokens, window as number) : ctxPaint(context.tokens, context.at)
    const whole = sized ? (window as number) : finite ? context.at : 0
    const point = sized && finite && context.at < whole
      ? `<rect x="${r1(LIMIT_X + 1 + (context.at / whole) * (LW - 2) - 1)}" y="${y + 2}" width="2" height="18" rx="1" fill="${WHERE}"/>`
      : ''
    meter('ctx', whole > 0 ? context.tokens / whole : null, paint.color, point, [
      { s: kilo(context.tokens), bold: true },
      ...(whole > 0 ? [{ s: `/${kilo(whole)}` }] : []),
      ...warn(paint.mark, paint.color),
    ])
  }
  const five = limitOf(limits, 'five_hour')
  if (five) {
    const paint = fivePaint(five.percentUsed)
    const gone = elapsed(five, now, FIVE_HOURS)
    meter('5h', five.percentUsed / 100, paint.color, gone === null ? '' : pace(gone), [{ s: `${Math.round(five.percentUsed)}%`, bold: true }, ...warn(paint.mark, paint.color)])
  }
  const week = limitOf(limits, 'seven_day')
  if (week) {
    const dev = deviation(week, now)
    const paint = weekPaint(week.percentUsed, dev)
    meter('7d', week.percentUsed / 100, paint.color, dev === null ? '' : pace(Math.max(0, Math.min(100, week.percentUsed - dev)) / 100), [
      { s: `${Math.round(week.percentUsed)}%`, bold: true },
      ...(dev === null ? [] : [{ s: signed(dev), gap: 6 }, ...warn(paint.mark, paint.color)]),
    ])
  }
  return y ? svgDoc(W, rowsOf(y) * ROW_PX, b) : ''
}

// The Pane's width in px: one cell is CELL_PX.
const paneW = (cols: number): number => cols * CELL_PX
// One Pane row in px: a Client hit layer is laid in whole rows, so a drawing one sits over is a whole number of them tall.
export const ROW_PX = 16

// What a press on a drawn target does (hooks/pane.ts ui.message): the presses a Seg carries, and a tab.
export type Act = { press: 'fold'; fold: Fold } | { press: 'lang' } | { press: 'station'; to: string } | { press: 'tab'; tab: Tab }
// A target in its drawing's px, what a reader calls it, and the key that presses it where it has one.
export type Hit = { x: number; y: number; w: number; h: number; act: Act; name: string; key?: string }

// The target under cell (x, y) of a hit layer: the cell's centre in px inside the target's box.
export function hitAt(hits: Hit[], x: number, y: number): Hit | null {
  const cx = x * CELL_PX + CELL_PX / 2
  const cy = y * ROW_PX + ROW_PX / 2
  return hits.find((t) => cx >= t.x && cx < t.x + t.w && cy >= t.y && cy < t.y + t.h) ?? null
}

// A target in whole cells, as the Client lays its keyboard focus over it.
export function cellsOf(t: Hit): { x: number; y: number; w: number; h: number; name: string; key?: string } {
  const x = Math.floor(t.x / CELL_PX)
  const y = Math.floor(t.y / ROW_PX)
  return { x, y, w: Math.max(1, Math.ceil((t.x + t.w) / CELL_PX) - x), h: Math.max(1, Math.ceil((t.y + t.h) / ROW_PX) - y), name: t.name, ...(t.key ? { key: t.key } : {}) }
}

// Lucide icons (ISC licence, lucide.dev) on their 24-unit grid, drawn as outlines at 12 to 14px.
const ICON: Record<string, string> = {
  overview: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  agents: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
  tasks: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
  away: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  notes: '<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>',
  todo: '<rect x="3" y="5" width="6" height="6" rx="1"/><path d="m3 17 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
  shell: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
  spend: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  shells: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  arrow: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  lang: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
  go: '<path d="m9 18 6-6-6-6"/>',
  main: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  bg: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  wf: '<rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/>',
}
const icon = (k: string, x: number, y: number, ink: string, size = 14): string =>
  `<g transform="translate(${r1(x)} ${r1(y)}) scale(${Math.round((size / 24) * 1000) / 1000})" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</g>`
// State marks, a shape as well as a colour: a ring still runs, a dot has finished.
const ring = (x: number, y: number, c = OUT): string => `<circle cx="${r1(x)}" cy="${r1(y)}" r="4" fill="none" stroke="${c}" stroke-width="1.5"/>`
const dot = (x: number, y: number, c = DONE): string => `<circle cx="${r1(x)}" cy="${r1(y)}" r="4" fill="${c}"/>`
const sq = (x: number, y: number, c: string): string => `<rect x="${r1(x)}" y="${r1(y)}" width="8" height="8" rx="1" fill="${c}"/>`

// A block's head, two rows tall: its rail where it opens the block, a chevron where it folds (down open, right
// folded), the name bold, and the count at the right end past a dotted leader. FLAG with ⚑ for the clash, GUARD for away.
const HEAD_ROWS = 2
const HEAD_H = HEAD_ROWS * ROW_PX
type Head = { label: string; count: string; ink: string; rail: string | null; folded: boolean | null; flag: boolean; fold?: Fold }
// Under the pointer or held down the whole row is the target: a tint across it, the words and chevron LIT, and held
// down the chevron 1px lower. `state` is only ever set on a fold head, the one head with a hit layer.
function headSvg(o: Head, cols: number, state: State = null): string {
  const W = paneW(cols)
  let b = state ? `<rect x="0" y="2" width="${W}" height="28" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}"/>` : ''
  const ink = state ? LIT : o.ink
  const dy = state === 'down' ? 1 : 0
  if (o.rail) b += `<rect x="0" y="6" width="3" height="20" fill="${o.rail}"/>`
  if (o.folded !== null) b += `<polyline points="${o.folded ? `14,${12 + dy} 18,${16 + dy} 14,${20 + dy}` : `12,${14 + dy} 16,${18 + dy} 20,${14 + dy}`}" fill="none" stroke="${ink}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`
  let x = o.folded === null ? 10 : 28
  if (o.flag) {
    b += `<text x="${x}" y="20.5" fill="${ink}" font-size="13" font-weight="700">⚑</text>`
    x += 16
  }
  const cw = o.count ? px(o.count) : 0
  const t = fitPx(o.label, (W - 4 - cw - (o.count ? 24 : 0) - x) * (12 / 13))
  b += `<text x="${r1(x)}" y="20.5" fill="${ink}" font-size="13" font-weight="700">${t !== o.label ? `<title>${esc(o.label)}</title>` : ''}${esc(t)}</text>`
  if (o.count) {
    const x1 = x + px(t, 13) + 8
    const x2 = W - 4 - cw - 8
    if (x2 - x1 > 8) b += `<line x1="${r1(x1)}" y1="16.5" x2="${r1(x2)}" y2="16.5" stroke="${TODO}" stroke-width="1" stroke-dasharray="1 3"/>`
    b += text(W - 4, 20, o.count, { fill: ink, anchor: 'end' })
  }
  return svgDoc(W, HEAD_H, b)
}

// The head a row stands for: a fold head anywhere in its block, or the first row of the clash, away and notes,
// whose heads fold nothing. null for any other row.
function headOf(r: Row, first: boolean, lang?: Lang): Head | null {
  const segs = r.segs.slice(1)
  const s0 = segs[0]
  if (!s0) return null
  const rest = segs.slice(1).map((s) => s.text).join('').trim()
  if (s0.press === 'fold' && s0.fold) {
    const body = s0.text.slice(2)
    const name = say(lang, `fold.${s0.fold}` as Word)
    const label = body.startsWith(name) ? name : body
    const count = [body.slice(label.length).trim(), rest].filter(Boolean).join(' ')
    return { label, count, ink: WHERE, rail: first ? (RAILS[r.block] ?? WHERE) : null, folded: s0.text.startsWith('▸'), flag: false, fold: s0.fold }
  }
  if (!first) return null
  if (r.block === 'clash') return { label: s0.text.replace(/^⚑ /, ''), count: rest, ink: FLAG, rail: FLAG, folded: null, flag: true }
  if (r.block === 'away') return { label: s0.text, count: rest, ink: GUARD, rail: GUARD, folded: null, flag: false }
  if (r.block === 'notes') return { label: s0.text, count: rest, ink: WHERE, rail: RAILS.notes, folded: null, flag: false }
  return null
}

// Route G: the points and arcs of two rings about one centre, 0° up and clockwise.
const pt = (cx: number, cy: number, r: number, a: number): [number, number] => [r1(cx + r * Math.sin((a * Math.PI) / 180)), r1(cy - r * Math.cos((a * Math.PI) / 180))]
function sector(cx: number, cy: number, r0: number, rr: number, a0: number, a1: number, attrs: string, inner = ''): string {
  if (a1 - a0 <= 0.2) return ''
  const big = a1 - a0 > 180 ? 1 : 0
  const [ox0, oy0] = pt(cx, cy, rr, a0)
  const [ox1, oy1] = pt(cx, cy, rr, a1)
  const [ix1, iy1] = pt(cx, cy, r0, a1)
  const [ix0, iy0] = pt(cx, cy, r0, a0)
  const d = `M ${ox0} ${oy0} A ${rr} ${rr} 0 ${big} 1 ${ox1} ${oy1} L ${ix1} ${iy1} A ${r0} ${r0} 0 ${big} 0 ${ix0} ${iy0} Z`
  return inner ? `<path d="${d}" ${attrs}>${inner}</path>` : `<path d="${d}" ${attrs}/>`
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, attrs: string): string {
  if (a1 - a0 <= 0.2) return ''
  const e = Math.min(a1, a0 + 359.5)
  const [x0, y0] = pt(cx, cy, r, a0)
  const [x1, y1] = pt(cx, cy, r, e)
  return `<path d="M ${x0} ${y0} A ${r} ${r} 0 ${e - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}" fill="none" ${attrs}/>`
}
// The scan line moves in .ro-fx and stands still in .ro-still, which shows only under reduced motion: the Svg keeps its own fallback with no script.
const MOTION = '<style>@media (prefers-reduced-motion: reduce) { .ro-fx { display: none; } .ro-still { display: inline; } }</style>'

type Stop = { name: string; state: 'done' | 'here' | 'ahead'; work: number; wait: number }
// Each station of the route with the minutes it worked and the minutes its gate waited: its `clock` span (to now
// for the station the task is at) less its `waited`, and that wait. null when the stage is not on the route.
function stopsOf(entry: Entry, now: number): { stops: Stop[]; at: number } | null {
  const route = list(entry.route)
  const at = route.indexOf(str(entry.stage))
  if (at < 0) return null
  const clock = record(entry.clock)
  const waits = record(entry.waited)
  const stops = route.map((name, i): Stop => {
    if (i > at) return { name, state: 'ahead', work: 0, wait: 0 }
    const pair = clock[name]
    const from = Array.isArray(pair) && typeof pair[0] === 'number' ? pair[0] : null
    const to = i === at ? now : Array.isArray(pair) && typeof pair[1] === 'number' ? pair[1] : null
    const span = from !== null && to !== null ? minutes(to - from) : 0
    const w = waits[name]
    const wait = typeof w === 'number' && Number.isFinite(w) ? minutes(w) : 0
    return { name, state: i < at ? 'done' : 'here', work: Math.max(0, span - wait), wait }
  })
  return { stops, at }
}

// The outer ring's arcs: each reached station as long as its minutes, but never under 6° so the scan line's stop
// shows; each one ahead a fixed 8% of the ring. A route too long for that shrinks the gaps, the floor and the share ahead.
function cutsOf(stops: Stop[], at: number): { a0: number; a1: number }[] {
  const n = stops.length
  const gap = Math.min(3, 90 / n)
  const avail = 360 - n * gap
  const floor = Math.min(6, avail / n)
  const left = n - at - 1
  const ahead = left ? Math.min(avail * 0.08, (avail - (at + 1) * floor) / left) : 0
  const reach = avail - left * ahead
  const span = stops.map((s) => s.work + s.wait)
  const fixed = new Set<number>()
  let deg: number[] = []
  for (let k = 0; k <= n; k++) {
    const free = reach - fixed.size * floor
    const tot = span.reduce((m, v, i) => (i <= at && !fixed.has(i) ? m + v : m), 0)
    const open = at + 1 - fixed.size
    deg = span.map((v, i) => (i > at ? ahead : fixed.has(i) ? floor : tot > 0 ? (free * v) / tot : free / open))
    const low = deg.findIndex((d, i) => i <= at && !fixed.has(i) && d < floor)
    if (low < 0) break
    fixed.add(low)
  }
  let a = gap / 2
  return deg.map((d) => {
    const c = { a0: a, a1: a + d }
    a += d + gap
    return c
  })
}

// The route under the task as route G, 64px (four rows) tall: the outer ring an arc a station in its RAMP colour,
// the station the task is at thicker, those ahead a grey outline; the inner ring the whole time, grey the work and
// GUARD the gates' wait; the share of stations done in the centre; an INK scan line round the outer ring in six
// seconds, slowest over the station the task is at, where it stands still under reduced motion; and to the right
// the stations done and the minutes. Each arc's <title> carries its minutes. '' when the stage is not on the route.
export function routeSvg(entry: Entry, now: number, cols: number, lang?: Lang): string {
  const got = stopsOf(entry, now)
  if (!got) return ''
  const { stops, at } = got
  const W = paneW(cols)
  const cx = 32
  const cy = 32
  const R = 30
  const r0 = 24
  const cuts = cutsOf(stops, at)
  let b = MOTION
  stops.forEach((s, i) => {
    const { a0, a1 } = cuts[i]
    const tip = s.state === 'ahead' ? s.name : `${s.name} · ${say(lang, 'route.min', { n: s.work + s.wait })}${s.wait ? ` · ${say(lang, 'route.wait', { n: s.wait })}` : ''}`
    const title = `<title>${esc(tip)}</title>`
    b += s.state === 'ahead'
      ? sector(cx, cy, r0, R, a0, a1, `class="stop" fill="none" stroke="${TODO}" stroke-width="1"`, title)
      : sector(cx, cy, s.state === 'here' ? r0 - 2 : r0, R, a0, a1, `class="stop" fill="${stageColor(s.name)}"`, title)
  })
  const work = stops.reduce((n, s) => n + s.work, 0)
  const wait = stops.reduce((n, s) => n + s.wait, 0)
  const tot = work + wait
  if (tot > 0) {
    const wd = (360 * work) / tot
    const g = work && wait ? 2 : 0
    if (work) b += arc(cx, cy, 19, g / 2, wd - g / 2, `class="work" stroke="${WHERE}" stroke-width="3"`)
    if (wait) b += arc(cx, cy, 19, wd + g / 2, 360 - g / 2, `class="wait" stroke="${GUARD}" stroke-width="3"`)
  } else b += `<circle cx="${cx}" cy="${cy}" r="19" fill="none" stroke="${DIM}" stroke-width="3"/>`
  const share = (n: number, of: number): number => (of > 0 ? Math.round((n / of) * 100) : 0)
  b += `<text x="${cx}" y="${cy + 5}" fill="${CONNECTED}" font-size="15" font-weight="700" text-anchor="middle">${share(at, stops.length)}%</text>`
  const mid = r1((cuts[at].a0 + cuts[at].a1) / 2)
  const [x0, y0] = pt(cx, cy, r0 - 2.5, 0)
  const [x1, y1] = pt(cx, cy, R + 1, 0)
  const line = `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${INK}" stroke-width="1.5"/>`
  const trail = sector(cx, cy, r0 - 2, R, -28, 0, `fill="${INK}" opacity="0.3"`)
  b += `<g class="ro-fx"><g>${trail}${line}<animateTransform attributeName="transform" type="rotate" values="${mid} ${cx} ${cy};${r1(mid + 360)} ${cx} ${cy}" keyTimes="0;1" calcMode="spline" keySplines="0.7 0 0.3 1" dur="6s" repeatCount="indefinite"/></g></g>`
  b += `<g class="ro-still" display="none"><g transform="rotate(${mid} ${cx} ${cy})">${line}</g></g>`
  const head = say(lang, 'route.line1', { a: at, n: stops.length, s: stops[at].name })
  b += text(76, 26, fitPx(head, W - 80), { title: head })
  b += `<text x="76" y="46" fill="${WHERE}">${esc(say(lang, 'route.work', { w: work }))}${wait ? `<tspan fill="${GUARD}">${esc(say(lang, 'route.gate', { g: wait, p: share(wait, tot) }))}</tspan>` : ''}</text>`
  return svgDoc(W, 64, b)
}

// The clash as a stack: each file this session shares on a row of its own in FLAG, then a row a session holding
// it — its station's colour, its task, its stage and how long since it moved. '' where no file is shared.
export function clashSvg(entry: Entry, others: Other[], now: number, cols: number): string {
  const files = claimsOf(entry).filter((file) => others.some((other) => claimsOf(other.entry).includes(file)))
  if (!files.length) return ''
  const W = paneW(cols)
  const ROW = 22
  let b = ''
  let y = 0
  for (const file of files) {
    const holders = others.filter((other) => claimsOf(other.entry).includes(file))
    b += text(10, y + 15, '⚑', { fill: FLAG, bold: true })
    b += text(26, y + 15, tailPx(file, W - 30), { fill: FLAG, bold: true, title: file })
    const mid = (j: number): number => y + ROW + j * ROW + 11
    b += `<path d="M 14 ${y + 19} V ${mid(holders.length - 1)}" fill="none" stroke="${FLAG}" stroke-width="1"/>`
    holders.forEach((other, j) => {
      const stage = str(other.entry.stage) || '?'
      const age = ago(other.entry.updated, now)
      const right = age ? `${stage} · ${age}` : stage
      const task = str(other.entry.task) || other.id.slice(0, 8)
      b += `<path d="M 14 ${mid(j)} H 22" fill="none" stroke="${FLAG}" stroke-width="1"/>`
      b += `<circle cx="28" cy="${mid(j)}" r="3.5" fill="${stageColor(stage)}"/>`
      b += text(36, mid(j) + 4, fitPx(task, W - 4 - px(right) - 12 - 36), { bold: true, title: task })
      b += text(W - 4, mid(j) + 4, right, { anchor: 'end' })
    })
    y += ROW + holders.length * ROW
  }
  return svgDoc(W, y + 4, `<rect x="0" y="0" width="3" height="${y + 4}" fill="${FLAG}"/>` + b)
}

// The agents block's rows under its head as a tree, a row an agent: a ring while it runs, a dot once it stopped,
// its title, and its model, effort, minutes and spend at the right end; an agent's own agents under it behind a
// tree line. A `more` row is its words. Read from the rows statusRows drew, so the Svg says what its alt says.
function agentsSvg(rows: Row[], cols: number): string {
  const W = paneW(cols)
  const ROW = 22
  let b = ''
  const kid = (r: Row | undefined): boolean => !!r && /^ [├└] $/.test(r.segs[1]?.text ?? '')
  rows.forEach((r, i) => {
    const y = i * ROW
    const segs = r.segs.slice(1)
    const m = segs.findIndex((s) => s.text === '○' || s.text === '●')
    if (m < 0) {
      b += text(36, y + 15, fitPx(segs.map((s) => s.text).join('').trim(), W - 40))
      return
    }
    const ox = kid(r) ? 16 : 0
    if (kid(r)) b += `<path d="M 28 ${y} V ${segs[0].text.includes('└') ? y + 11 : y + ROW} M 28 ${y + 11} H 38" fill="none" stroke="${DIM}" stroke-width="1"/>`
    else if (kid(rows[i + 1])) b += `<line x1="28" y1="${y + 15}" x2="28" y2="${y + ROW}" stroke="${DIM}" stroke-width="1"/>`
    const running = segs[m].color === OUT
    b += running ? ring(ox + 28, y + 11) : dot(ox + 28, y + 11)
    const title = (segs[m + 1]?.text ?? '').trim()
    const meta = fitPx((segs[m + 2]?.text ?? '').replace(/^ · /, ''), W - 4 - ox - 36 - 40)
    b += text(ox + 36, y + 15, fitPx(title, W - 4 - px(meta) - 10 - ox - 36), { bold: running, title })
    b += text(W - 4, y + 15, meta, { anchor: 'end' })
  })
  return svgDoc(W, rows.length * ROW, b)
}

// The rows a drawing a hit layer sits over takes: a whole number, its Svg drawn that tall.
const rowsOf = (h: number): number => Math.max(1, Math.ceil(h / ROW_PX))

type Card = { k: 'agents' | 'shells' | 'notes'; tab: Tab; n: number; parts?: [number, string, 'ring' | 'dot' | 'sq', string][]; note?: string }
// The overview's counts as cards, each opening its tab (design §2): the agents running, stalled and done — a stalled
// one (AgentNode.stalled) is not running —, the shells running, ended and failed, the notes with the newest.
// The TODO card is gone: TODO lives on the station.
function cardsOf(input: StatusInput): Card[] {
  const lang = input.lang
  const cards: Card[] = []
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
  const agents = all(input.agents ?? []).filter((a) => !a.group)
  if (agents.length) {
    const run = agents.filter((a) => a.end === null && !a.stalled).length
    const stalled = agents.filter((a) => a.end === null && a.stalled).length
    const done = agents.length - run - stalled
    cards.push({ k: 'agents', tab: 'agents', n: agents.length, parts: [[run, OUT, 'ring', say(lang, 'card.run', { n: run })], [stalled, GUARD, 'ring', `${stalled} ${say(lang, 'card.stalled')}`], [done, DONE, 'dot', say(lang, 'card.done', { n: done })]] })
  }
  const shells = (input.shells ?? []).filter((s) => s.end === null || input.now - s.end < KEEP_MS)
  if (shells.length) {
    const run = shells.filter((s) => s.end === null).length
    const bad = shells.filter((s) => s.end !== null && s.code !== null && s.code !== 0).length
    const ended = shells.length - run - bad
    cards.push({ k: 'shells', tab: 'shell', n: shells.length, parts: [[run, OUT, 'ring', say(lang, 'card.run', { n: run })], [ended, DONE, 'dot', say(lang, 'card.ended', { n: ended })], [bad, FLAG, 'dot', say(lang, 'card.failed', { n: bad })]] })
  }
  const notes = input.entry ? list(input.entry.notes) : []
  if (notes.length) cards.push({ k: 'notes', tab: 'notes', n: notes.length, note: notes[notes.length - 1] })
  return cards
}

// The count cards, two to a row and an odd last one the width of the Pane: an icon, the block's name, a big
// number, a bar of its parts and the parts in words; a press on a card opens its tab.
function cardsSvg(cards: Card[], cols: number, lang?: Lang, mark?: Mark): { source: string; hits: Hit[] } | null {
  if (!cards.length) return null
  const W = paneW(cols)
  const X0 = 3
  const GAP = 6
  const PADX = 10
  const half = (W - 2 * X0 - GAP) / 2
  type Legend = { c: string; shape: 'ring' | 'dot' | 'sq'; t: string; iw: number }
  const laid = cards.map((c, i) => {
    const cw = i === cards.length - 1 && i % 2 === 0 ? W - 2 * X0 : half
    const room = cw - 2 * PADX
    const legend: Legend[][] = []
    let line: Legend[] = []
    let used = 0
    for (const [v, col, shape, t] of c.parts ?? []) {
      if (!v) continue
      const iw = 12 + px(t)
      if (line.length && used + 12 + iw > room) {
        legend.push(line)
        line = []
        used = 0
      }
      used += (line.length ? 12 : 0) + iw
      line.push({ c: col, shape, t, iw })
    }
    if (line.length || !legend.length) legend.push(line)
    return { ...c, cw, room, legend, h: 48 + (legend.length - 1) * 18 + 8 }
  })
  let b = ''
  const hits: Hit[] = []
  let y = 0
  for (let i = 0; i < laid.length; i += 2) {
    const row = laid.slice(i, i + 2)
    const rh = Math.max(...row.map((c) => c.h))
    let x = X0
    for (const c of row) {
      const label = say(lang, `fold.${c.k}` as Word)
      // A card at rest is tinted with a LINE border, which a spend card (no press) has not; under the pointer it is lit
      // and its chevron moves 2px right, held down darker. Cards do not move: the first row starts at the Svg's top.
      const state = stateOf(mark, 'cards', hits.length)
      const ink = state ? LIT : WHERE
      b += `<rect x="${r1(x + 0.5)}" y="${y + 0.5}" width="${r1(c.cw - 1)}" height="${rh - 1}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0.12)}" stroke="${edgeOf(state, LINE)}" stroke-width="1"/>`
      b += icon(c.k, x + PADX, y + 7, ink)
      b += text(x + PADX + 20, y + 18, label, { fill: ink })
      b += icon('go', x + PADX + 20 + px(label) + 2 + (state === 'hover' ? 2 : 0), y + 8, ink, 12)
      b += `<text x="${r1(x + c.cw - PADX)}" y="${y + 22}" fill="${ink}" font-size="20" font-weight="700" text-anchor="end">${c.n}</text>`
      const bx = x + PADX
      const bw = c.cw - 2 * PADX
      const by = y + 29
      if (c.parts) {
        // Each part as wide as its share, 3px at least.
        const live = c.parts.filter(([v]) => v)
        const avail = bw - 2 * (live.length - 1)
        const tot = live.reduce((n, [v]) => n + v, 0) || 1
        const ws = live.map(([v]) => Math.max(3, (avail * v) / tot))
        if (ws.length) ws[ws.indexOf(Math.max(...ws))] -= ws.reduce((n, v) => n + v, 0) - avail
        let x0 = bx
        live.forEach(([, col], j) => {
          b += `<rect x="${r1(x0)}" y="${by}" width="${r1(ws[j])}" height="5" rx="1" fill="${col}"/>`
          x0 += ws[j] + 2
        })
      } else {
        // A tick a note.
        const tw = Math.min(16, (bw - 3 * (c.n - 1)) / c.n)
        for (let j = 0; j < c.n; j++) b += `<rect x="${r1(bx + j * (tw + 3))}" y="${by}" width="${r1(Math.max(1, tw))}" height="5" rx="1" fill="${WHERE}"/>`
      }
      c.legend.forEach((line, li) => {
        const ly = y + 48 + li * 18
        if (c.note !== undefined) {
          b += text(bx, ly, fitPx(`· ${c.note}`, c.room), { title: `· ${c.note}` })
          return
        }
        let lx = bx
        for (const p of line) {
          b += p.shape === 'ring' ? ring(lx + 4, ly - 4, p.c) : p.shape === 'dot' ? dot(lx + 4, ly - 4, p.c) : sq(lx, ly - 8, p.c)
          b += text(lx + 12, ly, p.t)
          lx += p.iw + 12
        }
      })
      const said = c.parts ? c.parts.filter(([v]) => v).map((p) => p[3]).join(' · ') : `· ${c.note}`
      const go = say(lang, 'card.go', { w: say(lang, `tab.${c.tab}` as Word) })
      hits.push({ x, y, w: c.cw, h: rh, act: { press: 'tab', tab: c.tab }, name: `${label} ${c.n}：${said}。${go}` })
      x += c.cw + GAP
    }
    y += rh + GAP
  }
  return { source: svgDoc(W, rowsOf(y - GAP) * ROW_PX, b), hits }
}

// The four spend categories hooks/pane-agents.ts spendCats counts, in the order of their cards, each with its icon and colour.
const SPEND_KEYS = [['main', 'main'], ['foreground', 'agents'], ['background', 'bg'], ['workflow', 'wf']] as const
const SPEND_INK: Record<string, string> = { main: RAMP.land, foreground: OUT, background: RAMP.audit, workflow: RAMP.design }
const usd = (v: number): string => `$${v.toFixed(2)}`
// A $0 total has no shares (hooks/pane-agents.ts spendCats share: null): a dash, never `null%`.
const pct = (v: SpendCat | null): string => (v && v.share !== null ? `${v.share}%` : '—')

// What each category spent, as one bar of their shares, then four cards two to a row: the share, the dollars and
// how often it reported back. A category with nothing priced is a dashed card that says it has no data, never a 0.
// `head` is the head's count: the total, `known` before it while a category has no data.
export function spendSvg(cats: SpendCats, cols: number, lang?: Lang): { source: string; alt: string; head: string } {
  const W = paneW(cols)
  const X0 = 3
  const BW = W - 2 * X0
  const GAP = 6
  const PADX = 10
  let b = ''
  const known = SPEND_KEYS.filter(([k]) => cats[k] !== null)
  const live = known.filter(([k]) => (cats[k] as SpendCat).usd > 0)
  const avail = BW - 2 * (live.length - 1)
  const ws = live.map(([k]) => Math.max(2, (avail * (cats[k] as SpendCat).usd) / (cats.total || 1)))
  if (ws.length) ws[ws.indexOf(Math.max(...ws))] -= ws.reduce((n, v) => n + v, 0) - avail
  let bx = X0
  live.forEach(([k], i) => {
    b += `<rect x="${r1(bx)}" y="4" width="${r1(ws[i])}" height="8" rx="1" fill="${SPEND_INK[k]}"/>`
    bx += ws[i] + 2
  })
  let y = 22
  const half = (BW - GAP) / 2
  const room = half - 2 * PADX
  // A name too long for its card breaks before its `(English)`.
  const split = (s: string): string[] => (px(s) <= room || !s.includes('(') ? [fitPx(s, room)] : [s.slice(0, s.indexOf('(')), s.slice(s.indexOf('('))])
  const said: string[] = []
  const reportsIn = (cats.background?.reports ?? 0) + (cats.workflow?.reports ?? 0)
  for (let r = 0; r < 2; r++) {
    const row = SPEND_KEYS.slice(r * 2, r * 2 + 2).map(([k, ic]) => {
      const v = cats[k]
      const lines = split(say(lang, `spend.${k}` as Word)).map((t) => ({ t, fill: v ? WHERE : TODO }))
      lines.push(v ? { t: k === 'main' ? say(lang, 'spend.repIn', { n: reportsIn }) : say(lang, 'spend.rep', { n: v.reports }), fill: WHERE } : { t: say(lang, 'spend.none'), fill: TODO })
      return { k, ic, v, lines }
    })
    const rh = 30 + Math.max(...row.map((c) => c.lines.length)) * 18 + 6
    row.forEach((c, j) => {
      const x = X0 + j * (half + GAP)
      const ink = c.v ? SPEND_INK[c.k] : LINE
      b += c.v
        ? `<rect x="${r1(x)}" y="${y}" width="${r1(half)}" height="${rh}" rx="3" fill="${WHERE}" fill-opacity="0.12"/><rect x="${r1(x)}" y="${y + 6}" width="3" height="${rh - 12}" fill="${ink}"/>`
        : `<rect x="${r1(x + 0.5)}" y="${y + 0.5}" width="${r1(half - 1)}" height="${rh - 1}" rx="3" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="3 3"/>`
      b += icon(c.ic, x + PADX, y + 10, ink)
      b += `<text x="${r1(x + PADX + 22)}" y="${y + 26}" fill="${c.v ? WHERE : TODO}" font-size="20" font-weight="700">${pct(c.v)}</text>`
      if (c.v) b += `<text x="${r1(x + half - PADX)}" y="${y + 24}" fill="${WHERE}" font-size="13" font-weight="700" text-anchor="end">${usd(c.v.usd)}</text>`
      c.lines.forEach((l, li) => {
        b += text(x + PADX, y + 46 + li * 18, l.t, { fill: l.fill })
      })
      said.push(c.v ? `${say(lang, `spend.${c.k}` as Word)} ${pct(c.v)} ${usd(c.v.usd)}，${c.lines[c.lines.length - 1].t}` : `${say(lang, `spend.${c.k}` as Word)}：${say(lang, 'spend.none')}`)
    })
    y += rh + GAP
  }
  // The head's total is the cards' dollars added up as drawn, so $0.50 and $0.33 head $0.83, never the unrounded $0.84.
  // The cents come from usd()'s own toFixed: Math.round(0.015 * 100) is 2 where the card prints $0.01.
  const shown = known.reduce((n, [k]) => n + Math.round(Number((cats[k] as SpendCat).usd.toFixed(2)) * 100), 0) / 100
  const head = known.length < SPEND_KEYS.length ? say(lang, 'spend.known', { t: usd(shown) }) : usd(shown)
  return { source: svgDoc(W, y - GAP, b), alt: `${say(lang, 'spend.head')} ${head}：${said.join('；')}`, head }
}

// The foot's buttons, two rows tall each: Open station filled — the Pane's one solid button — with a globe and an arrow,
// the language a LINE outline with its icon, on one row while they fit and one to a row when they do not. Under the
// pointer a button is lit and 1px higher, held down darker and 1px lower. While the station opens (`opening`) its
// button is the darker fill with a still bar along its foot in place of the arrow, and shows no hover or press. With no
// station up, its grey words stand where the station's button would be.
function footSvg(station: Seg | null, next: Seg | null, idle: string, cols: number, mark?: Mark, opening = false): { source: string; hits: Hit[] } {
  const W = paneW(cols)
  const H = 2 * ROW_PX
  const t13 = (x: number, y: number, t: string, fill: string): string => `<text x="${r1(x)}" y="${y}" fill="${fill}" font-size="13" font-weight="700">${esc(t)}</text>`
  let b = ''
  const hits: Hit[] = []
  let x = 8
  let y = 0
  if (station && station.to !== undefined) {
    const state = opening ? null : stateOf(mark, 'foot', hits.length)
    const dy = lift(state)
    const w = 8 + 14 + 6 + px(station.text, 13) + 6 + 12 + 8
    const fill = opening || state === 'down' ? WHERE_LO : state === 'hover' ? WHERE_HI : WHERE
    b += `<rect class="solid" x="${x}" y="${y + 2 + dy}" width="${r1(w)}" height="28" rx="3" fill="${fill}"/>` + icon('globe', x + 8, y + 9 + dy, INK) + t13(x + 28, y + 21 + dy, station.text, INK)
    b += opening ? `<rect x="${x + 4}" y="${y + 26}" width="${r1((w - 8) * 0.4)}" height="2" fill="${INK}" opacity="0.6"/>` : icon('arrow', x + w - 20, y + 10 + dy, INK, 12)
    hits.push({ x, y: y + 2, w, h: 28, act: { press: 'station', to: station.to }, name: `${station.text}（s）`, key: 's' })
    x += w + 8
  } else if (idle) {
    b += text(x, y + 20, idle)
    x += px(idle) + 12
  }
  if (next) {
    const w = 8 + 14 + 6 + px(next.text, 13) + 8
    if (x > 8 && x + w > W - 4) {
      x = 8
      y += H
    }
    const state = stateOf(mark, 'foot', hits.length)
    const dy = lift(state)
    const ink = state ? LIT : WHERE
    b += `<rect x="${r1(x + 0.5)}" y="${y + 2.5 + dy}" width="${r1(w - 1)}" height="27" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}" stroke="${edgeOf(state, LINE)}" stroke-width="1"/>` + icon('lang', x + 8, y + 9 + dy, ink) + t13(x + 28, y + 21 + dy, next.text, ink)
    hits.push({ x, y: y + 2, w, h: 28, act: { press: 'lang' }, name: `${next.text}（l）`, key: 'l' })
  }
  return { source: svgDoc(W, y + H, b), hits }
}

// What a pill says after its name: the agents running (a stalled one is not, AgentNode.stalled), the shells running,
// the plan's steps done of all; nothing where the count is 0 or there is no plan.
export function tabCounts(input: StatusInput): Partial<Record<Tab, string>> {
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
  const run = all(input.agents ?? []).filter((a) => !a.group && a.end === null && !a.stalled).length
  const shells = (input.shells ?? []).filter((s) => s.end === null).length
  const plan = input.plan
  const out: Partial<Record<Tab, string>> = {}
  if (run) out.agents = String(run)
  if (shells) out.shell = String(shells)
  if (plan && plan.tasks.length) out.tasks = `${plan.done.filter((n) => plan.tasks.some((t) => t.n === n)).length}/${plan.tasks.length}`
  return out
}

type Pill = { x: number; y: number; w: number; h: number; icon: boolean }
// The tab pills (design §1): each as wide as its label, its count and its 12px icon with 4px each side, the row's
// slack shared among them. The six stay on one row uncut: short of room the pills with a count drop their icon first,
// then every pill does; only labels too wide even bare split three and three, the bar five rows tall instead of three.
function tabPills(cols: number, lang?: Lang, counts: Partial<Record<Tab, string>> = {}): { rows: number; labels: string[]; pills: Pill[] } {
  const W = paneW(cols)
  const labels = TABS.map((name) => say(lang, `tab.${name}`) + (counts[name] ? ` ${counts[name]}` : ''))
  const PADX = 8
  const ICON_W = 16
  const GAP = 4
  const X0 = 3
  const room = W - 2 * X0
  const span = (idx: number[], icons: boolean[]): number => idx.reduce((n, i) => n + px(labels[i]) + PADX + (icons[i] ? ICON_W : 0), 0) + GAP * (idx.length - 1)
  const all = TABS.map((_, i) => i)
  const tries = [TABS.map(() => true), TABS.map((name) => !counts[name]), TABS.map(() => false)]
  const fit = tries.find((icons) => span(all, icons) <= room)
  const icons = fit ?? tries[0]
  const k = Math.ceil(TABS.length / 2)
  const lines = fit ? [all] : [all.slice(0, k), all.slice(k)]
  const h = fit ? 32 : 28
  const pills: Pill[] = []
  lines.forEach((idx, r) => {
    const slack = (room - span(idx, icons)) / idx.length
    let x = X0
    for (const i of idx) {
      const w = px(labels[i]) + PADX + (icons[i] ? ICON_W : 0) + slack
      pills[i] = { x, y: (fit ? 8 : 6) + r * 36, w, h, icon: icons[i] }
      x += w + GAP
    }
  })
  return { rows: fit ? 3 : 5, labels, pills }
}

// The tab bar. A pill at rest is a LINE outline with grey words; the selected one a WHERE outline 1.5px wide, tinted
// 0.12, with a 2px underline and bold LIT words — never filled, so Open station stays the Pane's one solid button.
// Under the pointer a pill is tinted 0.2 with a WHERE border and LIT words, 1px higher; held down tinted 0.5 with a
// LIT border, 1px lower. Its hits are the pills where they rest; `counts` is tabCounts.
export function tabsSvg(active: Tab, cols: number, lang?: Lang, mark?: Mark, counts: Partial<Record<Tab, string>> = {}): { source: string; alt: string; rows: number; hits: Hit[] } {
  const { rows, labels, pills } = tabPills(cols, lang, counts)
  let body = ''
  const hits = TABS.map((name, i): Hit => {
    const on = name === active
    const state = stateOf(mark, 'tabs', i)
    const label = labels[i]
    const p = pills[i]
    const y = p.y + lift(state)
    body += `<rect x="${r1(p.x + 0.5)}" y="${r1(y + 0.5)}" width="${r1(p.w - 1)}" height="${p.h - 1}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, on ? 0.12 : 0)}" stroke="${edgeOf(state, on ? WHERE : LINE)}" stroke-width="${on ? 1.5 : 1}"/>`
    if (on) body += `<rect x="${r1(p.x + 8)}" y="${y + p.h - 5}" width="${r1(p.w - 16)}" height="2" rx="1" fill="${WHERE}"/>`
    const ink = on || state ? LIT : WHERE
    const lx = p.x + p.w / 2 - (px(label) + (p.icon ? 16 : 0)) / 2
    if (p.icon) body += icon(name, lx, y + p.h / 2 - 6, ink, 12)
    body += text(lx + (p.icon ? 16 : 0), y + p.h / 2 + 4, label, { fill: ink, bold: on })
    return { x: p.x, y: p.y, w: p.w, h: p.h, act: { press: 'tab', tab: name }, name: label }
  })
  return { source: svgDoc(paneW(cols), rows * ROW_PX, body), alt: TABS.map((name, i) => `${name === active ? '▸' : ''}${labels[i]}`).join(' / '), rows, hits }
}

// The tab whose pill holds cell (x, y) of the bar tabsSvg draws at `cols` in `lang` with `counts`; null between the pills.
export function tabAt(x: number, y: number, cols: number, lang?: Lang, counts: Partial<Record<Tab, string>> = {}): number | null {
  const hit = hitAt(tabsSvg('overview', cols, lang, undefined, counts).hits, x, y)
  return hit && hit.act.press === 'tab' ? TABS.indexOf(hit.act.tab) : null
}

// F2, F5-F8: an overview block that opens a page (Row.jump) keeps GO_PX at its right end for the ›.
const GO_PX = 14
const jumpAct = (jump: Tab | 'gate', id: string): Act => (jump === 'gate' ? { press: 'station', to: `#/s/${encodeURIComponent(id)}/gate` } : { press: 'tab', tab: jump })

// `source` (an svgDoc) made a whole number of rows tall: a hit layer is laid in whole rows.
export function whole(source: string): string {
  const h = Number(/height="([\d.]+)"/.exec(source)?.[1] ?? 0)
  const H = rowsOf(h) * ROW_PX
  return H === h ? source : source.replace(/height="[\d.]+" viewBox="0 0 ([\d.]+) [\d.]+"/, `height="${H}" viewBox="0 0 $1 ${H}"`)
}

// Drawings svgDoc made, one under another as one; '' when all are.
function stack(cols: number, sources: string[]): string {
  let y = 0
  let b = ''
  for (const s of sources.filter(Boolean)) {
    b += `<g transform="translate(0 ${r1(y)})">${s.slice(s.indexOf('</style>') + 8, -6)}</g>`
    y += Number(/height="([\d.]+)"/.exec(s)?.[1] ?? 0)
  }
  return y ? svgDoc(paneW(cols), rowsOf(y) * ROW_PX, b) : ''
}

// Rows as one drawing, a 16px line each without the rail: each segment in its own colour and weight, the line
// stopping short of `inset` at the right end; '' with no rows.
function linesSvg(rows: Row[], cols: number, inset = 0): string {
  if (!rows.length) return ''
  const W = paneW(cols)
  let b = ''
  rows.forEach((r, i) => {
    let x = 10
    for (const s of r.segs.slice(1)) {
      const room = W - 4 - inset - x
      if (room <= 8) break
      const t = fitPx(s.text, room)
      b += text(x, i * ROW_PX + 12, t, { fill: s.color ?? LIT, bold: s.bold, title: s.title ?? s.text })
      x += px(t)
    }
  })
  return svgDoc(W, rows.length * ROW_PX, b)
}

// The › a jumping block always draws at its right end, grey at rest; under the pointer a tint across the whole block
// and the › LIT, held down darker (the mockup's a.go).
function goOver(source: string, cols: number, state: State): string {
  const W = paneW(cols)
  const h = Number(/height="([\d.]+)"/.exec(source)?.[1] ?? 0)
  const at = source.indexOf('</style>') + 8
  const tint = state ? `<rect x="0" y="0" width="${W}" height="${r1(h)}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}"/>` : ''
  const chev = `<polyline points="${W - 10},${r1(h / 2 - 4)} ${W - 6},${r1(h / 2)} ${W - 10},${r1(h / 2 + 4)}" fill="none" stroke="${state ? LIT : WHERE}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`
  return source.slice(0, at) + tint + source.slice(at, -6) + chev + '</svg>'
}

// The route rows of a task block as [from, to): right under the route's fold head wherever that head is, else the
// last run of rows that hold only station names and ` › `.
function routeSpan(rows: Row[], entry: Entry): [number, number] {
  const route = list(entry.route)
  const isRoute = (r: Row): boolean => r.segs.length > 1 && r.segs.slice(1).every((seg) => route.includes(seg.text) || seg.text === ' › ')
  const top = rows.findIndex((r) => r.segs[1]?.press === 'fold' && r.segs[1]?.fold === 'route')
  let from = top + 1
  let to = from
  if (top >= 0) {
    while (to < rows.length && isRoute(rows[to])) to++
    return [from, to]
  }
  to = rows.length
  while (to > 0 && !isRoute(rows[to - 1])) to--
  from = to
  while (from > 0 && isRoute(rows[from - 1])) from--
  return [from, to]
}

// One piece of the desktop Pane, top to bottom: rows drawn as Text, as the terminal draws them, or one Svg.
// An Svg with `hits` is `cells` rows tall and carries a Client hit layer named `id` (hooks/pane.ts).
export type Part = { rows: Row[] } | { source: string; alt: string; isInteractive?: boolean; id?: string; cells?: number; hits?: Hit[] }

// The desktop Pane from the rows statusRows drew for the same input. The route rows, wherever they sit in the task block, and the clash become one Svg
// each, whose alt is those rows' text. Where the engine has a Client (`client`), the heads, the agents, the
// overview's counts and the foot's buttons are Svg too, those that take a press with their hits, and the spend
// (`spend`, hooks/pane-agents.ts spendCats) is drawn above the overview's foot and the agents tab's lists, or in
// the overview's spend block where statusRows drew one. A drawing with nothing in it, or one over SVG_MAX, stays rows.
// more.mark (hooks/pane.ts) draws the target under the pointer and the one held down; absent, none is.
// more.gate is the pending file's until and at (hooks/pane.ts), more.context and more.limits the engine's own
// readings: the overview's gate row and meters are drawn from them, the rows statusRows drew being their alt.
export function paneParts(input: StatusInput, rows: Row[], more: { client?: boolean; spend?: SpendCats | null; mark?: Mark; gate?: { until: number; at: number | null } | null; context?: Context | null; limits?: Limit[] } = {}): Part[] {
  const parts: Part[] = []
  const { entry, now, cols, lang } = input
  const client = !!more.client
  const keep = (rs: Row[]): void => {
    if (!rs.length) return
    const last = parts[parts.length - 1]
    if (last && 'rows' in last) last.rows.push(...rs)
    else parts.push({ rows: [...rs] })
  }
  const draw = (source: string, rs: Row[], extra: { id?: string; cells?: number; hits?: Hit[] } = {}): void => {
    if (!source || source.length > SVG_MAX || !rs.length) return keep(rs)
    // The empty view's rows have no rail to leave off.
    const alt = rs.map((r) => (r.block === 'empty' ? r.segs : r.segs.slice(1)).map((seg) => seg.text).join('')).join('\n')
    parts.push({ source, alt, ...extra })
  }
  const tall = (source: string): number => rowsOf(Number(/height="([\d.]+)"/.exec(source)?.[1] ?? 0))
  // A head is drawn only where a Client can take its press: without one it stays the terminal's Button.
  const head = (r: Row, first: boolean): boolean => {
    const hd = client ? headOf(r, first, lang) : null
    if (!hd) return false
    const fold = hd.fold
    draw(headSvg(hd, cols, fold ? stateOf(more.mark, `fold-${fold}`, 0) : null), [r], fold ? { id: `fold-${fold}`, cells: HEAD_ROWS, hits: [{ x: 0, y: 0, w: paneW(cols), h: HEAD_H, act: { press: 'fold', fold }, name: altOf([r.segs]) }] } : {})
    return true
  }
  const foot = (rs: Row[]): void => {
    const at = rs.findIndex((r) => r.segs.some((s) => s.press === 'station' || s.press === 'lang'))
    if (!client || at < 0) return keep(rs)
    const before = at > 0 ? rs[at - 1].segs[rs[at - 1].segs.length - 1] : undefined
    const idle = before && !before.press && before.text === say(lang, 'foot.noStation') ? before.text : ''
    const from = idle ? at - 1 : at
    const segs = rs.slice(at).flatMap((r) => r.segs)
    const f = footSvg(segs.find((s) => s.press === 'station') ?? null, segs.find((s) => s.press === 'lang') ?? null, idle, cols, more.mark, !!input.opening)
    keep(rs.slice(0, from))
    draw(f.source, rs.slice(from), { id: 'foot', cells: tall(f.source), hits: f.hits })
  }
  const cats = more.spend && SPEND_KEYS.some(([k]) => more.spend?.[k] !== null) ? more.spend : null
  const spendBefore = !cats || !entry ? [] : input.tab === 'overview' ? ['foot'] : []
  let spent = !spendBefore.length
  // A block opens with the blank row above it, but for the first.
  const blocks: Row[][] = []
  for (const r of rows) {
    if (!r.segs.length || !blocks.length) blocks.push([r])
    else blocks[blocks.length - 1].push(r)
  }
  for (const block of blocks) {
    const lead = block[0].segs.length ? [] : [block[0]]
    const body = block.slice(lead.length)
    keep(lead)
    if (!body.length) continue
    const name = body[0].block
    if (name === 'spend') spent = true
    // F2, F5-F8: an overview block that opens a page is one drawing with its › and one target over it all. The cards
    // carry their own targets; the clash opens nothing, so it has no jump.
    const jump = client && entry && input.tab === 'overview' && name !== 'summary' ? body.find((r) => r.jump)?.jump : undefined
    if (jump && entry) {
      const plain = body.filter((r) => r.segs[1]?.press !== 'fold')
      let src = ''
      if (name === 'gate' && more.gate) src = stack(cols, [gateSvg(more.gate, now, cols, lang, GO_PX), linesSvg(plain.slice(1), cols, GO_PX)])
      else if (name === 'limits') src = limitsSvg(more.context ?? null, more.limits ?? [], now, cols, GO_PX)
      else if (name === 'spend' && cats) src = spendSvg(cats, cols, lang).source
      else if (name === 'task') {
        const [from, to] = routeSpan(plain, entry)
        src = stack(cols, [linesSvg(plain.slice(0, from), cols, GO_PX), routeSvg(entry, now, cols, lang), linesSvg(plain.slice(to), cols, GO_PX)])
      } else src = linesSvg(plain, cols, GO_PX)
      src = src ? whole(src) : ''
      if (src && src.length < SVG_MAX - 2048) {
        const id = `jump-${name}`
        const cells = tall(src)
        const to = jump === 'gate' ? say(lang, 'svg.gate') : say(lang, 'card.go', { w: say(lang, `tab.${jump}` as Word) })
        draw(goOver(src, cols, stateOf(more.mark, id, 0)), body, { id, cells, hits: [{ x: 0, y: 0, w: paneW(cols), h: cells * ROW_PX, act: jumpAct(jump, input.id), name: `${altOf([body[0].segs])}。${to}` }] })
        continue
      }
    }
    const spendTop = (total: string): void => {
      parts.push({ source: headSvg({ label: say(lang, 'spend.head'), count: total, ink: WHERE, rail: WHERE, folded: null, flag: false }, cols), alt: `${say(lang, 'spend.head')} ${total}` })
    }
    // F12: the overview has a spend block of its own; its fold head, where it has one, stays the press, and the
    // spend is drawn only while it is open.
    if (name === 'spend' && entry) {
      spent = true
      let open = body
      if (body[0].segs[1]?.press === 'fold') {
        if (!head(body[0], true)) keep([body[0]])
        open = body.slice(1)
      }
      if (!open.length) continue
      if (!cats) {
        keep(open)
        continue
      }
      const s = spendSvg(cats, cols, lang)
      if (open === body) spendTop(s.head)
      parts.push({ source: s.source, alt: s.alt })
      continue
    }
    if (!spent && cats && spendBefore.includes(name)) {
      spent = true
      const s = spendSvg(cats, cols, lang)
      spendTop(s.head)
      parts.push({ source: s.source, alt: s.alt })
      keep([{ block: 'spend', segs: [] }])
    }
    if (!entry) {
      foot(body)
      continue
    }
    const rest = head(body[0], true) ? body.slice(1) : body
    if (name === 'task') {
      // The route rows sit right under the route's fold head, wherever that head is in the block: the main row
      // (hooks/pane-status.ts mainRow) comes after them.
      const [from, to] = routeSpan(rest, entry)
      for (const r of rest.slice(0, from)) if (!head(r, false)) keep([r])
      draw(routeSvg(entry, now, cols, lang), rest.slice(from, to))
      for (const r of rest.slice(to)) if (!head(r, false)) keep([r])
    } else if (name === 'gate' && more.gate) {
      draw(gateSvg(more.gate, now, cols, lang), rest.slice(0, 1))
      keep(rest.slice(1))
    } else if (name === 'limits') draw(limitsSvg(more.context ?? null, more.limits ?? [], now, cols), rest)
    else if (name === 'clash') draw(clashSvg(entry, input.others, now, cols), rest)
    else if (name === 'agents' && client) draw(agentsSvg(rest, cols), rest)
    else if (name === 'summary' && client) {
      const c = cardsSvg(cardsOf(input), cols, lang, more.mark)
      if (c) draw(c.source, rest, { id: 'cards', cells: tall(c.source), hits: c.hits })
      else keep(rest)
    } else if (name === 'foot') foot(rest)
    else keep(rest)
  }
  return parts
}

