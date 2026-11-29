// Surface module of the desktop Pane's hit layers (hooks/pane.ts): a transparent layer over an Svg — the tab pills,
// a fold head, the count cards, an overview block that opens a page (jump-<block>), the agents tree's chevrons, the foot's buttons — that tells hooks/pane.ts ui.message what the pointer does over
// them, in cells: {id, hover: at} each time the target under it changes (at its index in `targets`, -1 over none or
// once it leaves), {id, x, y} when the left button goes down (ui.message maps the cell to the target its drawing laid
// there, pane-svg.ts hitAt), and {id, up: true} when a button comes up. Any other button's press posts nothing.
// `targets` are those targets in cells, each with its name and any shortcut: where the surface hands the layer keys,
// Tab moves the focus between them, drawn as a line under the focused one, and Enter, Space or a target's shortcut
// posts {id, at}.
type Target = { x: number; y: number; w: number; h: number; name: string; key?: string }
// The targets the layer was last drawn with, by surface: its listeners are set once, on the first draw, and a redraw
// can hand it others (the foot gains the station button when one comes up).
const LATEST = new WeakMap<object, Target[]>()
export default function Hit(props: { id: string; columns: number; rows: number; targets?: Target[]; probe?: boolean }, surface: any) {
  const { Box, Text } = surface.elements
  const targets = props.targets ?? []
  LATEST.set(surface, targets)
  if (surface.state === undefined) {
    surface.setState({ focus: -1 })
    const now = (): Target[] => LATEST.get(surface) ?? targets
    const under = (x: number, y: number): number => now().findIndex((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h)
    // Which target the pointer was last said to be over: a move inside one pill posts nothing.
    let over = -1
    surface.onPointer((e: any) => {
      if (e.type === 'down') {
        if (e.button === 'left') surface.post({ id: props.id, x: e.x, y: e.y })
        return
      }
      if (e.type === 'up') {
        surface.post({ id: props.id, up: true })
        return
      }
      const at = e.type === 'leave' ? -1 : under(e.x, e.y)
      // The probe reads the cell under the pointer, so it posts on every move, not only on a change of target.
      if (at === over && !props.probe) return
      over = at
      surface.post(props.probe ? { id: props.id, hover: at, x: e.x, y: e.y, fine: e.fine } : { id: props.id, hover: at })
    })
    // Not every surface hands a Client its keys: where none does, the layer takes the pointer alone.
    if (typeof surface.onKey === 'function') {
      surface.onKey((e: any) => {
        const list = now()
        const focus = surface.state?.focus ?? -1
        if (e.key === 'Tab' && list.length) surface.setState({ focus: (focus + (e.shift ? list.length - 1 : 1)) % list.length })
        else if ((e.key === 'Enter' || e.key === ' ') && focus >= 0) surface.post({ id: props.id, at: focus })
        else {
          const at = list.findIndex((t) => t.key && t.key === e.key)
          if (at >= 0) surface.post({ id: props.id, at })
        }
      })
    }
  }
  const focused = targets[surface.state?.focus ?? -1]
  const rows = []
  for (let i = 0; i < props.rows; i++) {
    const under = focused && i === focused.y + focused.h - 1
    rows.push(h(Text, {}, under ? ' '.repeat(focused.x) + '▔'.repeat(focused.w) + ' '.repeat(Math.max(0, props.columns - focused.x - focused.w)) : ' '.repeat(props.columns)))
  }
  return h(Box, { flexDirection: 'column' }, ...rows)
}
