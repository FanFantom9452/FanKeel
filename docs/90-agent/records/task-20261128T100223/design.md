# design — 收集內部系統版型截圖並依頁面骨架分類（design-sources）

## Situation

- 誰用：之後的 fankeel-design 任務（畫四張方向草圖、骨架試走）要從這份分類挑起點；使用者在 station 頁上看。
- 現有：design-sources 只有規則條文，沒有任何按骨架分類的後台截圖（survey.md）；Mobbin 不能當圖源（mobbin 判決 :116）。
- 規模：幾十到上百張，十二類左右，每類至少 3 個真實例子。
- 不做：不改 fankeel-design skill（判決第 3 節是另一個任務）。

## Approach

用 repo 自帶的 `scripts/render.js --act`（等 8 秒再拍，已在 Grafana Play 試通，`.fankeel/tmp/design-skeletons/pilot/grafana/s.png`）去拍**公開、免登入的真系統線上 demo**，每張記下產品、網址、畫面上看得到的筆數，依頁面骨架分十二類，寫成一份 markdown 索引與一個 station 看得到的圖庫頁。

候選圖源（全是可公開進入的 demo，不用 Mobbin、不登入付費帳號）：Grafana Play、Elastic demo（Kibana）、Metabase／Superset 公開 demo、react-admin demo、Refine demos、Ant Design Pro preview、shadcn/ui examples、Twenty CRM、Plane、ERPNext／Odoo demo、Home Assistant demo、Uptime Kuma／Netdata demo、Directus／NocoDB demo、try.gitea.io、ci.jenkins.io、Argo CD demo、GitHub 公開 Projects 看板。

十二類骨架（初版，收的時候可以併或拆）：

1. 側欄＋全寬表格（清單型後台）
2. master-detail：左清單、右細節（郵件、工單）
3. 清單＋側拉抽屜／詳情面板
4. 單筆詳情頁＋分頁籤（record page）
5. KPI 卡＋圖表格（dashboard）
6. 監控牆：等大面板格、時序圖（Grafana 類）
7. 看板（kanban）
8. 設定頁：左側分類＋右側表單
9. 樹狀＋內容（檔案、階層）
10. 時間軸／行事曆／甘特
11. 事件流／日誌：篩選列＋無限捲動
12. 拓撲／節點圖／地圖

每類寫：典型排法（一段）、適合的工作、適合的筆數、在多少筆會壞——每個會壞的數字標 `seen`（截圖上真的看到分頁、捲動、截斷）或 `inferred`（由列高、視窗高、每頁筆數、欄寬推算，寫出算式）；至少 3 個**自己拍的**例子（產品、網址、截圖檔、看到的筆數）。只有文件頁網址的不算例子；湊不到 3 張的類別併進鄰類或拿掉（甘特、拓撲最可能）。

拍之前每個網址先匿名開一次，要登入的就剔除。jsonl 每列記 `license`（開源授權名或 `closed`）：開源產品的截圖依第二題處理；閉源或條款不明的只留網址與文字描述，圖不進 git。

| file | change | dispatch |
|---|---|---|
| `docs/90-agent/reference/design-sources/skeletons.md` | 新增：十二類骨架索引（排法、工作、筆數、會壞的筆數、例子與來源） | in-session，因為分類判斷要看過全部截圖 |
| `docs/90-agent/reference/design-sources/skeletons.jsonl` | 新增：一張截圖一列（id、類別、產品、url、拍攝日、看到的筆數、license、檔名） | implementer, sonnet ×4 平行拍攝，各負責三類 |
| `docs/90-agent/reference/design-sources/skeletons-html.js` | 新增：由 jsonl 生成圖庫頁，寫到 `.fankeel/build/task-20261128T100223/skeletons.html`（station 只開 `.fankeel/build/` 下的頁；完成標準要你在 station 上看過） | implementer, sonnet |
| `tests/design-sources-skeletons.test.js` | 新增：jsonl ≥36 列、每列圖檔存在（license 非 closed 者）、skeletons.md 每類排法／工作／筆數／會壞欄都有值且帶 seen 或 inferred、每類自拍例子 ≥3 | implementer, sonnet，先寫測試 |
| `docs/90-agent/reference/design-sources/build.js` | 來源表加一列「內部系統骨架截圖 [skeletons]」，重跑生成 design-sources.md | in-session，一行 |
| 截圖檔 | 依你在下面第二題的選擇：進 git 的縮圖目錄，或留在 `.fankeel/tmp/design-skeletons/` | — |

