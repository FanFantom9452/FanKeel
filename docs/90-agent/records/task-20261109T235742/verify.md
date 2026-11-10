# Verify：TODO 全表盤點

結論：不能進 Land。快速套件重跑後有 1 個紅燈，而且是這次 build 造成的：build 收尾時新增的三筆 TODO 在 `description` 裡寫了程式路徑，`tests/source.test.js:228` 擋下。build 報告說「沒有重跑整個套件」，這正是漏掉的原因。另外兩個守門發現（預答規則自改、profile 讀取失敗）都是這次 build 新增的路徑，不是舊問題。

```
$ FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe" node F:/ymlab/fankeel-dist/scripts/suite.js --session d5f2863c-5018-46fd-97cc-986b32035bff --fast
suite: 7385 pass, 1 fail @ d4dc7896 — TAP: F:\ymlab\fankeel\.fankeel\build\task-20261109T235742\suite.tap
```

```
$ grep -nE "^not ok" .fankeel/build/task-20261109T235742/suite.tap
25135:not ok 4094 - no frontmatter key nothing reads carries a repository path
  (docs/90-agent/todo/await-24.md、guard-12.md、station-91.md 的 description 以路徑開頭；三筆都由 7d390500c 新增)
```

```
$ node --test tests/suite-halve-run.test.js
ℹ tests 4 / ℹ pass 4 / ℹ fail 0 / ℹ skipped 0
```
這四個 `@slow` 測試在 `--fast` 會被略過，我另外單跑，全過，所以對手審查員第 3 點（證據裡沒跑到）已補上，並未被推翻。

- 快速套件全綠 — did not hold（7385 pass、1 fail，紅燈由本次 build 新增的三筆 TODO 造成）
- 七份計畫的完成項 — held（對手審查員逐一讀過 a、c、d、e 的程式；b、g 的測試沒有逐一開；build 自己的整枝審查另有記錄）
- 預答規則可被代理自改（`lib/guard.js:640-676`）— 是這次 build 引入的回歸。基準 `4e7f155e4` 沒有使用者規則；`f601e3127` 新增 `preanswer.rules` 與 `allow`，`allowCovers` 在 allow 涵蓋所有命中片段時放行。代理在使用者不在時先 `task.js profile set preanswer.rules "allow push ."`（這條指令本身不含 git，不觸發硬停）再 push，就繞過。沒有測試。已記為 `docs/90-agent/todo/guard-11.md`，需要使用者決定。
- profile 讀取失敗（`hooks/guard.js:162-168`）— 也是這次 build 引入，但目前是潛在路徑，不是已重現的洞。基準的 try 區塊沒有 I/O，現在 `profileFor` 在同一個 try 裡，一旦丟例外 `hit` 為 null，硬停全關。我讀了 `lib/profile.js`：壞掉的 profile.json 由 `readOne` 吞掉，不會丟例外，所以內建硬停仍在；只有 `projectRootsFor` 這類東西丟例外才會失效。沒有測試固定任一結果。
- docs-check 發現是否早於這次 build — 九筆（build 說八筆，漏數一筆）。我把基準 `4e7f155e4` 用 `git archive` 展開跑同一個 docs-check：基準沒有這八筆（`profile.md:76`、`collisions.md:182/:200`、`subagents.md:602`、`model-3.md:12`、`fankeel-survey/SKILL.md:345`、`station.md:38` 句長），所以都是這次 build 位移行號或加長句子造成的。第九筆 `docs/90-agent/plans/2026-11-10-design-rules-by-nature.md:21`（`tests/design-traits-saas.test.js:29-32` 超出檔尾）屬於另一個未提交的計畫，與這次 build 無關。基準裡另有 10 筆 `gone`，是被 gitignore 的 `.fankeel` 檔在 archive 裡不存在，不算。
- render — held。`m-gate-plan` 與桌面 `f-gate-plan/verify/audit` 無 layout 與 a11y 發現；`m-home` 因 fixture 沒開，reviewer 失敗，我自己啟動 fixture 重拍，overflow/clipped/overlap 全空，a11y errors 空（該頁是列表，沒有 plain 段）。其餘六個 m-* cell 沒有重拍；`.m-gp` 只在 `assets/station/mobile.js` 與 `mobile.css` 各一處，只有 gate 頁用。小建議：第一個 `.m-gp` 緊貼琥珀色倒數列，可加幾 px 上緣。`f-gate`、`f-gate-shell` 各有 8 筆點擊目標偏小，沒有拍基準，無法說是否舊有。
- docs: 無新的「照原樣仍通過卻已失真」的頁面；上列九筆 docs-check 為既有掃描輸出，行號引用 8 筆屬 build 位移造成，要回 build 修。
- fixed here: 無（三筆 TODO 超過兩個檔，且要改 `description` 規則，歸 build）
- adversary: 預答規則自改無測試 → build 或使用者決定；profile 讀取失敗的 try 範圍太寬（讀規則應自己一個 try、失敗時用 `null` 規則）→ build；快速套件紅燈 → build。一位 reviewer（sonnet，read-only），未另派第二位確認者；它只回了待決定項，沒有被我推翻的列。

沒有檢查到的：對手審查員沒有逐一開 plan b、g 的測試，也沒開 `review-*.txt`；整個套件（含 `@slow`）沒有跑，land 會跑；`render.js` 沒有 `--session`。

reads:
- docs/90-agent/todo/await-24.md — 紅燈來源之一，description 以路徑開頭
- docs/90-agent/todo/guard-12.md — 紅燈來源之二
- docs/90-agent/todo/station-91.md — 紅燈來源之三
- tests/source.test.js:228 — 失敗的規則本身
- lib/guard.js — 640-676 行，預答規則與 allowCovers
- hooks/guard.js — 162-168 行，讀 profile 的 try 範圍
- docs/90-agent/todo/guard-11.md — 預答規則自改的待決定項
- .fankeel/build/task-20261109T235742/suite.tap — 這次重跑的完整結果

```json gate
{
  "plain": {
    "done": "我重跑整個快速套件、對基準版本跑 docs-check、單跑被略過的四個慢測試，並派一位對手審查員與一位畫面審查員。",
    "result": "套件 7385 通過、1 失敗；失敗是 build 收尾新增的三筆 TODO 的 description 寫了程式路徑；兩個守門發現都是這次 build 新增的路徑。",
    "decide": "是否退回 build：修三筆 TODO、把讀規則的 try 獨立；以及預答期間代理改 preanswer.rules 要不要硬停，這要你決定。",
    "risk": "預答規則自改沒有測試，目前可繞過硬停；plan b 與 g 的測試對手審查員沒逐一開；含 @slow 的整個套件沒跑。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : TODO 全表盤點，快速套件有 1 個紅燈，退回 build 修嗎？",
      "options": [
        {"label": "Back to Build (Recommended)", "description": "退回 build 修三筆 TODO 描述與讀規則的 try，並決定預答改規則要不要硬停；修完重跑整個套件。"},
        {"label": "Stay in Verify", "description": "留在 verify：先不退回，等你決定預答規則自改要補還是留作 TODO；紅燈仍在，不能進 land。"},
        {"label": "暫停", "description": "先停在這裡，之後再接手；報告在 verify.md，套件結果在 suite.tap，沒有任何提交請求。"}
      ]
    }
  ],
  "next": "快速套件 1 紅燈（三筆 TODO 描述含路徑），待退回 build 修；預答規則自改待決定。"
}
```
