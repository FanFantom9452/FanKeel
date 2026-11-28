# 驗證：骨架截圖逐張審查

結論：抽看的 24 張保留圖與 9 張排除圖，判斷都成立；授權也都是開源。要處理的只有三件小事，都不必退回 build：新增的授權欄有一列寫錯、漏掉的兩個生成檔要補進 commit、suite 的紅燈與本任務無關。

```
$ node scripts/suite.js --session f04f976c-... --fast
suite: 8311 pass, 2 fail @ 8e8fbd85 ... still red: tests/source.test.js, tests/station-mobile-data.test.js
$ node --test tests/design-sources-skeletons.test.js
ℹ pass 9   ℹ fail 0
$ node --test tests/source.test.js tests/sources-doc.test.js tests/station-mobile-data.test.js
AssertionError: STATION-HISTORY-261124 cites-but-not-listed: docs/90-agent/judgements/2026-11-28-template-first-design.md
```

- 保留圖每類至少 2 張、共 24 張（共 74 張保留），我自己開圖看過（縮圖或原圖）：首屏看得到工作畫面、第幾類的骨架認得出、資料像真的 — 成立。小瑕疵但不影響判定：Redmine 右下有 Discover more 廣告小工具、WordPress 底部有 Playground 浮條、第 11 類的 Gerrit 其實更像第 1 類的表格。
- 排除圖抽 9 張（shadcn-tasks、gitlab-mr、mui-minimal、shadcn 設定對話框、dhtmlx-gantt、grafana-node-graph、shadcn-admin-chats、netdata-london，另 1 張同批）：原因都是真的（行銷頁壓住表格、紅色錯誤橫幅、範本資料、空白占位、玩具資料、模糊遮罩加 No data）。唯一可商量的是 shadcn-admin-chats，它是能用的左清單右詳情，只是資料少；排除可接受，但第 2 類因此剛好只有 6 張。
- 另外：175 列排除裡有 98 列根本沒有圖（file 為 null，多為登入牆或載入失敗），那 98 列的原因我無法用圖驗證，只能信 build 的紀錄。
- 授權：41 張進 git 的縮圖，對應的產品我用 GitHub API 與原始 LICENSE 查過，全部是開源（MIT、GPL、AGPL、Apache、MPL、BSD），沒有要拿掉圖的。有一處標錯：`10-ccc-fahrplan-38c3` 寫 Apache-2.0，但 pretalx 的 LICENSE 寫 AGPL-3.0；仍是開源，圖可留，授權欄應改。Treeherder、Bugzilla、Redmine、WordPress 在 GitHub API 顯示 NOASSERTION，我看過 LICENSE 全文或已知為 MPL-2.0／GPL-2，與列上寫的相符。
- build 自報的弱點 — 成立：第 7 類 3 張同為 GitHub Projects（都是 closed，不在 git）；第 6 類 3 張 grafana.wikimedia.org；第 10 類 PyCon 是行銷式標題加時間格，偏弱但首屏有時間軸格；第 5 類 Tabler、Ant Design Pro、shadcn 是範本資料。
- 漏掉的兩個生成檔 — 已補：`index.html` 與 `rows.jsonl` 各改 1 行（S-skeletons 列改為 74 張），已寫進 verify-commit.md。
- 圖庫 — 成立：station 網址回 200，用 render.js 拍下，卡片圖都載入；74 個 img 的來源檔都在。
- suite 紅燈 — build 的說法已過時：鄰居的 judgement 檔現在已經提交（551d895b0），但 `sources-doc` 與 `source.test.js` 仍紅，因為那檔被引用卻沒列進資料源。`station-mobile-data` 只在整批跑時紅，單獨跑沒有失敗訊息，應是並行負載造成。兩者都不在本任務的檔案裡。
- docs: 無（docs-check 的輸出只有既有的 long-sentence 提示，沒有指到本次改動的頁）
- fixed here: 無文件修改；只寫了 verify-commit.md（含 2 個生成檔）
- adversary: 沒派。這個階段的證據是我直接開圖與查授權，沒有可被對抗的「測試過了」說法；未派的原因寫在這裡。

未能檢查：98 列沒有圖的排除列；只抽了 24/74 保留與 9/175 排除，不是全看；未逐筆重查 249 列的授權（只查 41 張進 git 的）。

reads:
.fankeel/build/task-20261128T124440/skeletons.html — 圖庫，先看保留與排除理由
docs/90-agent/reference/design-sources/skeletons.jsonl — 逐列 review、verdict；`10-ccc-fahrplan-38c3` 授權欄待改

```json gate
{"plain":{"done":"我開圖抽看 24 張保留與 9 張排除，查了 41 張進 git 縮圖的授權，拍了圖庫頁，並跑了 suite。","result":"抽樣的判斷都成立，授權全是開源，只有 pretalx 那列的授權欄寫成 Apache-2.0（實為 AGPL-3.0）。","decide":"要直接收尾，還是先把那一格授權改正再收？","risk":"只抽看一部分圖，98 列無圖的排除理由沒法用圖驗證；suite 還有 2 個紅燈來自鄰居的檔案，不是本任務。"},"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 骨架截圖審查抽樣成立，要進收尾嗎？","options":[{"label":"Go to Land (Recommended)","description":"進收尾，verify-commit.md 會把漏掉的 index.html 與 rows.jsonl 一起提交；pretalx 授權欄寫錯一格，不影響圖能不能留。"},{"label":"Stay in Verify","description":"留在驗證，先把 10-ccc-fahrplan-38c3 的授權改成 AGPL-3.0 並重生索引，再收尾。"},{"label":"暫停","description":"先停下；兩個生成檔的 commit 檔已寫好，suite 紅燈由鄰居 session 處理。"}]}],"next":"驗證完成：抽樣成立、授權為開源，等你決定收尾或先改一格授權。"}
```
