fankeel audit — task-20261127T211413 @ fk/dcd8776b (4ad7b41fc)

node <plugin>/scripts/docs-check.js
  3840 markdown files; 237 references that no longer resolve, 238 cited with no quote.
  Branch-caused drift (files this branch touched): profile-keys.md:35, subagents.md:640/646, station.md:386/552/611/617/618 — fixed in 4ad7b41fc.
  Remainder: on files this branch did not touch (scripts/station.js, Mobile.tsx, lib/mobile.js, lib/board.js …) — main moved since da80d83d1; pre-existing.
  subagents.md:646 quote-pairing (`LINK_RULE`/`REPORT_RULE` cited before their quotes) reads as moved on main too — format quirk, pre-existing.

node <plugin>/scripts/residue.js
  1 worktree already merged into fk/dcd8776b: .fankeel/worktrees/fa24b020 (fk/fa24b020)
  ignored: station-ui/node_modules/ 360.9M (junction from build round 2), .fankeel/build/ 19.7M
  11 empty directories under .fankeel/build/

knip --dependencies · deptry: neither installed.

node <plugin>/scripts/docs-audit.js --record
  58 source_of_truth entries resolve to no file (context); 1 directory with no reference doc (bench); 1 undeclared page. No drift/landed-plan/index defects named for this branch.

memory-check: no native memory for the worktree slug. input-check: nothing always-loaded in the worktree.
survey-miss: 4 — station-ui/src/components/GatePage.test.tsx, station-ui/src/v3/task/GatePage.tsx, station-ui/src/components/GatePage.css, station-ui/src/v3/task/gate.css

- lib/mdhtml.js:23 (inline) — alt text of an image can carry `<a href=…>` because LINK runs after IMG; an onerror attribute fires on the judgement page. Pre-existing at da80d83d1 lib/judgepage.js:40-52, moved by this branch; reportHtml (gate page) is inert.
- docs/90-agent/plans/2026-11-28-gate-report-e-inject.md:20,27, tests/gate-links.test.js:55 — stale wording, low; plan is a record.

adversary: defeated my "image rule has no control-character guard" row (not a hole: esc() runs first, img src never runs javascript:), and found the alt-text injection above instead.
routed: ready — render-17「圖片 alt｜可注入屬性」
clean: no guide/architecture/reference/skill page still says the controller prints the report path or text; no page keeps the old six-stage station.link default or「照樣印報告」.

```json gate
{
  "plain": {
    "done": "做了什麼：跑了 docs-check、residue、docs-audit、memory-check、input-check，派兩位 fixer 修引用行號，派一位 opus adversary 唯讀挑錯。",
    "result": "結果：本分支造成的 9 處引用行號已修，提交在 audit 的文件修正 commit；adversary 找到一個舊有的圖片 alt 注入洞，已開 TODO render-17。",
    "decide": "要你決定：照這份 audit 進 land 合併嗎？",
    "risk": "還沒驗過或有風險：alt 注入洞沒修（舊碼就有，gate 頁不受影響）；land 會清一個已合併的舊 worktree；land 也會清 node_modules junction；knip、deptry 沒裝。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : gate 報告渲染器與 Pane 進度條，照 audit 結論進 land？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "接受 audit：引用行號已修，alt 注入洞轉 TODO render-17（舊碼就有）；land 合併、清 worktree 與 junction、發版。"
        },
        {
          "label": "Stay in Audit",
          "description": "沒有懸而未決的 audit 問題；選這個代表你想在這個 task 裡就修 alt 注入洞，請在備註寫。"
        },
        {
          "label": "暫停 Audit",
          "description": "先停在這裡，next 設成「audit gate：照 audit 結論進 land」。"
        }
      ]
    }
  ],
  "next": "進 land：合併 fk/dcd8776b、清理、版本 minor bump、plugin update"
}
```
