# Survey：TODO 全表盤點

fankeel map：2040 份 markdown，5 份 planned not built，505 份 retired，438 份 undeclared（HEAD d1db9b232）。這是盤點，沒有要新建東西，所以 survey.js 只掃了 `plain`、`explain` 兩個詞（為使用者指定的飄移頁）：`lib/plain.js`、`skills/fankeel-explain/SKILL.md`、`tests/plain.test.js` 都在，`source: git`，skipped 為 1 個超過大小上限與 1561 個沒有宣告樣式的檔（皆非本次範圍，只回報不派人讀）。

- do now：await-24；build-18；design-15；guard-14；render-5；render-6；station-90；station-91；station-92；task-4；why-1；stage-agents-10

entries: 50 listed, 50 in TODO

派了 5 位 `fankeel-reader`（sonnet），分讀 Ready、Blocked、Watch 與飄移頁，我另外親自打開 await.js:200、handoff.js:87-101、render.js 的 OPTIONS、plain.js:12、explain SKILL.md:18-21 核對過。部分 reader 的行號有幾行偏差（task.js、mobile.js、why.js 的引用），結論方向我沒逐條重開，計畫階段要重讀。

## Ready

- await-24：`scripts/await.js:200` 的 `PAGE_TAB` 仍沒有 verify、audit；do now
- build-18：`lib/handoff.js:87-101` 的檔名只有階段、輪次、組別，兩份計畫的 group 1 會撞檔；do now
- design-15：`lib/designtraits.js` 與 `scripts/design-traits.js` 的缺口仍在（rules md 與測試檔未驗）；do now
- guard-14：`hooks/guard.js:225-238` 的 Write/Edit 分支沒查預答時改 profile.json；do now
- guard-15：broad 比對已於 11-10 落地（commit 6d23a5cec、df5b68102），剩 git 讀取類指令被誤擋與改走 task.js 的取捨；needs the user
- land-16：要實走一次 fk/ worktree land，沒有這樣的任務可用；waiting on 下一個 bounded 以上任務進 land
- phone-qr-1：程式已落地（`assets/station/mobile.js` 的 jsQR 後備），只剩真機驗證；waiting on phone-qr-2
- phone-qr-2：要真的 iPhone 掃一次，session 內做不到；needs the user
- render-5：`scripts/render.js` 的 OPTIONS 沒有 session，會拒絕；do now
- render-6：`scripts/render.js` 兩個 spawnSync 各 120 秒，`--max` 計時器不準；do now（改動較大，一個 session 內可完成）
- station-90：`assets/station/gate-tab.js:255-278` 仍有未進字串表的英文字面；do now
- station-91：`lib/mobile.js` 的 `plainOf` 缺任一段就整塊不給，桌面版卻只濾掉缺的段；do now
- station-92：`.themebtn` 已有 44px 全域規則，但週報按鈕 `.wk-rng` 仍是 24px，要先用 `render --a11y` 在 305/412 量；do now
- task-4：`scripts/task.js` 的 `cmdIntends` 只讀第一個位置參數；do now
- verify-8：`after:` 第一個動到 alembic/versions 的任務，repo 裡沒有 alembic，也沒有 schema 視圖程式；waiting on 該任務
- why-1：`scripts/why.js` 在沒有 docs 樹時不說「沒掃的」；do now

## Needs a decision

- guard-13：`lib/guard.js:435` 放行名單含 docker、make、java、deno、bun、go 等能當啟動器的名稱，沒有釘住的測試；needs the user

## Blocked

七項逐一直接檢查，條件都沒成立，全部重蓋今天日期。

- audit-1：Trovara 的 docs.json 仍是舊 preset，使用者換新機器沒有證據；waiting on 其餘功能落地並換機器
- build-17：本機沒有 knip，最新記錄 6.44.2 未變；waiting on knip 認得 CJS 屬性存取
- chartroom-1：`lib/chartroom` 最近改動 11-08，上游 Chartroom 仍是 77bef70，沒有抽出跡象；waiting on 獨立拉出去
- docs-1：沒有任何本地證據顯示另一專案做完流程圖生成；waiting on 使用者在別專案做完
- foreign-1：沒有 foreign-week 報告，Trovara 0 個 session；waiting on 別的專案跑滿一週
- security-1：`F:/ymlab/sec-test` 最新 commit 仍是 2026-09-02；waiting on 共用漏洞清單
- test-19：現有 14 個 node.exe，未到個位數；waiting on 機器空下來再量整套三次

## Watch

沒有一項戳記超過 60 天（最早 11-07），所以沒有要問使用者留不留；事件是否發生，reader 查了 11-07 以後的 452 個 commit 與 11-08 至 11-10 的 records。

- agent-2：沒有 Agent Teams 變化；keep
- altitude-1：11-08 落地，其後約 16 則 record，沒記錄是否改過任何類別；needs the user
- await-15：keep
- away-5：keep
- away-6：keep
- design-2：不確定近來 gate／設定畫面任務算不算前端任務；needs the user（本輪沒有空位，下輪再問）
- entry-1：keep
- entry-4：keep
- explain-2：keep
- flaky-1：keep
- flaky-3：keep
- flaky-4：keep
- flaky-5：keep
- flaky-6：keep
- model-3：keep
- notify-3：keep
- pane-18：`tasks.list` 在 lib、hooks、scripts 都沒有；keep
- ponytail-1：keep
- render-2：keep
- stage-agents-10：沒有再發生，但內文「用 2.1.316 重跑」一步還沒做；do now
- survey-1：keep
- survey-2：keep
- test-1：keep
- test-14：keep
- test-8：沒有 VirtualAlloc、0xC0000409；keep
- tour-2：keep

