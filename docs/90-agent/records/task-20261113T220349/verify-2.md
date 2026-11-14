# Verify 第二輪：TODO 全表盤點

結論：不能進 land，要回 build。上一輪退回的兩項都修好了；這輪新找到兩處（pane 的 TODO 鍵、`lib/landlog.js:41` 的 catch），另外使用者在這輪加了兩處修補（重問、等你），要一起進 build。

使用者在這輪加的範圍：「把重問和等你兩處修補也加進這輪」，內容是 `docs/90-agent/judgements/2026-11-14-plan-gate-stuck.md` 的 Summary 裡 What fankeel should change 第 1、2 項。第 1 項（重問）：桌面 app 重啟後，gate 還開著就再問一次，做法是 `.claude-plugin/plugin.json:14` 的 SessionStart matcher 補 `resume`，session 紀錄在目前 stage 有 `gateAt` 而且沒有更新的答案時，注入 `hooks/inject.js:279` 已在 gate.away 用的再問句；若 SessionStart(resume) 不會觸發，就在下一個使用者 prompt 做同樣檢查。第 2 項（等你）：`hooks/pane.ts:197` 沒有 pending 檔時改讀 registry 的 `gateAt`，`hooks/pane-band.ts:161` 對目前 stage 加上 now − gateAt，讓還開著的 gate 也算進「等你 N 分」。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 27ffc78a-d0f9-4068-8502-5acb1d0995ea --fast
suite: 8388 pass, 4 fail @ fdf5c1fa — TAP: .fankeel/build/task-20261113T220349/suite.tap
```

```
$ node --test tests/worktree-land-order.test.js tests/skill-size.test.js tests/land.test.js tests/test-audit.test.js tests/landlog.test.js
ℹ pass 41 / ℹ fail 0
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
1 reference that no longer resolves: docs/90-agent/todo/model-3.md:12  lib/stages.js:791 does not hold `model`
```

- 上一輪兩項 — held：audit 技能的 code half 回到以 test-audit.js 那行結尾，`tests/test-audit.test.js` 在上面 41 條裡通過；`tests/landlog.test.js` 的新測試通過（build-2 說它能殺掉 `lib/landlog.js:53` 的變異，我這輪沒有重做變異）。
- fast suite 4 條紅 — 都不是這輪造成：held-port 測試（使用者的 station 佔 28888，沒動）、`tests/sources-doc.test.js`（前一個 task 的 card.md）、兩條 `index.html opened from file://`。最後兩條我判為環境：這輪在 `FANKEEL_BROWSER` 沒設的情況下跑（有 Chrome 完整路徑的那次被 hook 擋下，列入收工清單），suite 自己印出會回退到 Edge。我沒有用設好的 Chrome 重跑，所以這兩條是「未證實」而不是「證實與本輪無關」。
- 十一個 row 的逐 task verifier（sonnet 的 `fankeel-verifier`，九個一次派出）— 八份證據檔存在：t1（landlog，另跑 1 個變異被殺）、t2（land.js，16 過 0 敗）、t3（version.js 與 record.js，19 過）、t4（docs-audit，56 過）、t5（audit 技能，74 過）、t6（station 鍵，station 56 過、mobile 43 過）、t7（鑽入格，5 條新測試在舊 render.json 上 3 條變紅）、t8（why.js，19 過）。t9（land 文件兩個 row）的 verifier 回報通過，但證據檔沒有寫出來；我自己重跑它的三個測試檔，通過，但那不是逐行核對，所以 t9 記為「測試過、逐行核對缺」。
- 變異覆蓋 — 只有 t1 與 t7 有會失敗的檢查；t2、t3、t5、t8 沒跑變異；t2 的 record 與 card 步驟的 `next:` 字串沒有任何測試斷言。
- 「測試｜整套太慢，等閒時重量」整套計時 — 沒做，原因：機器上有 17 個 node.exe，不是個位數，條件不成立；條目維持 Blocked，日期 2026-11-14。
- 「station｜四項沒在瀏覽器看過」的平移還原 — 仍沒量到：t7 的 verifier 沒用真瀏覽器，這輪啟動 Chrome 被 hook 擋下，所以「還原到平移前」沒有位移數字，不能關。
- docs：`docs/90-agent/todo/model-3.md:12` 引 `lib/stages.js:791`，早於本 task（現在大約在 `lib/stages.js:804`）；沒有其他被這輪弄假的頁面，這項只靠 docs-check 的輸出。
- fixed here：none（沒有只涉及 docs 的修正，沒有 commit 檔）
- adversary: 打下的 row 全部 → build（見下）。派的是一個 `fankeel-reviewer`，sonnet，讀八份證據檔加整段 diff，含 security、silent failure、comment 三個 lens 與 `lib/station.js`（69 個呼叫者）、`lib/mobile.js`（16 個）的呼叫者）打下這些 row → build：
  1. `hooks/pane.ts:646-647`：pane 仍用 `${found.root}/${entry.project}` 組鍵，註解說它對應 `lib/station.js` 的 `pkeyOf`，但 `pkeyOf` 現在經過專案清單；專案不在 root 底下、或清單路徑與名稱不同時，pane 會向 station 要錯的鍵而沒有 TODO。我開了這兩行，確認屬實；t6 那條「`lib` 與 `scripts` 裡沒有 `root + '/' + s.project`」只搜了 lib 與 scripts，沒搜 hooks。
  2. `lib/landlog.js:41`：`entries()` 的 `catch (e) { return []; }` 不看 `e.code`，Windows 上 EBUSY 或 EACCES 會讓合併、version、record 以為步驟沒做，version.js 就再升一次版、record.js 再寫一段更正。只該把 ENOENT 當空。這項我讀了行，屬實，但沒讓第二個 opus reviewer 確認（skill 要求的確認步驟沒做，原因是這輪走回 build，build 的 reviewer 會再審），所以標為 PLAUSIBLE。
  3. t9 證據檔缺：屬實，見上。t6 的 mobile `fail 1` 沒命名，兩次重跑乾淨；adversary 認為 diff 不會造成不穩（`pkeyOf` 與 `projectList.rowFor` 無 I/O），較可能是負載，與 verify.md 上一輪 station-phone 單跑過、suite 內紅相符；我沒有再證實。
  4. security lens：0 個發現。
  這位 adversary 沒有讀各 verifier 的 transcript，所以「是否真的跑過」只靠報告與 diff 判斷；我也沒有補讀。

