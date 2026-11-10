# Verify 結論

結論：三個任務與三輪修正都成立，可以進 land。快速套件在 HEAD 全綠；驗收的四個詞中三個在前 20 筆內有答案頁，達到計畫「四中至少三」的門檻。adversary 提出的一個低嚴重度缺口（沒有 docs 樹時靜默印「沒有命中」）不影響計畫的承諾，記為後續。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session d206b0e7-cee3-478a-bb0b-e3b5e68bde80 --fast
suite: 7443 pass, 0 fail @ 59dbcc69
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
Every reference resolves.   （58 筆「無引文」只是提示，非本次造成）
```

```
$ node scripts/why.js <詞>   （計時 3.7 到 4.7 秒，都在 5 秒內）
pane-12：docs/90-agent/todo/pane-12.md 第 7 筆、commit 27139b7fc 第 8 筆
update_plan：escape-1 第 4 筆、兩份 2026-10-25 判決第 7、8 筆
pstack：2026-11-04-review-findings-pstack-compose 判決第 18 筆
karpathy：2026-10-26-karpathy-skills 判決在第 26 筆（共 34 筆），不在預設前 20 筆
```

- why.js 不派模型、掃現行與歷史頁、brief、git log、最新在前 — held（上面四次實跑）
- 驗收「四中至少三在前 20 筆」 — held，三中；karpathy 要 `--limit 30` 以上才看到答案頁。前幾筆常被這個任務自己的計畫、設計與判決頁佔據，因為它們提到這些詞（adversary 指出，我把先前草稿的「第 70 筆」更正為第 26 筆，70 是輸出行號）
- windowsHide — held（scripts/why.js:38）
- 追問問題文字兩側相同（`answered`、`followup`、`pendingFor`）— held：adversary 對 `sectionOf` 到 `parseAnswered` 做 30000 筆隨機往返，0 不符；gate.js 以嚴格相等比對
- 舊字串判決不被當成等追問 — held（tests/askhuman.test.js 內有一例）
- 快速套件 — held，本站在 HEAD 自己跑，不是沿用 build 站的數字
- docs: none
- fixed here: none（沒有派 fixer，沒有 commit 檔）
- adversary: 派了 1 位（fankeel-reviewer，sonnet 5.5），三列：karpathy 排名寫錯（已更正，結論不變）、套件當時未跑完（已補跑，綠）、`lib/docsearch.js` 的 `pagesOf` 在沒有 docs 樹時回空，why.js 印「沒有命中」而不提沒掃（低嚴重度，建議另開 TODO，不退回 build）。沒做：沒有逐任務 verifier 扇出，沒有 render review（無畫面），沒有變異驗證，沒有開 subagent 逐字稿。

reads:
docs/90-agent/plans/2026-11-10-why-and-followup.md — 計畫與 Coverage
scripts/why.js — 確認可合併的新指令
lib/docsearch.js — pagesOf 沒有 docs 樹時的靜默空結果

```json gate
{
  "plain": {
    "done": "本站在 HEAD 重跑快速套件、docs-check，並實跑 why.js 四個驗收詞，另派一位 adversary 審證據。",
    "result": "套件 7443 通過、0 失敗；docs-check 無失效引用；四個驗收詞中三個在前 20 筆有答案頁，達到門檻。",
    "decide": "是否進入 land；沒有 docs 樹時 why.js 靜默回空的缺口是否另開 TODO。",
    "risk": "karpathy 的答案頁要放寬到 30 筆才出現；沒做逐任務 verifier、變異驗證，也沒有開 subagent 逐字稿。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 整理兩份 AI 輔助軟體工程 PDF 並與 fankeel 比較，要進 land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "套件在 HEAD 全綠、docs-check 乾淨、驗收四中三；沒有 docs 樹時 why.js 靜默回空的低嚴重度缺口可在 land 另開 TODO。"
        },
        {
          "label": "Back to Build",
          "description": "把沒有 docs 樹時 why.js 要註明「沒掃」的缺口，與 karpathy 排在第 26 筆的排序，先在 build 修掉再回來。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，所有變更已提交，之後再繼續。"
        }
      ]
    }
  ],
  "next": "verify 完成，套件 7443 通過；等你決定是否進入 land。"
}
```
