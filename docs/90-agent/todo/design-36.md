---
label: design
title: design｜元件卡進 brief
description: 現在：只講單一元件的規格沒有任何寫程式的角色會讀到。缺什麼：每個元件一張卡，plan 任務點名元件，build 產生 brief 時把卡片全文接進去。不補會怎樣：做彈窗、表格時照不到那些規格，參考檔等於沒有。
state: done
done:
  at: 2026-11-28
  sha: 98753ce77
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：[2026-11-26-component-spec-home.md](../judgements/2026-11-26-component-spec-home.md)（pick: D）；決定題 design-28。
要做成：skills/fankeel-design/reference/components/README.md 列封閉詞表，<詞>.md 一張一元件、至多 12 條、每條帶 TAGS 標籤；planner 在新做或改動元件的任務寫 **Components:**（至多 3 個或 none）；scripts/ledger.js 的 writeBrief 在任務內文後接 ## Component specs，沒點名的 brief 逐位元組不變；詞未知或卡片不存在就非零結束。lib/plantasks.js lint 加四條。設計站、mockup、design-traits 都不讀這些卡。
順序：design-31（fk/49e73102 上的 7ece3a32d，也改 lib/plantasks.js）落到 main 之後才動。
完成條件：tests/brief-components.test.js 證明點名 modal 的 brief 含 modal 卡每一條、沒點名的 brief 不變；lint 四條各一個會失敗的測試；首批卡片依 census 的 44+7 條分好。
判決的邊界（不動、不重判）：2026-11-26-component-spec-home.md:26、2026-11-26-component-spec-home.md:36、2026-11-26-component-spec-home.md:37、2026-11-26-component-spec-home.md:39、2026-11-26-component-spec-home.md:77、2026-11-26-component-spec-home.md:91、2026-11-26-component-spec-home.md:93、2026-11-26-component-spec-home.md:127、2026-11-26-component-spec-home.md:151。

