# D docs — notes for the verify stage

- `docs/90-agent/reference/subagents.md:92-103` describes the `Agent|Task` guard entry as denying "one kind: a `fankeel-brain`" and says "Every other subagent type passes". After group C, `hooks/guard.js` also denies a `general-purpose` / `claude` / untyped dispatch with no string `model` while a fankeel task is active, with the message `fankeel: 帶 model 重派 — 批次與讀檔用 sonnet，要下判斷的用 opus（dispatch.floor <值>）`. That page was already stale (the mockup refusal, `docs/90-agent/reference/enforcement.md:38`). No group's `owns` names `subagents.md`, so D lists it under `Read:` only; verify should file or fix it.
- `.fankeel/map.md` row for `hooks/guard.js` ("no fankeel-brain for a stage …") is generated from `docs/02-architecture/layout.md`, also unowned.
- The 共用介面 table gives no shape for C's refusal beyond the message, so registry.md (D's only path) does not mention the refusal; spec §5 asks only for `measure` and `gates[]` keys there.
