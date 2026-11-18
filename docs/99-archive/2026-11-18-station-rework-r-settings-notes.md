# R settings — notes for the plan session

Nothing here blocks R; these are gaps in the `## 共用介面` shapes R had to work around.

- `KpiTile` takes no `children`. `mockup-settings.html` puts the 介面語言 radios (desktop) and a `<select>` (phone) inside the KPI tile. R draws `KpiTile` with the current value and a radio row right under it, wrapped in `data-block="settings-lang"`. If K adds `children?: ReactNode` to `KpiTile`, R's `LangTile` can move the radios inside in one line; until then the phone keeps radios, and the Coverage row for 語言改下拉 is struck.
- `ToolCard` has no `data-state` and no footer slot. R puts each card's state on the first element inside the card (`[data-block="settings-pair"] [data-state]`) and the 全部套用 row as the last row of the body. The render reviewer may read `data-state` off the card itself as the mockup does.
- `AskBanner` writes `data-block="ask"` and takes no block name; R wraps it in `<div data-block="settings-todo">` so the mockup's block name is on the page.
- R relies on K's `parseRoute` keeping `query` for `#/settings` (K plan: `if (head === 'settings') return to('settings');`). 看全部 links are `#/settings?view=profile|devices|peers`; K's shell test "every link is a #/ hash" is unaffected.
- `mockup-settings.html` 看全部 hrefs are `#settings/profile`, `#settings/devices`, `#settings/peers`; R uses the query form above instead of path parts, because K's `parseRoute` drops parts for `settings`.
- `SegTabs` (index `## 共用介面`) gives a signature only: no tab ids, no `aria-controls` target, no keyboard contract. R's panels are plain `<div class="st-panel" id="st-panel-<key>">` without `role="tabpanel"`; if K's `SegTabs` gives each tab an id or takes a panel id prefix, R can add `role="tabpanel"` and `aria-labelledby` to `Panel` in one line. R hides unselected panels at `max-width: 640px` to match `SegTabs`.
