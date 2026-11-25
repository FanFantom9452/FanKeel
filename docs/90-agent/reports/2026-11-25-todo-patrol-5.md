---
status: current
last_verified: 2026-11-25
---

# TODO 全表盤點（11-24 第五輪）：做了什麼、沒做什麼

一句話：這輪排了 14 條 TODO，分成 16 組、41 個 task。其中 12 條落地並關掉；有 4 組頁面 task 因 render 審查沒到 ship 而沒記完成，另有 4 條要使用者親手測，這些條目都維持開著。發版 0.254.0。

一份設計檔、16 組計畫，全部直接在 main 上落地。從 plan gate 起交棒，之後每站自動選 Recommended。verify 退回 build 兩次，第三輪帶著列明的缺口進 land。

## 做了什麼

- 「工作流從使用者出發｜待做」：`docs/02-architecture/users.md` 加上 `## Scale`、`volume:`、`budget:` 與 `## Loading`。`lib/situation.js` 的 `entryProblem` 在 users.md 沒寫規模時擋下 mockup。plan lint（`lib/plantasks.js`）要求流程表與 budget，`renderFileRefusal` 要求流程走完。
- 「survey｜漏看多台機器」「audit 技能｜沒提 sweep」：survey skill 先問規模與 export。audit skill 寫明 `residue.js --sweep` 與 `--dry-run`。
- 「交棒｜away 被當 handoff」：`task.js next --handoff --from-gate` 與交棒句子分開。Stop hook 對已交棒的 entry 說「等 Adopt」。
- 「land claude/*｜刪不乾淨」「land clean 未登記行｜沒交代」：`residue.js --remove <path>` 逐條刪；land skill 補上 `unregistered` 行的處理。
- 「todo-writer｜寫到主 checkout」：`todo.js new` 拒絕相對的 `--root`；todo-writer agent 一律用絕對 root。
- 「a11y 探針｜modal 後也算」「`/phone/attach`｜沒人呼叫」：`lib/probes/a11y.js` 略過 `aria-hidden`、`inert`、`disabled`、收合的 `<details>` 裡的控制項，以及被捲動祖先裁掉的控制項。`/phone/attach` 拿掉。
- 「範圍面板｜點擊間距 2px」「手機 gate 面板｜選項在首屏下」：手機 /m 的範圍面板加大間距，gate 面板改成一次一題。
- 「手機語音｜JUSSAY 怎麼裝沒定」：station 偵測 JUSSAY，結果放進 phone.json 與 mobile.json；/m 的設計紀錄寫下這個決定。
- 判官要的截圖（ask）：`judge.images` 設定鍵、`judge.js images` 抽圖、`record --git-images` 補存，判決頁與手機頁看得到進 git 的圖，`/fankeel-ask` 第 1 步逐張問。
- Pane：tasks 分頁與 overview 畫出本輪挑選的 TODO，mod 從 TODO bucket 讀標題。
- survey gate 前印出桌面與手機的 gate 頁網址，survey 範本加 `scale:` 行。
- Blocked 的四條重蓋日期；「station｜等版面重新設計任務」改等手機三步實測。

## 沒做什麼

- 頁面 task 沒記完成：手機麥克風沒裝時灰掉（H 第 3 項）、gate 面板三格狀態（H2 第 1 項）、gate 頁 TODO 清單與點開 TodoPanel（J 第 2、3 項），以及 bundle 重建與重拍（L 兩項）。功能已落地、測試通過，F1 到 F3 的操作也驅動過，但 render 審查最後是 recapture，不是 ship。所以「盤點 gate｜只給 md 無頁」「手機 /m 離開列｜305 寬破版」「station 新 bundle｜沒重拍」都不關。
- 要使用者親手做的不關：「ask 截圖｜事後查不回」（帶真截圖跑三種設定）、「Pane｜Desktop 實機沒點過」、「Pane｜遠端 chip 沒反應」、「k-ready 計畫｜第三項沒做」，以及 station 的手機三步實測。
- 「`Shell.tsx`｜大字溢出」是 build 第三輪新開的。它只按 `Shell.tsx` 的修改日期判成舊問題，沒有基準圖佐證。

## 中途改了什麼

- verify 第一輪：快測 6 個紅，focus-visible 誤報 43 處，退回 build。
- verify 第二輪：快測單獨跑只剩 registry 過期一個紅（docs-moved 刷新行號的副作用）；兩個 `truncate` 的 span 沒有 title，退回 build。build 的 review 漏掉這兩件，因為它只看 diff，沒在 docs-moved 後重跑 `stage-registry` 測試，也沒查被省略號切掉的文字有沒有留完整內容。這兩項檢查還沒寫進 build skill。
- verify 第三輪：快測 7675 過 0 紅；@slow 的 `station-bundle-size` 6/6、`station-v2-bundle` 12/12 都過。56 列 fixture 上 tap-spacing 從 11 個降到 0，但 1024 寬還剩 7 個真的間距問題沒判定。對照組用的 probe 少了更早的兩個過濾，所以 11 降到 0 不能全算在 `clipped()` 上。正式 station（28888）一次都沒驗過。
- 交棒規則不收同一站第二次退回，所以第三輪 verify 改成留在 verify 補驗 F1 到 F3，再帶著缺口進 land。
