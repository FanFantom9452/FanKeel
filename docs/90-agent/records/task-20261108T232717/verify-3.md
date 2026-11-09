結論：五項導覽邊界的修正成立，但對抗審查加上第二位審查者確認後，還有三條規則之間的矛盾沒有解決，因此這一輪建議退回 build。前兩輪抓到的都是「數量對、邊界或意思不對」的問題，這輪又找到同一類。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session c472c2a7-f73e-46e4-a800-2b6d353dfb42 --fast
suite.json（sha ceadb01be）：pass 7192, fail 12
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
1 reference that no longer resolves: docs/90-agent/plans/2026-11-09-saas-webapp-design-rules.md:208 links to design-guide.md [plan]
```

- 五項導覽修正（22f4cf92c）— held。saas.md:82 寫「超過五項用側欄、橫向列五項以內」，saas.md:192 同義，與 operate.md:34、:60 的上限 5 一致；repo 內已無「five or more」。測試 tests/design-rules-saas.test.js:30 起釘住這兩個說法。
- 快速套件 — 這輪是 7192 過、12 敗（你給的上一輪數字是 13 敗，suite.json 現在記 12）。我用測試名稱回查檔案：全部在你列出的五個檔案內（tests/quota.test.js、tests/sources-doc.test.js、station-live-head、station-live-maybe、station-waiting）。有兩個名稱同時也出現在 station-live-clear 與 station-live-subs 的測試檔，無法只靠名稱分辨是哪一個檔案失敗，所以「全在已知檔案」是依名稱判斷，不是依檔案。12 項名稱：the calibration is gone；every docs/ page that cites a sources.md report；\#/live opens with the film's head；a running lane leads with the glyph；the capsule count is a jump link；served: a stale row has its own /clear form；written file: the stale row prints the clear command；a click on the capsule scrolls the list；\#/live counts its gate rows from gateAt too；a lane lists the stage agent in flight；a lane with nothing running says the main session is working alone；\#/live gives a confirmed-live lane the subagent row。已知檔案以外：沒有。
- Draw 與 Review 逐對比較（84 對，八個小節：11、12、16、11、12、7、10、5）— 引用標籤每一對都相同，沒有標籤不符。讀者回報 13 對意思有落差，都是 Review 比 Draw 寬或窄（例如 saas.md:34 寫 3 到 5 步、最多 7，saas.md:144 只問「3-7 步」；saas.md:45 的字數門檻 Review 完全沒測）。這些是 Review 較弱，不是兩邊互相矛盾，所以不單獨退回；列為殘留風險，我沒有逐一開啟這 13 對的行號，只靠讀者回報。
- 突變測試 — 部分成立。刪掉 Review 中含 search 的兩行（saas.md:195-196，因為兩行都符合同一個 /search/i），測試 3 過變成 1 過 2 敗，其中「Review lacks /search/i」確實擋下。但同時失敗的還有「168 條」的總數斷言，所以只刪一行時主題檢查會因為另一行仍符合而不紅；主題檢查本身偏弱。檔案已還原（git diff --stat 為空）。第一次突變在 worktree 失敗，因該 worktree 的基底提交沒有這些檔案；第二次改在主樹進行，是我自己決定的偏離，因 worktree 無法執行。
- docs: docs/90-agent/plans/2026-11-09-saas-webapp-design-rules.md:208 連到 design-guide.md 已無法解析。這是 plan 頁，不是 docs/ 指南頁，也不是這輪改的，我沒有修。
- fixed here: 無（沒有派 fixer，沒有 commit 檔）。skills/fankeel-design/SKILL.md 我沒有編輯，也沒有碰另一個任務的修改。
- adversary: 三條已被第二位審查者（opus）確認的矛盾 → build：
  1. mobile-web.md:56 寫「snackbar 式安裝邀請顯示 5 到 7 秒」，:95 的審查問題也照此檢查；但 a11y.md:28 規定帶動作的 toast 要留到使用者關閉。照 :56 畫的稿會讓「安裝」按鈕 7 秒後消失，a11y 檢查就失敗。
  2. saas.md:226 問「所有 media query 只用 600、840、1200、1600 當邊界」，但 saas.md:120 和 :230 要求高度邊界 480 與 900。照 :230 加 `(max-height: 479px)` 就違反 :226。
  3. saas.md:82 與 :10 要求超過五項的導覽用側欄，saas.md:117 把 `compact` 交給 mobile-web.md，而 mobile-web.md:33、:75 只允許 2 到 5 項底部列且禁止只放在漢堡選單後，:35 的頂部列只容一個動作。六項以上的 SaaS 導覽在手機上沒有合法位置。
  被駁回的兩條：operate.md 與 saas.md 的內嵌動作數（範圍不同：每列 vs 每個畫面），以及步驟數 3 到 5 對 3-7（硬性範圍相同）。
  審查者沒有開子代理人逐字稿，「是否真的執行」一項未查；我對它引用的行號只抽讀了 a11y.md:28、mobile-web.md:56、saas.md:116-120、:226、:230、operate.md:35，與其說法相符。

reads:
skills/fankeel-design/rules/mobile-web.md — 第 33、35、56、61、75、95 行：安裝邀請時長與手機導覽
skills/fankeel-design/rules/a11y.md — 第 28 行：帶動作的 toast 不自動消失
skills/fankeel-design/rules/saas.md — 第 10、82、117、120、226、230 行：邊界矛盾
tests/design-rules-saas.test.js — 第 1 至 40 行：主題覆蓋與 168 條總數斷言

```json gate
{"questions":[{"header":"Verify→Build","question":"Verify -> Build | fankeel : 判斷 @janm_ux 三個 Claude 設計 skill，還有三條規則矛盾要修，退回 build？","options":[{"label":"Back to Build (Recommended)","description":"修三條已確認矛盾：安裝 snackbar 時長對 a11y、media query 邊界對高度邊界、六項以上導覽在手機上無處可放。"},{"label":"Stay in Verify","description":"留在 verify 再查一輪，例如補查 13 對 Draw/Review 意思落差或單行突變；目前沒有待辦。"},{"label":"Go to Land","description":"帶著三條已確認的規則矛盾直接收尾；快速套件 12 項失敗全在已知的 quota、sources-doc、station 系列測試。"},{"label":"暫停","description":"先停在這裡，之後再從 verify 接續；沒有未提交的修改。"}]}],"next":"判斷 @janm_ux 設計 skill：三條規則矛盾待 build 修，套件 12 敗皆無關。"}
```
