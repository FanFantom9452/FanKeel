# M sessions — notes for the plan session

Names M uses from K that `## 共用介面` does not list:

1. ~~`hrefOf`、`PageProps` not in 共用介面~~ — resolved: the index now lists `hrefOf` and `parseRoute` `Route` `PageProps`.
2. ~~K's `App.tsx` must stop importing `List`~~ — resolved: the build order line says K Task 3 drops it after M; M's Task 2 and Task 3 allow that one `npm run check` error and do not stop.
3. ~~`ToolCard`'s `more` href or label~~ — resolved: 共用介面 says `more` is the href.

Still open: `SegTabs` does not say whether its buttons are `role="tab"`. M's 412px test uses `getByRole('tab', …)`; the plan's Risks line tells the implementer to switch to `button` if K renders plain buttons.
