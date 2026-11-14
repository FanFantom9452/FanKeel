// Surface module of the desktop Pane's tab bar (hooks/pane.ts): a transparent layer over the Svg pills that posts every left press as cell coordinates; hooks/pane.ts ui.message maps x to a tab (pane-status.ts tabAt).
export default function Hit(props: { columns: number; rows: number }, surface: any) {
  const { Box, Text } = surface.elements
  if (surface.state === undefined) {
    surface.setState({ ready: true })
    surface.onPointer((e: any) => {
      if (e.type === 'down') surface.post({ x: e.x, y: e.y })
    })
  }
  const blank = ' '.repeat(props.columns)
  const rows = []
  for (let i = 0; i < props.rows; i++) rows.push(h(Text, {}, blank))
  return h(Box, { flexDirection: 'column' }, ...rows)
}
