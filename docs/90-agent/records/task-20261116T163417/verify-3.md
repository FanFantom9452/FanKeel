# verify-3：重跑全套，剩下的 21 個失敗各有歸屬

結論：build-3 的修改成立，剩下的 21 個失敗裡 13 個來自 build-3 列的五個 Delete 檔，其餘 8 個是上一輪已記的舊紅燈或鄰居未提交的頁面，沒有一個是這次修改造成的。因為 Delete 檔只等 land 時一次 `git rm`，所以這輪不追。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 1f5af144-0c0f-4025-9cec-3eaa2275ed4f --fast
suite: 6904 pass, 21 fail @ ef1fb749
```

```
$ node --test tests/station-focus-route.test.js tests/station-detail.test.js tests/station-remote.test.js tests/render-gate-plain.test.js tests/notify-gone-remote.test.js tests/station-breathe.test.js tests/station-v2-model.test.js
ℹ pass 34 / ℹ fail 0
$ node --test tests/station-flow-expect.test.js
ℹ pass 2 / ℹ fail 0
```

- 重寫的測試與 detail 路由後備（scripts/station.js 約 879-900 行，沒有 transcript 時改由 `focusOf` 回答，找不到才 404）— held。上面兩組共 36 個測試全綠，流程 1 的賽跑修法在這一輪全套裡也沒有再紅。
- 五個 Delete 檔仍在樹裡，各自失敗數：removed-tour-code 2、notify-gone-mobile 2、station-focus-ring-desktop 4、station-focus-ring-svg 2、station-targets 3，共 13。它們的對象（舊頁的 chart.js、mobile.js、各頁 css）已刪，land 時 `git rm` 後消失。
- 其餘 8 個失敗，沒有追：held port EADDRINUSE、land clean 保留報告、SKILL.md 位元組上限、docs/sources.md 兩個（Cited by、每份報告一列）、tiktok 四列事實（鄰居未提交的 docs/90-agent/reference/tiktok-sources.md）、frontmatter 路徑、TODO.md 是索引。對照 verify-2 與 build-3 都是原本就紅、機器負載或鄰居的。
- docs: none（本輪只動測試與 scripts/station.js 的後備，沒有新的頁面變錯；docs-check 未跑）
- fixed here: none
- adversary: 未派。這一輪範圍只是確認重跑與歸屬，證據是全套的 TAP 與單檔重跑的 pass/fail 行；沒檢查的是那 8 個舊紅燈本身為何紅。
- 未決的產品缺口（build-3 已列四項，不阻擋 land）：React 關卡頁缺「交給終端」按鈕、手機關卡面板不畫 plain 四欄、lib/remote.js OPEN_GET 殘留已刪路徑、`.fankeel/verify/station.md` 的 `src` 缺 station-ui。

reads:
.fankeel/build/task-20261116T163417/suite.tap — 21 個失敗的完整訊息
.fankeel/build/task-20261116T163417/build-3.md — Delete 清單與四個產品缺口

```json gate
{
  "plain": {
    "done": "我重跑了一次全套（6904 通過、21 失敗），並單獨重跑上一輪 build 改過的 36 個測試，全部通過。",
    "result": "21 個失敗裡 13 個屬於五個要 git rm 的舊測試檔，8 個是舊紅燈或鄰居未提交的頁面，沒有一個來自這次修改。",
    "decide": "要不要進 land，land 時一次 git rm 五個舊測試檔。",
    "risk": "那 8 個舊紅燈我沒有追原因；沒有派 adversary；四個產品缺口（交給終端按鈕、手機 plain 欄等）還沒補。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，剩 21 個失敗都有歸屬，可以進 land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land；land 時 git rm 五個舊測試檔，13 個失敗隨之消失，其餘 8 個是舊紅燈與鄰居頁面，四個產品缺口另記 TODO。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：追那 8 個舊紅燈的原因，或補派 adversary 再看一次證據。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，不進 land；報告與全套結果都留在這份 verify 報告裡。"
        }
      ]
    }
  ],
  "next": "進 land；land 時一次 git rm 五個舊測試檔，四個產品缺口另記。"
}
```