2026-11-27 設計全文照判決（冷讀 1 補，抄自判決 :62-:68、:87-:119、:123-:129、:147-:152）： - why: implementer 只讀 brief 點名的檔，brief 由 `ledger.js brief` 從 plan 任務內文組成，目前沒有任何設計輸入（`scripts/ledger.js`、`:165`，已抽查）；不靠記性的入口只有「plan 欄位 + brief 產生器」。 - 卡片直接印進 brief 就一定被讀到；build 的逐任務 reviewer 本來就拿 brief 對 diff（`skills/fankeel-build/SKILL.md`，已抽查），C 的事後對照不必另做。 - 分檔才能只帶點名的幾張（每任務上限 3 張 × 12 條）；合成一份只能整份帶，回到判決反對的「等於全載」（census `:133`、`:159`，已抽查）。 - 不選 B：路由只看產品性質與 surface，沒有元件訊號（`lib/designtraits.js`，已抽查），檔名也看不出元件；「寫程式階段自動帶上」是第 2 題沒被選的選項（census `:160-162`）；design-31 正在改同兩個檔（7ece3a32d，只在 fk/49e73102）。 - 不照 A 的寫法：plan 的 `Read:` 只收路徑（`skills/fankeel-plan/SKILL.md`），參考檔在外掛裡，路徑寫進專案的 plan 會綁死機器與版本；也不放 `rules/`，`tests/design-rules.test.js` 釘死那裡只有 10 個模組。 - would flip if: 44+7 條依元件分完後，湊滿 3 條的元件不到 3 個 → 改成一份 `components.md`、整份接進畫面任務的 brief（那時全文也在 36 行內）。 - 試跑 5 份 plan 有 2 份以上 `**Components:**` 填錯或該填卻填 `none` → 撤掉欄位，改由 build 的 reviewer 依 diff 動到的元件對照卡片。 **位置與形狀** - 待建的元件卡目錄 README：封閉詞表，一行一個元件詞，寫明涵蓋什麼與觸發字。開頭一句寫明「設計站不讀，build 的 brief 產生器讀」。 - 待建的元件卡目錄下 <詞> 一檔：一張一個元件，條列至多 12 條，每條結尾帶來源標籤，沿用 `tests/design-rules.test.js` 的 TAGS（`ux-snacks`、`ux-dose` 已在裡面）。 - 卡片的收錄規則沿用場景卡那一套（census `:353-354`）：超過 12 條的留在 ui-guide.md，在來源去向表標「參考：超出上限」；挑選順序是兩個以上來源都講的、可驗證的、現有模組沒有的；禁止句保留否定（census `:66`）。 - 9 條待決的相反規則在定案前不進卡（census `:365-372`，第 4 題）。其中「送出後按鈕要不要停用」就是按鈕規則。 - 首批卡片：把 44+7 條（census `:262`）依元件分一次，湊滿 3 條的元件才開卡。元件詞不得與 design-31 的 14 個場景詞重複，`overlay` 已經是場景詞。 - ui-guide.md 留在 `docs/90-agent/reference/` 當原始語料，不搬。 **查法** 1. plan 站：planner 在「新做或改動某元件」的任務寫 `**Components:** modal, table`，至多 3 個；沒有就寫 `**Components:** none`。解析比照 `**Flows:**`（`lib/plantasks.js`、`:121`）。 2. 欄位說明寫在 `agents/fankeel-planner.md`（現在 2199 位元組）和 lint 訊息裡，不寫進 `skills/fankeel-design/SKILL.md`，它的位元組上限快滿了（census `:341`）。 3. build 站：`writeBrief`（`scripts/ledger.js`）在 `task.body` 之後接一節 `## Component specs`。第一行固定寫「已核准的設計稿或任務內文不同時，以它們為準」，其後是每張點名卡的條列全文。 4. 沒點名或寫 `none` 的任務，brief 與現在逐位元組相同，比照 `taskChecksLine` 的做法（`scripts/ledger.js`）。群組共用前綴 `prefix()`（`scripts/ledger.js`）不動，快取才不會失效。 5. 卡片檔不存在或詞未知時，`ledger.js brief` 以非零結束，不靜默丟掉（census `:345`、`:348` 對場景詞的同一條要求）。 6. 不動的檔：`lib/designtraits.js`、`scripts/design-traits.js`、`agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`、`skills/fankeel-design/SKILL.md`、所有 hook。 **plan lint**（加在 `lib/plantasks.js` 的 `lint()`，每條都能寫成會失敗的測試） - 詞不在詞表：報錯。 - 超過 3 個詞：報錯。 - 畫面任務沒有 `**Components:**` 行：報錯，`none` 可解。畫面任務指帶 `**Flows:**`，或 `Modify:` 裡有 `lib/uidetect.js` 認得的 UI 檔。 - 任務文字出現觸發字而沒點名：提醒，比照 design-31 的 SCENE_WORDS。 **驗證** - 主要那一條，待建的 brief-components 測試：暫存 plan 裡 Task 1 寫 `**Components:** modal`、Task 2 不寫。Task 1 的 brief 含 `## Component specs` 與 modal 卡每一條；Task 2 的 brief 不含該標題，內容與沒有這功能時相同。變紅條件：`writeBrief` 不接卡片。 - lint 四條各一個測試，寫法比照 `tests/plantasks-shared-files.test.js`。 - 釘住卡片：README 詞表等於目錄檔名；每張至多 12 條；每條有 TAGS 內的標籤；design-31 落地後再加「元件詞與場景詞不相交」。 - 釘住「設計站不讀」：`skills/fankeel-design/SKILL.md`、`design-guide.md`、`direction.md`、`agents/fankeel-mockup.md` 和 `design-traits.js` 的輸出都不含 `reference/components`。 **順序**：design-31 的 commit 7ece3a32d 只在分支 fk/49e73102，它也改 `lib/plantasks.js`（+50 行）。這份設計的實作排在它落到 main 之後。 為什麼（判決 :123-:129）： - 第 2 題的答案是「留在參考檔，等寫程式做到那個零件時再查」（census `:154`、`:418`），判決的理由是「短條文隨身、細則到場才查」（census `:301`）。設計站不注入、元件不成為第三層（census `:130`）。 - 參考在那份判決裡的定義是「有檔案但沒有 agent 載入」（census `:30`，reader 引述）。只放檔不做查法（C）就維持這個狀態。render reviewer 的 brief 沒有多一份對照檔的位置，它對的是設計稿，而元件細節本來就不在設計稿上（census `:156`）。 - implementer 的規則是「Files 區塊沒點名的檔回報 blocked，不去找」（`agents/fankeel-implementer.md`、`scripts/ledger.js`）。所以元件規格要嘛被 plan 任務點名，要嘛不存在。 - 知道「這項任務做的是彈窗」的是 planner，它讀設計檔的流程表和檔案表。build 站只拿到檔名和任務文字。 - 用詞而不用路徑：plan 存在使用者的專案裡，卡片在外掛裡。詞由 `ledger.js` 依自己的位置解析，跟 design-31 用場景詞再解析成卡片路徑是同一個形狀。 - 印進 brief 而不是只附一行路徑：只附路徑的話，「真的讀了」只能事後翻逐字稿證明。`scripts/conversation.js --sidechain --tools` 印得出子代理的工具呼叫（`lib/conversation.js`），但目前沒有任何「某 agent 開過某檔」形式的測試。印進 brief 就能用一條確定性的單元測試釘住。 - 代價有上限：只有點名的任務多出至多 36 行，其餘任務一個位元組不多。 已知缺口（判決 :147-:152）： - 沒有 plan 的小任務不經過 `ledger.js brief`，這份設計帶不到卡。依據是 reader 引述的 build SKILL.md `:172-176`，我沒抽查。 - 我只查了 `writeBrief` 寫的 brief 檔。`agents/fankeel-implementer.md` 說另有「前綴 + 任務文字接在 prompt 最後」的路線，實作時要確認那條路也接到卡片。 - 逐元件的條數沒有任何檔案算過。44 與 7 是去處表的數字（census `:262`）；同一判決的另一張表寫 49 與 8（`:245`、`:247`），兩者沒對帳。reader 另回報這些分類是單一 reader 的判斷、沒有複核（census `:199`，我沒開）。 - designmotionhq 的 513 條只有文字、沒有機器清單；60 篇抽樣裡 23 篇屬單一元件（census `:248`）。之後補進來時，卡片很可能頂到 12 條上限。 - 現有 10 個模組裡本來就有單一元件規則（census `:249-250`，47 與 55 條），設計站照舊讀。卡片不得重抄、不得相反；這一點沒有測試能自動檢查。 - plan 與 build 兩份 SKILL.md 有沒有位元組上限我沒確認，所以設計把說明放在 planner 的 agent 檔。

## 驗收證據

2026-11-30 實跑輸出（design-36.txt，167 行，末 40 行）：

```text
  ...
# Subtest: lint is silent for two tasks on one file, an index file, and a file read by two
ok 2 - lint is silent for two tasks on one file, an index file, and a file read by two
  ---
  duration_ms: 2.1011
  type: 'test'
  ...
# Subtest: lint counts a ranged entry as its file
ok 3 - lint counts a ranged entry as its file
  ---
  duration_ms: 0.4365
  type: 'test'
  ...
# Subtest: lint names a Read: of a file a neighbour writes, once per pair
ok 4 - lint names a Read: of a file a neighbour writes, once per pair
  ---
  duration_ms: 0.5509
  type: 'test'
  ...
# Subtest: lint is silent for a Read: of a file whose writer groups already separates
ok 5 - lint is silent for a Read: of a file whose writer groups already separates
  ---
  duration_ms: 0.4137
  type: 'test'
  ...
# Subtest: the plan skill says lint reports both
ok 6 - the plan skill says lint reports both
  ---
  duration_ms: 0.4742
  type: 'test'
  ...
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 89.2326
```

## 完成紀錄

五張元件卡經 Components 行進到 planner 的 brief，ledger lint 會檢查。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit 98753ce77
