---
status: design-intent
task: 參照 Lauren Tan〈All Code Is Slop〉演講：深度分析並設計 fankeel 該取的高信任做法
judgements:
  - docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md
  - docs/90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md
---

# 任務交件聯鎖：每個 build 任務跑專案宣告的 `task` 層檢查

## 為什麼

Lauren Tan〈All Code Is Slop (Except Mine)〉的核心主張是：能寫成確定性檢查的規則，就不要多寫一行文字規則（影片 03:12）。他的順序是「先擋新增，再清舊的」（15:17）。

fankeel 的 verify 有「Always run: build, test and lint」（`skills/fankeel-verify/SKILL.md:69`）。build 的每個任務卻沒有一步跑專案自己的檢查，reviewer 又被明文告知不報 linter 會抓的、也不報被跳過註解關掉的行（`agents/fankeel-reviewer.md:69-74`）。Trovara 因此有三次是到 verify 才發現檢查沒過，退回 build 重做：

- `task-20261110T005523/verify.md:3`：build 報告寫 tsc 過，實際有 17 個錯。
- `task-20261108T182406/verify.md:29`：react-refresh 規則沒過。
- `task-20261101T081750/verify.md:30`：「ruff 沒有新增違規」被擊倒。

## 做法

在 `.fankeel/suite.json` 的 `daily`、`nightly` 旁邊加第三層 `task`，條目同樣只有 `{dir, run}`，第一版不加新鍵。

1. **基準**：build 開始時、第一個任務記 BASE 之前（`skills/fankeel-build/SKILL.md:199`），把 `task` 層每一條跑一次，記下結束碼與輸出行數。
2. **implementer 的 brief** 尾端列出 `task` 層的指令，要它交件前自己先跑（`scripts/ledger.js` 寫 brief 尾端的地方）。
3. **每任務檢查**：parent 提交任務後、跑 `lenses.js <BASE>..<sha>` 的同一步（`SKILL.md:418`）、派 reviewer 之前，跑 `suite.js` 的新跑法，帶 `<BASE>..<sha>`：
   - 只跑 `dir` 底下有檔案被 range 改到的條目；`dir` 是 `.` 的每次都跑。沒有一條適用時記一筆「沒有要跑的」。
   - 每一條都跑完，不像 daily 停在第一個紅。
   - 單項時限 180 秒；逾時就中止，記成 `timeout`，只列出不擋。
   - **不拿** suite 的全機鎖（`lib/suitelock.js:24`）。文件寫明 `task` 層不放測試。
   - 寫一筆以 sha 為鍵的紀錄。
4. **判定**：
   - 基準綠、任務後紅 → 擋。
   - 基準紅、任務後輸出行數沒變多 → 過，gate 上列一行「起點就紅：<條目>、N 行」。
   - 基準紅、任務後行數變多 → 擋，退回時寫明「任務前 N 行、現在 M 行」。
   - 行數變少 → 過，新數字成為下一個任務的基準。
   - 沒有基準的條目（build 中途才加）：紅了就算紅。
5. **跳過檢查註解**（只看這次 diff 新增的行，`lib/lenses.js` 同一步）：
   - 擋：
     1. 整檔或整段關掉：非 `-next-line`／`-line` 的 `eslint-disable`、`@ts-nocheck`、`# ruff: noqa`、`# flake8: noqa`、`# mypy: ignore-errors`。
     2. 沒指名規則：不帶規則名的 `eslint-disable-next-line`、`@ts-ignore`、不帶代碼的 `# noqa`、不帶代碼的 `# type: ignore`。
     3. 指名了規則，但同一行沒寫理由。
     4. 改到檢查的設定檔（eslint、tsconfig、ruff、mypy 設定、`.fankeel/suite.json`），而計畫沒有在這個任務的 `Files` 點名它。
   - 列出（不擋）：單行、指名規則、帶理由的。build gate 逐條列出檔名、行號、規則、理由，同一份清單也進 reviewer 的 brief。
   - 不處理：測試的 `.skip`。
6. **紅或有擋級註解**：不派 reviewer。紅的那幾條的輸出尾段，加上固定一句「修根本原因，不要關掉檢查」（影片 08:56），退回同一個 implementer，算進既有的五輪（`SKILL.md:486`）。
7. **五輪仍紅**：不寫 ruling 放行（`SKILL.md:500-502` 的規則不適用）。任務留成未完成，build 繼續做不依賴它的任務，build gate 的 `done: <n> of <m>` 附上紅的輸出尾段，由使用者決定。
8. **`ledger.js complete`**：專案宣告了非空的 `task` 層時，沒有 `--range` 直接拒絕。range 的 sha 沒有通過紀錄也拒絕，訊息印出紅的條目與該跑的指令。拒絕的形狀與 render 的 `disposition: ship` 相同（`SKILL.md:440-448`、`lib/ledger.js:118-124`）。
9. **verify** 的「Always run」：專案有宣告 `task` 層時改讀這一層；沒宣告的專案沿用名稱慣例。
10. **沒有計畫檔的小任務**：第一版不擋，build 結束時跑一次並列出。
11. **沒宣告 `task` 層的專案**：行為完全不變。

