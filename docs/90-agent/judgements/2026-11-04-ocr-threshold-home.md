---
judged: 2026-11-04T05:32:27.127Z
model: fable
agent: fankeel-judge
task: "OCR 抽不全的門檻與 VLM 補頁條件放在哪（FanKeel vs ils-bench）"
session: 2465b003-1a27-421a-97d7-d004a80419e1
stage: survey
human: no
---

# 判官 brief 1：unverified／unextractable 門檻與 VLM 補頁條件放哪裡

## Question

# 判官 brief 1：unverified／unextractable 門檻與 VLM 補頁條件放哪裡

html: yes

## 問題

使用者原話：「unverified 與 unextractable 的門檻（OCR 信心值、格式檢查、對照組）要做在 FanKeel 還是 ils-bench？什麼情況下才送 VLM 補頁？範圍是約 4% 無文字層 PDF 和 16 張大圖」

兩個子問題：
1. **放哪裡**：判定一個 OCR 欄位／框是 `ok`、`unverified` 還是 `unextractable` 的門檻與規則（OCR 信心值、料號／數值格式檢查、與文字層或另一引擎交叉、地板對照臂），程式要寫在 FanKeel（通用 plugin，例如 `scripts/cite-check.js` 或新腳本）、ils-bench（領域專案，已有 OCR／溯源工具），還是拆開（哪一半放哪）。
2. **何時送 VLM**：什麼條件觸發把某一頁或某一框送 VLM（例如 Qwen2.5-VL）補讀；不觸發時怎麼辦；VLM 讀回來的東西怎麼驗（它自己也不到滿分）。

## 範圍（survey 已量，不必重量）

- `F:/ymlab/SBIR/ProjectWorkspace/07 裝備廠家提交整後文件資料`：PDF 1283 份可開，49 份（3.8%）前 5 頁全無文字層，頁級 278/4195（6.6%）。
- `F:/ymlab/SBIR/ProjectWorkspace/12 料號申編`：PDF 1122 份，49 份（4.4%）全無文字層，頁級 588/4210（14.0%）；jpg/png 773 張，最長邊 ≥2000px 只有 16 張，其餘多為插圖（由尺寸推得，未目視）。
- TIF 0 張。只抽了每份前 5 頁；docx/xlsx 內嵌圖未量。

## 已有的決定與事實

- 前一判決 `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-04-tech-doc-compare.md`：腳本先抽表對齊、`scripts/cite-check.js`（零 LLM，引句 grep 回原文）、對抗審查只看 fail＋真差異＋抽樣；先在 ils-bench spike，FanKeel 只加 cite-check＋reviewer 一句（bounded）。
- 前一 survey `F:/ymlab/fankeel/.fankeel/build/task-20261104T042325/survey.md`：五步建議（分流→RapidOCR 帶信心與地板對照→VLM 只補失敗頁→仍不過標 unextractable 轉人工、結論不得引用→引文可驗證）。
- 事實卡：`F:/ymlab/fankeel/.fankeel/build/task-20261104T042325/context.md`。

## 選項

- A. 全放 ils-bench：門檻、格式檢查、地板臂、VLM 觸發全是領域知識，寫在 ils-bench（或抽成一個 Trovara／ils-bench 共用的 python 套件）；FanKeel 的 cite-check 只認一個狀態欄（`status: ok|unverified|unextractable`），遇到非 ok 一律 fail。
- B. 拆開：ils-bench 產「每框 OCR 結果＋信心＋格式檢查結果」，FanKeel 的 cite-check 讀一份門檻設定檔（例如 `.fankeel/cite.json`：min_conf、regex、floor_arm）做最後判定。
- C. 全放 FanKeel：FanKeel 加通用 OCR 判定腳本。
- D. 其他（你提）。

VLM 觸發候選條件（請挑、合併或改）：RapidOCR 信心低於某值；格式檢查不過（料號 regex、單位）；兩引擎不一致；該欄位會改變結論（料號、數量、規格值）；頁面類型為爆炸圖件號。

## 要讀的（全部用 reader 讀，回 path:line）

