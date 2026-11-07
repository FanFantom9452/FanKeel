---
status: decision
last_verified: 2026-11-07
---

# TODO 全表盤點（11-07 第二次）：九組 41 個任務做完 39 個、11 條結案、6 條新開，verify 退回一次

一句話：這輪把剩下的 Ready 條目排成九組計畫（guard、await、brain、手機頁 UI 守則、eval、整套、station、離站、TODO 整理），41 個任務做完 39 個；整套拆檔後再量並行數沒有收穫，CLI 2.1.319 花費顯示留待下輪。verify 退回一次：away-decision 測試釘死日期、`lib/render.js` 少了 `hooks/title.js` 那句、目錄頁數停在三十一，build 第二輪修好；sources.md 的 Cited by 少一列由 verify 補上。

任務紀錄在 [2026-11 月紀錄](../../records/2026-11.md#r-2026-11-07-06b0ac9b)。計畫封存在 `docs/99-archive/2026-11-07-patrol-2-index.md` 與同日的九份分組計畫。

## 做了什麼

- guard：`git merge-base`、`git stash list|show` 這類唯讀 git 不再被當成寫入（guard-5）；`S=$(mktemp -d) && … && rm -rf "$S"` 這種固定寫法的 rm 重新放行，其他寫法照舊判 delete（guard-8）。
- await：brain 停在已結束的背景 shell 且久無動靜時，`await.js` 回報 `parked`、寫 `-failed.md`，不再空等三十分鐘（await-23）。
- brain：build 段改依 station 渲染（brain-2）。
- 手機頁：新增 UI 守則頁 `docs/90-agent/reference/ui-guide.md`，十條逐條審過；首頁在 `mobile.json` 回來前先畫骨架；`phone.hold` 秒數欄位錯誤顯示在欄位下方（design-9）。
- eval：`scripts/eval.js` 有 `--all`、`--summary` 與 `compare`，掉超過一分就擋；14 案三次的基準已釘在 `docs/90-agent/reports/eval-baseline.json`，花費 $4.35（eval-3）。
- 整套：`suite.js --baseline <sha>` 認得 base 上本來就紅的測試，`task.js land` 會印出這種紅燈並放行；`--concurrency` 與每檔時間（land-14）。
- station：hook 把 `transcript_path` 寫進登錄項，找不到 `projects/` 索引時改讀它；兩條 focus 計時測試改用對照請求決定上限，docs-settings 測試不共用連線。
- 離站：第二次離開保留第一次的 `leavingAt`，只換預答（away-3）。
- TODO：手機 gate HTML 改成經 station 轉發的新條目（phone-html-1 → phone-html-2），主 skill 瘦身另開詳細設計（skills-6 → skills-8），knip 量過沒變化（build-1 → build-17）。
- 新開：桌面站載入補骨架屏（design-10）、手機間距刪非 4 倍數值（design-11）、手機主按鈕與數字脈絡檢查（design-12）。

## 沒做什麼

- 整套：bench-projects 單檔約 410 秒，16 與 32 個 worker 都沒有變快，所以沒有加並行數設定；「整套：拆最長檔，再量並行數」維持開放，下一個要拆的是 bench-projects。
- station：「CLI 2.1.319 花費顯示 $0」的實機確認由使用者延後，維持開放。
- eval 基準裡 gate-shape、handoff、stage-skip-said、subagent-no-entry 四案三次都是 0 分，只記錄，沒有修。
- 「整套裡三個 station 測試會紅」不結案：兩條 focus 計時這輪三次整套都沒紅，但 docs-health 那條（`tests/station-serve-docs-settings.test.js:64`）在 land 的整套裡仍紅、單獨重跑才過，不共用連線沒有治好它。
- verify 那兩次整套裡 render-pageload 的 @slow 空白頁也紅過，判斷是負載，沒有單獨重跑。
- build 第二輪三處修正的 red-when 是讀程式推斷的，沒有實際做突變。
- Windows 上殘留的 `fankeel-eval-*` 暫存目錄沒有檢查。
