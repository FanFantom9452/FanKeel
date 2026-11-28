---
status: decision
last_verified: 2026-11-29
---

# TODO 寫成三段：要做的、驗收、不算完成，驗收由程式跑或由對話紀錄核對（11-29）

一句話：每條未結的 TODO 都要寫出要改哪些檔、怎樣算驗收、什麼不算完成；`todo.js new` 檢查格式並鎖住驗收，`todo.js done` 實際跑驗收，換句話說繞不過去。

設計在 [../99-archive/2026-11-28-todo-acceptance-design.md](../99-archive/2026-11-28-todo-acceptance-design.md)，計畫索引在 [../99-archive/2026-11-28-todo-acceptance-index.md](../99-archive/2026-11-28-todo-acceptance-index.md)。

## 決定

- 未結條目的 body 有 `## 要做的`、`## 驗收`、`## 不算完成` 三段。驗收只有 `run:`、`measure:`、`user:` 三種；不算完成只有 `touch:`、`limit:`、`skip:` 三種。
- `lib/todolint.js` 檢查格式。指令拆成 argv 直接執行，不經 shell，只准白名單裡的開頭。ready 條目的 `run:` 現在必須是紅的。
- 通過後三段的 sha256 寫進 `accept:`。之後要改驗收只能用 `todo.js rewrite`，它會重跑 lint；`todo-check` 發現被手改就紅。
- `todo.js done` 檢查 `--sha` 晚於條目、範圍碰到要做的檔、`run:` 現在綠、在基準上紅。`user:` 只從 `--session` 找到的對話紀錄核對；`--transcript` 參數拿掉了。
- 75 條未結條目全部改寫成三段；land 時從 main 合進來的 11 條也一起改寫。

## 為什麼

- 使用者 2026-11-28 要 TODO 像 plan 任務一樣寫明要做什麼、怎樣算驗收，並且「用 SCRIPT 限制他 禁制透過文字遊戲 或是特定方法繞過去」。
- 改之前，`todo.js new` 只認一行「完成條件：」，`--from` 拿掉就不查判決，`done` 只看 sha 的格式。14 條 ready／decision 只有 2 條寫了能跑的指令。
- 詞表擋不住換句話說，所以檢查改成由程式執行驗收，或由 harness 寫的對話紀錄核對。
- verify 第一輪有 6 個變異沒被測試抓到，另有 `--transcript` 能繞過；退回 build 補齊後，第二輪 7 個變異全部被殺掉。

## 放棄了什麼

- 用禁用詞清單擋空話：換個說法就過，所以不採用。
- 已結的 770 條不重寫，因為它們已經不會再被 done。
- 偽造 session 的對話紀錄還擋不住：agent 自己在 `projects/` 底下寫一份 jsonl 就能讓 `user:` 過。TODO「todo done｜認不出偽造對話」接著做。
- 「補一支擋繞過的測試」這種 ready 條目，現在的 lint 寫不出誠實的驗收。TODO「todo 驗收｜補測試條目寫不出」等使用者選規則。
