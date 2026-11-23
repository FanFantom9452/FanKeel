# 換手對回上游 — D skills：notes

給持有 plan 站的 session。

## 1. 三份 SKILL.md 都超過位元組上限，D 的 owns 沒有 `tests/skill-size.test.js`

`tests/skill-size.test.js` 的 `CAPS` 每份 skill 一個上限，planned-at（3694bbd92）時：

| skill | 現在 | 上限 | 這組要加（量過草稿） | 改完約 |
|---|---|---|---|---|
| `fankeel-ask` | 9795 | 9800 | +692 | 10487 |
| `fankeel-design` | 20697 | 20700 | +563 | 21260 |
| `fankeel-verify` | 19315 | 19500 | 約 +600（一列換掉、兩段新增） | 19915 |

三份都會讓 `tests/skill-size.test.js` 紅。那個檔的註解寫明「growing past it is a decision, made by raising it here」，在同一次改動裡調高。請二選一：

- **(建議) 把 `tests/skill-size.test.js` 加進 D 的 `owns`**，D 的 Task 1–3 各在最後一步把自己那一格改成「改完實量、無條件進位到 100」，並在該格註解尾加 `, then the upstream cold read (11-24 handoff-upstream D)`。三個 task 都改同一檔會讓 lint 報「三個 task 寫同一檔」並把它們串成一條；可改成只由 Task 3 一步調三格（Task 1、2 的 Read 會讓它們排在 Task 3 前，不衝突）。
- 不給：D 的三個 task 照計畫寫完後，最後一步的 `skill-size` 會紅，implementer 依計畫回 `blocked: skill-size cap`，由主控在 land 前另調。

計畫目前照第二種寫（`tests/skill-size.test.js` 只列 `Read:`），每個 task 的最後檢查會印出實測大小。

## 2. `--upstream` 收不收 `<path>:<from>-<to>`（已解決）

index 共用介面已加「`--upstream` 的範圍寫法」列（A 提供）。計畫改成：ask（Task 1）與 design（Task 2）的冷讀把 `sources` 印的每個 `judgement <path>` 與每個 `words <path>:<from>-<to>` 都傳給 `brief --upstream` 與 `tally --upstream`，不傳整份 TODO；design 第 7 項在 `sources` 印出 `judgement` 或 `words` 行時就觸發（只有 `index` 行或 `upstream: none` 不觸發）。C 的離站檢查仍只在有判決時要求 `upstream:` 行，D 的觸發範圍比它寬，不衝突。
