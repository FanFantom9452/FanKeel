# Verify — task-20261110T080238

結論：這一輪不能直接進 land。有四件已經證實的缺陷要回 build：最後一個提交讓一個新測試變紅、`docs-move.js --bucket` 會把 docs.json 的 `completions` 欄位洗掉、`moveBucket` 是沒人 import 的匯出（`every exported name is imported by something` 這個測試會點名它）、以及 land 的 SKILL 與 pipeline 文件還寫著舊的「封存前會問」說法。需求本身（成功條件 1、4、7、11）的證據是成立的。

```
$ node scripts/suite.js --session 45cc0745-3130-4a97-a208-9fa14e363356 --fast --root F:/ymlab
suite: 7343 pass, 29 fail @ 862fb192
```

29 敗中，28 敗與 build 報告相同的名單；多出的一敗是 `tests/archive-cited.test.js` 的「the settings step says false asks at land, and offers cited」，因為最後一個提交 862fb1926 把標籤改成「先留著，收尾再問封存」，測試卻仍在比對「收尾時先問再封存」。我單獨跑該檔：5 過 1 敗，就是這一條。

```
$ 在 git archive 解出的 f85af36 上複製五個新測試檔，各自跑
bucket-fallback 6 敗 2 過 / archive-cited 6 敗 0 過 / onboard-tree 4 敗 0 過 / registry-root-for-session 1 敗 3 過 / todo-completions-page 3 敗 0 過
```

```
$ node scripts/onboard.js --full --root F:/ymlab/SBIR/ProjectWorkspace/Trovara   (exit 1)
fail buckets-exist · declared but not on disk: docs/specs
fail tree-listing · README.md tree does not list: docker-compose.yml, route-registry.json
```

```
$ node scripts/archive.js --root .../Trovara refs docs/archive/*.md
31 頁：promote 6 / archive 6 / delete 19
```

- 成功條件 1、4 的新測試在修改前為紅 — held（條件 1：`phased … no records bucket` 在 f85af36 失敗；條件 4：`absolute project under the registry root` 失敗；失敗點是行為，不是缺檔）。
- 成功條件 7 的修改前為紅 — held，但 `--cited archives the cited…` 標了 `@slow`，快速套件從不執行它；我是單獨跑該檔才看到它過。
- 成功條件 11 — held：Trovara 的 onboard 多出 `docs/specs`（另多 tree-listing 與 info 列）；31 頁的類別與判決 2 的 31 列逐筆比對，6 promote、6 archive、19 delete，零差異。唯讀：只讀 Trovara，其 git status 中的修改時間早於本次執行。
- 條件 10（既有測試全過）— did not hold：上述新增的一敗；另 28 敗我只確認其中約 7 項是工作樹缺 `docs/90-agent/reports` 與 `docs/99-archive`（sparse checkout 排除，git 內有 511 與 1707 個追蹤檔）。其餘 21 項、包括 `inject-machine` 那一條是斷言錯誤而非 ENOENT，我沒能證明與本分支無關：把完整樹解出來（無 .git）跑快速套件得 7521 過、7 敗，但缺 .git 本身會讓 `source.test.js` 失敗，無法用來比對。
- 成功條件 2、5 — partly held：`projectRootsFor` 只在呼叫者傳 `onWarn` 時才出聲，目前只有 `scripts/record.js:139` 與 `scripts/judge.js:154` 傳；`scripts/task.js:840`、`suite.js:287`、`context.js:84`、`lib/profile.js:554`、`lib/render.js:626`、`lib/detail.js:459` 仍會默默退回 registry 根。
- docs: `docs/90-agent/reference/documents.md:480` 寫的預設頁 `todo-completions.md` 被 docs-check 判為 gone（本分支新增的行）；`skills/fankeel-land/SKILL.md:192-193` 仍寫「archivePlan 為 true 才不問」，未提 `cited`；`docs/02-architecture/pipeline.md:445-446` 仍寫兩個 `when` 條目，現在是三個。其餘 gone 皆指向缺的 reports 與 99-archive。
- fixed here: none（skills/ 與程式都屬 build；documents.md:480 與 pipeline.md 與程式修正同批處理）。
- 沿用的無障礙備註（render 審查者提出，使用者已接受視為原本就有）：`span.v9-cc` 對比 4.22:1、`button.v9-sb` 高 38px、`button.v9-cb` 點擊間距 0px。render.md 判決為 ship。
- adversary: 派了 `fankeel-reviewer`（sonnet）一位，我打開行號確認前兩項，結果如下：
  1. `lib/docs.js:149-190` 的 `normalise` 只留 preset、index、buckets、layout；`scripts/docs-move.js:226,240` 寫回時會刪掉 `completions` → build。
  2. `scripts/docs-move.js:301` 的 `moveBucket` 匯出沒人 import（grep 只見定義、:261 呼叫、匯出）→ `source.test.js` 的 orphan 檢查會點名；該測試被我歸入缺檔類，但缺檔會讓它在抵達檢查前就失敗，所以從未對本分支跑過 → build。
  3. `scripts/record.js:353,372,518`（retro、cross、export）寫未宣告路徑時不印「該加哪一列」 → build（build 報告已自承）。
  4. 條件 2、5 只部分成立（上列呼叫者） → build。
  5. 舊說法：`assets/station/settings-steps.js:76-77` 英文「Keep」與「Asked at land, then archived」沒跟著中文標籤改；`lib/stages.js:133-135` 的 `when` 註解未提 `key=value` → build。
  6. `lib/todo.js:176-179` 無效的 `completions`（絕對路徑或含 `..`）或 docs.json 解析失敗時，不留任何痕跡就回預設頁 → build。
  - 安全透鏡：無發現。

reads:
F:/ymlab/.fankeel/build/task-20261110T080238/verify.md — 本報告
lib/docs.js — normalise 洗掉 completions（:149-190）
scripts/docs-move.js — moveBucket 匯出（:301）
tests/archive-cited.test.js — 紅燈的設定頁測試
scripts/record.js — 三處寫入端缺 undeclaredLine（:353,372,518）
skills/fankeel-land/SKILL.md — :192-193 舊說法

```json gate
{
  "plain": {
    "done": "我跑了快速套件、在修改前的基底提交上跑了五個新測試檔、對 Trovara 做了唯讀驗收，並派一位 adversary 審證據。",
    "result": "快速套件 7343 過 29 敗，其中一敗是最後提交造成的真缺陷；條件 1、4、7、11 的證據成立，Trovara 的 31 頁分類與判決零差異。",
    "decide": "是否把已證實的缺陷送回 build：標籤測試、completions 欄位被 docs-move 洗掉、moveBucket 無人匯入、記錄寫入端缺提示、舊文件說法。",
    "risk": "28 敗中約 21 項我沒能證明與本分支無關；`--cited` 的決定性測試標 @slow，快速套件不跑；docs-check 與 render 的無障礙備註為原本就有。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel-dist : 已證實數項缺陷，是否送回 build 修正？",
      "options": [
        {"label": "Go to Land", "description": "直接進 land：會帶著一個紅燈測試、docs-move 洗掉 completions 欄位與一個匯出無人使用的函式一起合併，不建議。"},
        {"label": "Back to Build (Recommended)", "description": "回 build：修標籤測試、normalise 保留 completions、處理 moveBucket 匯出、補記錄寫入端提示與舊文件說法，再回 verify。"},
        {"label": "暫停", "description": "先停在這裡，缺陷清單留在 verify.md，尚未修正。"}
      ]
    }
  ],
  "next": "verify 發現缺陷：回 build 修標籤測試、completions 欄位、moveBucket 與舊文件說法"
}
```