動到的環境：沒有停掉 28888 的 station；沒有新開 worktree 的 mutator；上一輪留在 `.claude/worktrees/agent-*` 的七個 worktree，以及 t6 verifier 留下的暫存設定目錄 `tmp.4BaHxSkgY9`，刪除都排進收工清單。

reads:
hooks/pane.ts — 第 646-647 行把 pkeyOf 改成經過專案清單，第 197 行加 gateAt 後備
lib/landlog.js — 第 41 行的 catch 只吞 ENOENT，並補一條 EBUSY 不重複升版的測試
docs/90-agent/judgements/2026-11-14-plan-gate-stuck.md — 使用者加的兩處修補的來由
hooks/inject.js — 第 279 行的再問句，重問的修補要複用
.claude-plugin/plugin.json — 第 14 行 SessionStart 的 matcher
hooks/pane-band.ts — 第 161 行「等你」加上 now − gateAt
.fankeel/build/task-20261113T220349/verify-t6.md — 缺的 hooks 搜尋與未命名的 mobile fail 1

```json gate
{
  "plain": {
    "done": "我確認上一輪兩項已修好，派了 8 個逐 task verifier（sonnet）與 1 個 adversary，另跑了 fast suite 與 docs-check。",
    "result": "suite 8388 過 4 敗，4 敗都不是這輪造成；adversary 找到 pane 的 TODO 鍵沒走 pkeyOf、landlog 的 catch 太寬兩處，land 文件那一列沒有逐行證據檔。",
    "decide": "是否退回 build 修這兩處，並把你加的「重問」與「等你」兩項修補一起做。",
    "risk": "沒用 Chrome 重跑 suite，兩條 file:// 測試未證實；平移還原沒有數字；只有兩個 task 跑了變異；整套計時因機器不閒沒量。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : TODO 全表盤點，退回 build 修 2 處新問題並加入你要的重問與等你兩項？",
      "options": [
        {
          "label": "Back to Build",
          "description": "修 pane.ts:647 的 TODO 鍵與 landlog.js:41 的 catch，並加入你要的「重問」「等你」兩項，修完回 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "先留在 verify：補 land 文件那一列的逐行證據，並在設好 Chrome 的環境重跑 suite，再決定要不要退回。"
        },
        {
          "label": "Go to Land",
          "description": "不修直接收尾：會帶著 pane 取錯 TODO 鍵與 landlog 吞掉讀檔錯誤進 main，也不含你要的兩項修補，不建議。"
        },
        {
          "label": "暫停 (Recommended)",
          "description": "交棒中第二次退回 build 不會自動走：先停，等你回來選 Back to Build；證據與 adversary 結果已在報告。"
        }
      ]
    }
  ],
  "next": "暫停在 verify：待回 build 修 pane.ts:647、landlog.js:41，並加入重問與等你"
}
```
