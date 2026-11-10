# Design — task-20261110T080238（bounded，交接自 cc362cec）

做法：所有「找 bucket／找專案根／找 registry 根」的地方各收斂成一個函式，找不到宣告時照寫但印一行實際位置與該加的 docs.json 列；land 的第三個值 `cited` 由 archive.js 新增的唯讀 `refs` 子指令分類後執行刪／封存／升格。

| # | file | change | dispatch |
|---|---|---|---|
| 1 | lib/docs.js | 新增 `bucketFor(projectRoot, kind)`（kind = records、judgements）：宣告了回宣告路徑；沒宣告時依樹的形狀決定——`detect()` 為 audience 用 `docs/90-agent/<kind>`，其他（phased、flat、無 docs.json）用 `docs/<kind>`——並回傳 `{ rel, declared:false, row }`，`row` 是該補進 docs.json 的那一列（role `report`） | implementer, sonnet |
| 1 | scripts/record.js、scripts/judge.js、lib/askhuman.js、lib/taskcard.js、lib/weekly-collect.js | 改用 `bucketFor`；寫入端（record.js 的月檔、sessions、站報告；judge.js record）在 `declared:false` 時每次印一行 `records: wrote <rel> — not declared; add {…} to .fankeel/docs.json`；只讀的 askhuman、taskcard、weekly-collect 不印 | 同上 |
| 2 | lib/docs.js `projectRootsFor` | 絕對路徑在 registry 根之下 → 換成相對路徑；不在根下或目錄不存在 → 回呼 `onWarn('project <given> not found/outside <root>; using <root>')`，不再默默 `add(null)`。比對整段相對路徑，不只第一段（舊紀錄的 claim 恢復路徑保留） | 同上 |
| 2 | scripts/judge.js、scripts/record.js | 傳入 `onWarn` 印到輸出；給了 `--project` 卻沒採用時明說 | 同上 |
| 3 | lib/registry.js | `rootFor(payload)` 收 `payload.session`：從 cwd 找到的根底下沒有這個 session 的檔，而 `<configDir>/fankeel/roots.json` 列出的根恰有一個有 → 用那一個，並印一行 `registry: <id> lives under <X>, not <cwd root>`。task.js、record.js、judge.js、context.js 這幾個帶 `--session` 的入口把 session 傳進去 | implementer, sonnet |
| 4 | lib/onboard.js、scripts/onboard.js | `--full` 加三項 fail 檢查：宣告了但目錄不存在的 bucket；records／judgements 的未宣告目錄在磁碟上（`bucketFor` 的 `declared:false` 且目錄存在）；README 樹（`map.layoutBlock` 的行）沒列的頂層 git 追蹤項。文件 bucket 內的非 markdown 追蹤檔只列為 info、不 fail | implementer, sonnet |
| 5 | scripts/docs-move.js、skills/fankeel-audit/SKILL.md | 新增 `--bucket <from>=<to>`：preset 不變，只搬一個 bucket 並改寫 docs.json 那一列；audit skill 補一段用法與「bucket 由誰改」 | implementer, sonnet |
| 6 | lib/todo.js、scripts/todo-check.js | `COMPLETIONS_PAGE` 改成 `completionsPage(root)`：docs.json 的 `completions` 欄位，沒有就用現值 | implementer, sonnet |
| 7 | scripts/archive.js | 新增唯讀 `refs <page>...`：用 `git grep -n -F` 找引用，排除 archive 桶、role report 的頁、頁本身與它的 `-design.md`；每頁印類別 `promote`（程式或 reference 頁引用）／`archive`（只有 decision、todo、plan 引用）／`delete`（無），以及每筆 `path:line`。新增 `--cited`：依類別 `git mv` 或 `git rm`，`promote` 另列一份「該升成正式頁」。每次搬完都印出仍寫著舊路徑的每一行（文件與程式都查） | implementer, sonnet |
| 7 | lib/profile.js、lib/stages.js、lib/stage-registry.js、skills/fankeel-land/SKILL.md、assets/station/settings-steps.js、assets/station/settings-page.js | `land.archivePlan` 值加 `cited`；stages.js 加 `when: land.archivePlan=cited` 一條規則（跑 `archive.js --cited`，把 promote 清單放進 gate）；true、false 行為不變 | implementer, sonnet |
| 7 | docs/01-guide/profile.md、assets/station/settings-steps.js | 只改文字、不改行為：預設寫「未設（先問）」；false 寫「收尾時先問再封存」 | fixer |
| 8 | skills/fankeel-audit/SKILL.md | sweep 表加一列：archive 桶內引用已歸零的頁（`archive.js refs` 印 `delete` 的那些），只列出，不刪 | fixer |
| 9 | docs/90-agent/reference/registry.md、documents.md | 補 `bucketFor` 的 fallback 規則、`roots.json` 回退與 `cited` | fixer |

proves it done：brief 的成功條件 1–9 各一個新測試，其中 1、4、7 在修改前必須是紅的；另加一個測試：session 檔只在 roots.json 列的另一根時，`task.js show --session` 從 cwd 根找得到它並印出那一行。條件 10 是跑全套，條件 11 是在 verify 對 Trovara 做唯讀驗收。

against the map：docs/90-agent/reference/registry.md（registry 根）與 documents.md（bucket）描述的是現況，兩頁要隨本改動更新，已列在第 9 列；其他頁沒有衝突。

unverified：已確認本機 `roots.json` 列出 `F:\ymlab\fankeel`（第 31 行）。沒查的是：一個根第一次被 hook 用到時，是不是當下就寫進 roots.json。如果要等 station 跑過才寫進去，第一個 session 的 `task.js start` 仍會分裂。

spec：在 chat，交接檔即本頁。

不畫 mockup：唯一碰到畫面的是設定頁兩行文字，沒有版面變更。
不加 plan 站：上一站規則說「互不相干的列要加 plan」，brief 明寫跳過 plan、由 design 的檔案表直接進 build。這裡依 brief，因為那是使用者的決定；build 會照本表把各列分派給不同的 implementer 並行。

```json gate
{
  "plain": {
    "done": "讀了 docs.js、record.js、judge.js、registry.js、archive.js、todo.js、map.js 的相關段落，定出一個做法與 9 組改動。",
    "result": "bucket 與專案根的退路改成照寫但每次出聲；registry 分裂靠 roots.json 找回 session 所在的根；land 新增 cited 值，由 archive.js refs 分類後刪、封存或升格。",
    "decide": "是否照這個做法與檔案表進入 build。",
    "risk": "roots.json 已列出原 session 的根；但一個新根是不是在第一次用到時就寫進 roots.json，還沒查。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel-dist : 9 組改動、cited 新值、roots.json 回退，照這個做法開工？",
      "options": [
        {"label": "Go to Build (Recommended)", "description": "核准 design.md 的 9 組改動：退路照寫但出聲、絕對路徑可解析、roots.json 找回 registry、cited 由 archive.js refs 分類。"},
        {"label": "Stay in Design", "description": "未決：沒宣告時 phased／flat 落在 docs/records，你若要別的位置或改成拒寫，在這裡改。"},
        {"label": "暫停", "description": "next 設為「design 待核准：design.md 的 9 組改動」，先停在這裡。"}
      ]
    }
  ]
}
```
