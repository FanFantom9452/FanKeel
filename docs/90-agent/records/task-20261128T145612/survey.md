# Survey — TODO 寫成像 plan 任務，script 擋繞過

> fankeel map — 3907 markdown files, 51 planned, not built, 998 retired, 1356 undeclared（HEAD 4614ce324）

> fankeel survey — 4819 files, matching: todo.js, plantasks, negations, done_line
> source: git
> skipped: 3 over the size cap, 1739 with no pattern for their extension
> declarations: lib/todo.js:35 `DONE_LINE`、lib/upstream.js:128 `negations`、lib/plantasks.js:1027 `lint`

一句話需求（請確認）：TODO 條目要像 plan 任務一樣寫明「要做的、驗收、不算完成」，而且 `todo.js new` 和 `todo.js done` 要用程式擋下空話驗收、拿掉 `--from` 之類的繞法。改寫成結果：寫不清楚、或沒真的做完的 TODO，script 不讓它建立、也不讓它關閉。

- lib/todo.js:35 — `new` 只用 `DONE_LINE`（一行以「完成條件：」開頭）檢查 ready 和 decision 條目，這行寫什麼都過。cc080005b 加這條規則時，同時拿掉了 200 字的下限。
- scripts/todo.js:150-188 — `--from <判決>` 是選填。沒給 `--from` 就不跑 `negations`，所以 body 裡寫了判決路徑也照收。這就是主 session 剛才的繞法。tests/todo-from.test.js 本來就有不給 `--from` 的案例，可見選填是當初的設計。
- lib/upstream.js:16 — `NEGATION` 規則裡的「別」只排除少數前綴，所以「別人」「別家」都被當成否定句。lib/upstream.js:128-143 的 `negations` 掃判決的每一行，連使用者原話、表格和選項都掃。關鍵字取法則是：該行第一個「…」，或否定詞後面那一段，所以「不要看的」會抽出「看的」。拿 inject-8 實測，兩份判決分別誤抓 9 條和 21 條。docs/03-decisions/2026-11-24-handoff-upstream.md:30 已經把這個問題列為已知限制。
- scripts/upstream.js:94 — handoff-upstream 檢查也用 `negations`，所以改 `NEGATION` 會影響兩處。
- lib/todo.js:582 — `done` 只檢查 `--sha` 的格式是 7 到 40 位十六進位。它不查 commit 存不存在，不查 commit 碰了哪些檔，也不跑任何驗收。
- scripts/record.js:206-211 — `todo.js done` 那幾行是 land 的 `closeLines` 印出來的。所以 `done` 一旦要跑驗收，負擔會落在 land 站。
- lib/plantasks.js:1027 — plan 任務的 `lint()` 把每條違規 push 成一行字串，可以拿來當 TODO lint 的樣板。
- agents/fankeel-todo-writer.md:36 和 docs/90-agent/reference/todo.md:51 — 這兩處定義 TODO 格式，只寫「完成條件：<the test or check>」。
- 現有條目共 839 個檔：ready 10、decision 4、blocked 11、watch 44、done 770。done 之中有 517 條帶完成條件行，blocked 和 watch 的 55 條裡有 44 條帶。
- 14 條 ready 和 decision 的完成條件分成四類：
  - 能直接跑的指令：2 條（mod-2、test-30）。
  - 指令加上 reviewer 判定：1 條（pane-33）。
  - 點名了測試或檔案、但沒寫指令：6 條（await-30、away-16、build-23、render-16、render-17、suite-11）。
  - 空話或只靠使用者認可：5 條（hooks-4、pane-37、design-21、suite-12；init-5 只寫「以下四條都能失敗」，把內容指向下面的清單）。
- 主 tree 有三條未 commit 的條目：inject-8、inject-9、inject-10。它們已經有「要做的／完成條件」兩段，還沒有「不算完成」。inject-9 的完成條件寫「上限調低」，正好是新規則要擋的反方向繞法（調高上限）的對照例。survey 沒有動這三個檔。
- 歷史：查過的判決和決策裡，找不到「done 跑驗收」或「結構化驗收段」被否決過的紀錄。為什麼 `--from` 當初做成選填，git 也查不到原因。

