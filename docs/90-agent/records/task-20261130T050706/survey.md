# Survey — 有 fankeel 任務的 session 自動打包完整對話

> fankeel map — F:\ymlab\fankeel\.fankeel\worktrees\dcde5e34\.fankeel\map.md
> 4157 markdown files, 74 planned, not built, 1063 retired, 1474 undeclared

> fankeel survey — 4920 files, matching: bundle, record.js, retro-all, record.js session, cleanupperioddays
> source: git
> skipped: 3 over the size cap, 1744 with no pattern for their extension

結論：打包功能已經有，缺的是「自動觸發」。現在只有使用者在收工時選 `匯出並回顧` 才會打包，而且打包指令要求先有完工紀錄，所以 down、暫停、ask 這三種停下點都包不了。

- scripts/record.js:286 — `record.js session`（把對話打包的指令）沒有完工紀錄（`mine.record`）就拒絕打包。
- scripts/record.js:290-312 — 打包會連同被接手的舊 session 一起包，檔名是 `<日期>-<id8>.jsonl.gz`，同一天重包會覆蓋。
- lib/bundle.js:16-42 — 主對話加上所有子代理對話全部讀進記憶體，再一次壓縮。
- scripts/task.js:1874-1896 — `task.js down`（使用者叫停任務）只有在 land 階段沒跑完時才寫完工紀錄，其他情況沒有紀錄。
- scripts/judge.js:420-434 — `judge.js open` 開的 ask 項目沒有任務名稱，也沒有紀錄。
- .claude-plugin/plugin.json:257-266 — session 結束時，`hooks/leave.js` 在背景執行，限時 60 秒，它已經會把整份對話讀一次。
- skills/fankeel-land/SKILL.md:321 — 收工後的 `--closed` 打包只寫在說明裡，沒有任何程式自動呼叫。
- scripts/record.js:339-358 — retro-all（跨多次對話的回顧）只讀 `.fankeel/bundles/` 和紀錄目錄下的 `sessions/`，所以自動包只要放在這兩處，retro-all 就讀得到。
- scripts/record.js:159 — 2 MB 以下才能進 git；現有 19 包共 143 MB，單包 1.2 到 31 MB，大多超過 2 MB。

- modules: scripts/land.js — not checked
- modules: agents/fankeel-todo-writer.md — not touched — 不碰打包
- modules: skills/fankeel-land/SKILL.md — touched — 收工的打包說明要改
- modules: skills/fankeel-retro-all/SKILL.md — touched — 清單來源可能多一種
- modules: lib/migrate-pack.js — not checked
- modules: scripts/cite-check.js — not touched — 只讀包內引句
- modules: scripts/conversation.js — not checked
- modules: scripts/migrate.js — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: agents/fankeel-brain.md — not touched — 不碰打包
- modules: agents/fankeel-judge.md — not touched — 不碰打包
- modules: agents/fankeel-render-reviewer.md — not touched — 不碰打包
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-design/direction.md — not touched — 畫面設計，不碰打包
- modules: skills/fankeel-design/mockup.md — not touched — 畫面設計，不碰打包
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not touched — 盤點流程不變
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked

planned, not built: none 跟這個題目有關的（map 列了 74 頁，沒逐頁對）
not found: cleanupPeriodDays 不在任何程式或設定檔裡，只出現在過去的判斷紀錄。
unknown: 打包一個 31 MB 的包要花多久沒量過；Desktop 刪掉 session 時會不會觸發 SessionEnd 沒查；最舊的對話檔是 10-11，已經 50 天，比預設 30 天清理期長，Claude Code 實際用什麼規則清檔沒查。
skipped: 1744 個沒有宣告樣式的檔（大多是 json 與設定檔）沒有逐一打開，這次不需要；3 個超過大小上限，跟題目無關。
users: none — 這次不畫也不改畫面
scale: none — no screen
considerations: stops=none; away=n; neighbours=none
branch: fk/dcde5e34
class: bounded — 結果是「每個開過 fankeel 任務的 session，停下時對話都已經自動存好」；打包流程已經在這個 repo 裡，只是補上自動觸發點和保存規則。
route: unchanged

reads:
scripts/record.js — exportSession 與 listBundles，打包和清單
lib/bundle.js — 打包的讀檔與壓縮方式
scripts/task.js — cmdDown 與 cmdAdopt，停下與接手
hooks/leave.js — session 結束時已在跑的背景工作
scripts/judge.js — ask 項目怎麼開
skills/fankeel-land/SKILL.md — 收工與匯出並回顧的現行說明
skills/fankeel-retro-all/SKILL.md — retro-all 讀哪些包

```json gate
{
  "plain": {
    "done": "我讀了打包程式、停下任務的各個指令和 session 結束時的背景工作，也量了現有包的大小。",
    "result": "打包功能已經有，但只在收工選匯出時才跑，而且沒有完工紀錄就拒絕，所以 down、暫停和 ask 都包不到。",
    "decide": "你要決定是否進入設計，在設計階段定下在哪些停下點自動打包、包放在哪、留多久。",
    "risk": "我沒量過打包大包要花多久，也沒查 Desktop 刪掉 session 時會不會觸發結束程序，所以背景的 60 秒限時可能不夠。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 有 fankeel 任務的 session 自動打包完整對話，可以進設計了嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "進設計後，我會定下收工、down、暫停、接手和 ask 哪些點自動打包，包放哪、留多久，並拿掉要先有完工紀錄的限制。"
        },
        {
          "label": "Stay in Survey",
          "description": "選這個，我會留在盤點，先實測打包一個 31 MB 的包要花多久，再查 Desktop 刪掉 session 時會不會觸發結束程序，然後再問一次。"
        },
        {
          "label": "暫停",
          "description": "選這個，任務會停在盤點，下次從設計自動打包的觸發點和保存規則接著做。"
        }
      ]
    }
  ],
  "next": "進設計：定自動打包的停下點、包的存放位置與保留期限，並拿掉要先有完工紀錄的限制"
}
```
