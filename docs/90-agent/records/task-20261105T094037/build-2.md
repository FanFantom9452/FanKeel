# Build 報告：注入瘦身（附上你問的注入流程圖）

你說「打開給我看」：我沒有能開瀏覽器的工具，請從 station 頁或編輯器開啟本檔（流程圖是下面的 mermaid 區塊，需要支援 mermaid 的檢視器）。

先答你的問題：每個 gate 之前會注入什麼，以及拼起來的完整訊息長怎樣。下面的圖與範例都是照 `lib/render.js` 的 `render`（第 275 行起）與 `rulesLines`（第 214 行）寫的，沒有實際跑出來比對；唯一沒追完的是 `lib/stages.js` 裡各站規則的全文，所以範例的 stage rules 只列形狀。

```mermaid
flowchart TD
    A["使用者送出一句話<br/>UserPromptSubmit 觸發 hooks/inject.js"] --> B{"這一站由 stage agent 控制嗎<br/>controlling(stage, 設定)"}
    B -- 否，session 自己做 --> C["render() 組出每回合區塊"]
    B -- 是，brain 做 --> C
    C --> D1["1 FANKEEL ACTIVE — 任務 @ 站 (第幾站 of 共幾站)"]
    D1 --> D2["2 route: survey → [build] → verify …"]
    D2 --> D3["3 class: … — 這個 class 的意思或 dispatch 條款"]
    D3 --> D4["4 registry / project / worktree 行（有才出現）"]
    D4 --> D5["5 touched: 最新 5 條 + N total<br/>（本次新增：濾掉 .fankeel/）"]
    D5 --> D6["6 seen: 前 5 條 + N total (weak)<br/>（本次新增：同上）"]
    D6 --> D7["7 unclaimed / next / context 行（有才出現）"]
    D7 --> D8["8 so far: 本任務的筆記"]
    D8 --> D9["9 also in progress: 其他 session<br/>各自的 touched 也限最新 5 條 + merge: 清單"]
    D9 --> D10{"受控的站？"}
    D10 -- 否 --> D11["10 gate 連結：page: 與 phone:<br/>由 session 自己加在問題前"]
    D10 -- 是 --> D12["連結由 stage agent 的報告帶，這裡不加"]
    D11 --> E
    D12 --> E["11 rulesLines：facts: 行、PLUGIN 路徑、<br/>stage rules（該站規則＋profile 的 prompt.all／prompt.站）"]
    E --> F["12 output shape：該站報告的骨架"]
    F --> G["整串文字作為 additionalContext 交給模型"]
    G --> H["模型寫報告，最後 AskUserQuestion 或 json gate 區塊"]
    H --> I["gate-check.js 與 hooks/gate.js 檢查格式"]
    I --> J["使用者回答"]
    J --> K["答案以 tool result 回來：不觸發 UserPromptSubmit，<br/>只回送短版：站名＋規則＋骨架"]
```

各站 gate 之前的差異只在 `stage rules` 與 `output shape`，上面 1 到 10 的部分每站相同：survey、design、plan、build、verify、audit、land 各有自己的一組規則；受控的站（brain 做的）改用 `controlBlock` 的規則，並把 `Go to <下一站>` 之類的要求改成讀 handoff 檔案裡的 gate。

拼起來的完整訊息（build 站、一個有鄰居的 session，形狀示意）：

```
FANKEEL ACTIVE — 注入瘦身 @ build  (3 of 5)
route: survey → design → [build] → verify → land
class: bounded — …
project: fankeel
touched: lib/a.js, lib/b.js, tests/x.js, tests/y.js, docs/z.md … 12 total
seen: lib/c.js, lib/d.js, lib/e.js, lib/f.js, lib/g.js … 9 total  (weak: from git, no writer)
next: …

so far:
  - Ruling: …

also in progress:
  - 另一個任務 @ plan  (touched: p1, p2, p3, p4, p5 … 8 total)
merge: … — also edited in another worktree; they meet at land

page: <station 網址>        <- 只在不受控的站
<gate 連結規則>

facts: .fankeel/build/<task>/context.md (7)
<plugin> = F:/ymlab/fankeel-dist
stage rules:
  - Never end a stage silently or in prose. Use AskUserQuestion, 3 at least …
  - …（build 站其餘規則，共約 1,400 字元）

output shape:
  - path +12/-3 — what changed
  ...
  then AskUserQuestion
```

這次瘦身砍的是第 5、6、9 三項：原本 `seen:` 一行就 4,259 字元（42 條中 36 條在 `.fankeel/tmp/`），現在最多約 5 條加總數。

## 建置結果

- lib/render.js +14/-4：`capPaths` 做濾除與限長；registry 與 brain 簡報路徑沒動。tests/inject.test.js +5 測試；`.fankeel/.gitignore` +`tmp/`。
- documents.md +1 列、registry.md 改一句、subagents.md 由 `docs-moved.js` 改 5 處行號：文件修改尚未提交。
- commit 25bfbc62，範圍 15cc8329..25bfbc62。reviewer 與變異已跑：`slice(-CAP)` 改 `slice(0, CAP)` 使兩個測試轉紅並已還原；另一個變異未實跑。
- reviewer 其餘三點的 Ruling：stage-agent／subagent 區塊（第 656、885 行）整串列出是刻意（每次派工一次、簡報路徑依你的決定不動）；`overlaps`／`merge:` 清單低風險不動；濾除只認 `.fankeel/` 開頭，未追到絕對路徑的實際反例（未驗證）。
- suite --fast 先前 6428 通過、2 失敗：壽命表一項已修；`tests/sources-doc.test.js` 一項來自另一個 session 的未追蹤判決檔，與本變更無關。
- 未做：`.fankeel/tmp/vcfg/projects` 連結未刪（指向工作區外，留給你，只刪連結不要遞迴）。

done: 1 of 1。

reads:
lib/render.js — `render` 與 `rulesLines`，看各項的順序與條件
docs/90-agent/reference/registry.md — 改寫後的 `touched:` 說明

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 流程圖在本檔 mermaid 區塊（我無法代開），看完是否進 Verify？","options":[{"label":"Go to Verify (Recommended)","description":"流程圖已回答你的問題；限長變更已提交，三處文件修改待提交，vcfg 連結仍待你手動刪除。"},{"label":"Stay in Build","description":"圖或範例哪裡不對就在這裡指出，我改報告；也可改讓 stage-agent 區塊限長。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"Verify：確認限長輸出與 .fankeel/ 濾除，並提交文件修改。"}
```
