// The desktop drawings of the Pane: the rows hooks/pane-status.ts draws, turned into `<svg>` strings for the
// engine's Svg element. No engine call here, so tests/pane-svg.test.js runs it under plain node.
// docs/90-agent/plans/2026-10-14-pane-svg-design.md is the design; the overview that took in the band's fields
// (2026-11-17, F12) is .fankeel/build/2026-11-17-station-v2/mockup-F12.html.

// `claude plugin validate` reports TS5097 on each value import below: its compiler options lack
// allowImportingTsExtensions, and Node's type stripping needs the .ts extension to load these files. A tsconfig.json
// at the plugin root or in hooks/ is not read by it (tried on 2.1.332), so each value import carries mod.ts's @ts-ignore.
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { TODO, GUARD, CONNECTED, FLAG, WHERE, INK, RAMP, stageColor, claimsOf, ago, DONE, OUT, TABS, RAILS, todoCount, TODO_STATES, pickSay, handed, askState, askSay } from './pane-status.ts'
import type { Entry, Other, Row, Seg, StatusInput, Tab, Fold, TodoEntry } from './pane-status.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { str, list, kilo, ctxPaint, ctxWindowPaint, fivePaint, weekPaint, deviation, elapsed, FIVE_HOURS, limitOf, signed, minutes, secondsLeft, DIM } from './pane-bar.ts'
import type { Context, Limit } from './pane-bar.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { KEEP_MS, shellLabel } from './pane-shell.ts'
import type { AgentNode, SpendCat, SpendCats, SpendWho } from './pane-agents.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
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
export const px = (s: string, size = 12): number => [...s].reduce((n, ch) => n + (WIDE_PX.test(ch) ? size : size * 0.6), 0)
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

// The target the pointer is over and the one held down, each as its hit layer's id ('tabs', 'cards', 'foot', 'agents',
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
export function limitsSvg(context: Context | null, limits: Limit[], now: number, cols: number, inset = 0, fiveNone = false): string {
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
  else if (fiveNone) {
    // pane-37: 5h unread keeps its row on the v3 overview, a dashed well and a grey —.
    b += text(10, y + 15, '5h')
    b += `<rect x="${r1(LIMIT_X + 0.5)}" y="${y + 6.5}" width="${r1(LW - 1)}" height="9" rx="2" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="2 2"/>`
    b += text(LIMIT_X + LW + 6, y + 15, '—')
    y += LIMIT_ROW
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

// design-2 §2: open-todo shows a TODO whole, back-todo returns to the TODO list, open-group lists the rows of one verdict.
// What a press on a drawn target does (hooks/pane.ts ui.message): the presses a Seg carries, and a tab.
export type Act = { press: 'fold'; fold: Fold } | { press: 'lang' } | { press: 'station'; to: string } | { press: 'tab'; tab: Tab } | { press: 'agent'; id: string } | { press: 'spend'; cat: string | null } | { press: 'remote' } | { press: 'start' } | { press: 'open-todo'; id: string } | { press: 'back-todo' } | { press: 'open-group'; group: string }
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
  notes: '<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>',
  // Lucide clipboard-list, the TODO tab (design-2 §2).
  todo: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  shell: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
  spend: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  shells: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  arrow: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  lang: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
  go: '<path d="m9 18 6-6-6-6"/>',
  main: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  bg: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  remote: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
  wf: '<rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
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
    // F4's fold has its word in hooks/pane-status.ts (pickSay): say() has no `fold.picks` and throws on a missing key.
    const name = s0.fold === 'picks' ? pickSay(lang, 'head') : say(lang, `fold.${s0.fold}` as Word)
    const label = body.startsWith(name) ? name : body
    const count = [body.slice(label.length).trim(), rest].filter(Boolean).join(' ')
    return { label, count, ink: WHERE, rail: first ? (RAILS[r.block] ?? WHERE) : null, folded: s0.text.startsWith('▸'), flag: false, fold: s0.fold }
  }
  if (!first) return null
  if (r.block === 'clash') return { label: s0.text.replace(/^⚑ /, ''), count: rest, ink: FLAG, rail: FLAG, folded: null, flag: true }
  if (r.block === 'away') return { label: s0.text, count: rest, ink: GUARD, rail: GUARD, folded: null, flag: false }
  if (r.block === 'notes') return { label: s0.text, count: rest, ink: WHERE, rail: RAILS.notes ?? WHERE, folded: null, flag: false }
  return null
}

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

