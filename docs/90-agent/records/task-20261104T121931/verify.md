# verify 報告

結論：套件、位元組上限與單一來源都成立，但四個 build 交代的疑點中有兩個確實丟了規則（直接呼叫 ask／init／retro-all 時的「不找替代路徑」，以及 `[FANKEEL:CLASH]` 的處置），一個測試註解過期，一個 TODO 行號過期，所以這些回 build 補，不進 audit。

```
$ node scripts/suite.js --session 96f9bdc4 --root F:/ymlab/fankeel --tree <worktree> --fast
suite: 6390 pass, 0 fail @ 3508e21f
$ node --test tests/skill-size.test.js
ℹ pass 2 / ℹ fail 0
$ node scripts/docs-check.js
（尾端皆為 build 前就存在的 moved／long-sentence／bare-code 條目，28 條已有 ruling）
```

第一次我不帶 `--tree` 跑，suite 跑在主工作樹（d57f94f7，6385 pass），不是本分支，所以作廢，改用 `--tree` 重跑得到上面的 3508e21f。

- 位元組上限測試 — held（skill-size 2 通過；skills-check 拒絕含 `One path, never a search` 的 SKILL.md）。
- 樣板單一來源 — held：`skills/fankeel/SKILL.md` 的 `## Script paths` 與 `lib/stages.js` 的 `PLUGIN_PATH` 逐字一致，其餘 skills／agents／lib 沒有第二份；歷史文件除外。
- before／after 兩份 eval 報告在 repo — held（`docs/90-agent/reports/2026-11-04-skill-slim-eval-{before,after}.md` 與 .json）。但「8 過 6 敗」不是回歸閘門：每案只跑一次，沒有任何 eval 案例檢查 plugin 路徑規則，init-scout-claudemd 的「雜訊」只有 after 一側的 4 次樣本（2 過），before 只有 1 次，所以「雜訊」是推測。
- 套件綠燈 — held（6390 pass，0 fail @ 3508e21f）。
- ask／init／retro-all 直接呼叫仍帶「不找替代路徑、缺 script 就停」— did not hold。`hooks/inject.js:39` 的 `startsFankeel` 只比對 `/fankeel`，所以 `/fankeel-ask` 等不會注入，fankeel skill 也不會載入；三個 skill（ask:21、init:20、retro-all:16）只剩一句「規則全文見 fankeel skill」，PLUGIN_PATH 只進 subagent brief（`lib/render.js:655`）。舊版 ask 20-31 行有全文。
- `[FANKEEL:CLASH]` 處置搬到 registry.md — did not hold：我查 `lib/`、`hooks/`，沒有任何每輪都會出現的文字說明該怎麼做；每輪區塊只附 `<< overlaps:`（`lib/render.js:63`），指示只在 `registry.md:784`，主 skill 505 行只有連結。模型不開連結就會靜默續改。
- brief.test.js 放寬與 plan brief 超過 BRIEF_MAX — 部分成立：放寬屬實（:613 為 7500，:1096 為 700），`lib/render.js:795` 註解仍寫「7,000」已過期；超長 brief 由 Claude Code 存成檔，`lib/render.js:790` 自己記載三個 brain 有兩個沒打開，所以存檔不是安全退路；1500 字元案例沒有測試釘住（只有 :1124 的 5000 字元）。我沒有自己量那個 9982 的數字。
- verify-5.md:16 行號過期 — held（真的過期）：它引用 verify skill 的 :165、:269-271、:273-275，現在 `dispatch.floor` 在 150／224，lenses 在 253，`sensitive.review` 在 260。這是 TODO 頁，兩個檔以內，但牽涉要重新核對，建議隨 build 一併改。

- docs: `docs/90-agent/todo/verify-5.md:16` 行號過期（見上）。
- fixed here: 無（沒有派 fixer；該行與 skills／lib 的修正同屬 build）。
- adversary: 一次派出（opus 級 reviewer，effort high，約 2 分鐘）。它打倒四條：三個 skill 的規則遺失、CLASH 指示遺失、eval「雜訊」缺分母且沒有案例能對規則失敗、`lib/render.js:795` 註解過期與缺 1500 字元測試 → build。第二位確認者我沒有派：前三條我自己開了引用行逐一核實（inject.js:39、render.js:63、lib 與 hooks 的 CLASH grep），第四條中的 9982 我沒量，其餘行號屬實。
- 沒能確認：subagent 逐字稿（build 複審是否真的跑過）我與 adversary 都沒有打開。

reads:
skills/fankeel-ask/SKILL.md — 第 21 行只剩指向；要補上不找替代路徑、缺 script 就停
hooks/inject.js — :39 startsFankeel 只匹配 /fankeel；決定規則該放哪
lib/render.js — :63 每輪 overlaps 區塊、:790-796 註解與 BRIEF_MAX
skills/fankeel/SKILL.md — :76 Script paths、:505 CLASH 指向
docs/90-agent/todo/verify-5.md — :16 過期行號

```json gate
{"questions": [{"header": "Verify→Audit", "question": "Verify -> Audit | fankeel : skill 文字瘦身：主 SKILL.md 只留程序與 gate，敘事搬 reference，樣板單一來源", "options": [{"label": "Go to Audit", "description": "套件 6390 通過，上限與單一來源都成立。但有兩條規則丟了，也有兩處過期。帶著它們進 audit。"}, {"label": "Back to Build (Recommended)", "description": "把「缺 script 就停、不找替代路徑」一句補回 ask、init、retro-all。把 CLASH 一句指示放回每輪都會讀到的地方。更新 render.js:795 註解、補 1500 字元 brief 測試。並重寫「verify 加 blast-radius lens」TODO 的行號。再回 verify。"}, {"label": "暫停", "description": "停在這裡，verify 報告與 adversary 結果已存，之後可從 build 修補或直接進 audit。"}]}], "next": "回 build：補回兩條遺失規則、更新過期註解與 TODO 行號"}
```
