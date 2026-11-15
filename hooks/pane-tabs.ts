// Surface module of the desktop Pane's hit layers (hooks/pane.ts): a transparent layer over an Svg — the tab pills,
// a fold head, the count cards, the foot's buttons — that posts every left press as {id, x, y} in cells; hooks/pane.ts
// ui.message maps the cell to the target its drawing laid there (pane-svg.ts tabAt, hitAt). `targets` are those
// targets in cells, each with its name and any shortcut: where the surface hands the layer keys, Tab moves the focus
// between them, drawn as a line under the focused one, and Enter, Space or a target's shortcut posts {id, at}.
type Target = { x: number; y: number; w: number; h: number; name: string; key?: string }
export default function Hit(props: { id: string; columns: number; rows: number; targets?: Target[] }, surface: any) {
  const { Box, Text } = surface.elements
  const targets = props.targets ?? []
  if (surface.state === undefined) {
    surface.setState({ focus: -1 })
    surface.onPointer((e: any) => {
      if (e.type === 'down') surface.post({ id: props.id, x: e.x, y: e.y })
    })
    // Not every surface hands a Client its keys: where none does, the layer takes the pointer alone.
    if (typeof surface.onKey === 'function') {
      surface.onKey((e: any) => {
        const focus = surface.state?.focus ?? -1
        if (e.key === 'Tab' && targets.length) surface.setState({ focus: (focus + (e.shift ? targets.length - 1 : 1)) % targets.length })
        else if ((e.key === 'Enter' || e.key === ' ') && focus >= 0) surface.post({ id: props.id, at: focus })
        else {
          const at = targets.findIndex((t) => t.key && t.key === e.key)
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