ils-bench／ocr-bench（`F:/ymlab/SBIR/ProjectWorkspace/`）：
- `ils-bench/tools/run_paddleocr.py`、`ils-bench/ilsbench/evidence.py`、`ils-bench/ilsbench/audit_source.py`、`ils-bench/tools/probe_scan_pdfs.py`：現在有沒有逐框信心欄位、框得到／框不到怎麼判、輸出格式是什麼。
- `ils-bench/docs/02-experiments/` 實驗 33、34（地板臂、淨訊號、審核員 FAIL 也要驗）。
- `ocr-bench/docs/03-engines.md`（:272 附近真掃描件、:533 附近爆炸圖 RapidOCR／Qwen2.5-VL recall、純白圖對照、成本秒數）、`ocr-bench/docs/07-conclusions.md`。
- ocr-bench 有沒有 RapidOCR 信心值分布或「信心 vs 正確率」的數字（grep `conf|score|threshold`），有就取，沒有標 unverified。
- 兩專案有沒有 VLM 呼叫程式（grep `qwen|vl|vllm`），以及跑在哪台機器。

FanKeel（`F:/ymlab/fankeel`）：
- `docs/90-agent/reference/subagents.md` 裡關於 plugin 只放通用、領域規則放專案的句子（若有），`.fankeel/map.md` 對 scripts/ 的定位。
- `agents/fankeel-reviewer.md` 判主張不判引註那段（:273–285）。

## 什麼算答案

- 明確判定門檻與規則放哪裡（A／B／C／D），每個元件一行：元件 × 放哪 × 理由 × path:line。
- VLM 觸發條件：一條明確的規則（例如「格式不過 OR 信心 < X 且欄位會改變結論」），X 有數字就給、沒有就說用什麼方法定（例如 ocr-bench 的金標跑一次信心－正確率曲線），不准猜數字。
- VLM 輸出怎麼驗：至少一條機械檢查。
- 對範圍的判斷：4% PDF＋16 張大圖的量，值不值得接 VLM，還是 RapidOCR＋人工清單就夠；估算要標估算。
- 下一步是什麼任務、哪一類（spike／bounded），在哪個 repo。

## 答案形狀