proves it done: `node --test tests/design-sources-skeletons.test.js`——現在檔案不存在所以失敗，收完才過；另外你在 station 圖庫頁看過說可以（這是任務的完成標準，不是測試）。
against the map: `docs/90-agent/reference/design-sources.md`（生成頁，只透過 build.js 加一列）；no conflict
unverified: 各 demo 站今天是否都還開著、免登入；拍不到的類別（例如甘特、拓撲）可能要退回文件頁網址，那一類的「例子」就只有網址沒有自己拍的圖。
spec: in chat（本頁）；沒有另畫 mockup，因為這次的產物是參考索引不是產品畫面（survey: scale none — no screen），你要看的頁就是 build 生成、verify 時給你看的圖庫頁。

## Design review

fankeel-reviewer 回 8 點，全部處理：

1. 會壞的筆數靜態圖看不出來 → 改成每個數字標 `seen`／`inferred` 並寫算式。已改。
2. 檢查只數網址 → 改成 `tests/design-sources-skeletons.test.js` 檢查列數、欄位、圖檔與 tag。已改。
3. 「你看過說可以」不能失敗 → 從 proves-it-done 移出，保留為任務完成標準。已改。
4. 只有網址的例子會讓類別過關 → 只算自拍，不足 3 張的類別併或拿掉。已改。
5. 圖庫頁不在 ask 內 → 保留，因為任務完成標準要你在 station 看過，而 station 只開 `.fankeel/build/` 的頁；不另寫進 docs。部分採納。
6. 重拍腳本是臆測 → 拿掉，jsonl 記網址、日期、檔名即可。已改。
7. 圖源條款沒查 → 每個網址先匿名試開，要登入的剔除；每列記 license，閉源的圖不進 git。已改。
8. 進不進 git 應依 license → 改成只問開源產品的圖要不要進 git，拿掉原圖選項。已改。

- design-review: 8 items, 8 fixed

```json gate
{
  "plain": {
    "done": "我在 Grafana Play 試拍成功一張，也請 reviewer 看過設計，8 點意見都改進設計稿了。",
    "result": "提案是拍二十幾個公開免登入的 demo，分十二類骨架，每類至少 3 張自拍圖，會壞的筆數標看到或推算，另有一支測試數得出缺什麼。",
    "decide": "你要決定照這個方法進 build、之後要不要交棒，以及開源產品的截圖縮圖要不要進 git。",
    "risk": "我還沒逐一確認每個 demo 站今天都開著、免登入，所以甘特、拓撲這類可能湊不到 3 張而被併掉。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 收集內部系統版型截圖，照這個方法拍公開 demo 分十二類嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准：拍公開 demo、分十二類骨架、每類≥3 自拍例、測試把關、station 圖庫頁；之後各站自動走建議選項。不刪任何檔。" },
        { "label": "Go to Build — 每站照問", "description": "核准同一個方法，但 verify、land 的 gate 仍逐站問你。" },
        { "label": "Stay in Design", "description": "還要改分類或圖源（例如換掉某幾類、加指定產品），在 design 再調一輪。" },
        { "label": "暫停 Design", "description": "先停在這裡；next 記成「design 待你決定方法與圖片存放」。" }
      ]
    },
    {
      "header": "圖片存放",
      "question": "開源產品的截圖縮圖要不要進 git？",
      "multiSelect": false,
      "options": [
        { "label": "縮圖進 git (Recommended)", "description": "寬 1000 的 JPEG，一張約 100KB，百張約 10MB；worktree 裡的設計任務也看得到。閉源產品的圖一律不進。" },
        { "label": "都不進 git", "description": "圖全留 .fankeel/tmp/，只 commit 索引與網址；repo 不變大，但 worktree 看不到圖。" }
      ]
    }
  ],
  "next": "design 待你決定方法與圖片存放"
}
```
