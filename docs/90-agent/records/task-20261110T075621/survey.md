fankeel map — 2051 markdown files, 5 planned, not built, 511 retired, 442 undeclared（HEAD f85af3690）
fankeel survey — 3929 files, matching: todo, patrol；source: git；skipped: 1 over the size cap, 1561 with no pattern for their extension

結論：39 條 TODO 逐條查過，有 3 條現在就能做（`do now`），其中 `station-91` 其實已在 c94c59ffa 修好，只差結案。沒有任何 Watch 條目蓋章滿 60 天（最舊 11-07），所以不必問要不要保留。

- do now：手機版 plain 缺段不顯示；預答改規則的比對可繞過；週報按鈕點擊範圍與間距

entries: 39 listed, 39 in TODO

## Ready

- guard-15 — 開 lib/guard.js:437-439 確認仍只有字串比對 `rulesEdit`，條目所列繞過寫法尚無測試；do now
- land-16 — 開 skills/fankeel-land/SKILL.md 與 git log，近期沒有 fk/ worktree 任務走過 land；waiting on 下一個 bounded 以上、開 worktree 的任務進 land（本次 patrol 沒開 worktree）
- phone-qr-1 — 讀條目：程式已在 158e47ef6、57f1da3cd 落地，只剩真機驗證，由 phone-qr-2 追；waiting on phone-qr-2
- phone-qr-2 — 沒有 iPhone，查不了；needs the user 拿真機掃一次
- station-91 — 開 lib/mobile.js:285-296，`plainOf` 已只丟掉空的那一段；git show c94c59ffa（今天 14:35）連 tests/station-mobile-gate-plain.test.js 一起改了；do now（只需 `todo.js done` 結案，不用再寫程式）
- station-92 — 開 assets/station/weekly-page.css，只有 `.wk-rng` 有 min-height:44px，`.themebtn` 在 assets/station/station.css:810 仍是 28px，條目所述未改；do now
- verify-8 — 條目 timing 是第一個動 alembic/versions 的 fankeel 任務，grep 這個 repo 沒有；waiting on Trovara 側的 alembic 任務與 gen_data_dictionary.py 的 --jsonl

## Needs a decision

（目前沒有 state 為 needs a decision 的條目。）

## Blocked

- audit-1 — 條件是新機器測試，仍未發生，不是程式問題；waiting on 使用者換到新機器，重蓋章
- build-17 — `npm view knip version` 現為 6.44.2，高於上次測的 6.41.0；我想用 npx 重跑 `--trace-export clearBadge`，被 auto mode 分類器擋下（執行外部下載的程式碼），所以沒重測；waiting on 有人在授權後重測 6.44.2
- chartroom-1 — 上游 F:/ymlab/Latex/production/Chartroom 的 HEAD 仍是 77bef70，沒動；waiting on 使用者說這份 chartroom 用得好、要獨立拉出去
- docs-1 — 使用者 10-05 決定等另一個專案做出流程圖生成，沒有新進展；waiting on 該專案
- foreign-1 — RH 的環境（clone、Lumos X、Remote X、Datapath、NAS 同步）我無從從這裡查；waiting on 使用者備妥 RH 並跑滿一週
- security-1 — F:/ymlab/sec-test 最後 commit 仍是 2026-09-02，沒有新的共用清單；沒查 GitHub 遠端；waiting on AI CODING SECURITY 定案
- test-19 — tasklist 現有 16 個 node.exe（含本 session 自己），條件要個位數；waiting on 機器閒下來，在主目錄量整套三次

## Watch

- agent-2 — 讀條目，事件（Agent Teams 變成每次派工可選）未發生；keep
- await-15 — 事件是閘門頁測試再紅，未發生；keep
- away-5 — 事件是有人在真實 auto mode 遇硬停；本 session 的 npx 被分類器擋下算一次 auto mode 攔截，但不是 lib/guard.js 的 decider 紀錄；keep
- away-6 — 五個前提未全成立，使用者也沒要開始；keep
- design-2 — 事件是下一個前端任務出現，未發生；keep
- entry-1 — 沒有第二個 host 的使用者或 issue；keep
- entry-4 — 條目記錄真 gate 標記 node 的第二步仍未做；keep
- explain-2 — 沒有發版展示需求；keep
- flaky-1 — 事件是整套測試再出現重跑不見的失敗，本次未跑整套；keep
- flaky-3 — 同上；keep
- flaky-4 — 同上；keep
- flaky-5 — 同上；keep
- flaky-6 — 同上；keep
- model-3 — 沒有 brain 來回次數偏高的紀錄；keep
- notify-3 — 使用者沒要求手機通知；keep
- pane-18 — `$.tasks.list()` 等新 API 未出現；keep
- ponytail-1 — 沒有 reviewer 難指認或解除安裝殘留事故；keep
- render-2 — 沒有渲染審查花費成瓶頸的紀錄；keep
- stage-agents-10 — no verdict 事件本次未見；keep
- survey-1 — 本 repo 無第十一種語言需求；keep
- survey-2 — 沒有大到 grep 找不到跨檔關係的專案；keep
- test-1 — 同整套失敗事件，未發生；keep
- test-8 — 事件是 VirtualAlloc failed 等再現，未發生；keep
- test-14 — 這兩個測試未再紅；keep
- tour-2 — 使用者沒提出要對外展示；keep

