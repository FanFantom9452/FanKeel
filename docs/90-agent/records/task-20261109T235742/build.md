# Build 收尾：TODO 全表盤點（七組）

- assets/station/mobile.css +1/-1 — `.m-gp` 的 margin 由 6px 改 8px，回到 4px 格線
- tests/todo-plain-rule.test.js +3/-3 — 測試跟上「少於 200 字是 thin body 警告」的新寫法
- skills/*/SKILL.md、docs/90-agent/reference/{collisions,station,subagents}.md、docs/90-agent/todo/test-1.md — `docs-moved.js` 重寫位移一行的行號引用
- docs/90-agent/todo/ (new) — 十筆 TODO：預答規則可被代理改寫、profile 讀取失敗時硬停失效、launch 名單加寬、gate 頁英文字面、手機 plain 缺段、await 的 PAGE_TAB、週報按鈕、group-1 共用 commit 檔、intends 只收一份 plan、render.js 拒絕 --session

done: 七份計畫全部完成（a 4 of 4、b 6 of 6、c 3 of 3、d 2 of 2、e 1 of 1、g 8 of 8、h 3 of 3）
docs-check: 位移的行號引用已修；仍有 8 筆未動（profile.md:76、collisions.md:182/:200、subagents.md:602、model-3.md:12、fankeel-survey/SKILL.md:345 為 `docs-moved` 無法自動修的引用，另有 station.md:38 句子過長），我沒有確認它們是否早於這次 build
deferred: 見上方十筆 TODO

## 做了什麼
- 快速套件在 `03b970a6` 跑出 7381 通過、5 失敗。其中四個是這次 build 造成的並已修（手機間距、兩個 TODO 文字規則測試、docs-check 行號），修後各自重跑通過；我沒有重跑整個套件。
- 第五個失敗是 `the wait ends, exit 0, once the holder stands down mid-wait`，單獨重跑兩次都通過，疑似受並行負載影響，未查明原因。
- 已知的 `tests/inject-machine.test.js:77`、`render-expect`、`render-stress` 紅燈在這次 build 之前就紅，未處理。
- 整枝審查（一位 reviewer，範圍 `4e7f155e4..ef70f6a44`）回了六點，已逐一開檔確認前兩點的程式行：（1）`lib/guard.js:653-676` 的 `preanswer.rules` 來自專案 profile，代理在使用者不在時可先改規則再放行硬停，這是安全上要決定的事；（2）`hooks/guard.js:164-168` 讀 profile 失敗時 `hit` 為 null，硬停失效。其餘四點記為 TODO。審查沒有深讀 title、TODO 規則、mutation sampler 三組的 diff。
- 沒有做第二位 reviewer 的確認輪；這些發現都改記 TODO，沒有進修補輪。

reads:
- lib/guard.js — 653-676 行預答規則與硬停的判斷（安全相關的待決定）
- hooks/guard.js — 164-168 行讀 profile 失敗時的處理
- docs/90-agent/todo/guard-11.md — 需使用者決定的預答規則自改問題
- .fankeel/build/task-20261109T235742/suite.tap — 快速套件完整結果

```json gate
{
  "plain": {
    "done": "七份子計畫全部建完，並修掉四個由這次 build 造成的測試紅燈，再把十個遺留問題記成 TODO。",
    "result": "快速套件 7381 通過、5 失敗；四個已修並單獨重跑通過，一個等待測試單獨重跑兩次都通過。",
    "decide": "是否進 Verify；預答規則可被代理自行改寫這一點，要決定是現在補還是留作 TODO。",
    "risk": "我沒有在修完後重跑整個套件；整枝審查沒深讀三組的 diff；八筆 docs-check 發現未動，也未確認是否早於這次 build。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，七組已建完，要進 Verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進入 verify 重跑整個套件並做對抗審查；預答規則可被代理自改這點已記成「預答規則可被代理自行改寫」這筆待決定的 TODO，verify 時可一併看。"},
        {"label": "Stay in Build", "description": "留在 build：現在就把預答期間禁止改 preanswer.rules、以及 profile 讀取失敗仍套內建硬停這兩點補上，再進 verify。"},
        {"label": "暫停", "description": "先停在這裡，之後再接手；修好的檔案與十筆 TODO 都在工作樹裡，提交請求在 build-g29-commit.md。"}
      ]
    }
  ],
  "next": "七組已建完，快速套件修後未整體重跑；待提交 build-g29-commit.md 後進 Verify。"
}
```