七欄（pick:、why:、against:、risk:、delegated:、unverified:、ask human:），然後 `## 白話`（≤600 字），然後 `## Summary`（含一張「元件 × 放 FanKeel／ils-bench × 理由」表，一張 VLM 觸發決策流程 ```chartroom fence）。用繁體中文。

## Answer

pick: A（全放 ils-bench）＋一條狀態契約：ils-bench 逐框輸出 `status: ok|unverified|unextractable` 與 `basis`（憑什麼 ok），FanKeel 已定的 `scripts/cite-check.js` 只多一個條件「非 ok 一律 fail」，不讀門檻檔、不建 `.fankeel/cite.json`。VLM 觸發：頁別 ∈ {scan, vector_thin} ∧（格式不過 ∨ 無第二來源命中）∧（欄位會改結論 ∨ 頁是爆炸圖件號）；信心數字不當閘門，先跑曲線。
why: 門檻的每個輸入都已在 ils-bench——分流 `probe_scan_pdfs.py:63-72`、第二來源 `evidence.py:59-64`／`audit_source.py:62-64`、地板臂 E34:93「預設輸出」、VLM 程式 `run_parts_vlm.py:25`／`backends.py:108`；FanKeel 零 OCR、唯一 ollama 呼叫只 diff git（context 4）。
  信心數字今天不存在：`run_paddleocr.py:84` 只讀 rec_texts 不讀 rec_scores；ocr-bench 無信心 vs 正確率數字，`04-production.md:800-802` 門檻掃描斷崖「訊號只有三級，要加新訊號不是調門檻」→ B 的 min_conf 沒東西可填。
  一條程式路徑：`extractors.py:5` 教訓（context 5），B 把同一判定拆成兩 repo 兩套碼。
  掃描文字頁 VLM 無增益：`03-engines.md:272-273` RapidOCR fuzzy 1.0000／64s vs Qwen 0.9677／695s 且純白圖 FAIL；VLM 只在爆炸圖有用（:540-541 0.6368→0.7179，聯集 :548 0.8212）。
  OCR 是複核器「只能加疑不能放行」（E34:82-84）→ VLM 讀回來同樣只能 unverified，要第二來源對上才 ok。
against: B 的好處是門檻改 JSON 不改 python，但沒有數字可填，且 `scripts/` 是 lib/ 的薄殼（map.md:76），放料號 regex 違反定位。C：FanKeel 無 OCR、無 GPU、無金標，寫通用判定等於第二套比對碼。「4% 太少不值得標狀態」：12 號夾頁級 14%，料號是改結論欄位，不標就是捏造風險（context 2）。
risk: 16 張大圖未目視；若是照片不是爆炸圖，VLM 第三條件永遠不成立 → 整個 VLM 不用（可接受）。掃描件金標只 14 頁/62 件號（`03-engines.md:285` 「只能排除不能選擇」），RapidOCR fuzzy 1.0 可能高估，spike 要在 49+49 份上重量。兩套 TEXT_MIN（probe 50、ocr_pages 20）不併就是兩條分流路徑。會翻盤：spike 的信心－正確率曲線若有明顯階梯（非三級斷崖），min_conf 才值得進設定檔，變成 B 的半個版本。
delegated: sonnet — `ils-bench/tools/run_paddleocr.py`、`ilsbench/evidence.py`、`ilsbench/audit_source.py`、`tools/probe_scan_pdfs.py`；sonnet — `ils-bench/docs/02-experiments/33-…md`、`34-…md`；opus — `ocr-bench/docs/03-engines.md`、`07-conclusions.md`；opus — grep 兩專案（`ocrbench/figocr.py`、`pipeline.py`、`table_shadow.py`、`docs/04-production.md`、`02-extraction.md`、`ils-bench/tools/run_parts_vlm.py`、`run_parts_paddlevl.py`、`ilsbench/backends.py`、`config.toml`、`models.toml`）；sonnet — `fankeel/docs/90-agent/reference/subagents.md`、`.fankeel/map.md`、`agents/fankeel-reviewer.md`、`docs/01-guide/profile.md`、`scripts/` 目錄；sonnet — `docs/90-agent/judgements/2026-11-04-tech-doc-compare.md`、`.fankeel/build/task-20261104T042325/survey.md`、同目錄 `context.md`。
unverified: 16 張大圖內容（由尺寸推得，未目視）；docx/xlsx 內嵌圖未量；`ocr-bench/out/` 的 json/csv 未搜（可能有信心輸出檔）；`ils-bench/ilsbench/ocr_pages.py:83` TEXT_MIN=20 只由 E34:72 轉引未開原檔；ocr-bench 04/05 的人工分流段未讀；每頁秒數 3.3s（RapidOCR CPU）／10.1s（Qwen 4090）是總秒數÷頁數推得，估算；人工清單規模無法估。
ask human: nothing

## 白話

判定「這一格 OCR 讀出來算不算數」的規則，全部寫在 ils-bench；FanKeel 只看一個狀態欄，不是 ok 就擋，不自己拿尺量。
好比驗貨：工廠有量尺、對照樣品、複檢機，該由工廠貼「合格／待查／報廢」標籤；門口警衛只認標籤。而且「信心分數」這把尺現在根本沒裝（OCR 程式沒把分數存下來），隔壁測過分數不是連續的，調門檻沒用，要加別的線索。
送 VLM 補頁只在三件事同時成立：這頁本來沒文字層、RapidOCR 讀的格式不對或對不到第二個來源、而且這格會改結論（料號、數量）或這頁是爆炸圖。掃描的文字頁 RapidOCR 已追平天花板還快十倍，送 VLM 是白花錢；VLM 讀回來也只能算「待查」，要有第二個來源對上才算 ok。
下一步在 ils-bench 開一個 spike：存分數、貼狀態、跑 98 份掃描件和 16 張大圖，順便畫分數對正確率的曲線。FanKeel 不加新東西，只在已定的 cite-check 多一行。

## Summary

### 元件 × 放哪 × 理由

| 元件 | 放哪 | 理由 | path:line |
|---|---|---|---|
| 分流 text／scan／vector_thin | ils-bench（已有） | 已實作 `chars >= TEXT_MIN` → text、`ratio >= 0.25` → scan、其餘 vector_thin、`needs_ocr = kind != "text"`；但另一支 ocr_pages.py 用 TEXT_MIN=20，要併成一條 | `ils-bench/tools/probe_scan_pdfs.py:45-72`；E34:72-73 |
| 逐框信心（rec_scores）＋框座標輸出 | ils-bench（改 run_paddleocr.py） | 今天只 `page_res.get("rec_texts")` 再 `" ".join(texts)` 成整頁一字串，無 score、無框 | `ils-bench/tools/run_paddleocr.py:83-86` |
| 格式檢查（料號 regex、單位） | ils-bench | 料號格式是領域知識；`_norm()` 精確比對已在 | `ils-bench/ilsbench/audit_source.py:62-64` |
| 第二來源交叉（文字層／表格／先例／第二引擎） | ils-bench | `find_value` → `full`（每個 gold key 至少一命中）／`ambiguous`（多處命中）；`precedent_audit`、`table_audit` 都在 | `ils-bench/ilsbench/evidence.py:59-64,128-129`；`audit_source.py:43,69` |
| 地板臂（框平移半頁） | ils-bench | 「地板臂是預設輸出，不是選配」；91.7% − 25.0% = 66.7pp | E34:42-46, 93 |
| VLM 觸發＋呼叫 | ils-bench | `run_parts_vlm.py`（Qwen3-VL-8B 等三臂，4090 24GB，`.venv-vlm`）、`backends.py:108 vllm_call`、`config.toml:23 localhost:11435`（RTX PRO 6000）；FanKeel 唯一 ollama 呼叫 `security-local.js:10` 只 diff git | `ils-bench/tools/run_parts_vlm.py:1,25`；`ilsbench/backends.py:108`；context 4 |
| VLM 輸出驗證 | ils-bench | 同一把尺（parts_score／ocr_score 的 exact／fuzzy）＋純白圖對照 | `03-engines.md:642, 902`；`ilsbench/ocr_score.py:131` |
| `status` 欄寫入（ok／unverified／unextractable＋basis） | ils-bench | 判定在一處、一條程式路徑（extractors.py 教訓：兩側各寫一份→連錯四次） | context 5 `extractors.py:5` |
| `status` 欄讀取：非 ok → fail | FanKeel `scripts/cite-check.js`（已 bounded） | 前判決已定、零 LLM；只多一個條件 | `2026-11-04-tech-doc-compare.md:212` |
| reviewer 一句（只讀 fail／flag／抽樣列） | FanKeel | 前判決已定 | 同上 :212 |
| 門檻設定檔 `.fankeel/cite.json`（min_conf、regex、floor_arm） | 不建 | 無數字可填；ocr-bench 門檻掃描「p 0.80–0.92 同值、0.95 歸零，只有三級」 | `ocr-bench/docs/04-production.md:800-802` |

### VLM 觸發規則（一條）

送 VLM ⇔ `kind ∈ {scan, vector_thin}` ∧（格式檢查不過 ∨ 第二來源無 `full` 命中）∧（欄位 ∈ {料號, 數量, 規格值} ∨ 頁型 = 爆炸圖件號）。

- X（信心門檻）：**沒有數字**。ils-bench 今天不輸出信心（`run_paddleocr.py:84`），ocr-bench 沒有任何信心 vs 正確率的數字（opus reader grep 295 hits，最近的是 `figocr.py:295 text_score 0.2` 這種 RapidOCR 輸入參數，和 `pipeline.py:45-57` 由對齊／欄綁定算出的列信心桶，都不是引擎信心）。定法：spike 讓 `run_paddleocr.py` 一併存 `rec_scores`，對 ocr-bench 金標（掃描 14 頁/62 件號 `03-engines.md:271-273`＋爆炸圖 76 案/229 頁/1872 件號 `:531`）跑一次信心－正確率曲線；曲線有階梯才把 min_conf 當第四條件加進去，若像 `04-production.md:800-802` 那樣三級斷崖，信心只記錄不閘門。
- 不觸發時：格式過＋有第二來源 → `ok`；格式過但無第二來源、或格式不過但不改結論 → `unverified` 進人工清單。773 張小圖不進 OCR，除非結論引到它（survey S:28）。
- 條件三的「爆炸圖」頁型由 `probe` 的 `vector_thin`＋件號密度推，不由 VLM 判（E33:30-32 Qwen 位置一致只 4.2%）。

### VLM 輸出怎麼驗（機械）

1. 同批純白圖對照：同 prompt 跑一張純白圖，回非 0 個件號 → 整批 VLM 結果降 `unverified`（pass 條件 `03-engines.md:642, 902`；FAIL 模式 `:25` 吐 4,090 碼重複串、`:27` 在真爆炸圖編出 `1282`、`ET11111230/16`）。
2. 格式 regex 與 OCR 同一條。
3. 對上才 ok：VLM 值 fuzzy 等於 RapidOCR 值，或命中文字層／表格／先例 → `ok`；VLM-only 值 → `unverified`（E34:82-84；聯集 0.8212 − 交集 0.5705 的差額就是要人看的那塊，`03-engines.md:548-551`）。
4. 位置不用 VLM：框用 `--pos-ref rapidocr`（`ocrbench/figocr.py:40`）。
5. 仍不過 → `unextractable`，cite-check 擋引用。

### 範圍判斷（估算已標）

- 掃描 PDF：07 夾 278 頁＋12 夾 588 頁 = 866 頁（前 5 頁抽樣，全檔頁數未量）。RapidOCR CPU 約 3.3 s/頁（估算：763s/229 頁）→ 約 48 分鐘；Qwen 4090 約 10 s/頁（估算：2304s/229 頁）→ 約 2.4 小時。成本都付得起，但掃描文字頁 VLM exact 與 RapidOCR 同為 0.9677、fuzzy 反而低（0.9677 vs 1.0000）、純白圖 FAIL、慢 10.9 倍（`03-engines.md:272-273, 281`）→ **不值得**；RapidOCR＋格式＋人工清單就夠。
- 16 張大圖：若為爆炸圖，VLM 第二臂值得（聯集 0.8212 vs RapidOCR 0.6368；16 × 10s ≈ 3 分鐘，估算），但 VLM-only 件號仍要人看；若為照片 → 不送。
- 人工清單規模：無法估。E34 有 8.3%（20/240）框內讀不到字，讀錯率無數字（E34:66-68 第一版 0/28 是作者 bug）。

### 下一步

- **spike（ils-bench）**：「ocr-status spike」——(1) `run_paddleocr.py` 一併存 rec_scores＋框；(2) 併 TEXT_MIN 為一條；(3) 寫 `status`＋`basis` 欄（格式 regex、第二來源、地板臂）；(4) 對 07／12 夾 49＋49 份掃描件與 16 張大圖跑，輸出各狀態計數＋人工清單；(5) 對 ocr-bench 金標畫信心－正確率曲線；(6) 16 張大圖目視分類。
- **bounded（FanKeel）**：不新增任務；已定的 `scripts/cite-check.js` 規格加一行「cards 列帶 `status` 且 ≠ ok → fail」。
- 不建 `.fankeel/cite.json`、不加 agent。

### 抽查結果（每個 reader 一行）

- R1 `probe_scan_pdfs.py:45-72`：TEXT_MIN=50、IMG_AREA_MIN=0.25、三分法、`needs_ocr` — 如 reader 所述。另 grep `run_paddleocr.py` 只有 :83-84 的 rec_texts，無 rec_scores — 符合。
- R2 E34:40-47：地板臂 60/240 = 25.0%、淨訊號 66.7pp — 符合。
- R3 `03-engines.md:269-273`：掃描件表 RapidOCR 0.9677／1.0000／64s、Qwen 0.9677／0.9677／FAIL(退化)／695s — 符合。
- R4 `04-production.md:800-802`：斷崖、三級、「加新訊號不是調門檻」— 符合。另開 `ilsbench/ocr_score.py`（兩位 reader 標未讀）：只有 `score_page` 的 char_recall／seq_ratio 對金標評分，無信心門檻 — 補確認。
- R5 `.fankeel/map.md:76`「scripts/ the command line, thin wrappers over lib/」— 符合。reader 回報 `subagents.md` 沒有「plugin 只放通用」的句子、`fankeel-reviewer.md:273-285` 沒有「判主張不判引註」原字（最近 :284-285）；context 3 已引 :281，未重開。
- R6 `2026-11-04-tech-doc-compare.md:211-213`：spike（ils-bench）、bounded（FanKeel cite-check＋reviewer 一句）、架構級不建議 — 符合。
- `run_parts_vlm.py:1-30`：三顆 VLM 臂、4090 24GB、`.venv-vlm` — 符合。

### Checklist

1–4 ils-bench 四支程式：answered。5 實驗 33／34：answered。6–7 ocr-bench 03／07：answered（07 無逐文件型建議，唯一引擎選擇在 03:19）。8 信心 vs 正確率：answered（無數字）。9 VLM 程式與機器：answered（兩專案皆有，4090／RTX PRO 6000）。10 subagents.md／map.md／cite-check.js：answered（無該句；map:76；cite-check.js 不存在）。11 reviewer :273-285：answered（原字不在，context 3 已有）。12 前判決：answered。13 survey＋context：answered。

### VLM 觸發決策流程

```chartroom
{"chartroom":1,"title":"VLM 補頁觸發","root":"main"}
{"view":"main","title":"VLM 補頁觸發（全在 ils-bench；FanKeel 只讀 status）","dir":"LR"}
{"node":"probe","in":"main","label":"probe 分流 text / scan / vector_thin"}
{"node":"text","in":"main","label":"text 頁：抽文字層 → status ok"}
{"node":"ocr","in":"main","label":"RapidOCR（CPU）存 rec_scores＋框＋地板臂"}
{"node":"chk","in":"main","label":"格式 regex ∧ 第二來源 full 命中？"}
{"node":"ok","in":"main","label":"status ok（basis 記來源）"}
{"node":"dec","in":"main","label":"改結論欄位（料號/數量/規格）或爆炸圖頁？"}
{"node":"unv","in":"main","label":"status unverified → 人工清單"}
{"node":"vlm","in":"main","label":"VLM 第二臂（4090）同批純白圖對照"}
{"node":"agree","in":"main","label":"VLM 值 fuzzy＝RapidOCR 或命中來源？"}
{"node":"unx","in":"main","label":"status unextractable → 轉人工；cite-check 擋引用"}
{"node":"fk","in":"main","label":"FanKeel cite-check.js：status≠ok → fail"}
{"edge":"e1","in":"main","from":"probe","to":"text","label":"text","arrow":"end"}
{"edge":"e2","in":"main","from":"probe","to":"ocr","label":"scan / vector_thin","arrow":"end"}
{"edge":"e3","in":"main","from":"ocr","to":"chk","arrow":"end"}
{"edge":"e4","in":"main","from":"chk","to":"ok","label":"是","arrow":"end"}
{"edge":"e5","in":"main","from":"chk","to":"dec","label":"否","arrow":"end"}
{"edge":"e6","in":"main","from":"dec","to":"unv","label":"否","arrow":"end"}
{"edge":"e7","in":"main","from":"dec","to":"vlm","label":"是","arrow":"end"}
{"edge":"e8","in":"main","from":"vlm","to":"agree","label":"純白圖回 0 件號才算","arrow":"end"}
{"edge":"e9","in":"main","from":"agree","to":"ok","label":"是","arrow":"end"}
{"edge":"e10","in":"main","from":"agree","to":"unv","label":"VLM-only","arrow":"end"}
{"edge":"e11","in":"main","from":"agree","to":"unx","label":"格式不過","arrow":"end"}
{"edge":"e12","in":"main","from":"ok","to":"fk","dash":true,"arrow":"end"}
{"edge":"e13","in":"main","from":"unv","to":"fk","dash":true,"arrow":"end"}
{"edge":"e14","in":"main","from":"unx","to":"fk","dash":true,"arrow":"end"}
```

### 已寫入 context.md（本任務 `F:/ymlab/fankeel/.fankeel/build/task-20261104T052409/context.md`）

run_paddleocr.py 無逐框信心（:84）；ocr-bench 無信心 vs 正確率數字＋04-production 斷崖（:800）；掃描件 RapidOCR fuzzy 1.0 vs Qwen 0.9677 FAIL（03-engines.md:272）；ils-bench 已有可跑 VLM（run_parts_vlm.py:25）；兩套 TEXT_MIN 50／20（probe_scan_pdfs.py:45）。