planned, not built: 5 頁（見 map.md 的 planned 區段，與本次 TODO 無關）
not found: none
unknown: build-17 的 knip 6.44.2 是否已認得 CJS namespace 取用（工具被擋，沒測）；phone-qr-2 需真機
skipped: 1561 個檔案沒有對應副檔名的 pattern（多為文件與資產），1 個超過大小上限；本任務只讀 docs/90-agent/todo 與條目所連的程式行，不受影響
users: none — 這次是 TODO 盤點，不改畫面角色；station-92 動畫面時再由後續站別處理
considerations: stops=none; away=n; neighbours=none
class: bounded — 做的是三條已有範圍的修正（一個測試補強、一個已修好的結案、一個 CSS 調整），都在現有流程內；結果句：「這三類問題不再出現」
route: unchanged（patrol 已是 survey,plan,build,verify,land）

reads:
docs/90-agent/todo/guard-15.md — 條目本文與完成條件
lib/guard.js — 約 416-440 行 preanswer 規則比對
docs/90-agent/todo/station-92.md — 週報按鈕條目
assets/station/station.css — 約 810 行 `.themebtn`
assets/station/weekly-page.css — 週報按鈕樣式
docs/90-agent/todo/station-91.md — 只需結案；對照 c94c59ffa

```json gate
{
  "plain": {
    "done": "我把 39 條 TODO 逐條查過：開了它們連到的程式行，讀了 git log，也比對了外部專案的現況。",
    "result": "3 條現在就能做：「手機版 plain 缺段不顯示」今天稍早已修好、只差結案，「預答改規則的比對可繞過」和「週報按鈕點擊範圍與間距」還沒做。其餘 7 條 Blocked 的等待條件都沒滿足，25 條 Watch 的事件都沒發生，沒有 Watch 蓋章超過 60 天。",
    "decide": "要不要照這個範圍進 Plan；另外 「在真的 iPhone 上驗證配對 QR」需要有人拿真的 iPhone 掃一次配對 QR。",
    "risk": "「knip unused exports 未開」的 knip 新版本我沒能重測，因為 npx 下載外部程式被 auto mode 擋下；「在別的專案跑一週」的 RH 環境我從這裡查不到。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，是否照 3 條 do now 進 Plan？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "進 Plan：結案已修好的手機 plain 缺段、補預答繞過測試、加大週報按鈕；其餘 36 條照上表處置，Blocked 重蓋章。"
        },
        {
          "label": "Stay in Survey",
          "description": "回頭改範圍，例如把「實走一次 worktree land」或「schema 視圖」也算進本輪，或要我重做某一條的查證。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後用 /fankeel 回到這份 survey.md 繼續。"
        }
      ]
    },
    {
      "header": "iPhone 驗證",
      "question": "這條 iPhone 驗證需要真的 iPhone 掃一次配對 QR，現在怎麼處理？",
      "multiSelect": false,
      "options": [
        {
          "label": "本輪不做 (Recommended)",
          "description": "維持 needs the user，等你手邊有 iPhone 再驗；「iPhone 掃配對 QR」也跟著維持開著，程式與單元測試已落地。"
        },
        {
          "label": "我現在驗",
          "description": "你拿 iPhone Safari 開手機頁掃電腦上的 QR，確認取景框、#/pair/<code> 與手動輸入 8 碼；回報結果後兩條一起結案。"
        }
      ]
    }
  ],
  "next": "照 3 條 do now 進 Plan，其餘 36 條維持原狀並重蓋 Blocked 的章；iPhone 驗證等真機。"
}
```
