# Audit — TODO 全表盤點 + station 版面重新設計

node scripts/docs-check.js
> Before fixing: 48 moved, 9 gone, 2 past-end, 1 orphan, 5 long-sentence, 13 bare-code, 1 decision-shape.
> After d2b732cd8..1f0492af6: 25 moved remain that docs-moved.js could not relocate (collisions.md, improvement-brief.md, profile-keys.md:17-64, registry.md, subagents.md, station.md). The gone, past-end, bare-code and decision-shape items all predate this task: older plans, decisions and todo pages.

node scripts/residue.js
> 1548 paths: leftover agent worktrees under .claude/worktrees (agent-aa4168f07c38ab352, bold-clarke-b6690a, nice-mendeleev-75b07b, …) and old .fankeel/build scratch. Nothing was deleted. Away mode queues deletions for 收工清單.

knip --dependencies · deptry
> knip is not installed (npx refused to fetch it); deptry is not installed.

node scripts/docs-audit.js
> 11 reference pages behind their code. 865 documents missing from docs/README.md, including this task's 16 untracked plans; land archives those.

Findings (adversary, worst first), all fixed in d2b732cd8 unless noted:
- docs/01-guide/tailscale-setup.md:69 — pairing from the /m 測站 sheet; it is now on desktop 設定 (Settings.tsx:231)
- docs/02-architecture/users.md:47 — the phone tabs 首頁/等你 and `open-gate`; they are now 現在/完成 and `open-session` → pinned gate
- docs/01-guide/profile.md:129-133 — left-nav 設定 and 詳細設定 `#/settings/detail`; the page is now the 偏好 gear `#/prefs`
- docs/01-guide/profile.md:69,112 + lib/profile.js:131 — the ui.lang globe; it is now the 介面語言 radio in 偏好
- docs/01-guide/profile.md:121 — a prose.md editor route that no longer exists
- docs/01-guide/profile.md:123 — a quota share on pages no longer drawn
- docs/90-agent/reference/profile-keys.md:73-74 — ui.panels and ui.files.mode said to have no reader; both are read and written
- docs/90-agent/reference/station.md:1229 × docs/01-guide/profile.md:131 — ten vs eleven quick-setup questions; the code (profile-setup.ts) has eleven
- docs/90-agent/reference/station.md:485,901,21 + docs/02-architecture/layout.md:108 — the static copy holds three files; 檔案/回顧 need the live station. The code gap is filed as station-114.
- docs/90-agent/reference/station.md:789 — the 回顧 period said to drive every tab; 週報/文件健康 are shared:false
- docs/02-architecture/users.md:13 — / said to serve plain HTML; both / and /v2 serve v2
- docs/01-guide/profile.md:53 + lib/profile.js:71 — 進行中頁 is now 現在
- docs/90-agent/reference/station.md:1136 — the remote refuse list was missing /station/files/write

found:
- 靜態副本與頁面指紋漏掉 editor/review bundle（lib/station.js:1488、:1519）— station-114

adversary: 13 stale claims across 7 pages. All fixed, plus one code gap filed as a TODO.
prompt lens: none
clean: SKILL.md station paragraph; docs/README.md 1-30; 02-architecture/pipeline.md
tests: 227 profile-, docs- and guide tests pass after the edits.

```json gate
{
  "plain": {
    "done": "我跑了 docs-check、residue、docs-audit，派一位 opus 審查員找舊描述，再派四個 fixer 改文件、一個寫 TODO。",
    "result": "13 處舊描述改好，分四個 docs 提交進 main，227 個相關測試全過；靜態副本缺 bundle 是程式問題，記成 TODO。",
    "decide": "要不要進 land；還有 25 個舊行號 docs-moved 搬不動，大多在這次沒動的頁。",
    "risk": "knip 與 deptry 沒裝所以沒跑；fixer 改的文字沒在真的站頁上對過；residue 的 1548 條殘留沒清。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : TODO 全表盤點 + station 版面重新設計，進 land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "認可這 13 處修正與 station-114 TODO，進 land 合併收尾；25 個舊行號與殘留清理列進收工清單。"
        },
        {
          "label": "Stay in Audit",
          "description": "先留在 audit，把 25 個 docs-moved 搬不動的舊行號逐一手改完再走。"
        },
        {
          "label": "暫停",
          "description": "停在 audit，next 設成「audit 完成，等進 land」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "audit 完成，等進 land"
}
```
