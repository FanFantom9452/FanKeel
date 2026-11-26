---
label: dedup
title: 規則文字去重｜只比整份記憶檔
description: 現在：重複偵測只比整份記憶檔（memory-check.js Jaccard）與同檔條列行（input-check），skills、agents、hook 文字彼此不互比，記憶也不對 plugin 文字。缺什麼：段落級跨檔字面比對、已判過名單、slimmer 逐條記憶對照。不補會怎樣：同一張表在兩個 skill 各放一份已經走樣（land 去向表少列），規則各說各話。
state: done
link: scripts/memory-check.js
done:
  at: 2026-11-27
  sha: 0227c17ba
  disposition: done
  session: d6c0d3de-5efe-476e-b96c-26443c430ed2
---

來源：2026-11-25 判決 semantic-dedup-rules（docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md），pick B 加 D：不做向量。AgentCrew 文章主張語意向量切塊比對找重複與矛盾；判官實測 fankeel 74 檔 1,212 段字面 TF-IDF 比對，≥0.6 的 24 對無誤報，前 40 名分布：近逐字 7、改寫 13、矛盾 1、刻意重述 12、樣板或只是相關 7（刻意重述加樣板共 19 對）。

判決要點（做之前先讀判決全文，以下逐條對應）：
- 為什麼不用向量：記憶那一側只有 20 條（索引已滿），一個 reader 逐條對照約兩分鐘做完，不需先用向量篩；這台沒裝 ollama、profile 未設 security.local、plugin 零依賴，向量無法驗證，向量實測沒跑；相似度不論字面或向量都分不出重複與矛盾（手抽有兩對用字高度重疊、說法卻不同），最後一樣要 reader 對著程式讀。文章的向量其實只做「縮小範圍」這一步。
- 收益在哪：每輪必載只有 MEMORY.md 3,129 bytes、約 777 tokens、已滿 20 條上限，input-check 列不出可刪處，專案層與使用者層都沒有 CLAUDE.md。重複的代價是規則各說各話，不是 token；文章「縮每輪必載」的收益搬不過來。
- 四個動作：找出說同一件事的兩處；找出說相反的兩處；決定哪一處算數、另一處改成指過去；已判過、故意重複的下次不要再報。
- 借的做法：clone detection 的 token 比對加「已知重複」基準檔；圖書館權威檔，一條記憶對全 plugin 而非兩兩互比；法規衝突檢查，矛盾明寫優先、交使用者定；資料庫正規化，一個事實一處，docs-audit.js:645-649 的「一頁讓給另一頁就不再報」已是這個形狀。
- fankeel 已有的：input-check 量每輪必載（input-check.js:96-102）；同檔條列行重複（:113-119）；memory-check 記憶檔互比 Jaccard 門檻 0.5（memory-check.js:45、:67、:74）；slimmer 記憶對程式（fankeel-slimmer.md:41-45）、已有 duplicate 規則（:28）；init-scout 讀各層 CLAUDE.md 找重複與矛盾（fankeel-init-scout.md:47-49）；docs-audit overlaps 只看共用程式檔、不看文字（docs-audit.js:640-648），且寫明「Contradiction is a reading, not a computation」（:640），所以選項 A「現有已涵蓋」不成立。部分有：砍敘事脈絡（slimmer.md:12）、四問篩選缺「把規則搬進 Skill 或 Hook」（skills/fankeel/SKILL.md:507）、清理節奏 14 天（fankeel-audit SKILL.md:52）。沒有：消融實驗（bench.js:2 比的是模型）、skills／agents／hook 文字互比與對記憶、語意向量（ollama 只用來生文字，security-local.js:105）。skills-check.js 不是放這個檢查的地方（它查 script 與 flag 存在，查不到就失敗）。
- 語料規模：skills 17 檔 669 段、agents 18 檔 294 段、記憶 21 檔 92 段，合計 1,055 段約 55.6 萬對；含 hook 長字串為 74 檔 1,212 段 703,988 對。0.3 以上只有 110 對；分布 0.9 以上 5、0.8 段 1、0.7 段 8、0.6 段 10、0.5 段 8、0.4 段 22、0.3 段 56；0.45 上下開始出現樣板。
- 記憶對 plugin 手抽 13 對：3 對到 0.3（兩對真重複、一對只是長得像說的是不同動作）、5 對在 0.15–0.3、4 對只能靠意思（這 4 對全在記憶對 plugin 這一側）、1 條記憶在 plugin 找不到對應。字面實測裡記憶與 skills／agents／hooks 沒有一對超過 0.3。門檻降到 0.15 沒量過，無關記憶檔彼此就有 0.067–0.165（memory-check.js:41-43），推測會淹沒在雜訊。skills 對 agents 題材相近，向量會把題材相近的都排前面（推論，無數字）。
- 不是矛盾的兩例：inflight 不設上限對 fankeel-build SKILL.md:290「eight by default」——lib/profile.js:37 內建預設確實是 8；每次改動都發版對 fankeel-land SKILL.md:222「Only when the user says this is a release」——記憶就是使用者事先說了。兩者都是專案設定蓋過預設。所以記憶側真正有用的產出是兩種：plugin 已寫進去、可提議退場騰出名額的記憶（mockup 那條對應句偏弱）；已有 profile 設定承載的記憶（如 inflight、回覆語言，推論，未核對 profile.json）。
- 行號更正：docs-audit.js 那句註解在 :640，land SKILL.md 那句在 :222。
- 門檻：0.6 是 TF-IDF 餘弦；兩種排法前 40 名有 33 對相同，但 Jaccard 門檻沒單獨量。
- 文章不該照搬：36% 是規則行數不是 token；75%→94% 沒有樣本數、單人單環境；沒給門檻、切塊方式、誤判率、embedding 模型版本；「相似度高多半是重複或矛盾」在我們語料只對一半（前 40 名 19 對是刻意重述或樣板）；每週清理沒有根據。
- 過去判決：兩份瘦身判決都是靠人讀碰巧發現矛盾（2026-11-04-slim-core-concepts.md:150、2026-11-05-slim-quality-away-stops-review.md:139「搬家文字沒逐行比對」），段落級比對會接住；2026-10-18-tencentdb-agent-memory.md:140 當時建議 memory-check.js 加近重複偵測，現在的 Jaccard 就是那次的產物，這次往 skills 與 agents 延伸；沒有任何 TODO 或判決談過規則文字的語意去重。
- 補充細節：文章的第二步（找矛盾）也交給 AI 讀，第三、四步（決定算數、已判過不再報）文章沒提。clone detection（CPD、jscpd）分逐字、改名、改幾行、語意相同四型，實務工具只做前三型，並保留已知重複基準檔。權威檔做法是 20 個標目取代 70 萬對兩兩互比。矛盾交使用者定，fankeel-init/SKILL.md:201「a contradiction is the user's to settle」已這樣寫（未抽查）。位置補齊：fankeel-audit SKILL.md:136（量必載）、:190 與 :220（文件頁互比與一對一個 reader）、:220-223（判讀形狀）；input-check.js:179（只比折疊後完全相同的條列行）；input-check --skills 已列 skills 大小（:214-236，最近的落點）。skills、agents、hooks 佔語料九成以上，正是缺的那塊。字元數：skills 282,022、agents 118,658、記憶 27,015；段落以 80 字元以上計；中日韓字元佔比 2% 以下，幾乎全英文。.fankeel/build 下有 2026-09-15 的 claude-md-context-diet 計畫，推測 CLAUDE.md 是那時瘦掉的（未讀）。實測方法：段落切塊，token 是英文單字與單個漢字加相鄰二元組，TF-IDF 餘弦，只比不同檔的段落。context.md 那段說明在 8 個 agent 檔：judge.md:69、reviewer.md:304、verifier.md:53 逐字相同，另五份改寫過（判決未列哪五份，建置時 grep）。本機沒有 ollama 指令、11434 埠無回應；判官沒把記憶或規則文字送到任何雲端。
- 判決沒查到的：hook 靜態字串總量沒量、字面實測第 41–110 名沒讀、兩篇文章網址判官未重抓（依 brief 背景）、手抽的 Jaccard 是在截短引文上算的只能當參考。另：fan-out 提示總長在這台機器有實際上限（判官第一次寫 workflow 時一萬多字元指令被截斷），判決說值得另開一條 TODO，不併在本條。
- 白話版：同一人寫的講義互抄比字面就找得到；使用者口頭交代的 20 條叮嚀用字完全不同，只能一條條拿去對，不必為此買分類機；最高 24 對沒有一對誤報。

