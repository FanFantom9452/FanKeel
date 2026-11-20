# F2 work-tabs — notes for the plan session

Status after the fix round (findings `## F2`):

1. **F1 `Work.tsx` must load the module that registers the tabs** — now in the index `## 共用介面` (the `Work.tsx` row: `import '@/components/Session'`, tabs in registration order, `diff` first; the `Session.tsx` row: registers `gate`／`dispatch`／`trail`／`chat`). F2 Task 3 step 4 still greps for the import and reports when it is missing.
2. ~~D's `route.ts` breaks `Session.tsx` and `GatePage.tsx`~~ — resolved: D keeps `legacy`, `parts` and the `LegacyKey` overload of `hrefOf` (d-shell.md:207-214, :314-321). F2 leaves both old pages reading `route.parts` and the old session page's own tab bar on `hrefOf('session', …)`; only links that point at a work tab change, and they use WorkTab keys (`gate`, `trail`, `chat`, `dispatch`).
3. ~~Mapping the old tab hashes~~ — resolved: D's `parseRoute` maps `#/s/<id>/talk` → `tab: 'chat'` and `/timeline` → `tab: 'trail'` (d-shell.md:228-230, :271-272). Old `#/s/<id>/cost` and `/card` reach `#/work` with `tab` `cost`／`card`, which are not WorkTab keys; how the work page falls back on an unknown tab is F1's.
