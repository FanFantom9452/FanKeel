map: generated at HEAD a6c321514, 2 commits behind HEAD; 1981 markdown files, 5 planned, not built, 493 retired, 415 undeclared

fankeel survey — 3863 files, matching: station line, stationline, init_template, link_rule
source: git
skipped: 1 over the size cap, 1559 with no pattern for their extension

declarations:
  lib/render.js:446  function stationLine(station, serve) {
  lib/stages.js:168  const INIT_TEMPLATE = [
  lib/stages.js:747  const LINK_RULE = ' and its `page:` line, else the report\'s text';

- do now：自訂預答攔截規則；stage agent 報告寫錯樹；hook 每次記下花了幾秒；真頁面 305px 橫向捲動未量；其他讀不到文案與弱色；別人在跑時 suite 減半 worker；標題版本測試補陷阱；URL 緊貼全形標點會壞掉（本輪新增）

entries: 47 listed, 47 in TODO（另有 1 條本輪使用者當場提出的新項，尚未建檔，列在最後）

## Ready
- 自訂預答攔截規則 — 讀了 lib/guard.js:430 的 HARD_STOPS，白名單仍寫死，條目所述屬實 — do now
- stage agent 報告寫錯樹 — 條目指向 hooks/gate.js，沒有任何 commit 修過它（git log 無相關），屬實 — do now
- hook 每次記下花了幾秒 — `.fankeel/build/timing` 不存在，還沒做 — do now
- 真頁面 305px 橫向捲動未量 — 條目說只改了 padding 沒量真頁，沒有後續紀錄 — do now
- 其他讀不到文案與弱色 — 條目指向 gate-tab.js:120、weekly-page.css:46，兩處都是上一輪 review 留下的小修 — do now
- 別人在跑時 suite 減半 worker — 條目指向 lib/suite.js，判決已定，尚未做 — do now
- 標題版本測試補陷阱 — 條目指向 tests/title.test.js，verify 的 adversary 已指出測試抓不到退化 — do now
- 實走一次 worktree land — 讀了 skills/fankeel-land/SKILL.md，順序仍是 0.193.0 版；本輪沒開 worktree，要等下一個開 worktree 的 bounded 任務 — waiting on 下一個 worktree bounded 任務進 land
- iPhone 掃配對 QR — 讀了 assets/station/mobile.js:1798-1803，jsQR 後備已在；缺的只是真機驗證 — waiting on 使用者拿 iPhone 掃（與下一條同一件事）
- 在真的 iPhone 上驗證配對 QR — 同上，要人拿真機 — waiting on 使用者的 iPhone
- schema 視圖：ERD 切換與 diff — 條件是第一個動 alembic/versions 的任務，本專案沒有 — waiting on 第一個動 alembic/versions 的任務

## Needs a decision
- 全部預答效果分析 — 六個 session 共 31 次硬停全被核准，約一半誤判，有兩次等了約十小時；與自訂預答攔截規則相關 — needs the user（見 gate 第二題）
- 每站 gate 要看得到 AI 決策 — 讀了 lib/gatereport.js:257-259 與 assets/station/gate-tab.js:212-217，plan、verify、audit 的 gate 頁確實不畫內容 — needs the user（見 gate 第三題）
- 抽樣突變檢驗測試是否有意義 — 2026-11-10 的報告顯示抽樣 30 檔殺率 6 of 30，條目標為 ready 但接下來怎麼處置要人決定 — needs the user（見 gate 第四題）

## Blocked
- Trovara 的 docs 搬到 preset — 等新機器與其餘功能完成，條件未到 — waiting on 使用者換到新機器
- knip unused exports 未開 — `npm view knip version` 為 6.44.2，與條目最後記錄相同，沒有新版 — waiting on knip 新版（已重新確認，日期更新）
- chartroom 改動補回上游 — 使用者 11-09 已決定先不動外部 repo — waiting on 這份 chartroom 用下來確認好用
- 流程圖由腳本生成並防漂移 — 使用者決定先在另一個專案做 — waiting on 另一個專案做出流程圖
- 在別的專案跑一週，數崩壞 — 條目記載專案改為 RH，環境未備妥；本輪沒找到跑過的紀錄 — waiting on RH 環境備妥並跑滿一週
- Security lens 交本地模型篩 — 這輪沒重查 sec-test 與 GitHub 上的 AI-Coding-Security，只沿用 10-16 的結論 — waiting on AI CODING SECURITY 定案
- 整套：拆最長檔，再量並行數 — 條件要機器上沒有其他 session 的 node，本輪不成立 — waiting on 機器閒置時重量

## Watch
- Agent Teams 能不能進 fankeel — 判決暫不採用，stamp 2026-11-09 — keep
- 追蹤 altitude 幾行有沒有用 — 要等 10 個任務，stamp 11-08 — keep
- await 測試偶發紅 — 無新紅燈 — keep
- 確認 auto mode 硬停實測 — 使用者 11-08 已降為 Watch — keep
- 外部事件叫醒、無人值守開工 — 五個前提未成立 — keep
- design class 其餘是架構任務 — 下一個前端任務未出現 — keep
- 多目標交付要不要 compiler — 無第二個 host 使用者 — keep
- station 圖需要真瀏覽器驗證 — 無人在真 gate 標記 — keep
- 發版時做講解影片 — 無發版展示需求 — keep
- reviewcheck 偶發失敗 — 無新紅燈 — keep
- inject 髒檔測試偶發失敗 — 同上 — keep
- task-worktree 偶發失敗 — 同上 — keep
- serve 測試整套負載下偶發失敗 — 同上 — keep
- station 加入測試偶發失敗 — 同上 — keep
- brain 該用 opus 還是 sonnet — 無偏高訊號 — keep
- 通知做回來，不走第三方 — 使用者沒提 — keep
- monitor 與 workflow 清單 — 引擎 API 未出現 — keep
- Ponytail 5.3.2 比較與借鏡 — 候選 3 留 Watch、候選 4 未決 — keep
- 本地模型篩渲染審查 — sonnet 花費未成瓶頸 — keep
- allow 規則下 no verdict 再現 — 未再發生 — keep
- Unlisted language patterns — 無第十一種語言需求 — keep
- graphify 接為查詢工具 — 無專案大到 grep 找不到 — keep
- station-cli 測試偶爾逾時 — 無新紅燈 — keep
- 並行測試撞 Windows 認可上限 — 未再出現 — keep
- 全套才紅的兩個測試 — 無新紅燈 — keep
- station 導覽之後做回來 — 無對外展示需求 — keep

沒有 stamp 滿 60 天的 Watch，所以 gate 沒有「要不要保留」的題目。

## 本輪新增：URL 緊貼全形標點會壞掉（使用者 11-10 提出，尚未建檔）
使用者手機截圖：session 回覆「Station 在 http://127.0.0.1:28888/，手機版為 https://…ts.net/m。」，手機 app 的自動連結把全形逗號與其後的中文吞進第一個連結，第二個連結吞了句號。查過 docs/90-agent/todo 沒有條目涵蓋。程式端的行本身（lib/render.js:456-458 的 `station: <url> (…)`、remoteTail 的 ` phone: <url>m — …`）URL 後都是空格，不是源頭；源頭是 session 自己改寫成中文句子時沒有規則禁止。要補的規則落點有三處：lib/stages.js:171 的 INIT_TEMPLATE `<the station line, if any>`、lib/stages.js 的 INIT 規則、controlRules 的 `page:` 行規則（LINK_RULE／REPORT_RULE，lib/stages.js:747-748）。注意 render.test.js 對注入區塊有 2400 字上限，加字要同時削字。建議寫法：每個 URL 獨佔一行，或用 `<>` 包起來，URL 後不得直接接全形標點。disposition：do now。

## 使用者問：TODO 現在是誰寫的，要不要更完整、腳本限制少一點

誰寫：沒有任何 skill 或 agent 的步驟會自動寫條目，全都是 session 在流程裡「遇到延後的事」時自己呼叫 `todo.js new --body`。呼叫處有五個：skills/fankeel/SKILL.md:300（刻意延後的工作）、skills/fankeel-build/SKILL.md:620（既不擋也不屬於本任務的發現）、skills/fankeel-audit/SKILL.md:217（看起來有問題的 decision）、skills/fankeel-land/SKILL.md:236（land 時的延後項）、skills/fankeel-retro-all/SKILL.md:68（retro 的建議），另有 lib/stages.js:765 要 build 的 implementer 跑 `todo.js new`。手寫的是舊的 `TODO.md` 與 `todo.js migrate` 搬進來的條目；近期的 guard-10、hooks-2、suite-5、away-7、ready-1、station-88/89、handoff-3、title-5 都是 session 用 `todo.js new` 寫的（git 作者是使用者帳號，因為 commit 由 session 代為提交）。

寫得夠不夠完整：我只完整讀了 guard-10、hooks-2、phone-qr-2、title-5、ready-1 的頭段，其餘讀到前 600 字。hooks-2 最完整：來源（判決與機制）、要做成（欄位與路徑）、完成標準（一個測試加判決的 would-flip 條件）三樣都有。guard-10、title-5、handoff-3 有來源與要做成，完成標準較弱或只在句尾。phone-qr-2 只有 583 字，要做什麼清楚，但「完成」只寫「做完才能關 phone-qr-1」，沒說掃到什麼算過。station-88 的標題讓人以為要量，內文沒給量法與通過標準。整體：來源幾乎都寫，完成條件最常缺。

todo.js new（lib/todo.js:484-503）只擋六件事：state 不是 ready／decision／blocked／watch；沒有 description；標題超過 28 欄（CJK 算 2）；id 不是小寫 kebab；id 已存在；沒有 todo 資料夾。它不檢查 body 長度。

todo-check.js 對資料夾模式擋的（scripts/todo-check.js:293-340），逐項判斷：
- bad id、bad state、no title、no description：實際會壞索引與讀取，抓真問題，留。
- long title（28 欄）：讓索引與 gate 一行放得下，但 new 已經擋過一次，check 又擋第二次且對舊條目一視同仁，只在改標題時礙事，可放寬成只警告。
- thin body（內文少於 200 字，lib/todo.js:28）與 no reason（扣掉 migrate 樣板與 description 後仍少於 200 字）：抓的是真問題（沒頭沒尾的條目），但用字數衡量，湊字數就能過，且完成條件缺失反而擋不到。這兩條建議改成要求三個固定小標：來源、要做成、完成條件，而不是字數。
- undated（blocked 與 watch 必須有 stamp）、bad done（done 必須有 sha 與 disposition）：前者支撐 60 天保留題與 7 天重讀，後者是結案證據，都留。
- claimProblems（`count:`／`refs:` 宣稱自動重算）：只對用了這種寫法的條目生效，抓過期數字，留。
- deleted entry（已 commit 的條目被刪）：防止誤刪歷史，留。
- hand TODO.md 與 folder 並存：抓真問題，留。
- 手寫 TODO.md 模式另有 untimed、unclassified、dead link、stale citation、past end、unconditioned、wrong section、bad date、empty timing：只有 blocked／watch 的時間行與連結死活有實際用處，其餘在資料夾模式用不到。
done 的結案另外要 `--sha`、disposition 三選一（lib/todo.js:530-532），這是證據鏈，留。

建議（供 gate 決定）：一、`todo.js new` 對 ready 與 decision 要求 body 含「完成條件：」一行，缺了就拒絕，因為最常缺的是這項；blocked 與 watch 已有 timing 行。二、把 200 字下限改為只在 check 時警告，不再擋。三、long title 在 check 只警告，不擋舊條目。四、不要加新的必填欄位；來源與要做成靠 skill 步驟的範本提示即可。

planned, not built: 5 頁 design-intent（map 未逐頁列出，本輪不影響）
not found: 無（URL 規則在 docs/90-agent/todo 搜 autolink／全形 沒有命中）
unknown: 無
skipped: 1 個超過大小上限、1559 個副檔名沒有宣告樣式（多為 .playwright-mcp 與文件），未開；.playwright-mcp 的 15 個 log／yml 是測試殘留，與本任務無關
users: none — 這輪是 TODO 盤點，不改畫面（do now 裡的 station 兩條在 plan 階段再讀畫面）
considerations: stops=none; away=n; neighbours=none
class: bounded — 逐條修小問題，每條都在既有流程內；結果句：盤點出的八條 do now 都修好並有測試
route: unchanged

我沒有做到的：沒有重查 sec-test 與 GitHub 上的 AI-Coding-Security；沒有實際量 305px 頁面；Watch 條目只讀了條目本身的事件，沒有逐一查外部上游。

reads:
- lib/guard.js:430 — 預答硬停表，guard-10 與 away-7 的改動點
- lib/stages.js:168 — INIT_TEMPLATE 與 INIT 規則，URL 規則要補的地方
- lib/render.js:446 — stationLine，確認程式端 URL 後是空格
- lib/gatereport.js:257 — 每站 gate 決策欄，ready-1 的改動點
- hooks/gate.js — handoff-3 的報告路徑問題
- lib/suite.js — suite-5 減半 worker
- tests/title.test.js — title-5 補測試

```json gate
{
  "plain": {
    "done": "把 47 條 TODO 逐條對照程式與紀錄讀過一遍，另外記下使用者剛提出的 URL 問題。",
    "result": "有 8 條可以在這次直接做（含 URL 新項），3 條要使用者決定，其餘 36 條都在等外部條件或只需保留觀察。",
    "decide": "是否照 8 條 do now 進 plan；全部預答的誤判、gate 要不要列 AI 決策、突變檢驗結果怎麼處置，各有一題。",
    "risk": "沒重查 sec-test 與 AI-Coding-Security；沒量真頁面 305px；URL 規則受注入區塊 2400 字上限限制，加字要同時削字。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，8 條 do now 要不要進 plan？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "接受 bounded 分類與路線不變；plan 為 8 條 do now 各排任務，另三條依下面三題的答案取捨。"},
        {"label": "Stay in Survey", "description": "盤點結果有誤或要先加讀某幾條時選這個，會回到 survey 補讀。"},
        {"label": "連同 TODO 檢查調整", "description": "進 plan 並加一項：ready／decision 新條目必須有完成條件，字數下限與標題長度改為警告。"},
        {"label": "暫停", "description": "先不進 plan，任務停在 survey，之後再用 /fankeel 回來。"}
      ],
      "multiSelect": false
    },
    {
      "header": "預答誤判",
      "question": "全部預答下硬停約一半是誤判（docker --rm、ruff.exe、git merge-base），兩次讓人不在時卡了約十小時，要怎麼處理？",
      "options": [
        {"label": "併入自訂規則並修誤判 (Recommended)", "description": "與自訂預答攔截規則同一批做：先修三類誤判的正規式，再開白名單；影響最小，直接減少誤停。"},
        {"label": "只修誤判", "description": "只改 lib/guard.js 的 HARD_STOPS，不開使用者自訂規則；範圍最小，但使用者仍無法自己加白名單。"},
        {"label": "先放著", "description": "這條維持 decision，本輪不處理；誤停會繼續發生。"}
      ],
      "multiSelect": false
    },
    {
      "header": "gate 決策",
      "question": "plan、verify、audit 的 gate 頁目前不畫報告，要做嗎？",
      "options": [
        {"label": "做 plan 與 verify (Recommended)", "description": "plan 與 verify 的 gate 頁列出報告，plan 逐條列任務與 AI 決策；audit 不做。"},
        {"label": "三站都做", "description": "plan、verify、audit 一起做；範圍較大，plan 階段會多排任務。"},
        {"label": "先放著", "description": "維持 decision，不進本輪。"}
      ],
      "multiSelect": false
    },
    {
      "header": "突變結果",
      "question": "抽樣突變殺率 6 of 30，24 個存活多半是沒有測試釘住那一行，下一步？",
      "options": [
        {"label": "先分類存活者 (Recommended)", "description": "挑出只釘文字的測試與真正漏掉的行為，列成清單再決定補不補；成本低，不改程式。"},
        {"label": "擴大抽樣", "description": "再抽一批檔案，確認 20% 殺率不是樣本偏差；要多花測試時間。"},
        {"label": "結案", "description": "報告已寫，結案不再追。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "盤點完成：8 條 do now，3 題待你決定；之後回 /fankeel 進 plan。"
}
```
