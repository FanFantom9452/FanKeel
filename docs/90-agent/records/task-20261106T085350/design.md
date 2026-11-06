# Design — 主控注入瘦身

依據：判決 `docs/90-agent/judgements/2026-11-06-hook-volume.md`（pick A，D 第二）與 survey 三輪（`.fankeel/build/task-20261106T085350/survey.md`）。

**做法一句話：**在受控段（`stage.agents` 內），`hooks/inject.js` 先讀 transcript 尾端最後一筆 user 的 `origin.kind`；若是沒用過的機器事件（`peer` hand-back、`task-notification`），只送 `renderMachine` 的精簡區塊（標題、`ALWAYS`、該事件要用的那幾條 `controlRules`，約 700 字元，不帶 `touched:/seen:/also in progress:` 狀態行）。真人 prompt、讀不到來源、同一筆已用過、換站、壓縮後第一句（`inspect().dropped` 變了）、每第 10 次機器事件，一律給全文。D 則把 skill 裡主控用不到的四段搬進既有 reference 頁，原處留三行 stub 加指標，需要時才讀。

## 0. 誰拿規則

- brain 是 subagent，不觸發 UserPromptSubmit；它在派出時一次拿齊 stage 規則（brief + prompt + 進站讀 skill，`lib/render.js:667`），本設計不改它。
- 主 session 每句收到的是 controller 區塊（`lib/stages.js:757`），不是 stage 規則；本設計只減它在機器事件時的重送。

## 1. 分流（A）

- 來源判斷只讀 transcript，不猜 prompt 前綴；`<task-notification>` 前綴（`inject.js:272` 既有）當第二個訊號。
- 判斷不出來、或最後一筆 user 的 uuid 等於上次注入記下的 uuid（survey 量到的「一筆訊息觸發兩次注入」反例），給全文。錯了只會多送，不會漏規則。
- stub 的條目從 `controlRules` 同一個陣列抽出，不另寫文字（`2026-10-16-stage-prints-rules.md:23`）：peer → 「Print a returned path…」那條與 stage/down 那條；task-notification → `AWAIT_RULE`；兩者都帶 `ALWAYS`。「TODO wanted」與「Deep thought?」只在真人 prompt 給（這就是你要的按需載入）。
- 狀態存在 registry entry：`machine: { n, uuid, dropped }`，經 `registry.touch` 寫入。這欄屬於 hook，跟 `updated`、`claims` 同一類。
- `resume.js`（gate 答完）不改，仍給全文。

## 2. skill 按需（D）

Struck: 2026-11-06 plan 站使用者選「只做 A，D 撤掉」——`## Calibration` 的成因表與 `What delegation costs` 的理由已在 2026-11-04 skill 瘦身搬進 `subagents.md`、`rationale-build.md`；剩下的五條規則由 `tests/render.test.js` 守，rationalizations 表在 11-04 plan 明定不動；`### Dispatch by default` 與 registry 段是主 session 非受控段要照做的程序。以下保留原文作紀錄。

- `skills/fankeel/SKILL.md` 的 `### Dispatch by default, never the filtering` → `docs/90-agent/reference/subagents.md`；`## The stages, and the route through them` 的逐站說明 → 各站 skill 與 `station.md`，只留 route 表與 gate 形狀；`## Calibration` → `subagents.md:1040`；`## The registry` → `registry.md`。每處留三行 stub，寫明「需要時讀 <path>#<heading>」。
- `skills/fankeel-build/SKILL.md` 的 `## Common rationalizations` 加上 `## What delegation costs` 的理由段 → `docs/90-agent/reference/rationale-build.md`。
- `tests/skills.test.js:493,517,531,1372-1379` 的斷言改成指向新位置。

| file | change | dispatch |
|---|---|---|
| lib/context.js | 新增 `lastPrompt(transcriptPath)`，回傳 `{ uuid, origin }`，讀不到回 null | implementer, sonnet |
| lib/render.js | `renderResume` 旁新增 `renderMachine`，從 `controlRules` 抽條 | implementer, sonnet |
| hooks/inject.js | `:309-314` 加分流；計數與 uuid 經 `registry.touch`（`:345`） | implementer, sonnet |
| lib/registry.js | `touch` 接受並寫入 `machine` 欄 | implementer, sonnet |
| tests/inject-machine.test.js（新） | 下列五種情況 | implementer, sonnet |
| docs/90-agent/reference/registry.md | `:775-784`「before every prompt」改寫成機器輪的規則 | implementer, sonnet |

proves it done: 新的 `tests/inject-machine.test.js`。受控 build 的 entry 配上一份假 transcript：最後一筆 user 是 `peer` → 輸出少於 900 字元，含「Print a returned path」，不含「TODO wanted」；`human` → 全文；同一個 uuid 第二次 → 全文；第 10 次機器事件 → 全文；`dropped` 變了 → 全文。這五個現在都會失敗。（plan 站修正：實測機器輪要用的規則在 build 為 1,279 字元，門檻改為參考 root 1,400、暫存 root 1,600，見 plan Coverage 末列。）另外 `tests/skills.test.js` 搬完後全綠、`docs-check` 沒有新增斷參照。
against the map: `.fankeel/map.md:52` 寫 inject.js 是「the block on every prompt」，land 重寫地圖時要跟著改；`docs/90-agent/reference/registry.md:775-784` 在本設計的檔案表裡；其他沒有衝突。
unverified: transcript 裡最後那筆 user 在 UserPromptSubmit 觸發時是否已經寫進去——survey 量到多數是先寫入，但有反例，所以設計成判斷不出來就給全文。
spec: in chat，build handoff 就是本檔；路線已加回 `plan`，因為 A 與 D 不共用檔案，是兩塊獨立工作。
衝突：`skills/fankeel-build/SKILL.md` 目前被「併回 suite --wait 修正」那個 session 佔用（它在 land），guard 是 `deny`；那一列要等它收工才能動。

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 主控注入瘦身（分流 + skill 按需）","options":[{"label":"Go to Plan (Recommended)","description":"核准原設計 A：brain 照舊在派出時一次拿齊 stage 規則（11 份 transcript 都在第 1 回合讀 skill，沒有中途忘規則）；主 session 在受控段的機器事件只收約 700 字的 stub，其餘給全文；skill 搬段留 stub。依據 judgements/2026-11-06-hook-volume.md 與 2026-11-06-controller-vs-brain.md。"},{"label":"Stay in Design","description":"待決：判官的跟進——把 fankeel-build SKILL.md:477「第一個 finding 後再派一位 reviewer 確認」抬進 build 派出 brief（6 個 build run 都漏了這條）。要併進本任務就留下來改 design；不併就在 land 開一筆 TODO。"},{"label":"暫停","description":"next 設為「Plan：依 design.md 拆 A、D 兩組任務」，之後接著做。"}],"multiSelect":false}]}
```
