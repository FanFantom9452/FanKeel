# group O notes — 不在共用介面、別組要知道的事

1. ~~**`Project` export 拿掉了**：`App.tsx`、`App.test.tsx` 的 import~~ — 已解：索引 build order 讓 K 的 Task 3 在 O 之後拿掉，`App.test.tsx` 歸 K。
   還沒有 owner 的只剩 `station-ui/src/render-main.tsx:12`、`:56`（未追蹤的工作檔）：它 import `Project` 並有 `project:` 那一格，O 落地後它型別不過；不在任何組的 owns，留給收工時決定刪掉或補 owner。
2. ~~`ToolCard` 的 `more?: string` 是字樣還是 href~~ — 已解：共用介面寫明是 href。
3. ~~`PageProps.openGate(id)` 假設 K 不改~~ — 已解：共用介面寫明 `PageProps` 欄位不變（含 `openGate`）。
4. ~~手機 proj-tabs 交給 T~~ — 已解：T 只做 /m，O 的 Task 2 用 K 的 `SegTabs`（block `proj-tabs`）。