## 飄移頁 skills/fankeel-explain/SKILL.md

結論：頁面沒有一句已變錯，但不完整。`last_verified` 是 2026-10-09，之後 `lib/plain.js` 動了四次（11020383d、c0240c111 的決策頁規則，d19ec43be 的 `stockOpeners`，86ca67d46 的四段 `plain` 區塊、60 欄子句上限、每子句最多兩個「的」）。SKILL.md:18-21 只提 160 欄與「用名字代替代碼」，寫「either limit」，現在 gate 還多了四段 `plain` 的檢查。我開了 plain.js:12 與 SKILL.md:18-21 確認；`docs/90-agent/reference/plain-language.md` 有沒有補到，reader 與我都沒開。建議計畫放一個文件任務：補上句子並重新 verify。

planned, not built: 5 份 design-intent 頁（清單在 map.md，與本次 TODO 無關）
not found: 無
unknown: plain-language.md 是否已涵蓋新規則；design-15 的 rules md 與測試檔；station-92 的 media 範圍
skipped: 1561 個無宣告樣式的檔與 1 個超大檔，非本次範圍，只回報
users: none — 本次是 TODO 盤點，不改前端畫面的角色；station-90/91/92 只是小修
considerations: stops=none; away=n; neighbours=none
class: bounded — 結果是「這 12 項已確認成立且可建的 TODO 與一頁飄移頁在這輪被處理」；都在既有流程內，路線由 patrol 帶入
route: unchanged

reads:
docs/90-agent/todo/guard-14.md — do now 的實作起點
docs/90-agent/todo/render-6.md — 改動最大的一項，先量範圍
docs/90-agent/todo/station-92.md — 先用 render --a11y 量再決定
scripts/task.js — task-4 的 cmdIntends
lib/handoff.js — build-18 的 commitPath 與呼叫端
skills/fankeel-explain/SKILL.md — 飄移頁，與 lib/plain.js 對照
lib/plain.js — 四段 plain 規則的來源

```json gate
{
  "plain": {
    "done": "我把 50 筆 TODO 逐筆查過，並對照了飄移的 fankeel-explain 頁。",
    "result": "12 筆已確認成立、本輪可動手，7 筆 Blocked 條件都還沒到，其餘 Watch 事件沒發生。",
    "decide": "請決定放行名單、預答比對、altitude 追蹤三筆怎麼處理，並確認要不要進計畫階段。",
    "risk": "reader 的部分行號有偏差，plain-language.md 與 nature 缺口的測試檔沒人開過，計畫階段要重讀。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，12 筆 do now 加飄移頁進計畫嗎？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "接受 class bounded，12 筆 do now 與 explain 頁補寫進計畫；Blocked 與 Watch 照本報告處理。"},
        {"label": "Stay in Survey", "description": "你想改 do now 的範圍，或要我重讀某幾筆再決定。"},
        {"label": "暫停", "description": "先停在這裡，什麼都不排，TODO 狀態不變。"}
      ],
      "multiSelect": false
    },
    {
      "header": "放行名單",
      "question": "launch 放行名單加寬需要釘住：名單含 docker、make、java 這類能當啟動器的名稱，要怎麼收？",
      "options": [
        {"label": "只釘被排除的名稱 (Recommended)", "description": "保留現有名單，加測試把不放行的名稱釘住，改動最小。"},
        {"label": "刪掉會啟動別的程式的", "description": "把 make、java、docker、deno、bun、go、cargo、kubectl、terraform、winget 退回硬停，較安全但常用指令會被擋。"},
        {"label": "縮成小名單加逐名測試", "description": "名單縮小，每個被禁名稱各一個測試，工作量最大。"}
      ],
      "multiSelect": false
    },
    {
      "header": "預答比對",
      "question": "預答改規則的比對可繞過：現在的比對還是字串比對，git 讀取指令會被誤擋，怎麼辦？",
      "options": [
        {"label": "字串比對加 git 讀取放行 (Recommended)", "description": "把 git diff、log、show、status 加進 PROFILE_READERS，小改動，仍是字串比對。"},
        {"label": "改在 task.js 寫入路徑檢查", "description": "照原條目提議，把檢查移進 profile 寫入路徑，較穩但要改 task.js。"},
        {"label": "先不動", "description": "11-10 的 broad 比對已擋住多數繞法，維持現狀。"}
      ],
      "multiSelect": false
    },
    {
      "header": "altitude",
      "question": "追蹤 altitude 幾行有沒有用：那幾行跑了約 16 則 record，有沒有改過任何類別或選擇？",
      "options": [
        {"label": "沒有，關掉追蹤 (Recommended)", "description": "沒有證據顯示它改過判斷，條目標完成。"},
        {"label": "有，需要保留", "description": "記下是哪一次，條目保持 watch，重新計數。"},
        {"label": "再觀察十個任務", "description": "維持 watch，戳記換成今天。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "TODO 全表盤點已完成，12 筆 do now 與 explain 頁待你確認進計畫"
}
```
