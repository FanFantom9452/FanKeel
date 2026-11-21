# 任務卡：TODO 全表盤點

總耗時：4h18m　拆出任務：無

## 要求

把 TODO 表上能現在做的 22 條一次盤點並做完

## 決定

- survey：Survey -> Plan | fankeel : TODO 全表盤點，20 條可以現在做的要進 plan 嗎？ → Go to Plan (Recommended)
- survey：station 版面重新設計已上線，「等版面重新設計任務」那條要怎麼收？ → 你列出還難用的地方 (Recommended)
- survey：檔案頁的程式碼語法色在深色底看不清，要用哪種配色？ → mockup給我看
- survey：設定鍵 ui.landing 存了但外殼不讀它，要怎麼處理？ → 刪掉這個鍵 (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，I 組與 render 審查未完成，要怎麼走？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，suite 剩 2 項因刪檔被擋的紅燈，怎麼走？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，suite 紅 10 項、I 組與 render 審查未做，要怎麼走？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，帶著已知缺口進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-21 | 24m | 14k tok | [survey.md](survey.md) |
| plan | 2026-11-21 | 1h43m | — | [plan.md](plan.md) |
| build | 2026-11-21 | 1h23m | 135k tok | [build.md](build.md) |
| verify | 2026-11-21 | 7m | 56k tok | [verify.md](verify.md) |
| build | 2026-11-21 | 12m | — | [build-2.md](build-2.md) |
| verify | 2026-11-21 | 17m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-21 | 12m | — | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 2843

## 攔截

- 共 84 次
- guard delete：21 次
- guard other：15 次
- guard read-only-agent：12 次
- budget other：11 次
- guard push：6 次
- wake-gate other：6 次
- gate preanswer：5 次
- guard controlled-stage：3 次
- guard launch：1 次
- guard merge：1 次
- guard rules：1 次
- guard stage-agents：1 次
- stop idle-stage：1 次

## Commit

- `0cd5c5483` fix: 派工分頁把交還過的 agent 算成完成 (station-110)
- `0ddf5cd1c` feat: Pane 讀出多組 build 的每組進度與花費 (pane-31)
- `4a9ce92d8` fix: 上傳與配對路由擋跨站請求 (station-112)
- `1d547baee` fix: station 靜態頁複製 editor 與 review 檔 (station-114)
- `4415f5ef5` feat: 工作頁加清掉鈕、未註冊分頁不落到空頁 (station-ui-20, station-ui-18)
- `3fe1aec91` fix: mockup auto 的說明改成仍問關卡 A (station-ui-14)
- `3b15f0f2f` chore: 刪掉沒人讀的 ui.landing 鍵
- `294b1093a` docs(build): 頁面任務交給渲染審查量尺的數字與自跑指令 (render-9)
- `d4ed3e981` docs(users): users.md 宣告 nature、Screens 與 /m 分頁；group brain 以 plan stem 命名審查檔 (station-ui-21)
- `8fdcc775d` feat: 檔案頁語法色深淺兩套 (station-ui-17)
- `73764e809` feat: Pane 畫出每組一列、總進度條與總計列 (pane-31)
- `4659629e3` fix: 手機寫 profile 只准白名單的鍵 (remote-1)
- `8314730f4` feat: 舊 quota 網址進花費頁、#/docs/prose 畫成寫作風格卡 (station-ui-18)
- `f38ee517a` feat: 檔案頁換行底色與 +/− 記號 (station-ui-17)
- `513332b37` fix: Pane 每組的錯誤各記一次、目錄掃描失敗也等重試窗 (pane-31)
- `8c61976bb` fix: station 靜態複製檔的 .gitignore 與過時註解、移除 ui.landing 殘留 (station-114)
- `1391f2972` fix: FileViewer 色票註解改成真的數字 (station-ui-17)
- `1af6e9086` fix: 手機 peer 可停 session、看變更檔 (station-111)
- `50cedfcb7` feat: 拿掉 App 的舊頁分支、測真的註冊頁並更新 station.md (station-ui-19, docs-21)
- `f34a2fdc8` feat: 手機 session 頁可停另一台電腦的 session、看它的變更檔 (station-111)
- `ad4ebf1bc` docs: PHONE_KEYS 註解改成真的範圍，註明 /prose 是刻意開放 (remote-1)
- `4ae6f342c` feat: 手機 session 頁加交還電腦鈕 (station-113)
- `b6d885849` docs: 舊頁註解與 station.md 的 legacy 句改成現況 (docs-21)
- `5ca14c6a9` test: 手機 session 頁 peer 的樹讀失敗、停止被拒、本機無 nonce 三個狀態 (station-111)
- `8c44f9d48` fix: app.css 不再掃到未追蹤的 render.html，重建 station-v2 bundle (station-ui-16, station-ui-19)
- `69d67510e` fix: render.json 的網址不寫死磁碟路徑 (render-10)
- `c00312451` fix: await 點名卡住的子 agent，兩份計畫的組報告各讀各的 (away-13, build-20)
- `4dc5217e4` feat: plan lint 列出會被擋的指令 (build-21)
- `19a34bb82` fix: 離開後子 agent 的硬停直接拒並排進收工清單 (away-13)
- `3c35e9bac` fix: await 的報告名測試真的會紅，最後一列超過 64 KB 也點得到名 (away-13, build-20)
- `d91425f5b` fix: plan lint 的指令樣式對齊 guard、遮引號與 heredoc、補測試並縮 plan skill (build-21)
- `92bd930c0` test: 跟上 build skill 行號、station 四頁外殼，TODO 計數測試略過目錄 - tests/todo-gap-wording-b.test.js, tests/todo-skill-wording-a.test.js: build skill 的 todo.js new 那行重新釘在 669 - tests/station-doc.test.js: 拿掉已不在頁面上的 newest three 斷言 - tests/pane.test.js: 讀 todo 資料夾時只讀檔案，不再因子目錄 EISDIR
- `0b26b4ed2` fix: skills-check 認得 render.js 的 probe 旗標 (--a11y 等) - scripts/skills-check.js: render.js 的旗標表加上 lib/probes/*.js 宣告的 flag - tests/skills-cli.test.js: 宣告過的旗標通過、沒宣告的仍報 unknown-flag
- `82663c6cf` fix: 生命期表補 editor.js 等三檔、frontmatter 路徑加反引號、planindex 不再匯出 BLOCKED - docs/90-agent/reference/documents.md: station 靜態副本列補 editor.js、review.js、review.css - docs/90-agent/plans/2026-11-19-dispatch-measures-design.md: judgement 路徑改成 code span - lib/planindex.js: 拿掉沒人 import 的 BLOCKED 匯出
- `b7401fc93` docs: 關掉已完成的 TODO（station-110、pane-31、build-20、away-13、build-21、render-10、render-9），新開 plan-5

## 檔案

- .fankeel/
  - `.gitignore`
  - `render.json`
- agents/
  - `fankeel-brain.md`
- assets/
  - station-v2/
    - `app.css`
    - `app.js`
    - `editor.js`
    - `review.js`
- docs/
  - 01-guide/
    - `profile.md`
  - 02-architecture/
    - `users.md`
  - 90-agent/
    - plans/
      - `2026-11-19-dispatch-measures-design.md`
    - reference/
      - `documents.md`
      - `profile-keys.md`
      - `station.md`
    - todo/
      - `away-13.md`
      - `build-20.md`
      - `build-21.md`
      - `pane-31.md`
      - `plan-5.md`
      - `render-10.md`
      - `render-9.md`
      - `station-110.md`
- hooks/
  - `guard.js`
  - `pane-lang.ts`
  - `pane-status.ts`
  - `pane.ts`
- lib/
  - `detail.js`
  - `peers.js`
  - `planindex.js`
  - `profile.js`
  - `remote.js`
  - `replay.js`
  - `serve.js`
  - `station.js`
- scripts/
  - `await.js`
  - `skills-check.js`
  - `station.js`
- skills/
  - fankeel-build/
    - `SKILL.md`
  - fankeel-plan/
    - `SKILL.md`
- station-ui/
  - src/
    - `App.test.tsx`
    - `App.tsx`
    - components/
      - `Explore.tsx`
      - `FileViewer.test.tsx`
      - `FileViewer.tsx`
      - `Files.css`
      - `MobileSession.test.tsx`
      - `MobileSession.tsx`
      - `Now.tsx`
      - `Spend.tsx`
      - `Work.test.tsx`
      - `Work.tsx`
    - `index.css`
    - lib/
      - `detail.ts`
      - `layout.test.ts`
      - `layout.ts`
      - `outcome.ts`
      - `pages.ts`
      - `profile-setup.test.ts`
      - `profile-setup.ts`
- tests/
  - `agent-type.test.js`
  - `await-report-name.test.js`
  - `await-stuck-child.test.js`
  - `brief-group.test.js`
  - `build-page-rulers.test.js`
  - `detail-cache.test.js`
  - `detail-segments.test.js`
  - `detail-turn-cost.test.js`
  - `guard-away-child.test.js`
  - `pane-multi-group.test.js`
  - `pane-status-groups.test.js`
  - `pane.test.js`
  - `peers-forward-files.test.js`
  - `planindex-blocked-commands.test.js`
  - `profile-ui.test.js`
  - `profile.test.js`
  - `remote-profile-keys.test.js`
  - `render-json-portable.test.js`
  - `replay-handback.test.js`
  - `serve-fingerprint.test.js`
  - `skill-size.test.js`
  - `skills-cli.test.js`
  - `station-doc.test.js`
  - `station-foreign-upload.test.js`
  - `station-static-copy.test.js`
  - `station-v2-render-json.test.js`
  - `station-v2-serve.test.js`
  - `todo-gap-wording-b.test.js`
  - `todo-skill-wording-a.test.js`
