---
status: current
last_verified: 2026-11-27
---

# TODO 全表盤點第三輪（11-26）：做了什麼、沒做什麼

一句話：這輪排了 19 條 TODO，分成 10 組、25 個 task，做完 28 項 build 工作（含審查後的修正），關掉 15 條，9 條移出 Ready，3 條只做一半留著。I 組的三次完整 suite 因為機器忙沒跑成，「測試｜整套太慢，等閒時重量」留著。

計畫在 `docs/99-archive/2026-11-26-todo-patrol-3-index.md`，全部直接在 main 上落地，版本 0.261.0，測試修正 0.261.1。從 plan gate 起交棒，之後每站自動選 Recommended。verify 退回 build 一次，修了 why.js 兩個沒人用的匯出和 fankeel-ask 超過大小上限（`ec908e3a6`）。

## 做了什麼

- 「why.js｜多個詞要全部命中」：`why.js` 收逗號連起的同義詞組，每組都要命中才算（`cd0024890`）。
- 「why.js｜沒有依檔案彙整的排序」：`why.js --files` 依檔案排序，列出引用它的判決（`fb46a3d4e`）。
- 「判決｜沒記參照哪幾份舊判決」：判決檔頭可以寫 `related:`，`judge.js record` 把它抄進紀錄（`7b2a8c791`）。
- 「判官｜搜漏了沒有記下」：判官在 brief 漏掉的決定上寫 `missed:`（`70ba36705`）。
- 「ask｜提問前不查舊判決」：`/fankeel-ask` 每份 brief 前先查舊判決（`c5aadd9f5`）。
- 「guard｜當掉時放行還是擋下」：照你的答覆「只有 guard 擋下」，guard.js 的 hook 當掉時擋下（`7859cfd17`）。
- 「規則文字去重｜只比整份記憶檔」：照你的答覆「標為刻意保留」，design/implementer 那一對在 audit.json 記成刻意保留（`0227c17ba`）。
- 「render｜截圖缺四種使用者狀態」：`render.js` 讀頁面的 `contrast` 鍵和 `--contrast`，四種狀態先做了對比這一種（`67f71fb5b`、`05e6a9ea1`）。
- 「閘門頁｜點擊區不足 44x44」：選項的 input 蓋滿整個選項，分割把手本身 44px、畫面仍是 4px 的線（`824384e2c`、`4656b3b3c`）。
- 「手機 /m 離開列｜大字下溢出」：/m 在 2.5 倍字級下換行不溢出（`51640ddc0`）。
- 「Pane 本輪 TODO｜兩個分頁重複」：survey 的 picks 只在一個分頁出現，survey 後交給 Tasks；未讀時 Tasks 有標記（`1a35fe5a8`、`f4ed22489`、`85fe7863c`）。
- 「sessions｜Stop 提醒誤算錯誤」：`sessions.js` 把 Stop 提醒和 hook 錯誤分開算（`656c026ae`）。
- 「外部模型量測｜只認 Claude」：bench 的 security-screen 有埋好答案的題庫給外部模型那一臂（`41e0dfed2`）。
- 「文件｜釘版本的句子要重量」：stop.js 的句子在 CLI 2.1.332 重量，subagents.md 跟著改（`c18343a5e`）。
- 「render｜a11y 沒查控件名稱」「render｜字只放大到 125%」：a11y 探針報沒有名稱的控件、stress 探針加 200%（`49f5e5f81`、`039f4c29c`），條目先前已關。
- 移出 Ready：5 條到 Watch（含「Pane」兩條），4 條到 Blocked（含 3 條 station-ui 和 verify 那條）（`26116804a`、`4767a1cf2`、`a799cd402`）。

## 沒做完、留著

- 「Pane TODO｜其餘畫面沒畫」：這輪畫了一部分，`tests/pane-todo-press.test.js` 不在任何一組，44px 豁免在 D 組的檔，照你的答覆「留到下一輪」。
- 「mod｜strict 型別警告」：H 組清了 mod.ts、pane-agents、pane-bar、pane-shell、pane-survey（`6d1b75abc`、`3834f92d1`），pane-status.ts、pane-svg.ts、pane.ts 還有 64 條，development.md 的 `--strict` 沒加，照你的答覆「留到下一輪」。
- 「測試｜整套太慢，等閒時重量」：node.exe 有 68 到 80 個（要少於 10），另一個 session 佔著 suite 鎖，三次完整 suite 沒跑成。
- E 組閘門頁的 render 審查沒拿到判決：28890、28891 上舊 fixture 的行程還在，交棒中不能殺。

## 驗過・沒驗過

- verify 的 `--fast`：7997 過、220 紅 @ 455e94f9。這次造成的 2 紅已修（`ec908e3a6`），用單項測試確認；約 190 紅是 `a76361f4f`（11-17，早於起點）刪掉 `assets/station/*` 後留下的舊測試，8 紅是測已刪的 `bandRow2Svg`，其餘是鄰座的提交或早於起點的舊案，約 3 條沒查出來源。
- 沒派 adversary，沒逐 task 跑 verifier。
- docs-check 報 180 條舊的失效參照，沒有一條指向這輪改的檔。