## 檔案

| 檔 | 改什麼 |
|---|---|
| `lib/suite.js`、`scripts/suite.js` | `TIERS` 加 `task`；基準跑法與 `<BASE>..<sha>` 跑法：挑 `dir`、全部跑完、時限、記行數、與基準比；不拿鎖 |
| `lib/lenses.js`、`scripts/lenses.js` | 新增行的跳過註解分級（擋／列） |
| `lib/ledger.js`、`scripts/ledger.js` | `complete` 新增拒絕；brief 尾端列出指令 |
| `skills/fankeel-build/SKILL.md` | 基準、新的一步、五輪的例外、`## Output` 多兩行 |
| `skills/fankeel-verify/SKILL.md` | 有宣告時讀 `task` 層 |
| `agents/fankeel-implementer.md`、`agents/fankeel-reviewer.md` | 交件前先跑；「不報」加例外：跳過註解的理由成不成立要判 |
| `docs/01-guide/development.md`、`docs/90-agent/reference/enforcement.md`、`docs/03-decisions/` 新一頁、`docs/90-agent/todo/verify-10.md` | 使用者文件、強制表、決定紀錄、verify-10 由 watch 轉入這個任務 |
| 測試：`tests/suite-tiers.test.js`、新的每任務檢查測試、ledger 測試（照 `tests/ledger-render.test.js` 的寫法）、lenses 測試 | 見成功條件 |
| Trovara `.fankeel/suite.json`（新檔） | 第一份清單 |

不在第一版：init 自動草擬清單、寫入當下就擋（B）、retro 出口改道（C）。

## Trovara 第一份清單

```json
{
  "task": [
    { "dir": "frontend", "run": "npm run lint" },
    { "dir": "frontend", "run": "npm run typecheck" },
    { "dir": "frontend", "run": "npm run check:tokens" },
    { "dir": "backend", "run": "uv run --extra dev ruff check src" },
    { "dir": "backend", "run": "uv run --extra dev mypy src" }
  ]
}
```

2026-11-16 的基準：lint 0（9 秒）、typecheck 0（12 秒）、check:tokens 1（1 秒）、ruff 1（80 個錯，1 秒）、mypy 1（505 個錯，27 秒）。所以後面三條走「不准變多」。

## 會失敗的成功條件

1. 暫存 repo 放一條 `node -e "process.exit(1)"` 與一個改了檔的 range：`ledger.js --plan <file> --range <BASE>..<sha> complete 1 "x"` 要非零結束，並印出那一條與該跑的指令。今天會成功結束。換成 `process.exit(0)` 並跑過檢查後，`complete` 要成功。
2. 只改 `api/` 的 range 不跑 `dir: web` 的條目，紀錄寫明沒跑，`complete` 成功。
3. 起點就紅：一條固定印 3 行並非零結束的檢查，任務後仍印 3 行 → 過，輸出含「起點就紅」；改成印 4 行 → 拒絕。
4. 逾時：睡過時限的檢查被中止，記成 `timeout`，`complete` 成功，輸出有一行逾時。
5. 註解分級：diff 新增 `/* eslint-disable */`、`// @ts-ignore`、不帶代碼的 `# noqa`、不帶理由的 `// eslint-disable-next-line no-console`，四種各自被拒絕；帶規則又帶理由的不被拒絕，並列出檔名、行號、規則、理由。
6. 沒宣告 `task` 層的專案：既有的 `tests/suite-tiers.test.js` 與 `tests/ledger-render.test.js` 一字不改仍綠。
7. Trovara：
   - (a) 一個讓 `tsc -b` 出錯的任務，在 build 標不了完成，reviewer 沒被派。
   - (b) 頁面檔加一個非元件的 export，`npm run lint` 要非零結束；結束碼若是 0，清單改成 `npm run lint -- --max-warnings 0`，並先清掉現有那 1 個 warning。
   - (c) 加一個 ruff 違規，輸出行數比基準多而被擋。
   - (d) 每任務多花的時間超過前端 44 秒或後端 56 秒，就算失敗。

## 沒驗過

- Trovara 後端要 `UV_PROJECT_ENVIRONMENT=.venv-uv`（`README.md:112-113`），`run` 在 Windows 的寫法沒跑過。
- 第 5 條第 4 項要讀計畫的 `Files` 區塊；那個區塊現在怎麼被強制，只看過 `SKILL.md:240` 一行片段。
- build 對 implementer 回 `blocked:` 的既有處理能不能直接沿用，沒查。
- 鄰座任務（分支管理缺陷）正在改 `skills/`，build 前要確認它已 land，或檔案沒有重疊。