要做（判決 §7）：
1. 先處理已找到的幾對（不必寫程式）：skills/fankeel/SKILL.md:141 與 skills/fankeel-survey/SKILL.md:294 的 Class／Route 表（1.0）；skills/fankeel/SKILL.md:294 與 skills/fankeel-land/SKILL.md:238 去向表（land 少列）；skills/fankeel-design/SKILL.md:76 對 agents/fankeel-implementer.md:57 的依賴規則兩種說法（需人確認是否刻意）；context.md 說明在 8 個 agent 檔（judge.md:69、reviewer.md:304、verifier.md:53 逐字）；hooks/agent-end.js:75 與 hooks/budget.js:109 同一句回傳上限訊息。
2. 把 scripts/memory-check.js:47/:67/:74 的切詞與 jaccard 抽成共用函式，加段落級、跨 skills／agents／hook 字串的候選清單；只列不擋，每次上限 12 對（照 docs-audit.js:48）；門檻建置時重量（0.6 是 TF-IDF 餘弦數字，Jaccard 沒單獨量）；落點由設計決定，input-check --skills 最近。
3. 已判過名單（基準檔）：刻意重述的對寫進去，下次不要再報。
4. 判讀放 audit 站：一對一個 reader 對著程式讀，四種標籤：重複、矛盾、刻意重述、只是相關；矛盾留給使用者在關卡定。reader 不能只看兩段文字（inflight 8 vs unlimited 是專案設定蓋過 lib/profile.js:37 預設，不是矛盾）。
5. agents/fankeel-slimmer.md 加一段：逐條記憶找 plugin 或 profile 裡說同一件事的地方，分已吸收、專案蓋過預設、plugin 文字有誤三種；已吸收的列進 needs approval 提議退場（候選：關卡連結放在問題前、網址獨立一行、離開時照建議走、設計問題前先畫 mockup，未抽查）。
不採用：向量／embedding（選項 C）——這台沒 ollama、plugin 零依賴，且相似度分不出重複與矛盾；翻案條件：裝 ollama 重跑同 1,212 段，向量前 40 有 5 對以上真重複或矛盾落在字面前 200 名之外，才加成 security.local 那種選配（沒設就照原流程，連不上就記進報告並照常跑，fankeel-verify SKILL.md:300-302）；或要靠意思比對的那一側從 20 條記憶長到數百條（跨專案共用記憶、中英混寫文件互比）也改走 C。使用者若只要一次性清掃、不要常設檢查，改走 A 加一次手動清理。不改每週清理，沿用 audit 14 天。雲端 embedding 會送出記憶內容，不用。
完成條件：段落級清單在 fankeel-dist 上跑出包含 Class／Route 表那對的候選，刻意重述的對寫入基準檔後不再出現，有測試；slimmer 在本專案記憶上產出三分類對照；第 1 點各對已處理或標為刻意。
判決其他否定句的處置：docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md:45 兩份「瘦身」判決只談搬文字，不綁本條；docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md:46「別交給外部工具」——本條零依賴、不用外部 embedding 服務，符合；docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md:84「常設檢查 → A 加一次手動清理」見上方不採用；docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md:99 與 docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md:256 過去判決對「不用 embedding」沒定立場，本條是這次才決定不用向量；docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md:130 從別的領域借的做法（clone detection 基準檔、權威檔逐條對照）即第 2、3、5 點；docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md:182「one the project already has before a new one」對 implementer「Never add one」見第 1 點，要人確認。

2026-11-25 判決：[2026-11-25-semantic-dedup-rules](../judgements/2026-11-25-semantic-dedup-rules.md)

使用者原話（2026-11-25）：
- 提問：「幫我分析這篇文章 看看對於我們的工作流有沒有幫助」（附 Threads 貼文：語意向量把規則、文檔切塊比相似度，抓重複與矛盾，每週清理維持 SSOT；連結
  https://www.agentcrew.cc/blog/posts/zh/harness-slim-down-36/
  ）
- 開這條時：「照判決開 TODO」

2026-11-26 2026-11-26 TODO 全表盤點：段落清單跳過 import 區塊（0dd1bd4c2），slimmer 加了記憶對外掛的三分類步驟（19712dab6），13 對已標為刻意。剩一對沒點頭：design skill 與 implementer 的「不必新建、用現有的」那段（配對 284f688613），要使用者確認是刻意保留才標；條目不關。

## 完成紀錄

照答覆標為刻意保留：design 與 implementer 那一對在 audit.json 記成刻意保留。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-d6c0d3de)

- commit 0227c17ba
