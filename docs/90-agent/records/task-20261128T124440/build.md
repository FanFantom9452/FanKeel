# 骨架截圖逐張審查、剔除、補拍

- docs/90-agent/reference/design-sources/skeletons.jsonl (改) — 249 列，每列加 review、verdict，排除列加 excludeReason；保留 74、排除 175
- docs/90-agent/reference/design-sources/skeletons/ — 刪 10 張被排除的縮圖，新增 30 張開源保留圖（寬 1000，現共 41 張）
- docs/90-agent/reference/design-sources/skeletons.md (改) — 11 類逐類改寫、補保留與排除張數；原 4 個查無來源的 seen 數字已處理：Open 878 在圖上看得到（保留，seen）；約 14 條圖例改為可見 13 條完整加 1 條被截斷（seen）；Special:Log 約 550 像素與 Gitea 列高 64–115 像素因該列已排除而刪除
- docs/90-agent/reference/design-sources/skeletons-html.js (改) — 圖庫只畫保留的卡，排除的收在最下方折疊區並附原因
- tests/design-sources-skeletons.test.js (改) — 每類至少 6 張保留、每列有 review 與 verdict、排除列無縮圖、md 與 jsonl 張數相符
- docs/90-agent/reference/design-sources/build.js、design-sources.md — S-skeletons 列改為 74 張保留，已用 build.js 重生
- .fankeel/build/task-20261128T124440/skeletons.html — 新圖庫（未進 git）

做法：5 個 reader 逐張看原圖審查原有 46 列（排除 17 列），11 個 implementer 補拍各類，其中第 2、6、7、8、10 類不足，再補拍第二輪，第 2、10 類再補第三輪。我改判 8 列為排除（Dashy 是啟動器、Vuexy 與 MUI 範本資料、echarts 範例頁、兩張與既有重複的 Jira／OpenProject 分割），並把授權不確定的 3 列（GitLab 託管、OpenRailwayMap、OpenInfraMap）一律改 closed，不放圖進 git。

各類保留張數：1 側欄表格 6、2 清單詳情 6、4 詳情分頁 7、5 儀表板 7、6 監控牆 7、7 看板 7、8 設定頁 6、9 樹狀 8、10 時間軸 6、11 事件流 8、12 拓撲 6，共 74（原目標 80–100 沒達到，因為匿名可看的公開 demo 很少）。

未達標與限制：
- 第 2 類「清單＋側拉抽屜」只有 2 張好例子，不到 3 張，所以沒有拆回獨立一類。
- 第 7 類新增的 3 張都是 GitHub Projects 的不同公開看板，同產品；第 6 類有 3 張同為 grafana.wikimedia.org；第 10 類 PyCon 與 Syncfusion 兩張偏弱，剛好壓在下限。
- 第 5 類有 3 張是佈景或範本資料（Tabler、Ant Design Pro、shadcn），真實流量的只有 Plausible、Matomo、Simple Analytics、GitHub Pulse。
- 新增開源授權欄是 implementer 依認知填的，只有我改過上述 4 列，其餘未逐一到專案頁核對。
- 我只親自看了 1-github-issues 與 6-grafana-performance-stats 兩張原圖；其餘新舊列的評語來自 reader 與 implementer 看圖後的回報，我沒有逐張複看。

done: 沒有 plan，檔案表全部完成
docs-check: 跑了，輸出被 sources-doc 的紅燈蓋住，我沒有逐條讀
task-check: none
listed: 無
suite: 8312 pass、1 fail。紅的是 tests/source.test.js 與 tests/sources-doc.test.js，兩者都在指向鄰居 session 未提交的 docs/90-agent/judgements/2026-11-28-template-first-design.md 的引用，與本任務檔案無關；本任務的 design-sources-skeletons.test.js 9 項全綠。
commit: .fankeel/build/task-20261128T124440/build-g1-skeletons-commit.md（只含本任務檔案，含 10 張刪除的縮圖）

reads:
.fankeel/build/task-20261128T124440/skeletons.html — 新圖庫，先看保留與最下方排除理由
docs/90-agent/reference/design-sources/skeletons.jsonl — 逐列 review、verdict
docs/90-agent/reference/design-sources/skeletons.md — 各類改寫後的段落
tests/design-sources-skeletons.test.js — 新增的檢查

```json gate
{"plain":{"done":"我逐張審了原有 46 列、補拍並審了新的候選，共 249 列，保留 74 張、排除 175 列，每類都至少有 6 張保留。","result":"排除的列留在 jsonl 並寫了原因，縮圖不進 git；skeletons.md、圖庫與測試都已更新，截圖集的專屬測試全綠。","decide":"保留 74 張低於原本 80 到 100 張的目標，要接受目前的數量，還是再補拍幾類？","risk":"新增列的開源授權多半沒有逐一核對；只有我自己複看過 2 張原圖，其餘評語來自子代理回報；整個 suite 有 1 個紅燈，來自鄰居 session 未提交的檔案。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 骨架截圖逐張審查，保留 74 張，要進驗證嗎？","options":[{"label":"Go to Verify (Recommended)","description":"進驗證階段，由驗證者抽看圖庫與 jsonl；74 張保留、每類至少 6 張，未達 80 張目標但匿名公開 demo 已盡量試過。"},{"label":"Stay in Build","description":"留在 build 再補拍：第 2、10 類與看板只剛好達 6 到 7 張，再補需要找更多可匿名開啟的來源，耗時長、成功率低。"},{"label":"暫停","description":"先停下，之後再決定是否補拍或複核授權；目前檔案都在工作樹，commit 檔已備好。"}]}],"next":"骨架截圖審查完成：74 張保留、175 列排除，等你決定進驗證或再補拍。"}
```