// The route as a station timeline (design §4), 48px (three rows) tall: a dot a station, evenly spaced on one line
// that is DONE up to the station the task is at and DIM after it. A station done is a small dot in its RAMP colour
// with its minutes under it; the one the task is at a large dot with its name and its minutes so far, bold; one
// ahead a hollow grey ring. A done label that would run into the one after it is left off, and every one before it:
// the earliest go first. Each dot's <title> carries its minutes and its gate wait. '' when the stage is not on the route.
export function routeSvg(entry: Entry, now: number, cols: number, lang?: Lang): string {
  const got = stopsOf(entry, now)
  if (!got) return ''
  const { stops, at } = got
  const W = paneW(cols)
  const Y = 12
  const n = stops.length
  const xs = stops.map((_, i) => (n > 1 ? 12 + (i * (W - 24)) / (n - 1) : W / 2))
  const xOf = (i: number): number => xs[i] ?? W / 2
  const rad = (i: number): number => (i === at ? 7 : 4)
  const mins = (s: Stop): string => say(lang, 'route.min', { n: s.work + s.wait })
  let b = ''
  for (let i = 0; i + 1 < n; i++) {
    b += `<line x1="${r1(xOf(i) + rad(i) + 2)}" y1="${Y}" x2="${r1(xOf(i + 1) - rad(i + 1) - 2)}" y2="${Y}" stroke="${i < at ? DONE : DIM}" stroke-width="2"/>`
  }
  stops.forEach((s, i) => {
    const tip = s.state === 'ahead' ? s.name : `${s.name} · ${mins(s)}${s.wait ? ` · ${say(lang, 'route.wait', { n: s.wait })}` : ''}`
    const mark = s.state === 'ahead'
      ? `<circle cx="${r1(xOf(i))}" cy="${Y}" r="4" fill="none" stroke="${TODO}" stroke-width="1.5"/>`
      : `<circle cx="${r1(xOf(i))}" cy="${Y}" r="${rad(i)}" fill="${stageColor(s.name)}"/>`
    b += `<g class="stop"><title>${esc(tip)}</title>${mark}</g>`
  })
  const cur = stops[at]
  if (!cur) return ''
  const here = `${cur.name} ${mins(cur)}`
  const hx = Math.max(2, Math.min(W - 2 - px(here), xOf(at) - px(here) / 2))
  let labels = text(hx, 38, here, { fill: LIT, bold: true })
  let left = hx
  for (let i = at - 1; i >= 0; i--) {
    const done = stops[i]
    if (!done) break
    const t = mins(done)
    const x = Math.max(2, xOf(i) - px(t) / 2)
    if (x + px(t) > left - 6) break
    labels = text(x, 38, t) + labels
    left = x
  }
  return svgDoc(W, 48, b + labels)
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

// The agents block's rows under its head as a tree (design §3, F5), a 22px row an agent, read from Row.agent: 10px in
// a level; a chevron where it has agents of its own, down open and right folded, whose press is { press: 'agent', id };
// a ring while it runs, a GUARD ring once it stalled, a dot once it ended; its title, its model, effort and minutes,
// and at the right end its own spend — folded, Σ and its subtree's sum, with its agent count boxed. A row with no
// agent (P1's 還有 N 個) is its words, at the level above it. Under the pointer a chevron is tinted, held down darker.
function agentsSvg(rows: Row[], cols: number, mark?: Mark, id = 'agents', lang?: Lang): { source: string; hits: Hit[] } {
  const W = paneW(cols)
  const ROW = 22
  const IND = 10
  const CW = px('Σ $00.00')
  let b = ''
  const hits: Hit[] = []
  rows.forEach((r, i) => {
    const y = i * ROW
    const segs = r.segs.slice(1)
    const words = segs.map((s) => s.text).join('').trim()
    const a = r.agent
    if (!a) {
      const ox = 4 + (rows[i - 1]?.agent?.depth ?? 0) * IND
      b += text(ox + 32, y + 15, fitPx(words, W - 4 - ox - 32), { title: words })
      return
    }
    const ox = 4 + a.depth * IND
    if (a.depth > 0) b += `<path d="M ${ox - IND + 24} ${y} V ${y + 11} H ${ox + 18}" fill="none" stroke="${DIM}" stroke-width="1"/>`
    if (a.kids > 0) {
      const state = stateOf(mark, id, hits.length)
      if (state) b += `<rect x="${ox}" y="${y + 2}" width="16" height="18" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}"/>`
      const pts = a.folded ? `${ox + 6},${y + 7} ${ox + 10},${y + 11} ${ox + 6},${y + 15}` : `${ox + 4},${y + 9} ${ox + 8},${y + 13} ${ox + 12},${y + 9}`
      b += `<polyline points="${pts}" fill="none" stroke="${state ? LIT : WHERE}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`
      hits.push({ x: ox, y, w: 16, h: ROW, act: { press: 'agent', id: a.id }, name: altOf([r.segs]) })
    }
    const m = segs.findIndex((s) => s.text === '○' || s.text === '●')
    const running = m >= 0 && segs[m]?.color === OUT && !a.stalled
    const mx = ox + 24
    b += a.stalled ? ring(mx, y + 11, GUARD) : running ? ring(mx, y + 11) : dot(mx, y + 11)
    const title = (m >= 0 ? segs[m + 1]?.text ?? '' : words).trim()
    const meta = (m >= 0 ? segs[m + 2]?.text ?? '' : '').replace(/^ · /, '').replace(a.group ? / · [^·]*\$[\d,.]+$/ : / · \$[\d,.]+$/, '')
    const folded = a.folded && a.kids > 0
    // A Workflow's row reads its steps' total in grey, a subtotal rather than one more charge.
    const cost = a.group ? say(lang, 'agents.total', { v: a.sum.toFixed(2) }) : folded ? `Σ ${usd(a.sum)}` : usd(a.spend)
    b += text(W - 4, y + 15, cost, { anchor: 'end', fill: a.group ? WHERE : LIT })
    let right = W - 4 - Math.max(CW, px(cost)) - 6
    const shown = meta ? fitPx(meta, Math.max(8, right - mx - 60)) : ''
    if (shown) {
      b += text(right, y + 15, shown, { anchor: 'end', title: meta })
      right -= px(shown) + 6
    }
    if (folded) {
      const n = `+${a.kids}`
      const nw = px(n) + 6
      b += `<rect x="${r1(right - nw)}" y="${y + 4}" width="${r1(nw)}" height="14" rx="3" fill="none" stroke="${LINE}" stroke-width="1"/>` + text(right - nw + 3, y + 15, n)
      right -= nw + 6
    }
    b += text(mx + 8, y + 15, fitPx(title, Math.max(8, right - mx - 8)), { bold: running, title })
  })
  return { source: whole(svgDoc(W, rows.length * ROW, b)), hits }
}

// design-2 §2: rows of the TODO tab's block as one drawing (linesSvg), with a target over each row whose segment opens a
// TODO (open-todo), lists a group (open-group) or goes back to the list (back-todo, which Esc presses too). Under the
// pointer a row is tinted, and held down darker, as a fold head is.
export function surveySvg(rows: Row[], cols: number, mark?: Mark, id = 'survey'): { source: string; hits: Hit[] } {
  const W = paneW(cols)
  const hits: Hit[] = []
  let tint = ''
  let cue = ''
  rows.forEach((r, i) => {
    const s = r.segs.slice(1).find((g) => g.press === 'open-todo' || g.press === 'back-todo' || g.press === 'open-group')
    if (!s) return
    const act: Act = s.press === 'open-todo' ? { press: 'open-todo', id: s.arg ?? '' } : s.press === 'open-group' ? { press: 'open-group', group: s.arg ?? '' } : { press: 'back-todo' }
    // pane-33: a pick's title row and its reason row open the same TODO, so they are one target 32px tall rather than
    // two of 16 stacked; the tint and the pointer state cover both rows as one.
    const last = hits.length ? hits[hits.length - 1] : undefined
    const joins = !!last && act.press === 'open-todo' && last.act.press === 'open-todo' && last.act.id === act.id && last.y + last.h === i * ROW_PX
    const state = stateOf(mark, id, joins ? hits.length - 1 : hits.length)
    if (state) tint += `<rect x="0" y="${i * ROW_PX}" width="${W}" height="${ROW_PX}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}"/>`
    // The mockup's › on a pick's title row: not its reason row, and not a group head, which has its own chevron.
    if (act.press === 'open-todo' && (r.segs[2]?.text === '○' || r.segs[2]?.text === '·')) {
      const y = i * ROW_PX + ROW_PX / 2
      cue += `<polyline points="${W - 10},${r1(y - 4)} ${W - 6},${r1(y)} ${W - 10},${r1(y + 4)}" fill="none" stroke="${state ? LIT : WHERE}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`
    }
    if (joins && last) last.h += ROW_PX
    else hits.push({ x: 0, y: i * ROW_PX, w: W, h: ROW_PX, act, name: altOf([r.segs]), ...(act.press === 'back-todo' ? { key: 'Escape' } : {}) })
  })
  const lines = linesSvg(rows, cols, cue ? GO_PX : 0)
  if (!lines) return { source: '', hits: [] }
  const at = lines.indexOf('</style>') + 8
  return { source: whole(lines.slice(0, at) + tint + lines.slice(at, -6) + cue + '</svg>'), hits }
}

// The rows a drawing a hit layer sits over takes: a whole number, its Svg drawn that tall.
const rowsOf = (h: number): number => Math.max(1, Math.ceil(h / ROW_PX))

type Card = { k: 'agents' | 'shells' | 'notes'; tab: Tab; n: number; parts?: [number, string, 'ring' | 'dot' | 'sq', string][]; note?: string }
// The overview's counts as cards, each opening its tab (design §2, the approved mockup's two boxes): Agents and Shell
// always, 0 a grey bar — the agents running, stalled and done (a stalled one, AgentNode.stalled, is not running), the
// shells running, ended and failed; the notes with the newest.
function cardsOf(input: StatusInput): Card[] {
  const lang = input.lang
  const cards: Card[] = []
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
  const agents = all(input.agents ?? []).filter((a) => !a.group)
  {
    const run = agents.filter((a) => a.end === null && !a.stalled).length
    const stalled = agents.filter((a) => a.end === null && a.stalled).length
    const done = agents.length - run - stalled
    cards.push({ k: 'agents', tab: 'agents', n: agents.length, parts: [[run, OUT, 'ring', say(lang, 'card.run', { n: run })], [stalled, GUARD, 'ring', `${stalled} ${say(lang, 'card.stalled')}`], [done, DONE, 'dot', say(lang, 'card.done', { n: done })]] })
  }
  const shells = (input.shells ?? []).filter((s) => s.end === null || input.now - s.end < KEEP_MS)
  {
    const run = shells.filter((s) => s.end === null).length
    const bad = shells.filter((s) => s.end !== null && s.code !== null && s.code !== 0).length
    const ended = shells.length - run - bad
    cards.push({ k: 'shells', tab: 'shell', n: shells.length, parts: [[run, OUT, 'ring', say(lang, 'card.run', { n: run })], [ended, DONE, 'dot', say(lang, 'card.ended', { n: ended })], [bad, FLAG, 'dot', say(lang, 'card.failed', { n: bad })]] })
  }
  const notes = input.entry ? list(input.entry.notes) : []
  // design-2 §2: the notes are at the bottom of the tasks tab, so their card opens it.
  if (notes.length) cards.push({ k: 'notes', tab: 'tasks', n: notes.length, note: notes[notes.length - 1] })
  return cards
}

// The count cards, two to a row and an odd last one the width of the Pane: an icon, the block's name, a big
// number, a bar of its parts and the parts in words; a press on a card opens its tab.
function cardsSvg(cards: Card[], cols: number, lang?: Lang, mark?: Mark, size = 20): { source: string; hits: Hit[] } | null {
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
      // All at 0: each state's 0 stays, so the box reads 0 在跑 rather than nothing.
      if (!v && (c.parts ?? []).some(([n]) => n)) continue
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
      b += `<text x="${r1(x + c.cw - PADX)}" y="${y + 22}" fill="${ink}" font-size="${size}" font-weight="700" text-anchor="end">${c.n}</text>`
      const bx = x + PADX
      const bw = c.cw - 2 * PADX
      const by = y + 29
      if (c.parts) {
        // Each part as wide as its share, 3px at least.
        const live = c.parts.filter(([v]) => v)
        if (!live.length) b += `<rect x="${r1(bx)}" y="${by}" width="${r1(bw)}" height="5" rx="1" fill="${DIM}"/>`
        const avail = bw - 2 * (live.length - 1)
        const tot = live.reduce((n, [v]) => n + v, 0) || 1
        const ws = live.map(([v]) => Math.max(3, (avail * v) / tot))
        const big = ws.indexOf(Math.max(...ws))
        if (big >= 0) ws[big] = (ws[big] ?? 0) - (ws.reduce((n, v) => n + v, 0) - avail)
        let x0 = bx
        live.forEach(([, col], j) => {
          const wj = ws[j] ?? 0
          b += `<rect x="${r1(x0)}" y="${by}" width="${r1(wj)}" height="5" rx="1" fill="${col}"/>`
          x0 += wj + 2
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

// The donut (gen-pane-foot-todo.js DN_*, the approved mockup): gateSvg's ring — a DIM track, then each part one dash
// (stroke-dasharray "length circumference") on the same circle, turned to its start with rotate(-90 + start), 2px of
// track between parts, none shorter than 3px. Each part sweeps in after the one before, its start and end read off
// an ease-out curve, DN_MS in all. The sweep is only the <style>: at rest every arc is drawn whole, so an Svg that
// does not animate, or drops the style, shows the static ring, and prefers-reduced-motion draws it at rest.
// SWEEP false leaves the style out (verify sets it if Claude Desktop's Pane draws the sweep badly).
export const SWEEP = true
const DN_R = 34, DN_SW = 11, DN_CX = 40, DN_CY = 48, DN_MS = 800, DN_X0 = 96, DN_TOP = 24, DN_ROW = 18, DN_H = 96
const DN_CSS = '<style>.dn-arc { stroke-dashoffset: 0; animation: dn-sweep var(--t) linear var(--d) both; } @keyframes dn-sweep { from { stroke-dashoffset: var(--len); } to { stroke-dashoffset: 0; } } @media (prefers-reduced-motion: reduce) { .dn-arc { animation: none; } }</style>'
const dnT = (p: number): number => 1 - Math.cbrt(1 - Math.min(1, Math.max(0, p)))
const dnTrack = (): string => `<circle cx="${DN_CX}" cy="${DN_CY}" r="${DN_R}" stroke-width="${DN_SW}" fill="none" stroke="${DIM}"/>`
// The arcs of `parts` ([key, value > 0, ink]) by key.
function dnArcs(parts: [string, number, string][]): Record<string, string> {
  const C = 2 * Math.PI * DN_R
  const total = parts.reduce((s, [, v]) => s + v, 0)
  const gap = parts.length > 1 ? 2 : 0
  const avail = C - gap * parts.length
  const ls = parts.map(([, v]) => Math.max(3, (avail * v) / total))
  const big = ls.indexOf(Math.max(...ls))
  if (big >= 0) ls[big] = (ls[big] ?? 0) - (ls.reduce((s, v) => s + v, 0) - avail)
  const out: Record<string, string> = {}
  let at = gap / 2
  parts.forEach(([k, , ink], i) => {
    const li = ls[i] ?? 0
    const L = r1(li)
    const t0 = Math.round(DN_MS * dnT(at / C))
    const t1 = Math.round(DN_MS * dnT((at + li) / C))
    out[k] = `<circle cx="${DN_CX}" cy="${DN_CY}" r="${DN_R}" stroke-width="${DN_SW}" fill="none" stroke="${ink}" class="dn-arc" stroke-dasharray="${L} ${r1(C)}" transform="rotate(${r1(-90 + (360 * at) / C)} ${DN_CX} ${DN_CY})" style="--len: ${L}; --d: ${t0}ms; --t: ${Math.max(60, t1 - t0)}ms"/>`
    at += li + gap
  })
  return out
}
// The ring's centre, titled `say`: one figure with a small word under it, or (`over`) the word over a smaller figure.
// The figure shrinks to the hole, 2px clear of the ring each side: $140.33 at 16px spilt over it.
function dnCentre(big: string, small: string, say: string, over = false): string {
  const fit = (size: number): number => Math.min(size, Math.floor(((2 * DN_R - DN_SW - 4) / px(big, 1)) * 10) / 10)
  const fig = (y: number, size: number): string => `<text x="${DN_CX}" y="${y}" fill="${LIT}" font-size="${fit(size)}" font-weight="700" text-anchor="middle">${esc(big)}</text>`
  const inner = over ? text(DN_CX, DN_CY - 6, small, { anchor: 'middle' }) + fig(DN_CY + 11, 13) : fig(DN_CY + 3, 16) + (small ? text(DN_CX, DN_CY + 19, small, { anchor: 'middle' }) : '')
  return `<g><title>${esc(say)}</title>${inner}</g>`
}
// A legend row's colour square, or a dashed one where it has nothing.
const dnSq = (y: number, ink: string): string => sq(DN_X0, y + 5, ink)
const dnNone = (y: number): string => `<rect x="${DN_X0 + 0.5}" y="${y + 5.5}" width="7" height="7" rx="1.5" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="2 2"/>`
// A legend row's tint where it is pressed or picked.
const dnTint = (y: number, W: number, op: number): string => `<rect x="${DN_X0 - 4}" y="${y}" width="${W - DN_X0 + 4}" height="${DN_ROW}" rx="4" fill="${WHERE}" fill-opacity="${op}"/>`
// The block's head: its name bold at DN_X0 and its aside at the right end where both fit.
function dnHead(name: string, aside: string, W: number): string {
  return text(DN_X0, 14, name, { fill: LIT, bold: true }) + (DN_X0 + px(name) + 16 + px(aside) <= W ? text(W, 14, aside, { anchor: 'end' }) : '')
}
// `swept` (hooks/pane.ts remembers a donut it has drawn) leaves the sweep out: the arcs are drawn at rest.
const dnDoc = (W: number, h: number, b: string, swept = false): string => svgDoc(W, rowsOf(h) * ROW_PX, (SWEEP && !swept ? DN_CSS : '') + b)

// The four TODO states' inks: ready DONE, decision GUARD, blocked FLAG, watch a blue apart from all three.
const TODO_INK: Record<string, string> = { ready: DONE, decision: GUARD, blocked: FLAG, watch: '#5f87af' }
const todoInk = (k: string): string => TODO_INK[k] ?? WHERE
// The TODO block (F1): a donut of the four states' counts, the total and 條 in its centre, a legend row a state — its
// colour, its name, its count in 條. Station up, a state with entries is a press opening that state's group in the
// station's TODO panel, a › at its row's end; station off, the same rows and one grey line under them. A state with
// none is a dashed square and no arc. No entries: the grey track, 0 in the centre and one line beside it.
export function todoSvg(todos: TodoEntry[], pkey: string, station: boolean, cols: number, lang?: Lang, mark?: Mark, swept = false): { source: string; alt: string; hits: Hit[] } {
  const W = paneW(cols)
  const n = (k: string): number => todos.filter((t) => t.state === k).length
  const total = TODO_STATES.reduce((s, [k]) => s + n(k), 0)
  const word = say(lang, 'todos.word')
  const hits: Hit[] = []
  let b = dnTrack() + dnHead('TODO', say(lang, 'todos.aside'), W)
  if (!total) {
    const none = `${todoCount(0, lang)} · ${say(lang, 'todos.none')}`
    b += dnCentre('0', word, `TODO ${none}`) + text(DN_X0, DN_TOP + 13, fitPx(none, W - DN_X0))
    return { source: dnDoc(W, DN_H, b, swept), alt: `TODO ${none}`, hits }
  }
  const arcs = dnArcs(TODO_STATES.filter(([k]) => n(k) > 0).map(([k]): [string, number, string] => [k, n(k), todoInk(k)]))
  b += dnCentre(total.toLocaleString('en-US'), word, `TODO ${todoCount(total, lang)}`)
  const said: string[] = []
  TODO_STATES.forEach(([k, w], i) => {
    const y = DN_TOP + i * DN_ROW
    const v = n(k)
    const press = station && v > 0
    const state = press ? stateOf(mark, 'todo', hits.length) : null
    const name = say(lang, w)
    const count = todoCount(v, lang)
    let c = (arcs[k] ?? '') + (state ? dnTint(y, W, tintOf(state, 0)) : '')
    c += v ? dnSq(y, todoInk(k)) : dnNone(y)
    c += text(DN_X0 + 14, y + 13, name, { fill: v ? LIT : WHERE })
    c += `<text x="${r1(press ? W - 16 : W)}" y="${y + 13}" text-anchor="end"><tspan fill="${v ? LIT : WHERE}" font-weight="700" font-size="13">${v.toLocaleString('en-US')}</tspan><tspan fill="${WHERE}">${word ? ` ${esc(word)}` : ''}</tspan></text>`
    if (press) c += icon('go', W - 12, y + 3, state ? LIT : WHERE, 12)
    b += `<g><title>${esc(`${name} ${count}`)}</title>${c}</g>`
    said.push(`${name} ${count}`)
    if (press) hits.push({ x: DN_X0 - 4, y, w: W - DN_X0 + 4, h: DN_ROW, act: { press: 'station', to: `#/p/${encodeURIComponent(pkey)}/todo/${encodeURIComponent(`state:${k}`)}` }, name: say(lang, 'todos.open', { w: name, n: count }) })
  })
  let h = DN_H
  if (!station) {
    b += text(DN_X0, h + 14, fitPx(say(lang, 'todos.hint'), W - DN_X0))
    h += 20
  }
  return { source: dnDoc(W, h, b, swept), alt: `TODO ${todoCount(total, lang)}：${said.join('、')}`, hits }
}

// The four spend categories hooks/pane-agents.ts spendCats counts, in their legend's order, each with its colour.
const SPEND_KEYS = [['main'], ['foreground'], ['background'], ['workflow']] as const
const SPEND_INK: Record<string, string> = { main: RAMP.land ?? WHERE, foreground: OUT, background: RAMP.audit ?? WHERE, workflow: RAMP.design ?? WHERE }
const spendInk = (k: string): string => SPEND_INK[k] ?? WHERE
const usd = (v: number): string => `$${v.toFixed(2)}`
// A $0 total has no shares (hooks/pane-agents.ts spendCats share: null): a dash, never `null%`.
const pct = (v: SpendCat | null): string => (v && v.share !== null ? `${v.share}%` : '—')

// The spend block: the same donut by category, the total in the centre — 已知 over it while a category has no
// priced source — and a legend row a category: its colour, name, dollars and share (dropped where the row has no
// room for it). A category with nothing priced is a dashed square and 尚無資料, never $0. With `pick` (the spend
// tab, a Client) each known category is a press; picked (`sel`), the other rows dim and a list opens under the ring
// — who that category's dollars went to (`cats.who`, hooks/pane-agents.ts spendWho), largest first, each with its
// share and a bar of it — with a × that Esc presses too. `head` is the spend head's count: the dollars as the rows
// print them, added up. The alt keeps the old words, `<name> <share> <dollars>` a category. `inset` keeps the legend
// clear of the overview block's › at the right end.
export function spendSvg(cats: SpendCats, cols: number, lang?: Lang, o: { pick?: boolean; sel?: string | null; mark?: Mark; swept?: boolean; inset?: number } = {}): { source: string; alt: string; head: string; hits: Hit[] } {
  const W = paneW(cols) - (o.inset ?? 0)
  const hits: Hit[] = []
  const known = SPEND_KEYS.filter(([k]) => cats[k] !== null)
  // usd()'s own toFixed gives the cents: Math.round(0.015 * 100) is 2 where the row prints $0.01.
  const shown = known.reduce((n, [k]) => n + Math.round(Number((cats[k] as SpendCat).usd.toFixed(2)) * 100), 0) / 100
  const partial = known.length < SPEND_KEYS.length
  const head = partial ? say(lang, 'spend.known', { t: usd(shown) }) : usd(shown)
  const sel = o.sel && SPEND_KEYS.some(([k]) => k === o.sel && cats[k] !== null) ? (o.sel as keyof SpendWho) : null
  let b = dnTrack() + dnHead(say(lang, 'spend.head'), say(lang, 'spend.aside'), W)
  const live = known.filter(([k]) => (cats[k] as SpendCat).usd > 0)
  const arcs = live.length ? dnArcs(live.map(([k]): [string, number, string] => [k, (cats[k] as SpendCat).usd, spendInk(k)])) : {}
  const money = shown >= 1000 ? `$${Math.round(shown).toLocaleString('en-US')}` : usd(shown)
  b += known.length ? dnCentre(money, partial ? say(lang, 'spend.known', { t: '' }).trim() : '', `${say(lang, 'spend.head')} ${head}`, partial) : dnCentre('—', '', say(lang, 'spend.head'))
  const word = (k: string): string => say(lang, `spend.${k}` as Word)
  const wide = Math.max(...SPEND_KEYS.map(([k]) => 14 + px(word(k)) + 8 + (cats[k] ? px(usd((cats[k] as SpendCat).usd), 13) : px(say(lang, 'spend.none')))))
  const pw = Math.max(0, ...known.map(([k]) => px(pct(cats[k]))))
  const shareCol = wide + 8 + pw <= W - DN_X0
  const said: string[] = []
  SPEND_KEYS.forEach(([k], i) => {
    const y = DN_TOP + i * DN_ROW
    const v = cats[k]
    const line = v ? `${word(k)} ${pct(v)} ${usd(v.usd)}` : `${word(k)}：${say(lang, 'spend.none')}`
    const pick = !!o.pick && !!v
    const state = pick ? stateOf(o.mark, 'spend', hits.length) : null
    let c = (arcs[k] ?? '') + (state || sel === k ? dnTint(y, W, tintOf(state, 0.12)) : '')
    c += v && v.usd > 0 ? dnSq(y, spendInk(k)) : dnNone(y)
    c += text(DN_X0 + 14, y + 13, word(k), { fill: v ? LIT : WHERE })
    if (v) {
      c += `<text x="${r1(shareCol ? W - pw - 8 : W)}" y="${y + 13}" fill="${LIT}" font-size="13" font-weight="700" text-anchor="end">${usd(v.usd)}</text>`
      if (shareCol) c += text(W, y + 13, pct(v), { anchor: 'end' })
    } else c += text(W, y + 13, say(lang, 'spend.none'), { anchor: 'end', fill: TODO })
    b += `<g${sel && sel !== k ? ' opacity="0.35"' : ''}><title>${esc(line)}</title>${c}</g>`
    said.push(line)
    if (pick) hits.push({ x: DN_X0 - 4, y, w: W - DN_X0 + 4, h: DN_ROW, act: { press: 'spend', cat: k }, name: line })
  })
  let h = DN_H
  if (o.pick && known.length && !sel) {
    b += text(0, 112, fitPx(say(lang, 'spend.pick'), W))
    h = 118
  } else if (sel) {
    // The list: a head with the category's dollars and share and a ×, then a 28px row a payer.
    let y = 104
    const rows = (cats.who?.[sel] ?? []).slice().sort((x, z) => z.usd - x.usd)
    const sum = rows.reduce((n, r) => n + r.usd, 0)
    b += text(0, y + 14, word(sel), { fill: LIT, bold: true })
    if (rows.length) b += text(W - 28, y + 14, `${usd(sum)} · ${pct(cats[sel])}`, { anchor: 'end' })
    const xs = stateOf(o.mark, 'spend', hits.length)
    b += `<rect x="${W - 20}" y="${y + 1}" width="18" height="18" rx="4" fill="${WHERE}" fill-opacity="${tintOf(xs, 0)}" stroke="${edgeOf(xs, LINE)}" stroke-width="1"/>` + icon('x', W - 17, y + 4, xs ? LIT : WHERE, 12)
    hits.push({ x: W - 22, y, w: 22, h: 22, act: { press: 'spend', cat: null }, name: say(lang, 'spend.close', { w: word(sel) }), key: 'Escape' })
    y += 28
    if (!rows.length) {
      b += text(0, y + 13, say(lang, 'spend.nobody'))
      y += 24
    }
    // The dollar column is as wide as the widest payer's dollars: a fixed 64px let $10000.00 and up print over the %.
    const barW = W - Math.max(64, ...rows.map((r) => px(usd(r.usd), 13) + 16))
    for (const r of rows) {
      const p = sum > 0 ? (r.usd / sum) * 100 : 0
      const title = r.title || say(lang, 'spend.main')
      b += text(0, y + 13, fitPx(title, barW - px('100%') - 8), { fill: LIT, title })
      b += text(barW, y + 13, p < 1 ? '<1%' : `${Math.round(p)}%`, { anchor: 'end' })
      b += `<text x="${W}" y="${y + 13}" fill="${LIT}" font-size="13" font-weight="700" text-anchor="end">${usd(r.usd)}</text>`
      b += `<rect x="0" y="${y + 18}" width="${barW}" height="4" rx="1" fill="${DIM}"/><rect x="0" y="${y + 18}" width="${r1(Math.max(2, (barW * p) / 100))}" height="4" rx="1" fill="${spendInk(sel)}"/>`
      y += 28
    }
    h = y
  }
  return { source: dnDoc(paneW(cols), h, b, !!o.swept), alt: `${say(lang, 'spend.head')} ${head}：${said.join('；')}`, head, hits }
}

// design §4, F10 (mockup-pane.html data-block pane-ask): the overview's first row, two rows tall. At the left what
// is on you: the gate — a GUARD rail, gateSvg's ring (full where the whole wait is unknown), the words, the seconds
// left (none where `secs` is below 0, the wait unread) and a › since a press opens its station page — or
// 沒有要你處理的 in grey. At the right end the Remote Control chip, a press: its icon, 遠端, a CONNECTED dot while
// connected, a hollow ring not or while opening, a dashed ring unread, and the state's word. `o.mark` lights the
// targets of the `remote` hit layer (the engine's element hit-remote): the chip at 0, the gate at 1.
// pane-30: `refused` is a press $.command.run refused (hooks/pane.ts pressRemote): for REMOTE_REFUSED_MS the chip
// spans the row and `why` says what to do, in GUARD; the gate word gives the row up meanwhile.
// station-v3 §7: `waited` is the terminal wait's 已等 N 分, drawn where the seconds go with the ring full; `clear` is
// the word drawn bright in place of 沒有要你處理的.
export type AskIn = { gate: { label: string; secs: number; whole?: number; waited?: string } | null; remote: 'on' | 'off' | 'unknown' | 'opening' | 'refused'; why?: string; clear?: string }
const ASK_H = 2 * ROW_PX
// The chip's place at the right end of `w` px and its state's word; refused, the whole row and the reason.
function askBox(a: AskIn, w: number, lang?: Lang): { chipX: number; chipW: number; word: string } {
  if (a.remote === 'refused') return { chipX: 0, chipW: w, word: fitPx(a.why ?? '', w - 32) }
  const word = a.remote === 'opening' ? say(lang, 'foot.opening') : a.remote === 'unknown' ? say(lang, 'band.remoteUnknown') : say(lang, a.remote === 'on' ? 'pend.on' : 'pend.off')
  const chipW = 8 + 16 + px(say(lang, 'band.remote')) + 6 + 6 + 4 + px(word) + 8
  return { chipX: w - chipW, chipW, word }
}
export function askSvg(a: AskIn, w: number, o: { lang?: Lang; mark?: Mark } = {}): string {
  const { lang, mark } = o
  const { chipX, chipW, word } = askBox(a, w, lang)
  if (a.remote === 'refused') {
    const rs = stateOf(mark, 'remote', 0)
    const dy = lift(rs)
    let r = `<rect x="0.5" y="${4.5 + dy}" width="${r1(chipW - 1)}" height="23" rx="3.5" fill="${WHERE}" fill-opacity="${tintOf(rs, 0)}" stroke="${GUARD}" stroke-width="1"/>`
    r += icon('remote', chipX + 8, 10 + dy, GUARD, 12)
    r += text(chipX + 24, 20.5 + dy, word, { fill: GUARD, title: a.why })
    return svgDoc(w, ASK_H, r)
  }
  const room = chipX - 8
  let b = ''
  const g = a.gate
  if (g) {
    const gs = stateOf(mark, 'remote', 1)
    if (gs) b += `<rect x="0" y="2" width="${r1(room)}" height="28" rx="3" fill="${WHERE}" fill-opacity="${tintOf(gs, 0)}"/>`
    const share = g.waited !== undefined ? 1 : g.whole !== undefined && g.whole > 0 && g.secs >= 0 ? Math.min(1, g.secs / g.whole) : 1
    const r = 6.5
    const c = 2 * Math.PI * r
    b += `<rect x="0" y="6" width="3" height="20" fill="${GUARD}"/>`
    b += `<circle cx="18" cy="16" r="${r}" fill="none" stroke="${DIM}" stroke-width="2.5"/>`
    b += `<circle cx="18" cy="16" r="${r}" fill="none" stroke="${GUARD}" stroke-width="2.5" stroke-dasharray="${r1(c * share)} ${r1(c)}" transform="rotate(-90 18 16)"/>`
    const end = room - GO_PX
    const secs = g.waited ?? (g.secs >= 0 ? say(lang, 'band.left', { n: g.secs }) : '')
    const label = fitPx(g.label, Math.max(12, (end - 32) * (12 / 13)))
    b += `<text x="32" y="20.5" fill="${GUARD}" font-size="13" font-weight="700">${label !== g.label ? `<title>${esc(g.label)}</title>` : ''}${esc(label)}</text>`
    // mockup-review-F6.md: the countdown is 16px bold, the largest text in the row.
    if (secs && 32 + px(label, 13) + 8 + px(secs, 16) <= end) b += `<text x="${r1(end - px(secs, 16))}" y="21.5" fill="${GUARD}" font-size="16" font-weight="700">${esc(secs)}</text>`
    b += `<polyline points="${r1(room - 10)},12 ${r1(room - 6)},16 ${r1(room - 10)},20" fill="none" stroke="${gs ? LIT : WHERE}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`
  } else b += text(10, 20.5, fitPx(a.clear ?? say(lang, 'pend.none'), Math.max(12, room - 10)), a.clear ? { fill: LIT, bold: true } : {})
  const rs = stateOf(mark, 'remote', 0)
  const dy = lift(rs)
  const ink = rs ? LIT : WHERE
  b += `<rect x="${r1(chipX + 0.5)}" y="${4.5 + dy}" width="${r1(chipW - 1)}" height="23" rx="3.5" fill="${WHERE}" fill-opacity="${tintOf(rs, 0)}" stroke="${edgeOf(rs, LINE)}" stroke-width="1"/>`
  let x = chipX + 8
  b += icon('remote', x, 10 + dy, ink, 12)
  x += 16
  const wR = say(lang, 'band.remote')
  b += text(x, 20.5 + dy, wR, { fill: ink })
  x += px(wR) + 6
  const cy = 16 + dy
  b += a.remote === 'on'
    ? `<circle cx="${r1(x + 3)}" cy="${cy}" r="3" fill="${CONNECTED}"/>`
    : a.remote === 'unknown'
      ? `<circle cx="${r1(x + 3)}" cy="${cy}" r="3" fill="none" stroke="${WHERE}" stroke-width="1" stroke-dasharray="1.5 1.5"/>`
      : `<circle cx="${r1(x + 3)}" cy="${cy}" r="3" fill="none" stroke="${WHERE}" stroke-width="1.5"/>`
  x += 10
  b += text(x, 20.5 + dy, word, { fill: a.remote === 'on' || rs ? LIT : WHERE })
  return svgDoc(w, ASK_H, b)
}

// The foot (design §4, mockup-pane.html data-block pane-foot): one 32px row, the two buttons at the right end — Open
// station, the Pane's one solid fill, its globe and 監控站 (開啟中… with a still bar while it opens, `opening`, and no
// hover), or with no station a dashed slot saying /fankeel opens it; then the language, a LINE outline with its icon
// and EN. At the left end, in grey, the plugin's version (`v?` where it is null, nothing where it is undefined): Claude
// Desktop shows the model and effort, so those are not drawn, but nothing else shows fankeel's version. Remote Control
// is the ask row's chip. Under the pointer a button is lit and 1px higher, held down darker and 1px lower. Short of
// room the version drops first, then EN, then the slot's 輸入.
export function footSvg(station: Seg | null, next: Seg | null, idle: string, cols: number, lang?: Lang, mark?: Mark, opening = false, version?: string | null, start?: Seg | null): { source: string; hits: Hit[] } {
  const W = paneW(cols)
  const hits: Hit[] = []
  const live = !!station && station.to !== undefined
  const stWord = say(lang, opening ? 'foot.opening' : 'foot.short')
  const btnW = 2 + 7 + 14 + 4 + px(stWord) + 8 + 2
  const hintW = (full: boolean): number => 2 + 7 + 14 + 6 + px(say(lang, full ? 'foot.idleLong' : 'foot.idleShort')) + 8 + 2
  const langW = (en: boolean): number => (en ? 2 + 7 + 14 + 4 + px(say(lang, 'foot.langShort')) + 7 + 2 : 32)
  const ver = version === undefined ? '' : `v${version ?? '?'}`
  // With no station, a start button (hooks/pane-status.ts stationRows): idle and failed press, starting does not. A failed
  // one's reason is cut to the room the language button leaves, so the version, which yields first, is the one that drops.
  const startKind = !live && start ? (start.arg === 'starting' ? 'starting' : start.arg === 'failed' ? 'failed' : 'idle') : null
  const startWord = start && startKind ? fitPx(start.text, W - 4 - langW(true) - 37) : ''
  const startW = 2 + 7 + 14 + 4 + px(startWord) + 8 + 2
  const verW = ver ? 10 + px(ver) + 8 : 0
  const opts = (live ? [{ en: true, full: true }, { en: false, full: true }] : [{ en: true, full: true }, { en: false, full: true }, { en: false, full: false }]).map((o) => ({ ...o, ver: false }))
  if (ver) opts.unshift({ en: true, full: true, ...opts[0], ver: true })
  const leftW = (o: { full: boolean }): number => (live ? btnW : startKind ? startW : idle ? hintW(o.full) : 0)
  const rightW = (o: { en: boolean }): number => (next ? langW(o.en) : 0)
  const g = opts.find((o) => (o.ver ? verW : 0) + leftW(o) + 4 + rightW(o) <= W) ?? { en: false, full: false, ver: false }
  const lw = rightW(g)
  const lx = W - lw
  const sx = lx - (next ? 4 : 0) - leftW(g)
  let b = g.ver ? text(10, 20, ver) : ''
  if (live && station) {
    const state = opening ? null : stateOf(mark, 'foot', hits.length)
    const dy = lift(state)
    const fill = opening || state === 'down' ? WHERE_LO : state === 'hover' ? WHERE_HI : WHERE
    b += `<rect class="solid" x="${r1(sx + 2)}" y="${2 + dy}" width="${r1(btnW - 4)}" height="28" rx="5" fill="${fill}"><title>${esc(station.text)}</title></rect>`
    b += icon('globe', sx + 9, 9 + dy, INK) + text(sx + 27, 20 + dy, stWord, { fill: INK, bold: true })
    if (opening) b += `<rect x="${r1(sx + 6)}" y="26" width="${r1((btnW - 12) * 0.4)}" height="2" fill="${INK}" opacity="0.6"/>`
    hits.push({ x: sx, y: 0, w: btnW, h: 32, act: { press: 'station', to: station.to as string }, name: `${say(lang, 'foot.stationSay')}（s）`, key: 's' })
  } else if (startKind === 'starting') {
    b += `<g><title>${esc(startWord)}</title><rect x="${r1(sx + 2.5)}" y="2.5" width="${r1(startW - 5)}" height="27" rx="4.5" fill="none" stroke="${DIM}" stroke-width="1"/>`
      + icon('globe', sx + 9, 9, WHERE) + text(sx + 27, 20, startWord)
      + `<rect x="${r1(sx + 6)}" y="25" width="${r1((startW - 12) * 0.4)}" height="2" fill="${WHERE}" opacity="0.6"/></g>`
  } else if (startKind) {
    const state = stateOf(mark, 'foot', hits.length)
    const dy = lift(state)
    const fail = startKind === 'failed'
    const ink = fail ? GUARD : state ? LIT : WHERE
    const edge = fail ? (state === 'down' ? LIT : GUARD) : edgeOf(state, LINE)
    b += `<rect x="${r1(sx + 2.5)}" y="${2.5 + dy}" width="${r1(startW - 5)}" height="27" rx="4.5" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}" stroke="${edge}" stroke-width="1"><title>${esc(fail ? start?.text ?? '' : say(lang, 'foot.startSay'))}</title></rect>`
      + icon('globe', sx + 9, 9 + dy, ink) + text(sx + 27, 20 + dy, startWord, { fill: ink, bold: true })
    hits.push({ x: sx, y: 0, w: startW, h: 32, act: { press: 'start' }, name: `${say(lang, 'foot.startSay')}（s）`, key: 's' })
  } else if (idle) {
    const t = say(lang, g.full ? 'foot.idleLong' : 'foot.idleShort')
    const at = t.indexOf('/fankeel')
    b += `<g><title>${esc(idle)}</title><rect x="${r1(sx + 2.5)}" y="2.5" width="${r1(hintW(g.full) - 5)}" height="27" rx="4.5" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="3 3"/>`
      + icon('globe', sx + 9, 9, DIM) + text(sx + 29, 20, t.slice(0, at)) + text(sx + 29 + px(t.slice(0, at)), 20, t.slice(at), { fill: LIT }) + '</g>'
  }
  if (next) {
    const state = stateOf(mark, 'foot', hits.length)
    const dy = lift(state)
    const ink = state ? LIT : WHERE
    b += `<rect x="${r1(lx + 2.5)}" y="${2.5 + dy}" width="${r1(lw - 5)}" height="27" rx="4.5" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}" stroke="${edgeOf(state, LINE)}" stroke-width="1"><title>${esc(next.text)}</title></rect>` + icon('lang', lx + 9, 9 + dy, ink)
    if (g.en) b += text(lx + 27, 20 + dy, say(lang, 'foot.langShort'), { fill: ink, bold: true })
    hits.push({ x: lx, y: 0, w: lw, h: 32, act: { press: 'lang' }, name: `${say(lang, 'foot.langSay')}（l）`, key: 'l' })
  }
  return { source: svgDoc(W, 2 * ROW_PX, b), hits }
}

// What a pill says after its name: the agents running (a stalled one is not, AgentNode.stalled), the shells running,
// the plan's steps done of all; nothing where the count is 0 or there is no plan. pane-32: a build of two or more
// groups (input.groups) with a total claims no plan, so the tasks pill reads input.total there, as the tab's total row does.
export function tabCounts(input: StatusInput): Partial<Record<Tab, string>> {
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
  const run = all(input.agents ?? []).filter((a) => !a.group && a.end === null && !a.stalled).length
  const shells = (input.shells ?? []).filter((s) => s.end === null).length
  const plan = input.plan
  const total = input.total ?? null
  const many = (input.groups ?? []).length >= 2 && !!total
  const out: Partial<Record<Tab, string>> = {}
  if (run) out.agents = String(run)
  if (shells) out.shell = String(shells)
  const moved = handed(input.entry, input.picks)
  if (many) {
    if (total!.total) out.tasks = `${total.done}/${total.total}`
  } else if (plan && plan.tasks.length) {
    out.tasks = `${plan.done.filter((n) => plan.tasks.some((t) => t.n === n)).length}/${plan.tasks.length}`
  } else if (moved) {
    // pane-36: before a plan, a round handed to the tasks tab counts its picks there, done of all. Bucket not read
    // yet (null): that tab draws a `…` head over grey bars (picksBlock), so the pill says `…` too.
    out.tasks = input.picks ? `${input.picks.filter((p) => p.done).length}/${input.picks.length}` : '…'
  }
  // design-2 §2, pane-36: the TODO pill counts the survey's picks while they are the TODO tab's.
  if (input.survey && input.survey.picks.length && !moved) out.todo = String(input.survey.picks.length)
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
  const GAP = 3
  const X0 = 3
  const room = W - 2 * X0
  const span = (idx: number[], icons: boolean[]): number => idx.reduce((n, i) => n + px(labels[i] ?? '') + PADX + (icons[i] ? ICON_W : 0), 0) + GAP * (idx.length - 1)
  const all = TABS.map((_, i) => i)
  const tries = [TABS.map(() => true), TABS.map((name) => !counts[name]), TABS.map(() => false)]
  const fit = tries.find((icons) => span(all, icons) <= room)
  const icons = fit ?? tries[0] ?? []
  const k = Math.ceil(TABS.length / 2)
  const lines = fit ? [all] : [all.slice(0, k), all.slice(k)]
  const h = fit ? 32 : 28
  const pills: Pill[] = []
  lines.forEach((idx, r) => {
    const slack = (room - span(idx, icons)) / idx.length
    let x = X0
    for (const i of idx) {
      const w = px(labels[i] ?? '') + PADX + (icons[i] ? ICON_W : 0) + slack
      pills[i] = { x, y: (fit ? 8 : 6) + r * 36, w, h, icon: icons[i] ?? false }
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
    const label = labels[i] ?? name
    const p = pills[i] ?? { x: 0, y: 0, w: 0, h: 0, icon: false }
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

// design §4–§5 (docs/90-agent/judgements/2026-11-27-pane-build-progress-2.md; the SVG row the user approved in
// .fankeel/build/pane-build-progress/compare-svg.html): the build's steps, done of all. A group build counts its
// whole (input.total), as tabCounts does; a lone plan its own tasks, done from its ledger (none yet: 0). Null with no steps.
function stepsOf(input: StatusInput): { done: number; total: number } | null {
  const total = input.total ?? null
  if ((input.groups ?? []).length >= 2 && total) return total.total > 0 ? { done: total.done, total: total.total } : null
  const plan = input.plan
  if (!plan || !plan.tasks.length) return null
  return { done: plan.done.filter((n) => plan.tasks.some((t) => t.n === n)).length, total: plan.tasks.length }
}

// The steps as one 16px row: `build` at 10, a DIM well 168 wide at 52 filled DONE, k bold at 228, then `/ n 步`.
// No hits: it opens nothing, like rule-task.
function stepsSvg(s: { done: number; total: number }, cols: number, lang?: Lang): Part {
  const label = say(lang, 'status.build')
  const k = String(s.done)
  const tail = lang === 'en' ? `/ ${s.total}` : `/ ${s.total} 步`
  let b = text(10, 12, label)
  b += well(52, -3, 168, s.done / s.total, DONE)
  b += text(228, 12, k, { fill: LIT, bold: true })
  b += text(r1(228 + px(k) + 3.6), 12, tail)
  return { source: svgDoc(paneW(cols), ROW_PX, b, ' data-row="build-progress"'), alt: `${label} ${k} ${tail}`, id: 'build-progress' }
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
  const isRoute = (r: Row | undefined): boolean => !!r && r.segs.length > 1 && r.segs.slice(1).every((seg) => route.includes(seg.text) || seg.text === ' › ')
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

// pane-37 (user, 11-28): a 1px LINE hairline between every block of the v3 overview, drawn inside the part's own
// spare bottom pixels (as rule-task's line, x 10 to W - 10) so it costs no row. `y` defaults to 3.5px above the bottom.
function ruleAt(source: string, y?: number): string {
  const h = Number(/height="([\d.]+)"/.exec(source)?.[1] ?? 0)
  const w = Number(/width="([\d.]+)"/.exec(source)?.[1] ?? 0)
  const at = y ?? h - 3.5
  return source.slice(0, -6) + `<line x1="10" y1="${r1(at)}" x2="${r1(w - 10)}" y2="${r1(at)}" stroke="${LINE}" stroke-width="1"/></svg>`
}

// pane-37 (mockup.html pane-donuts): the small ring's arcs, r 26 and 8 wide on a 64px box, one dash a part in
// order from the top, 2px of track between parts, none shorter than 3px; class dn-arc so DN_CSS sweeps them.
const PR_R = 26, PR_SW = 8, PR_TOP = 0
function pairArcs(cx: number, cy: number, parts: [number, string][]): string {
  const C = 2 * Math.PI * PR_R
  const live = parts.filter(([v]) => v > 0)
  const total = live.reduce((s, [v]) => s + v, 0)
  if (!total) return ''
  const gap = live.length > 1 ? 2 : 0
  const avail = C - gap * live.length
  let at = gap / 2
  let b = ''
  for (const [v, ink] of live) {
    const L = Math.max(3, (avail * v) / total)
    b += `<circle cx="${r1(cx)}" cy="${cy}" r="${PR_R}" stroke-width="${PR_SW}" fill="none" stroke="${ink}" class="dn-arc" stroke-dasharray="${r1(L)} ${r1(C)}" transform="rotate(${r1(-90 + (360 * at) / C)} ${r1(cx)} ${cy})" style="--len: ${r1(L)}; --d: 0ms; --t: 500ms"/>`
    at += L + gap
  }
  return b
}

// pane-37 (mockup.html pane-donuts): the TODO ring and the spend ring side by side, 80px tall (the ring 18 to 78). Each column: its name
// bold, its aside grey, a ›, then the ring at the left and its legend at the right. TODO: the four states, each its
// square (dashed at 0), name and count, the open count and 條 in the centre. Spend: 主對話 and 代理 (foreground,
// background and workflow summed), each its share over its dollars, the total in the centre with 已知 over it while
// a category is unread, a — with none. A press on a column opens its tab; `swept` leaves the sweep out.
function donutPairSvg(todos: TodoEntry[], cats: SpendCats | null, cols: number, lang?: Lang, mark?: Mark, swept = false): { source: string; alt: string; hits: Hit[] } {
  const W = paneW(cols)
  const X0 = 3
  const GAP = 6
  const colW = (W - 2 * X0 - GAP) / 2
  const top = PR_TOP + 16
  const cy = top + 32
  const H = 80
  const dash = (x: number, y: number): string => `<rect x="${r1(x + 0.5)}" y="${y + 4.5}" width="7" height="7" rx="1.5" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="2 2"/>`
  // What each column says, worked out before either is drawn: the alt and the hit names carry it.
  const n = (k: string): number => todos.filter((t) => t.state === k).length
  const total = TODO_STATES.reduce((s, [k]) => s + n(k), 0)
  const todoAlt = `TODO ${todoCount(total, lang)}：${TODO_STATES.map(([k, w]) => `${say(lang, w)} ${n(k).toLocaleString('en-US')}`).join('、')}`
  const theirs = (['foreground', 'background', 'workflow'] as const).filter((k) => !!cats?.[k])
  const mainUsd = cats?.main ? cats.main.usd : null
  const agentUsd = theirs.length ? theirs.reduce((s, k) => s + (cats?.[k]?.usd ?? 0), 0) : null
  const shown = (mainUsd ?? 0) + (agentUsd ?? 0)
  const partial = SPEND_KEYS.some(([k]) => !cats?.[k])
  const money = shown >= 1000 ? `$${Math.round(shown).toLocaleString('en-US')}` : usd(shown)
  const known = mainUsd !== null || agentUsd !== null
  const spendRows: [string, number | null, string][] = [[say(lang, 'spend.main'), mainUsd, spendInk('main')], [say(lang, 'spend.agents'), agentUsd, spendInk('background')]]
  const spendAlt = `${say(lang, 'spend.head')} ${known ? (partial ? say(lang, 'spend.known', { t: money }) : money) : '—'}：${spendRows.map(([name, v]) => `${name} ${v !== null ? usd(v) : say(lang, 'spend.none')}`).join('、')}`
  const hits: Hit[] = []
  let b = ''
  const column = (i: number, name: string, aside: string, tab: Tab, said: string): number => {
    const x = X0 + i * (colW + GAP)
    const state = stateOf(mark, 'donuts', i)
    if (state) b += `<rect x="${r1(x)}" y="0" width="${r1(colW)}" height="${H}" rx="3" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}"/>`
    b += text(x + 4, PR_TOP + 12, name, { fill: LIT, bold: true })
    const room = colW - 4 - px(name) - 6 - 18
    if (room >= 24) b += text(x + 4 + px(name) + 6, PR_TOP + 12, fitPx(aside, room), { title: aside })
    b += icon('go', x + colW - 16, PR_TOP + 2, state ? LIT : WHERE, 12)
    b += `<circle cx="${r1(x + 36)}" cy="${cy}" r="${PR_R}" stroke-width="${PR_SW}" fill="none" stroke="${DIM}"/>`
    hits.push({ x, y: 0, w: colW, h: H, act: { press: 'tab', tab }, name: `${said}。${say(lang, 'card.go', { w: say(lang, `tab.${tab}` as Word) })}` })
    return x
  }
  // The TODO column.
  const tx = column(0, 'TODO', say(lang, 'todos.aside'), 'todo', todoAlt)
  b += pairArcs(tx + 36, cy, TODO_STATES.map(([k]): [number, string] => [n(k), todoInk(k)]))
  const big = total.toLocaleString('en-US')
  b += `<text x="${r1(tx + 36)}" y="${cy + 1}" fill="${LIT}" font-size="${px(big, 16) > 2 * (PR_R - PR_SW / 2) - 4 ? 13 : 16}" font-weight="700" text-anchor="middle">${esc(big)}</text>`
  if (say(lang, 'todos.word')) b += text(tx + 36, cy + 15, say(lang, 'todos.word'), { anchor: 'middle' })
  const tl = tx + 76
  const tr = tx + colW - 4
  TODO_STATES.forEach(([k, w], i) => {
    const y = top + i * 16
    const v = n(k)
    const c = v.toLocaleString('en-US')
    b += v ? sq(tl, y + 4, todoInk(k)) : dash(tl, y)
    b += text(tl + 12, y + 12, fitPx(say(lang, w), tr - tl - 12 - px(c) - 4), { fill: v ? LIT : WHERE, title: say(lang, w) })
    b += text(tr, y + 12, c, { fill: v ? LIT : WHERE, bold: true, anchor: 'end' })
  })
  // The spend column.
  const sx = column(1, say(lang, 'spend.head'), say(lang, 'spend.aside'), 'spend', spendAlt)
  b += pairArcs(sx + 36, cy, spendRows.map(([, v, ink]): [number, string] => [v ?? 0, ink]))
  if (known) {
    const size = px(money) > 40 ? 10 : 12
    if (partial) b += text(sx + 36, cy - 3, say(lang, 'spend.known', { t: '' }).trim(), { anchor: 'middle' })
    b += `<text x="${r1(sx + 36)}" y="${partial ? cy + 12 : cy + 5}" fill="${LIT}" font-size="${size}" font-weight="700" text-anchor="middle">${esc(money)}</text>`
  } else b += text(sx + 36, cy + 4, '—', { anchor: 'middle' })
  const sl = sx + 76
  const sr = sx + colW - 4
  spendRows.forEach(([name, v, ink], i) => {
    const y = top + i * 32
    const share = v !== null && shown > 0 ? `${Math.round((v / shown) * 100)}%` : '—'
    const amt = v !== null ? usd(v) : say(lang, 'spend.none')
    b += v !== null && v > 0 ? sq(sl, y + 4, ink) : dash(sl, y)
    b += text(sl + 12, y + 12, fitPx(name, sr - sl - 12 - px(share) - 4), { fill: v !== null ? LIT : WHERE, title: name })
    b += text(sr, y + 12, share, { anchor: 'end' })
    b += text(sl + 12, y + 28, fitPx(amt, sr - sl - 12), { fill: v !== null ? LIT : TODO, bold: v !== null })
  })
  return { source: svgDoc(W, H, (SWEEP && !swept ? DN_CSS : '') + b), alt: `${todoAlt}\n${spendAlt}`, hits }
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
// more.swept (hooks/pane.ts) draws every donut at rest, its sweep already played; more.remoteOpening reads the
// remote chip 開啟中… while a press on it is opening Remote Control. more.remoteRefused is the reason a refused press
// shows on the chip (pane-30).
export function paneParts(input: StatusInput, rows: Row[], more: { client?: boolean; spend?: SpendCats | null; mark?: Mark; gate?: { until: number; at: number | null } | null; context?: Context | null; limits?: Limit[]; spendSel?: string | null; swept?: boolean; remoteOpening?: boolean; remoteRefused?: string } = {}): Part[] {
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
    const at = rs.findIndex((r) => r.segs.some((s) => s.press === 'station' || s.press === 'start' || s.press === 'lang'))
    if (!client || at < 0) return keep(rs)
    const prev = at > 0 ? rs[at - 1] : undefined
    const before = prev ? prev.segs[prev.segs.length - 1] : undefined
    const idle = before && !before.press && before.text === say(lang, 'foot.noStation') ? before.text : ''
    const segs = rs.slice(at).flatMap((r) => r.segs)
    const f = footSvg(segs.find((s) => s.press === 'station') ?? null, segs.find((s) => s.press === 'lang') ?? null, idle, cols, lang, more.mark, !!input.opening, input.version, segs.find((s) => s.press === 'start') ?? null)
    draw(f.source, rs, { id: 'foot', cells: tall(f.source), hits: f.hits })
  }
  const cats = more.spend && SPEND_KEYS.some(([k]) => more.spend?.[k] !== null) ? more.spend : null
  // design §4, F10: on a Client's overview the first part is the ask row. Its hit layer is `remote`: the chip at 0,
  // the gate at 1. The gate block's rows are its alt and are not drawn again below.
  const overview = client && !!entry && input.tab === 'overview'
  // station-v3 §7: the caller that reads the pending file (hooks/pane.ts) passes `pending`; then the first row is the
  // countdown, the terminal wait or 不需要你, and the overview below it is the short one that fits 41×32.
  const v3 = overview && input.pending !== undefined
  const st = v3 ? askState(input) : null
  if (overview) {
    const gateRows = rows.filter((r) => r.block === 'gate' && r.segs.length)
    const g = st
      ? st.kind === 'count'
        ? { label: askSay(lang, 'count'), secs: st.secs, ...(st.whole ? { whole: st.whole } : {}) }
        : st.kind === 'terminal' ? { label: askSay(lang, 'terminal'), secs: -1, waited: askSay(lang, 'waited', { n: st.mins }) } : null
      : more.gate
        ? { label: say(lang, 'svg.gate'), secs: secondsLeft(more.gate.until, now), ...(more.gate.at !== null && more.gate.until > more.gate.at ? { whole: Math.round((more.gate.until - more.gate.at) / 1000) } : {}) }
        : gateRows.length ? { label: say(lang, 'svg.gate'), secs: -1 } : null
    const clear = st && st.kind === 'clear' ? { clear: askSay(lang, 'clear') } : {}
    const a: AskIn = more.remoteOpening ? { gate: g, remote: 'opening', ...clear } : more.remoteRefused ? { gate: g, remote: 'refused', why: more.remoteRefused } : { gate: g, remote: input.remote === true ? 'on' : input.remote === false ? 'off' : 'unknown', ...clear }
    const W = paneW(cols)
    const box = askBox(a, W, lang)
    const chip: Hit = { x: box.chipX, y: 0, w: box.chipW, h: ASK_H, act: { press: 'remote' }, name: say(lang, 'pend.remoteSay', { s: box.word }) }
    const hits: Hit[] = [chip]
    const gateName = !g ? '' : 'waited' in g && g.waited ? `${g.label}，${g.waited}` : g.secs >= 0 ? say(lang, 'pend.gateSay', { w: g.label, n: g.secs }) : g.label
    if (g && a.remote !== 'refused') hits.push({ x: 0, y: 0, w: box.chipX - 8, h: ASK_H, act: jumpAct('gate', input.id), name: gateName })
    const said = st && st.kind === 'clear' ? askSay(lang, 'clear') : gateRows.length ? altOf(gateRows.map((r) => r.segs)) : say(lang, 'pend.none')
    parts.push({ source: askSvg(a, W, { lang, mark: more.mark }), alt: `${said}\n${chip.name}`, id: 'remote', cells: ASK_H / ROW_PX, hits })
    if (st && st.kind === 'clear') {
      const why: Row[] = [{ block: 'gate', segs: [{ text: ' ' }, { text: askSay(lang, 'clearWhy'), color: WHERE }] }]
      parts.push({ source: linesSvg(why, cols), alt: askSay(lang, 'clearWhy') })
    } else if (st && gateRows.length > 1) {
      // The gate block's head is row one already; the question, its meta and where to answer are one press under it.
      const under = gateRows.slice(1)
      const src = whole(linesSvg(under, cols, GO_PX))
      const cells = tall(src)
      draw(goOver(src, cols, stateOf(more.mark, 'jump-gate', 0)), under, { id: 'jump-gate', cells, hits: [{ x: 0, y: 0, w: W, h: cells * ROW_PX, act: jumpAct('gate', input.id), name: `${gateName}。${say(lang, 'svg.gate')}` }] })
    }
  }
  const spendBefore = !cats || !entry ? [] : input.tab === 'overview' ? ['foot'] : []
  // The v3 overview draws its spend from its spend or limits block, never the donut above the foot.
  let spent = v3 || !spendBefore.length
  // A block opens with the blank row above it, but for the first.
  const blocks: Row[][] = []
  for (const r of rows) {
    const last = blocks[blocks.length - 1]
    if (!r.segs.length || !last) blocks.push([r])
    else last.push(r)
  }
  for (const block of blocks) {
    const first = block[0]
    if (!first) continue
    const lead = first.segs.length ? [] : [first]
    const body = block.slice(lead.length)
    // pane-37: the limits, the cards, the rings and the foot open on no blank row on the v3 overview; the hairline above
    // each is drawn in the bottom of the part before it (ruleAt), so the three gate states fit 41×32.
    const flush = v3 && !!entry && ['limits', 'summary', 'todo', 'spend', 'foot'].includes(body[0]?.block ?? '')
    const graphic = flush && body[0]?.block !== 'foot'
    if (v3 && body[0]?.block === 'task') parts.push({ source: svgDoc(paneW(cols), ROW_PX, `<line x1="10" y1="8.5" x2="${r1(paneW(cols) - 10)}" y2="8.5" stroke="${LINE}" stroke-width="1"/>`), alt: '', id: 'rule-task' })
    else if (!flush) keep(lead)
    const top = body[0]
    if (!top) continue
    const name = top.block
    if (overview && name === 'gate') continue
    if (name === 'spend') spent = true
    // pane-37 (.fankeel/build/2026-11-28-pane-merged/mockup.html, and the user's 11-28 addition): under the v3 gate
    // block the previous overview's graphics — the old limitsSvg (ctx against the window with its compact line, 5h and
    // 7d with their pace ticks and 7d's deviation; 5h unread a dashed row), the agents and shell cards, then the TODO
    // and spend rings side by side, drawn on the TODO block, with the donut pair's own alt (d.alt) as their text. Each ends on
    // its hairline.
    if (graphic && entry) {
      if (name === 'limits') {
        const src = limitsSvg(more.context ?? null, more.limits ?? [], now, cols, GO_PX, true)
        if (!src) continue
        const s = ruleAt(whole(src))
        const cells = tall(s)
        draw(goOver(s, cols, stateOf(more.mark, 'jump-limits', 0)), body, { id: 'jump-limits', cells, hits: [{ x: 0, y: 0, w: paneW(cols), h: cells * ROW_PX, act: { press: 'tab', tab: 'spend' }, name: `${altOf(body.map((r) => r.segs))}。${say(lang, 'card.go', { w: say(lang, 'tab.spend') })}` }] })
      } else if (name === 'summary') {
        const c = cardsSvg(cardsOf(input).filter((k) => k.k !== 'notes'), cols, lang, more.mark, 16)
        if (c) draw(ruleAt(c.source), body, { id: 'cards', cells: tall(c.source), hits: c.hits })
        else keep(body)
      } else if (name === 'todo') {
        const spendRows = rows.filter((r) => r.block === 'spend' && r.segs.length)
        const d = donutPairSvg(input.todos ?? [], cats, cols, lang, more.mark, !!more.swept)
        const source = ruleAt(d.source, 79.5)
        if (source.length > SVG_MAX) keep([...body, ...spendRows])
        else parts.push({ source, alt: d.alt, id: 'donuts', cells: tall(source), hits: d.hits })
      }
      continue
    }
    // F2, F5-F8: an overview block that opens a page is one drawing with its › and one target over it all. The cards
    // carry their own targets; the clash opens nothing, so it has no jump.
    const jump = client && entry && input.tab === 'overview' && name !== 'summary' ? body.find((r) => r.jump)?.jump : undefined
    if (jump && entry) {
      const plain = body.filter((r) => r.segs[1]?.press !== 'fold')
      let src = ''
      if (name === 'gate' && more.gate) src = stack(cols, [gateSvg(more.gate, now, cols, lang, GO_PX), linesSvg(plain.slice(1), cols, GO_PX)])
      else if (name === 'limits') src = limitsSvg(more.context ?? null, more.limits ?? [], now, cols, GO_PX)
      else if (name === 'spend' && cats) src = spendSvg(cats, cols, lang, { swept: !!more.swept, inset: GO_PX }).source
      else if (name === 'task') {
        const [from, to] = routeSpan(plain, entry)
        src = stack(cols, [linesSvg(plain.slice(0, from), cols, GO_PX), routeSvg(entry, now, cols, lang), linesSvg(plain.slice(to), cols, GO_PX)])
      } else src = linesSvg(plain, cols, GO_PX)
      src = src ? whole(src) : ''
      if (src && v3 && name === 'task') src = ruleAt(src)
      if (src && src.length < SVG_MAX - 2048) {
        const id = `jump-${name}`
        const cells = tall(src)
        const to = jump === 'gate' ? say(lang, 'svg.gate') : say(lang, 'card.go', { w: say(lang, `tab.${jump}` as Word) })
        draw(goOver(src, cols, stateOf(more.mark, id, 0)), body, { id, cells, hits: [{ x: 0, y: 0, w: paneW(cols), h: cells * ROW_PX, act: jumpAct(jump, input.id), name: `${altOf([top.segs])}。${to}` }] })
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
      if (top.segs[1]?.press === 'fold') {
        if (!head(top, true)) keep([top])
        open = body.slice(1)
      }
      if (!open.length) continue
      if (!cats) {
        keep(open)
        continue
      }
      const s = spendSvg(cats, cols, lang, { pick: client, sel: more.spendSel ?? null, mark: more.mark, swept: !!more.swept })
      if (open === body) spendTop(s.head)
      parts.push(s.hits.length ? { source: s.source, alt: s.alt, id: 'spend', cells: tall(s.source), hits: s.hits } : { source: s.source, alt: s.alt })
      continue
    }
    if (!spent && cats && spendBefore.includes(name)) {
      spent = true
      const s = spendSvg(cats, cols, lang, { swept: !!more.swept })
      spendTop(s.head)
      parts.push({ source: s.source, alt: s.alt })
      keep([{ block: 'spend', segs: [] }])
    }
    if (!entry) {
      foot(body)
      continue
    }
    // F1: the TODO block is the donut whole, its fold head included; its states carry their own presses.
    if (name === 'todo' && client) {
      const t = todoSvg(input.todos ?? [], input.pkey ?? '', !!input.station, cols, lang, more.mark, !!more.swept)
      draw(t.source, body, t.hits.length ? { id: 'todo', cells: tall(t.source), hits: t.hits } : {})
      continue
    }
    const rest = head(top, true) ? body.slice(1) : body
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
    else if (name === 'agents' && client) {
      // The Agents tab's fold heads (agRun, agDone, agWf) are heads of their own; the agents between two are one tree drawing.
      let run: Row[] = []
      let n = 0
      const flush = (): void => {
        if (!run.length) return
        const id = n ? `agents-${n}` : 'agents'
        n++
        const a = agentsSvg(run, cols, more.mark, id, lang)
        draw(a.source, run, a.hits.length ? { id, cells: tall(a.source), hits: a.hits } : {})
        run = []
      }
      for (const r of rest) {
        if (r.segs[1]?.press === 'fold' && r.segs[1]?.fold) {
          flush()
          if (!head(r, false)) keep([r])
        } else run.push(r)
      }
      flush()
    }
    else if (name === 'survey' && client) {
      // design-2 §2: the TODO tab's rows are one drawing between its fold heads (the reads' 讀了 N 個檔).
      let run: Row[] = []
      let n = 0
      const flush = (): void => {
        if (!run.length) return
        const id = n ? `survey-${n}` : 'survey'
        n++
        const s = surveySvg(run, cols, more.mark, id)
        draw(s.source, run, s.hits.length ? { id, cells: tall(s.source), hits: s.hits } : {})
        run = []
      }
      // pane-33: the reads' 讀不到 · 不確定 · 略過 row (hooks/pane-status.ts surveyBlock pushes it right after the
      // reads' fold head, with no press) is drawn as that head's count, past its dotted leader, not as a row under it.
      const readsHead = (r: Row, next: Row | undefined): boolean => {
        if (r.segs[1]?.fold !== 'survey' || !next || next.segs.some((g) => g.press)) return false
        const hd = headOf(r, false, lang)
        if (!hd) return false
        hd.count = next.segs.slice(1).map((g) => g.text).join('').trim()
        const hit: Hit = { x: 0, y: 0, w: paneW(cols), h: HEAD_H, act: { press: 'fold', fold: 'survey' }, name: altOf([r.segs]) }
        draw(headSvg(hd, cols, stateOf(more.mark, 'fold-survey', 0)), [r, next], { id: 'fold-survey', cells: HEAD_ROWS, hits: [hit] })
        return true
      }
      for (let i = 0; i < rest.length; i++) {
        const r = rest[i]
        if (!r) continue
        if (r.segs[1]?.press === 'fold' && r.segs[1]?.fold) {
          flush()
          if (readsHead(r, rest[i + 1])) i++
          else if (!head(r, false)) keep([r])
        } else run.push(r)
      }
      flush()
    } else if (name === 'summary' && client) {
      const c = cardsSvg(cardsOf(input), cols, lang, more.mark)
      if (c) draw(c.source, rest, { id: 'cards', cells: tall(c.source), hits: c.hits })
      else keep(rest)
    } else if (name === 'tasks' && client && input.tab !== 'overview' && rest !== body && rest.length && top.segs[1]?.fold === 'tasks' && !((input.groups ?? []).length >= 2 && input.total)) {
      // design §5: right under a lone plan's ▾ 計畫步驟 k/n head, the steps row; the task rows stay rows. A group
      // build's head already has groupsBlock's text bar under it, so it gets none.
      const s = stepsOf(input)
      if (s) parts.push(stepsSvg(s, cols, lang))
      keep(rest)
    } else if (name === 'foot') foot(rest)
    else keep(rest)
  }
  // design §4: the v3 overview at build draws the steps row under the task block while no question counts down —
  // waiting and clear are 464px, 480 with it; counting down is 512 already (tests/pane-v3-overview.test.js:221).
  if (v3 && st && st.kind !== 'count' && entry && entry.stage === 'build') {
    const s = stepsOf(input)
    const at = parts.findIndex((p) => 'id' in p && p.id === 'jump-task')
    if (s && at >= 0) parts.splice(at + 1, 0, stepsSvg(s, cols, lang))
  }
  return parts
}


// The probe's ruler (FANKEEL_PANE_PROBE): `rows` stripes of `cellPx` px, explicit width and height so the engine does
// not scale it to its slot; from a screenshot, stripe px ÷ cells is the real cell height.
export function rulerSvg(rows: number, cellPx = 16): string {
  const width = 40
  const stripes = []
  for (let i = 0; i < rows; i++) {
    stripes.push(`<rect x="0" y="${i * cellPx}" width="${width}" height="${cellPx}" fill="${i % 2 ? '#888' : '#ccc'}"/>`)
    if (i % 5 === 0) stripes.push(`<text x="2" y="${i * cellPx + cellPx - 4}" font-size="10" fill="#000">${i}</text>`)
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${rows * cellPx}" viewBox="0 0 ${width} ${rows * cellPx}">${stripes.join('')}</svg>`
}
