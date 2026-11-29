export type Step = { content: string; status: 'pending' | 'in_progress' | 'completed' }

const STATUS = ['pending', 'in_progress', 'completed']

// Same tail rule as scripts/escape-scan.js bucketOf: `mcp__<server>__update_plan` is the plan tool, `my_update_plan_x` is not.
function isPlanTool(name: unknown): boolean {
  if (typeof name !== 'string') return false
  const tail = name.startsWith('mcp__') ? name.slice(name.lastIndexOf('__') + 2) : name
  return tail === 'update_plan'
}

function listOf(raw: unknown): Step[] {
  if (!Array.isArray(raw)) return []
  const out: Step[] = []
  for (const r of raw) {
    if (!r || typeof r.content !== 'string') continue
    out.push({ content: r.content, status: STATUS.includes(r.status) ? r.status : 'pending' })
  }
  return out
}

// The task list this session last wrote, restored from the update_plan / TodoWrite calls in
// $.session.messages(); null when none was written. Never throws.
export function stepsOf(messages: unknown): Step[] | null {
  if (!Array.isArray(messages)) return null
  let list: Step[] | null = null
  for (const m of messages) {
    const uses = m && (m as { toolUses?: unknown }).toolUses
    if (!Array.isArray(uses)) continue
    for (const u of uses) {
      const input = u && u.input
      if (!input || typeof input !== 'object') continue
      if (u.tool === 'TodoWrite') {
        if (Array.isArray(input.todos)) list = listOf(input.todos)
      } else if (isPlanTool(u.tool)) {
        if (Array.isArray(input.items)) list = listOf(input.items)
        if (!list) continue
        if (input.advance) {
          const cur = list.find((s) => s.status === 'in_progress')
          if (cur) cur.status = 'completed'
          const next = list.find((s) => s.status === 'pending')
          if (next) next.status = 'in_progress'
        }
        if (Array.isArray(input.done)) for (const n of input.done) { const it = list[n - 1]; if (it) it.status = 'completed' }
        const started = typeof input.start === 'number' ? list[input.start - 1] : undefined
        if (started) started.status = 'in_progress'
      }
    }
  }
  return list && list.length ? list : null
}

export function stepsDone(steps: Step[]): { done: number; total: number } {
  return { done: steps.filter((s) => s.status === 'completed').length, total: steps.length }
}
