# Audit — 從 PM 視角重設 station

結論：這枝讓一頁說明漏了東西：參考頁 station.md 沒列新的四條 v3 路由，已補上並提交（1c8c78eed）。三筆新 TODO 的內文太薄，也已補齊（563ee1d2e）。其餘 docs-check 的 moved 都早於這枝。

```
$ node scripts/docs-check.js
3893 markdown files · 191 moved/gone 行（全庫）· 這枝改過的頁只有 docs/02-architecture/users.md、docs/90-agent/reference/documents.md 兩頁有 moved，
adversary 逐筆對過 merge-base：都引用不在範圍內的檔（hooks/pane-status.ts、hooks/pane-svg.ts、scripts/docs-audit.js），起點就是紅的。
修後 station.md:1065-1068 與 docs-24/25 不再出現在 moved 清單。
```

```
$ node scripts/residue.js
1 spent agent branch has no worktree … worktree-agent-aba3b1cf8fc3c5fcc
5 ignored paths carry weight (station-ui/node_modules 396.4M, .fankeel/build 70.1M …)
4 directories hold no files at any depth (.fankeel/build/… 底下，ignored)
```

knip · deptry：沒跑。這枝沒有新增 dependency。

```
$ node scripts/docs-audit.js --since 14
48 reference documents have fallen behind the code they describe …（全庫）
其中因這枝而落後的：subagents.md、fankeel-brain.md、fankeel-implementer.md、collisions.md、rationale-build.md、tailscale-setup.md、station.md
1 directory has no reference document: bench
```

survey-miss: 0

- docs/90-agent/reference/station.md:1061-1064 — v3 路由清單沒列 /tasks、/threads、/s/<id>/thread、/s/<id>/report?stage=。已修：1065-1068 補上，每條都附 path:line。
- docs/90-agent/todo/docs-24.md:4,8 — 引用 users.md:34-36，實際已移到 :33-35。已修。
- docs/90-agent/todo/docs-25.md — 漏了 report 路由。已修。
- docs/90-agent/todo/station-123.md、station-124.md、station-122.md（原 119、120，land 時因 main 另有同號條目改號） — todo-check 報 thin body。已修。

adversary: 讀了 subagents.md、fankeel-brain.md、fankeel-implementer.md、collisions.md、rationale-build.md、tailscale-setup.md、docs/01-guide/station.md、users.md、documents.md。推翻一項：station.md 漏列路由。另有 docs-24 的行號錯誤。
routed: users.md 起點就有的 moved — TODO「`users.md`｜行號引用位移」（state ready）
clean: subagents.md、fankeel-brain.md、fankeel-implementer.md、collisions.md、rationale-build.md、tailscale-setup.md、docs/01-guide/station.md — 全都只是比程式舊，內容仍然正確。
not checked: lib/remote.js 的 tailnet 政策會不會放行新的 /station/v3/* 路由（該檔不在範圍內）。

found:

```json gate
{
  "plain": {
    "done": "我跑了 docs-check、residue、docs-audit、survey-miss，派一個 opus adversary 對這枝動過的九頁，再派三個 fixer 修文件與 TODO。",
    "result": "只有 station.md 漏列四條新 v3 路由，已補；docs-24/25 行號與三筆 TODO 薄內文也已修，兩個 commit。",
    "decide": "是否進 land。",
    "risk": "一條用完的 agent 分支要刪（刪除排進收工清單）；land 時 render.json、app.js、station.md 會和 main 上 html 報告渲染器那個 commit 衝突；lib/remote.js 是否放行新路由沒查。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : PM 視角 station，文件已補齊，是否進 land？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land：接受上面四項修正（兩個 docs commit：補 v3 路由、補 TODO 內文），其餘 moved 早於這枝；land 時合併 main 並解 render.json 等三檔的衝突。"
        },
        {
          "label": "Stay in Audit",
          "description": "沒有待決的事：只在你要先查 lib/remote.js 是否放行新路由時選。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，next 設為「進 land，先解 main 衝突」，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 land：git merge main，解 render.json、app.js、station.md 的衝突，跑 suite，再發版。"
}
```