- modules: lib/handoff.js — not checked
- modules: lib/phonetodos.js — not checked
- modules: lib/plain.js — not checked
- modules: lib/station.js — not checked
- modules: lib/taskcard.js — not checked
- modules: scripts/orient.js — not checked
- modules: scripts/record.js — touched — exports: parse, problems, foundItems, foundGaps, appendUnder, fileStageReport, fileClosing, homePattern, closeLines
- modules: scripts/station.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/todo-check.js — touched — exports: reasonChars, trackedIn, REREAD_DAYS, STALE_DAYS, SECTIONS, linksIn, entries, timings, width, mmdd, claimProblems, check, report, main
- modules: scripts/upgrade.js — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: lib/render.js — not checked
- modules: scripts/upstream.js — touched — exports: none（CLI；用 lib/upstream.js 的 negations）
- modules: docs/01-guide/development.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — touched — 照 record.js 印出的行跑 todo.js done
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — not checked
- modules: scripts/land.js — not checked
- modules: skills/fankeel-retro-all/SKILL.md — not checked
- modules: lib/detail.js — not checked
- modules: lib/gateboard.js — not checked
- modules: lib/planindex.js — not checked
- modules: lib/stages.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/suite.js — not checked
- modules: docs/01-guide/design.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked

planned, not built: none（沒有 design-intent 頁講 TODO 格式）
not found: none
unknown: 舊條目怎麼辦（只管新建、遷移、或 done 時才要求），由 design 決定；「使用者確認」要記在哪裡才能讓 script 核對，目前沒有地方存。
skipped: 1739 個沒有宣告規則的檔（json、md 等），這次的詞都落在 js 裡，所以沒有另外派人讀；3 個超過大小上限的檔，同樣沒讀。
users: none — 這次改的是 CLI 和 TODO 格式，沒有畫面
scale: none — no screen
considerations: stops=none; away=n; neighbours=上面的 modules 行
branch: fk/f04f976c
class: architectural — 這次改的是 `todo.js new/done` 這個介面和 TODO 格式，todo-writer、land 的 record.js 和 scripts/upstream.js 都依賴它們，也會影響 839 個既有條目。
route: 已從 bounded 升為 survey → design → plan → build → verify → audit → land（task.js route）

reads:
scripts/todo.js — new 和 done 的檢查都在 110-205 行
lib/todo.js — DONE_LINE（35 行）與 close（563-605 行）
lib/upstream.js — NEGATION、keywordOf、negations 的誤抓來源（16-143 行）
lib/plantasks.js — lint()（1027 行起）是驗收 lint 的樣板
docs/03-decisions/2026-11-24-handoff-upstream.md — --from 的原意與已知限制
docs/90-agent/reference/todo.md — TODO 格式定義
agents/fankeel-todo-writer.md — 寫 TODO 的 agent 範本
scripts/record.js — closeLines，land 怎麼呼叫 done

```json gate
{
  "plain": {
    "done": "我讀了 todo.js 的 new 和 done、negations 和 14 條待做條目，也把任務升成 architectural 七站。",
    "result": "new 只認「完成條件：」這幾個字，所以拿掉 --from 就能繞過；done 只看 sha 長得像不像，不跑驗收；14 條裡只有 2 條寫了能跑的指令。",
    "decide": "你要確認一句話需求，也要同意走七站，因為這次改的 todo.js 有 land 和 todo-writer 在用。",
    "risk": "改 NEGATION 也會改到 handoff-upstream 檢查；舊條目要不要遷移還沒決定；--from 當初為何選填，git 查不到。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 驗收用 script 擋繞過，需求與七站路線可以嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "同意需求與七站：寫不清楚、沒做完的 TODO 不能建立也不能關閉；design 定三段格式、new/done 檢查與舊條目處理。"
        },
        {
          "label": "Stay in Survey",
          "description": "選這個就留在 survey，改需求那一句或路線。例如你要先限定只管新建的 TODO，或只走 bounded 五站。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，什麼都不改；三條未 commit 的注入分段條目留在原處。"
        }
      ]
    }
  ],
  "next": "回來時從 design 開始：定 TODO 三段格式與 new/done 的檢查，先決定舊條目怎麼處理。"
}
```
