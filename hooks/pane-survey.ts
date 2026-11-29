// Reading a task's survey report and one TODO entry file, for the Pane's TODO tab
// (docs/90-agent/plans/2026-11-25-pane-todo-flow-entry-a1-survey.md). The engine cannot require lib/ or
// station-ui/, so the rules are written again here and tests/pane-survey.test.js pins each one to the code it
// copies: the TODO rows to station-ui/src/components/GatePage.tsx gateTodosOf, the conclusion, class, route
// and counts to lib/gatereport.js parseReport, the reads to lib/handoff.js readsOf, the entry to lib/todo.js parse.
// Pure: no fs, no `$`; the mod reads the files and caches by mtime and size.

export type SurveyTodo = { id: string | null; title: string; why: string; verdict: 'now' | 'ask' | 'wait' | 'keep' | 'other' }
export type Survey = {
  picks: SurveyTodo[]
  groups: { name: string; rows: SurveyTodo[] }[]
  conclusion: string
  cls: string
  next: string
  reads: { path: string; why: string }[]
  counts: { notFound: number; unknown: number; skipped: number }
}
export type TodoEntry = { id: string; title: string; description: string; state: string; label: string; group: string; done: string; accepted: boolean; body: string[] }

// lib/handoff.js fileFor names the first lap `survey.md` and the n-th `survey-<n>.md`; the newest lap is the one shown.
export function surveyName(names: string[]): string | null {
  let best: string | null = null
  let lap = 0
  for (const name of names) {
    const m = /^survey(?:-(\d+))?\.md$/.exec(name)
    if (!m) continue
    const n = m[1] ? Number(m[1]) : 1
    if (n > lap) {
      lap = n
      best = name
    }
  }
  return best
}

// GatePage.tsx VERDICTS, ROW, DO_NOW and bare. `needs the user` is `ask` here; the words a verdict is drawn
// with are the Pane's (hooks/pane-lang.ts), not the station's.
export const VERDICTS = [['do now', 'now'], ['needs the user', 'ask'], ['waiting on', 'wait'], ['keep', 'keep']] as const
export const ROW = /^- ([a-z][a-z0-9-]*-\d+) (.+)$/
export const DO_NOW = /^- do now[：:]\s*(.+)$/
// GatePage.tsx LEAD: a do-now item `<id> <title>` (2026-11-25 todo-patrol §1, pane-35). The id is what opens the entry;
// the title after it is a short rewrite, so it is matched only when no row has the id.
export const LEAD = /^([a-z][a-z0-9-]*-\d+) (.+)$/
const bare = (s: string): string => s.split('`').join('').trim()

// GatePage.tsx todoRowOf: `- <id> <title> — <evidence> — <verdict>`. A waiting row's why is 等 and its
// condition; any other takes the verdict's closing （…）, else the evidence.
function rowOf(line: string): SurveyTodo | null {
  const m = ROW.exec(line.trim())
  if (!m) return null
  const parts = m[2]!.split(' — ')
  const last = parts.length > 1 ? parts[parts.length - 1]!.trim() : ''
  const v = VERDICTS.find(([k]) => last.startsWith(k))
  const paren = /（([^）]*)）\s*$/.exec(last)
  const why = v && v[1] === 'wait' ? '等' + last.slice('waiting on'.length).trim() : paren ? paren[1]! : bare(parts.slice(1, -1).join(' — '))
  return { id: m[1]!, title: bare(parts[0]!), why, verdict: v ? v[1] : 'other' }
}

