docs/90-agent/plans/2026-11-17-station-react-index.md — 67 tasks, in 27 group plans

1. A shell — station-ui/src/lib/route.ts, fetch.ts, model.js, Shell.tsx, Home.tsx, index.css, vite.config.ts
2. B2 session-tabs — station-ui/src/lib/detail.ts, components/SessionTabs.tsx
3. B1 session — station-ui/src/components/Session.tsx
4. C live — station-ui/src/components/Live.tsx, lib/live.ts
5. D sessions — station-ui/src/components/Sessions.tsx, lib/sessions.ts
6. E list — station-ui/src/components/List.tsx
7. F spend — station-ui/src/components/Spend.tsx, lib/spend.ts
8. G projects — station-ui/src/components/Projects.tsx, Project.tsx, TodoPanel.tsx
9. H1 palette — station-ui/src/lib/palette.js, components/Palette.tsx, Prose.tsx
10. H2 docs — station-ui/src/components/Docs.tsx
11. I weekly — station-ui/src/components/Weekly.tsx
12. J2 profile-setup — station-ui/src/components/ProfileSetup.tsx, lib/profile-setup.ts
13. J1 settings — station-ui/src/components/Settings.tsx, lib/settings.ts
14. K2 mobile-media — station-ui/src/components/MobileMedia.tsx, lib/scan.ts
15. K1 mobile — station-ui/src/components/Mobile.tsx
16. L2 board — station-ui/src/components/Board.tsx, lib/board.ts
17. L1 gate — station-ui/src/components/GatePage.tsx
18. P1 pane-overview — hooks/pane-status.ts, hooks/pane-lang.ts, lib/overview-fields.json
19. P2 band — hooks/pane-svg.ts, hooks/pane.ts, hooks/pane-band.ts (deleted)
20. W wire — station-ui/src/App.tsx, main.tsx, assets/station-v2/
21. Y docs-refs — docs/01-guide/station.md, docs/90-agent/reference/*.md, .fankeel/render.json
22. X cutover — scripts/station.js, lib/station.js, lib/mobile.js, assets/station/ (deleted)
23. S1 handoff — lib/handoff.js, lib/render.js, scripts/await.js, hooks/guard.js
24. S2 rules — lib/stages.js, hooks/gate.js, lib/profile.js, scripts/task.js, skills/fankeel-land/SKILL.md
25. S3 todo — lib/todo.js, scripts/todo.js, scripts/todo-check.js, lib/registry.js
26. S4 guard-tune — lib/guard.js, assets/tune/overlay.js
27. S5 measure — docs/90-agent/todo/test-19.md, quota-4.md, profile-4.md, profile-5.md

constraints: 8 to 14 lines per group plan, from map.md (map.js at e9a7cd3e7)
lint: fankeel ledger — lint: clean (the index); each group plan's own lint lists only other groups' design rows and flows
reviewer: 21 gaps, fixed

Every task's Dispatch line reads `implementer, opus, high`. The reason is that the task class is architectural, and `dispatchFor` (`lib/profile.js:498`) raises the floor to opus at high effort for that class. So build will send 67 opus implementers at high effort, plus one reviewer at the same effort for each of them. The build order is in the index: A, P1, S1 and S3 start together, X waits for every page group, and S5 runs last.

Approving the handover also approves every deletion the plans list. That comes to 282 `Delete:` paths: 59 old page files under `assets/station/`, 222 test files and `hooks/pane-band.ts`. X deletes the old pages and the tests that pin them, and P2 deletes the Band and its tests. The handover option lists all of them word for word, because `hooks/gate.js` refuses a handover gate that leaves out any `Delete:` path.

I sent 27 plan reviewers (fankeel-reviewer, sonnet), one per group plan, and then 14 fankeel-planner revisions (opus). I opened every line a reviewer cited before I kept the finding. Of the 21 gaps I kept, one was a real bug. The mobile page's plan (K1) called the count field `counts`, while the shared interface and the Pane plan (P1) call it `summary`. Once P1 landed, K1's test would have failed and the count rows would never have been drawn. The gate rule plan (S2) also gained a test for the 「推所有遠端？」 condition and a gate check for it. The rest were `Read:` lines missing from Files blocks and one wrong count, 八個 flow actions where the code has seven. I dropped some findings: a new file marked `Modify:` (this skill's own convention), the test files a task only runs (not `Test:` entries), and scratch files.

`task.js intends` over the 27 group plans found no neighbour task touching the same files (`none`).

The old pages have 11 features that no group rebuilds, and the gate asks about them. The reason is that the user asked for feature parity (survey-answer.md:1), and once X deletes the old pages those features are gone. They are listed in full at the end of the index:

- the per-turn cost chart and the 落地 card on the session detail page;
- the project page's five-angle 分析 tab;
- the 23-question detail settings page;
- the step charts for the 7d and 5h quotas on the spend page;
- the old /m page's six-pane view, give-back to terminal, machine switch, account filter, unregistered sessions, diagram marks and gate photos;
- the per-row reply count on the weekly list;
- the `?cmp=` and `?task=` queries on the list page;
- the seconds left and the question text on the Pane's gate row;
- a v2 rewrite of station.md's prose, plus render.json's old urls;
- two sessions started in the same second reading the wrong gate directory;
- the `lib/stages.js` half of the todo-check root fix.

Three things stay unchecked. First, station-ui has no `node_modules` at e9a7cd3e7, so no planner ran vitest or tsc, and no lucide icon name in the plans has been checked. Three tasks now list the lucide type file as a `Read:` and run `npm ci` first. Second, no plan's code has been run. Third, the 11 features above have no group.

reads:
docs/90-agent/plans/2026-11-17-station-react-index.md — the shared interfaces, the groups table and the build order
docs/90-agent/plans/2026-11-17-station-react-a-shell.md — the first wave; every page group waits for it
docs/90-agent/plans/2026-11-17-station-react-design.md — the spec, including its three gate decisions
.fankeel/build/task-20261116T163417/context.md — facts already verified in this task

```json gate
{
  "plain": {
    "done": "我把設計拆成 27 份分組計畫，共 67 個 task，派 27 個 reviewer 逐份審，再派 planner 補了 21 處缺口。",
    "result": "索引的 lint 是 clean；手機頁原本把計數欄叫 counts，跟 Pane 的 summary 對不上，現在已經改成一致。",
    "decide": "你要決定現在進 build，或先替舊頁 11 項沒有組的功能補組，因為 X 刪掉舊頁之後它們就不見了。",
    "risk": "station-ui 沒有 node_modules，所以沒有人跑過 vitest 或 tsc；67 個 task 都派 opus high，所以 build 花費高。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這 27 組、67 個 task 進 build 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "批准計畫並開始 build，之後每站照 Recommended 自動回答；11 項缺組功能會隨舊頁消失。同時核准刪除這 282 個檔： `hooks/pane-band.ts tests/pane-band.test.js tests/band-0108.test.js tests/station-module-lists.test.js tests/station-modules.test.js tests/station-focus-shell-load.test.js assets/station/board-edit.css assets/station/board-edit.js assets/station/chart.js assets/station/dash.js assets/station/days-page.css assets/station/days-page.js assets/station/detail-html.js assets/station/diagram.css assets/station/diagram.js assets/station/dispatch-table.js assets/station/docs-page.css assets/station/docs-page.js assets/station/float.js assets/station/fmt.js assets/station/focus-page.js assets/station/gate-frame.css assets/station/gate-frame.js assets/station/gate-tab.js assets/station/i18n.js assets/station/index.html assets/station/list-page.js assets/station/list-state.js assets/station/live-page.css assets/station/live-page.js assets/station/mobile.css assets/station/mobile.js assets/station/nav.js assets/station/project-page.css assets/station/project-page.js assets/station/projects-page.css assets/station/projects-page.js assets/station/remote-card.js assets/station/search.js assets/station/session-body.js assets/station/session-dispatch.css assets/station/session-dispatch.js assets/station/session-page.css assets/station/session-page.js assets/station/session-talk.css assets/station/session-talk.js assets/station/sessions-page.css assets/station/sessions-page.js assets/station/settings-detail.css assets/station/settings-detail.js assets/station/settings-page.css assets/station/settings-page.js assets/station/settings-steps.css assets/station/settings-steps.js assets/station/spend-kinds.js assets/station/spend-panel.js assets/station/spend-range.js assets/station/spend-talk.js assets/station/station.js assets/station/sw.js assets/station/talk-acts.js assets/station/tip.css assets/station/tip.js assets/station/weekly-page.css assets/station/weekly-page.js tests/board-edit-client.test.js tests/board-edit-drill.test.js tests/board-edit-legend.test.js tests/board-edit-loop.test.js tests/diagram-drill.test.js tests/focus-board.test.js tests/gate-frame-css.test.js tests/gate-frame-phone-css.test.js tests/gate-frame-phone.test.js tests/gate-frame-stem.test.js tests/gate-frame-steps.test.js tests/ime-guard.test.js tests/mobile-away.test.js tests/mobile-cta-context.test.js tests/mobile-dom.js tests/mobile-spacing.test.js tests/notify-gone-settings.test.js tests/removed-tour-page.test.js tests/session-card-tab.test.js tests/station-account-absent.test.js tests/station-bell-header.test.js tests/station-board-link.test.js tests/station-boards-card.test.js tests/station-cards.test.js tests/station-claims-keep.test.js tests/station-contrast-faint.test.js tests/station-contrast-toggle.test.js tests/station-css-floor.test.js tests/station-days-module.test.js tests/station-days-scroll.test.js tests/station-days-tabs.test.js tests/station-dead-dash.test.js tests/station-dead-wizard.test.js tests/station-diagram-full.test.js tests/station-diagram-room.test.js tests/station-diagram.test.js tests/station-dispatch-peak.test.js tests/station-dispatch-redesign.test.js tests/station-dispatch-view.test.js tests/station-docs-page.test.js tests/station-effort.test.js tests/station-english-copy.test.js tests/station-estimated.test.js tests/station-float-box.test.js tests/station-float-drag.test.js tests/station-float-free.test.js tests/station-float-gone.test.js tests/station-float-read.test.js tests/station-float-scroll.test.js tests/station-float.test.js tests/station-focus-doc.test.js tests/station-focus-module.test.js tests/station-focus-page.test.js tests/station-focus-repaint.test.js tests/station-focus-ring-mobile.test.js tests/station-footer-version.test.js tests/station-gate-decisions.test.js tests/station-gate-donow.test.js tests/station-gate-frame-one.test.js tests/station-gate-frame.test.js tests/station-gate-free.test.js tests/station-gate-layout.test.js tests/station-gate-mark.test.js tests/station-gate-pick-style.test.js tests/station-gate-route.test.js tests/station-gate-send-render.test.js tests/station-gate-send.test.js tests/station-gate-tab.test.js tests/station-gate-talk.test.js tests/station-hdl-a.test.js tests/station-hdl-b.test.js tests/station-hdl-c.test.js tests/station-hdl-d.test.js tests/station-hdl-e.test.js tests/station-hdl-f.test.js tests/station-hdl-g.test.js tests/station-hdl-h.test.js tests/station-hdl-i.test.js tests/station-hdl-j.test.js tests/station-hdl-k.test.js tests/station-header.test.js tests/station-hide.test.js tests/station-home.test.js tests/station-i18n.test.js tests/station-intercepts-page.test.js tests/station-intercepts.test.js tests/station-keel-live.test.js tests/station-keel.test.js tests/station-kind-notes.test.js tests/station-kinds.test.js tests/station-kit.test.js tests/station-lang-menu.test.js tests/station-list-state.test.js tests/station-live-accounts.test.js tests/station-live-clear.test.js tests/station-live-fit.test.js tests/station-live-gone.test.js tests/station-live-redesign.test.js tests/station-live-subs.test.js tests/station-live-unregistered.test.js tests/station-live.test.js tests/station-mast.test.js tests/station-memo-static.test.js tests/station-mobile-account-ui.test.js tests/station-mobile-cards.test.js tests/station-mobile-compact-flow.test.js tests/station-mobile-compact-lists.test.js tests/station-mobile-diagram-marks.test.js tests/station-mobile-diagram.test.js tests/station-mobile-fallback-scan.test.js tests/station-mobile-gate-detail.test.js tests/station-mobile-gate-page.test.js tests/station-mobile-gate-plain.test.js tests/station-mobile-harness-turns.test.js tests/station-mobile-labels.test.js tests/station-mobile-machines.test.js tests/station-mobile-others.test.js tests/station-mobile-page.test.js tests/station-mobile-peer-links.test.js tests/station-mobile-peer-read.test.js tests/station-mobile-photos.test.js tests/station-mobile-polish.test.js tests/station-mobile-refresh.test.js tests/station-mobile-resize.test.js tests/station-mobile-rows.test.js tests/station-mobile-say-clear.test.js tests/station-mobile-send-disabled.test.js tests/station-mobile-sheet-fit.test.js tests/station-mobile-shell.test.js tests/station-mobile-shots-css.test.js tests/station-mobile-shots.test.js tests/station-mobile-skeleton.test.js tests/station-mobile-sources-list.test.js tests/station-mobile-touch.test.js tests/station-mobile-unreg.test.js tests/station-mod-chart.test.js tests/station-mod-dash.test.js tests/station-mod-detail-html.test.js tests/station-mod-dispatch-table.test.js tests/station-mod-float-live.test.js tests/station-mod-float.test.js tests/station-mod-fmt.test.js tests/station-mod-gate-tab.test.js tests/station-mod-list-page.test.js tests/station-mod-nav.test.js tests/station-mod-search.test.js tests/station-mod-session-body.test.js tests/station-module.js tests/station-moved.js tests/station-nav.test.js tests/station-pages.test.js tests/station-panel.test.js tests/station-pg-stale-error.test.js tests/station-plan-route.test.js tests/station-plan-tab.test.js tests/station-poll.test.js tests/station-probe.js tests/station-probe.test.js tests/station-project-redesign.test.js tests/station-projects-redesign.test.js tests/station-quota-chart.test.js tests/station-quota-tab.test.js tests/station-range-panel.test.js tests/station-range.test.js tests/station-record.test.js tests/station-redesign-routes.test.js tests/station-reflow-305.test.js tests/station-remote-card.test.js tests/station-remote-mount.test.js tests/station-repaint.test.js tests/station-routes-docs-settings.test.js tests/station-routes-only.test.js tests/station-seen.test.js tests/station-session-redesign.test.js tests/station-sessions-redesign.test.js tests/station-settings-agents-narrow.test.js tests/station-settings-detail-fit.test.js tests/station-settings-detail.test.js tests/station-settings-narrow.test.js tests/station-settings-quick.test.js tests/station-settings-scope.test.js tests/station-settings-steps.test.js tests/station-shell-size.test.js tests/station-shell.test.js tests/station-shells-fit.test.js tests/station-shells-fold.test.js tests/station-shells.test.js tests/station-skel.test.js tests/station-skeleton-body.test.js tests/station-skeleton-stalk.test.js tests/station-spend-page.test.js tests/station-spend-route.test.js tests/station-src.js tests/station-talk-acts-wire.test.js tests/station-talk-acts.test.js tests/station-talk-oldlist-act.test.js tests/station-talk-page.test.js tests/station-talk-redesign.test.js tests/station-talk-spend.test.js tests/station-talk-view.test.js tests/station-task-card.test.js tests/station-tip.test.js tests/station-today-intercepts.test.js tests/station-todo-cap-copy.test.js tests/station-todo-gap.test.js tests/station-todo-modal.test.js tests/station-todo-panel.test.js tests/station-token-usd.test.js tests/station-tune.test.js tests/station-turn-cost.test.js tests/station-unreadable-copy.test.js tests/station-view.test.js tests/station-waiting-desktop.test.js tests/station-waiting-mobile.test.js tests/station-weekly-mount.test.js tests/station-weekly-page.test.js tests/station-weekly-tap.test.js`"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "批准計畫並開始 build，之後每站的 gate 都停下來問你；刪檔照計畫跑，每一筆刪除仍會先問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan，替索引最後列的 11 項舊頁功能補組再進 build。你要求和舊頁功能對齊，選這個才做得到，但要多一輪 planner 與 reviewer。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，計畫檔原樣留著，之後回來再決定進 build 或補組。"
        }
      ]
    }
  ],
  "next": "回來時決定：照 27 組、67 個 task 進 build，或先替舊頁 11 項缺口補組。"
}
```
