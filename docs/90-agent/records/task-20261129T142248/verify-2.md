# Verify 第二輪報告

結論：這一輪還不能進 audit。程式修正本身成立，但 render 審查仍回 `fix`，原因是 `assets/station-v2/` 底下已提交的打包檔（bundle）比原始碼舊，使用者看不到新的 focus 外框與 title；另有一個 F2 走不通和一個 title 與文字不一致的小錯。要回 build 重新打包、補一個 fixture、修 title，再重拍。

```
$ node scripts/suite.js --session 75b346b5-ee60-4607-b2d0-6813056b6048 --fast   (HEAD 0db6e21b)
suite: 8749 pass, 2 fail @ 0db6e21b — retried tests/fixture-start.test.js, tests/serve.test.js alone, passed: a held port rejects well inside 60s and names EADDRINUSE; a serve started detached outlives the process that started it and the one above that
```
```
$ node --test tests/sources-doc.test.js   (修之前紅，fixer 加一列後)
ℹ pass 2
ℹ fail 0
```
```
$ node scripts/blocks.js --range 7fe0bb588..0db6e21b5
work-card — 0 gone, 0 guarded, 17 unguarded
```

- test-audit 正規式放寬 — held：對抗審查讀到 `tests/test-audit.test.js:192` 的 `m` 旗標接受尾巴，缺行仍會失敗，8 過 0 敗；上一輪的紅測試不再出現。
- fast suite 全綠 — 大致 held：8749 過；2 個失敗是兩個已知的埠測試，單獨重跑都過（標為 flaky），不是這次改動造成。`FANKEEL_BROWSER` 沒設，render 類測試用預設瀏覽器。
- work-card 的 focus 外框與兩個 title — did not hold（對使用者而言）：原始碼 `Work.css:19` 有外框，但 `assets/station-v2/app.css` 仍是 `.wk-split:focus-visible{outline:none}`（打包於 02:25，修正在 03:21），也沒有測試或步驟會重新打包或檢查新舊。
- title 與文字一致 — did not hold：`Work.tsx:244` title 用 `s.task ?? s.id`，顯示文字用 `s.id.slice(0,8)`，task 為空時兩者不同；新測試只因 fixture 都有 task 才綠。
- F1 展開承諾列 — held：render 審查 `walk F1: ok`。
- F2 點「還欠」 — did not hold：`walk F2: stuck`，點下去到 Gate 分頁的空狀態，因為 fixture 沒有開啟中的關卡；可能是 fixture 缺口，但照拍的畫面未達 done when「點一項就到它的關卡或 TODO 條目」。
- 1600x1000 — held：render 審查確認解析度對、版面無溢位。
- card-facts、card-history、d-changes — 仍是 mockup 沒有畫的 `added`：build 已引用 design Q5、Q6 保留；要不要補進 mockup 或刪除由使用者決定。
- verify 拆分撤回 — held（部分）：報告數字與還原狀態對得上，verify 上限 21000 未動；八個測試中六個的 diff 沒讀。
- 資安、silent-failure、comment 三個鏡頭 — 0 findings。
- docs: `docs/90-agent/reference/sources.md` 少 verify-split-eval 一列，使 `tests/sources-doc.test.js`（@docs，fast suite 不跑）紅。docs-check 另列 236 條沒引文的警告，非本次造成。
- fixed here: `docs/90-agent/reference/sources.md:178`，sources-doc 測試 2 過 0 敗（fixer 一位 sonnet 寫入，我重跑確認）。
- adversary: 已打包檔過舊（上面第三項）與 title 不一致（第四項）→ build。

我做的事：派 render 審查員與對抗審查員各一（sonnet，同一個 workflow）、fixer 一位（sonnet）；啟動 28901 站並用 act 步驟重拍。沒做的事：沒有第二位確認者再看對抗審查的兩列（兩列都已由我對照原始碼行確認）；沒量對比；沒拍 empty、error 等狀態（render.json 沒宣告）。

交棒備註：implementer 工作樹 agent-afbb121598e0a1454 留有未追蹤的 `station-ui/node_modules` 連結點，要 `rmdir`，列入收工清單。

reads:
station-ui/src/components/Work.tsx — 第 244 行 title 與文字不一致，及三個 added 區塊
station-ui/src/components/Work.css — 第 18-19 行 focus 外框
assets/station-v2/app.css — 打包檔，需 `npm --prefix station-ui run build` 後重提交
tests/fixtures/station-card/station.js — 補一個開啟中的關卡，讓 F2 走得通
.fankeel/build/task-20261129T142248/work-card-act.json — F1、F2 步驟

```json gate
{
  "plain": {
    "done": "我重跑 fast suite，啟動 28901 站用 act 步驟重拍 work-card，派 sonnet 的 render 審查員與對抗審查員各一，並派 sonnet fixer 補上 sources.md 缺的一列。",
    "result": "fast suite 8749 過、2 個埠測試失敗但單獨重跑都過；F1 通過；render 仍回 fix，因為已提交的打包檔比原始碼舊，focus 外框和 title 使用者看不到。",
    "decide": "你要不要回 build，重新打包 station-v2、補 fixture 的關卡、修 title，再回來重拍；另外，三塊 mockup 沒畫的區塊要補進 mockup 還是刪掉。",
    "risk": "F2 是 fixture 缺口還是真問題沒有確認；六個 render.md 相關測試的 diff 沒讀；沒有第二位確認者；沒拍 empty、error 狀態。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : 盤點分段注入、完整工作流、任務卡、stage、redesign 設計的完成度，挑出可交棒的，打包檔過舊、F2 走不通，要回 build 修嗎？",
      "options": [
        {
          "label": "Back to Build",
          "description": "回 build：重新打包並提交 station-v2、補 fixture 的關卡讓 F2 走通、修 title，再回 verify 重拍。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：先決定 card-facts、card-history、d-changes 要補進 mockup 還是刪除，再一起回 build；不建議，因為打包檔過舊與 F2 不用等這個決定。"
        },
        {
          "label": "暫停 (Recommended)",
          "description": "先停在這裡，等你回來決定；sources.md 已提交，打包檔、F2 與 title 三項維持原樣。"
        }
      ]
    }
  ],
  "next": "暫停：打包檔過舊、F2 走不通、title 不一致，待回 build 修後重拍 work-card"
}
```