// GatePage.tsx gateTodosOf: the do-now line's items in its order on top, each matched to its row by its leading id,
// then by its whole text as a title, then by the text after the id (an item no row matches still lists: its leading
// id kept, else id null); every other row under its `## ` heading, the heading as written.
function todosOf(text: string): { picks: SurveyTodo[]; groups: { name: string; rows: SurveyTodo[] }[] } {
  let group = ''
  let named: string[] = []
  const rows: { group: string; row: SurveyTodo }[] = []
  for (const line of text.split(/\r?\n/)) {
    const h = /^## (.+?)\s*$/.exec(line)
    if (h) {
      group = h[1]!
      continue
    }
    const d = DO_NOW.exec(line.trim())
    if (d) {
      named = d[1]!.split('；').map(bare).filter(Boolean)
      continue
    }
    const r = group ? rowOf(line) : null
    if (r) rows.push({ group, row: r })
  }
  const byId = new Map<string, SurveyTodo>(rows.map((r) => [r.row.id as string, r.row]))
  const byTitle = new Map<string, SurveyTodo>(rows.map((r) => [r.row.title, r.row]))
  const picks = named.map((t): SurveyTodo => {
    const lead = LEAD.exec(t)
    const hit = (lead ? byId.get(lead[1]!) : undefined) ?? byTitle.get(t) ?? (lead ? byTitle.get(lead[2]!) : undefined)
    if (hit) return hit
    return lead ? { id: lead[1]!, title: lead[2]!, why: '', verdict: 'now' } : { id: null, title: t, why: '', verdict: 'now' }
  })
  const taken = new Set<SurveyTodo>(picks)
  const groups: { name: string; rows: SurveyTodo[] }[] = []
  for (const { group: g, row } of rows) {
    if (taken.has(row)) continue
    let at = groups.find((x) => x.name === g)
    if (!at) groups.push((at = { name: g, rows: [] }))
    at.rows.push(row)
  }
  return { picks, groups }
}

// lib/gatereport.js GATE_BLOCK, KEY, PROSE and the survey KEYS.
const GATE_BLOCK = /`{3}json gate\r?\n[\s\S]*?\r?\n`{3}/g
const KEY = /^([A-Za-z][A-Za-z ,-]*|白話|要求|做了什麼|為什麼這樣做|驗過・沒驗過|花費|還剩什麼|紀錄)[:：][ \t]*(.*)$/
const PROSE = /^(?!#|- |\||```|fankeel )\S/
const KEYS = new Map<string, string>([['planned, not built', 'planned'], ['not found', 'notFound'], ['unknown', 'unknown'], ['skipped', 'skipped'], ['class', 'class'], ['route', 'route']])

// lib/gatereport.js parseReport for a survey: a key the report repeats is its last line's (the quoted scanner
// block comes first); the conclusion is the first prose line that is not a lowercase `key: value` line.
function keyed(text: string): { lead: string; values: Map<string, string> } {
  const lines = text.replace(GATE_BLOCK, '').split(/\r?\n/)
  const nameOf = (line: string): { key: RegExpExecArray | null; name: string | undefined } => {
    const key = KEY.exec(line)
    return { key, name: key ? KEYS.get(key[1]!.trim().toLowerCase()) : undefined }
  }
  const last = new Map<string, number>()
  lines.forEach((line, i) => {
    const { name } = nameOf(line)
    if (name) last.set(name, i)
  })
  const values = new Map<string, string>()
  let lead: string | null = null
  lines.forEach((line, i) => {
    if (!line.trim() || line.trim() === 'then AskUserQuestion') return
    const { key, name } = nameOf(line)
    if (key && name && last.get(name) === i) {
      values.set(name, key[2]!)
      return
    }
    if (lead === null && !(key && /^[a-z]/.test(key[1]!)) && PROSE.test(line)) lead = line
  })
  return { lead: lead ?? '', values }
}

// How many a `not found:`, `unknown:` or `skipped:` value names: none (none, 無, 沒有, a dash) is 0; a value
// that opens on a number standing alone is that number (`skipped: 1584 個…`, not `69d3790a …`); else its items, split at ； or, failing that, 、.
// A closing （…） is a note, not an item.
export function countOf(value: string | undefined): number {
  const v = bare(String(value ?? '').replace(/（[^）]*）|\([^)]*\)/g, ''))
  if (!v || /^(?:none|n\/a|無|沒有|—|-)(?![\p{L}\p{N}])/iu.test(v)) return 0
  const n = /^(\d+)(?=\s|個|$)/.exec(v)
  if (n) return Number(n[1])
  const semi = v.split('；').filter((p) => p.trim())
  return semi.length > 1 ? semi.length : v.split('、').filter((p) => p.trim()).length
}

// lib/handoff.js readsOf: the last line that is exactly `reads:`, then one `<path> — <why>` a line to the next
// blank line or fence; at most 8 (lib/render.js:758).
function readsIn(text: string): { path: string; why: string }[] {
  const marks = [...text.matchAll(/^reads:[ \t]*$/gm)]
  if (!marks.length) return []
  const out: string[] = []
  for (const raw of text.slice(marks[marks.length - 1]!.index).split(/\r?\n/).slice(1)) {
    const l = raw.trim()
    if (!l || l.startsWith('```')) break
    out.push(l.replace(/^[-*]\s+/, ''))
  }
  return out.slice(0, 8).map((l) => {
    const at = l.indexOf(' — ')
    return at < 0 ? { path: l, why: '' } : { path: l.slice(0, at).trim(), why: l.slice(at + 3).trim() }
  })
}

// A survey report's text → what the TODO tab draws. `next` is the route line as written, '' when it reads
// `unchanged`: the caller knows the route and names the stage after survey itself.
export function parseSurvey(text: string): Survey {
  const src = String(text ?? '')
  const { lead, values } = keyed(src)
  const { picks, groups } = todosOf(src)
  const route = (values.get('route') ?? '').trim()
  return {
    picks,
    groups,
    conclusion: lead,
    cls: (values.get('class') ?? '').trim().split(/\s+/)[0]!,
    next: /^unchanged\b/.test(route) ? '' : route,
    reads: readsIn(src),
    counts: { notFound: countOf(values.get('notFound')), unknown: countOf(values.get('unknown')), skipped: countOf(values.get('skipped')) },
  }
}

// lib/todo.js FRONT and lib/docs.js frontmatter: a `key: value` line between the opening `---` fences, the key
// lowercased, quotes trimmed, a later line over an earlier one.
const FRONT = /^---\r?\n([\s\S]*?)\r?\n---\r?(?:\n|$)/
// The legacy one-line 完成條件 fallback for old entries that have no ## 驗收 section.
const DONE = /^[ \t]*完成條件：(.*)$/
// lib/todolint.js blocks(): `## 驗收` on a line of its own (right-trimmed) opens a section, the next `#` heading
// ends it, and each `- ` line in it is one item, the text after `- ` trimmed (todo-acceptance §1). Every such
// heading is read, the items of a later one added to the first's. sections().accept keeps only the items that
// open with run:, measure: or user:, so prose bullets are no acceptance.
const HEADING = /^#{1,6} /
const ACCEPT = '## 驗收'
const ITEM = /^(run|measure|user):/
function acceptBlocks(lines: string[]): { items: string[]; ranges: Array<[number, number]> } {
  const items: string[] = []
  const ranges: Array<[number, number]> = []
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]!.replace(/[ \t]+$/, '') !== ACCEPT) continue
    let to = i + 1
    for (; to < lines.length; to++) {
      const line = lines[to]!.replace(/[ \t]+$/, '')
      if (HEADING.test(line)) break
      if (line.startsWith('- ')) items.push(line.slice(2).trim())
    }
    ranges.push([i, to])
    i = to - 1
  }
  return { items: items.filter((t) => ITEM.test(t)), ranges }
}

// One TODO entry file's text → what the TODO tab's full view draws. The title falls back to the id, as the
// mod's listing does (hooks/pane.ts todosOf). `done` is the ## 驗收 items, else the 完成條件 line.
export function parseTodoEntry(id: string, text: string): TodoEntry {
  const src = String(text ?? '')
  const m = FRONT.exec(src)
  const fm = new Map<string, string>()
  if (m) {
    for (const line of m[1]!.split(/\r?\n/)) {
      const kv = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line)
      if (kv) fm.set(kv[1]!.toLowerCase(), kv[2]!.trim().replace(/^["']|["']$/g, ''))
    }
  }
  const rest = (m ? src.slice(m[0].length) : src).trim()
  const lines = rest ? rest.split(/\r?\n/) : []
  // An entry in the three sections: its 驗收 items are what counts as done, and the full view draws them last
  // (hooks/pane-status.ts detailBlock), so the section is not in the body too. An older entry, or one whose
  // 驗收 has no items, keeps its 完成條件 line.
  const acc = acceptBlocks(lines)
  const drop = (n: number): boolean => acc.ranges.some(([a, b]) => n >= a && n < b)
  const body = acc.items.length ? lines.filter((_, n) => !drop(n)) : lines
  let done = acc.items.join('\n')
  const at = done ? -1 : body.findIndex((l) => DONE.test(l))
  if (at >= 0) {
    const first = (DONE.exec(body[at]!) || ['', ''])[1]!.trim()
    const more: string[] = []
    for (const l of body.slice(at + 1)) {
      if (!l.trim()) break
      more.push(l.trim())
    }
    done = [first, ...more].join('\n').trim()
  }
  const get = (k: string): string => fm.get(k) ?? ''
  return { id, title: get('title') || id, description: get('description'), state: get('state'), label: get('label'), group: get('group'), done, accepted: acc.items.length > 0, body }
}
