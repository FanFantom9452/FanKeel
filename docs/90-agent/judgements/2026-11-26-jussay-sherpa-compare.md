---
judged: 2026-11-26T10:16:09.858Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 23fa3367-e2e7-42eb-8254-c19771453941
stage: ask
human: no
sources: aiposthub.com/sherpa-onnx-15k-stars-offline-voice-asr-tts/@2026-11-26, k2-fsa/sherpa-onnx@696ce07efd1cd67cfd7b7fed57f2e34d56568942
---

# 只想比較：sherpa-onnx 上的模型跟 Jussay 現在用的，差在哪

## Question

record: docs/90-agent/judgements/2026-11-26-jussay-sherpa-onnx.md
sources: https://www.aiposthub.com/sherpa-onnx-15k-stars-offline-voice-asr-tts/@2026-11-26, k2-fsa/sherpa-onnx@696ce07efd1cd67cfd7b7fed57f2e34d56568942

# 只想比較：sherpa-onnx 上的模型跟 Jussay 現在用的，差在哪

## Question

第一份判決（上面 `record:`）pick D：先在 Jussay-ASR 的 eval.py 加 sherpa-onnx 後端量 Paraformer-zh 與 FireRedASR-AED-L。判官問了使用者「要不要邊講邊出字／手機離線辨識」，使用者回答不在選項裡：

> 我想要比較看看而已

追問後使用者選「帶我的回答重問判官」，沒有補充。

所以這題是：使用者現在**只想看比較**，不是要決定產品方向、也不是要立刻動 Jussay-ASR 的程式。請回答：在「只是比較」這個前提下，比較應該怎麼呈現、比較的結論是什麼、以及要不要做任何事。

### Options

- A. 紙上比較就夠：把第一份判決的比較表整理成使用者看得懂的版本（每個模型一句話：好在哪、差在哪、能不能用），不動任何程式，也不開 TODO。
- B. 紙上比較，加開一條 Jussay-ASR 的 TODO，記下「中文評估集到位後，加量 Paraformer-zh 與 FireRedASR-AED-L」，現在不做。
- C. 真的跑一次小比較：不改 eval.py，用 sherpa-onnx 的 Python 套件在 CPU 上對幾段手邊已有的錄音（例如自錄的 15 段 gold、或 LibriSpeech／ASCEND 一小段）跑 Breeze（ONNX 版）、Paraformer-zh、FireRedASR-AED-L，直接看輸出文字並排比較，成本要估。

這是封閉題，不需要借別領域的做法。

## Background

- 第一份判決全文在 `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-26-jussay-sherpa-onnx.md`，含完整比較表、授權判讀、抽查與更正（two-pass 範例存在、匯出腳本支援微調 Whisper、HF 有 `MediaTek-Research/Breeze-ASR-25-onnx-250806`）。
- 研究表：`F:/ymlab/fankeel/.fankeel/build/task-20261126T091722/scratch/r-sherpa.md`、`r-models.md`。
- 事實摘要：`F:/ymlab/fankeel/.fankeel/build/task-20261126T091722/context.md`。
- 重點事實（第一份判決已驗）：Jussay-ASR 沒有任何中文 MER；Breeze-ASR-25 是唯一有台灣國語與中英夾雜公開成績的；SenseVoice、Zipformer 授權待確認，照 `F:/ymlab/Jussay-ASR/reports/licenses.md:5` 連評估都不行；自錄目前 15 段 48.1 秒、11 段 gold（`docs/todo/self-dictation-recording.md:16`）。
- 選項 C 要注意授權規則對「看一下輸出」是否也適用（規則寫的是評估或訓練）。

## Paths to read

- 上面列的判決、r-sherpa.md、r-models.md、context.md
- `F:/ymlab/Jussay-ASR/reports/licenses.md`（ASCEND、自錄、LibriSpeech 授權列）
- `F:/ymlab/Jussay-ASR/docs/todo/self-dictation-recording.md`
- 只在需要時：sherpa-onnx 的 Paraformer 與 FireRedAsr 預訓練模型頁（下載大小、Python 用法），以及 HF `MediaTek-Research/Breeze-ASR-25-onnx-250806` 的卡（是不是 sherpa-onnx 吃的格式）

## What counts as an answer

- `pick:` 一個選項。
- `## Summary` 裡必須有一張**給使用者看的**比較表，白話、每列一個模型（Breeze-ASR-25、large-v3-turbo、SenseVoice、Paraformer、FireRedASR、Zipformer、Moonshine），欄位：中文準不準（有哪個公開數字、在哪種中文上量的）、快不快、能不能邊講邊出字、能不能上手機、授權能不能用、一句話結論。沒量過就寫沒量過。
- 若 pick C，給成本（下載量、時間、要裝什麼）與會碰到的授權限制。

## Answer shape

judge 的固定七欄，`ask human:` 最後（沒有就 `nothing`）；然後 `## 白話`（600 字內，繁體中文）；然後 `## Summary`。

## Answer

pick: B（紙上比較，另在 Jussay-ASR 記一條待辦「中文評估集到位後，加量 Paraformer-zh 與 FireRedASR-AED-L」，現在不做）
why: 紙上分不出誰聽台灣國語比較準：只有 Breeze 有台灣與中英夾雜的公開成績（r-models.md:30），其餘只有大陸語料成績或找不到（r-models.md:31-38），也沒有任何同卷評測。
  所以比較的另一半只能自己量，而中文評估集還沒有：自錄只有 15 段 48.1 秒、gold 11 段約 34 秒（self-dictation-recording.md:16）；現在實跑只是 34 秒的試聽，300 句錄好後還得重做。
  Jussay-ASR 的 docs、reports、scripts 完全沒提到 sherpa、Paraformer、FireRedASR（reader 搜尋零命中），不記待辦，評估集到位時沒人會想起這份比較；記一條不動程式，不違反「只是比較」。
  實跑可行也不貴（約 3.7 GB、sherpa-onnx 尚未安裝、licenses.md:5 字面上不擋這三個模型），只是資訊量太低，而且官方 Breeze ONNX 沒有人實際載入過。
  抽查全部相符；一處要更正 brief 的說法：licenses.md 目前沒有 SenseVoice、Zipformer 的列，「連評估都不行」是照第 5 行的填法推出來的結果，不是現有的列。
would flip if: 使用者明說要親眼看自己錄音的辨識文字 → C（成本在 Summary 第 5 節）；使用者說連待辦都不要，或 Jussay-ASR 不再開工 → A。
  找到把非 Whisper 模型和 Breeze 放在同一份台灣語料上的公開評測 → 紙上就能下結論，改 A。
unread: nothing（brief 點名的路徑都由 reader 讀過；沒點名而沒看的：WSL 家目錄下的 $JUSSAY_DATA/corpus、Jussay app 本身的程式、sherpa-onnx 的 release 檔案清單，見 Summary 第 8 節）
delegated: F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-26-jussay-sherpa-onnx.md 與 F:/ymlab/fankeel/.fankeel/build/task-20261126T091722/context.md（sonnet）；.../scratch/r-models.md（sonnet）；.../scratch/r-sherpa.md（sonnet）；F:/ymlab/Jussay-ASR/reports/licenses.md（opus）；F:/ymlab/Jussay-ASR/docs/todo/self-dictation-recording.md 與 repo 內音檔清點（sonnet）；F:/ymlab/Jussay-ASR 的 docs/todo 清單、README.md、reports/baseline.md、scripts/eval.py、pyproject.toml、git status 與 log（sonnet）；本機指令（python、pip、envs、磁碟、CPU／GPU、Hugging Face 快取、uv.lock）（sonnet）；網路：Hugging Face MediaTek-Research/Breeze-ASR-25-onnx-250806 的卡與檔案清單、sherpa-onnx 的 Paraformer 與 FireRedAsr 預訓練模型頁、Whisper 匯出文件與腳本、PyPI（researcher，sonnet，寫在 F:/ymlab/fankeel/.fankeel/build/task-20261126T091722/scratch/r-compare-cost.md）
checklist: 1 第一份判決的比較表、Jussay 現在跑什麼、更正 — answered（app 實際載入哪個模型仍未知）
  2 context.md 有無其他事實 — answered（只有已內嵌的四條；我另加了四條）
  3 r-models.md 各模型公開中文數字、速度、授權 — answered
  4 r-sherpa.md 串流、手機、Python、下載大小 — answered（WebAssembly 與 Python API 該檔沒寫；Python API 由網路 researcher 補上）
  5 licenses.md 第 5 行原文、是否管到「看輸出」、各列 — answered
  6 self-dictation-recording.md 段數、秒數、gold、音檔在哪 — 部分 answered（數字有；音檔在 WSL 家目錄，沒上磁碟清點）
  7 Jussay-ASR 有無既有待辦、歸檔慣例 — answered（沒有；一條一檔、todo.js 管理；state 的可用值沒查到）
  8 本機環境 — answered
  9 網路：下載大小、Python 用法、Breeze ONNX 格式 — answered（release 檔案清單載入失敗；沒有任何東西實際跑過）
  cold read: 未做（ask human: nothing，沒有題目可讀）
ask human: nothing

## 白話

看整理好的比較表就夠了，現在不動任何程式。另外只在 Jussay-ASR 記一條待辦：等你的自錄句子錄好，再把兩個授權乾淨的模型一起量。
這像在比幾位口譯員的成績單，可是大家考的不是同一張考卷。只有 Breeze-ASR-25 考過「台灣國語」和「中英夾雜」，而且多數考卷贏過原版 Whisper。sherpa-onnx 上的其他模型只考過大陸普通話，換成台灣腔會怎樣，沒有人量過。
紙上看得出來的差別有三個。SenseVoice 和 Paraformer 檔案小很多，作者公布的速度也快很多。Zipformer 和 Paraformer 的串流版能邊講邊出字，Whisper 這一家都不行。FireRedASR 的大陸普通話成績最好，但是又大又慢。
sherpa-onnx 那幾個新模型裡，授權能放心用的只有 Paraformer 和 FireRedASR。SenseVoice 和 Zipformer 沒寫清楚能不能商用，Moonshine 的中文版不准商用。
誰聽你的聲音比較準，要用你自己的錄音量才知道。現在手邊只有 11 段、大約 34 秒，太少，所以先記下來，不現在跑。
七個模型的完整比較表在判決頁裡。

## Summary

### 1. 判斷

選 B。使用者說「我想要比較看看而已」，所以這次交出去的東西是一張看得懂的比較表和它的結論，不改 Jussay-ASR 的程式。

- 不選 A 的原因：這張表的誠實結論是「台灣國語誰比較準，紙上看不出來」。能補上這一半的只有實測，而實測要等中文評估集。Jussay-ASR 裡沒有任何一處提到這些模型，不留一條待辦，這份比較就只存在 fankeel 的判決資料夾裡，之後在 Jussay-ASR 開工的人看不到。
- 不選 C 的原因：手邊能用的中文錄音只有 11 段 gold、約 34 秒。這個量只看得出輸出風格（繁簡、標點、英文字怎麼寫），看不出誰比較準。使用者已排定要錄約 300 句，錄好後同一件事要重做一次。
- C 並非做不到，成本列在第 5 節，使用者開口就能改選。

### 2. 給使用者看的比較表

數字都是錯誤率，越低越好。「沒量過」指 Jussay 自己沒量；「找不到」指公開資料裡沒有。

| 模型 | 中文準不準（公開數字，量在哪種中文上） | 快不快 | 能不能邊講邊出字 | 能不能上手機 | 授權能不能用 | 一句話結論 |
|---|---|---|---|---|---|---|
| Breeze-ASR-25（Jussay-ASR 的基準，用 faster-whisper 跑） | 唯一有台灣成績的。台灣國語朗讀（Common Voice 16 zh-TW）7.97，原版 Whisper large-v2 是 9.84、large-v3 是 8.95。中英夾雜 CSZS 13.01（v2 29.49、v3 26.43）、ASCEND 夾雜句 16.38（v2 21.01、v3 25.13）。台灣課程錄音 Formosa-Course 9.94，比 v2 的 9.50 略差。Jussay 自己的中文：沒量過。 | Jussay 量過：講完到出字的中位數 1.107 秒（開發機顯示卡、代用語料，暫定），在 2 秒門檻內。 | 不能 | 沒量過。模型大：官方 ONNX 最小一組約 1.8 GB，而且沒有人實際載入過。 | 可用（權重 Apache-2.0、程式 MIT） | 唯一證明過聽得懂台灣國語和中英夾雜的；紙上沒有換掉它的理由。 |
| Whisper large-v3-turbo（同樣用 faster-whisper 跑） | 台灣國語、中英夾雜的公開成績：找不到。原廠沒有單獨的中文數字。Jussay 自己的中文：沒量過。英文 Jussay 量到 5.67／7.56，其中約 27–45% 的錯來自英文音檔冒出中文字。 | 最快。Jussay 量到中位數 0.327 秒，約是 Breeze 的三分之一。 | 不能 | 沒查 | 可用（MIT） | 快，但中文準不準完全沒有數字，英文還會冒出中文。 |
| SenseVoice-Small | 只有大陸普通話：朗讀 AISHELL-1 2.96、網路影音 WenetSpeech 7.84、Common Voice 大陸版 10.78。同一份評測裡 Whisper large-v3 是 5.14／10.48／12.55。台灣國語、中英夾雜：沒有。 | 很快。作者說 10 秒聲音約 0.07 秒（顯示卡）；sherpa-onnx 文件說單一 CPU 執行緒處理 10 秒約 1.1 秒。Jussay 沒量過。 | 不能（沒有原生串流） | 檔案約 228 MB，放得進手機；sherpa-onnx 支援 Android、iOS；手機上沒量過。範例輸出是簡體字。 | 不能用（待確認）。程式 MIT，權重的授權沒寫能不能商用；維護者在討論串說可以，不算權利人正式確認。 | 又小又快，在大陸普通話上贏原版 Whisper，但授權弄清楚前不能碰。 |
| Paraformer-zh | 只有大陸普通話：AISHELL-1 1.95、WenetSpeech 網路影音 6.74、Common Voice 大陸版 10.30。台灣國語、中英夾雜：沒有。 | 很快。作者說 10 秒聲音約 0.1 秒（顯示卡）；sherpa-onnx 文件說 CPU 兩個執行緒處理 10 秒約 1.8 秒，較新一版約 1.5 秒。Jussay 沒量過。 | 離線版不能；另有串流版可以，每塊約 0.6 秒。 | 檔案約 0.24 GB，另有 79 MB 的小版；手機上沒量過。輸出是繁體還是簡體：沒驗。 | 可用。權重在 Hugging Face 卡上標 Apache-2.0；ModelScope 那份卡沒打開，sherpa-onnx 轉檔頁沒寫授權。 | 授權乾淨、小、快、有串流版，最值得之後實測；但台灣國語沒成績。 |
| FireRedASR-AED-L | 大陸普通話成績最好：AISHELL-1 0.55、WenetSpeech 網路影音 4.88、會議 4.76。台灣國語、中英夾雜：沒有。 | 慢。sherpa-onnx 文件說單一 CPU 執行緒處理 10 秒要約 19 秒（機器沒寫）。顯示卡上的速度：找不到。Jussay 沒量過。 | 不能；一段最長 60 秒。 | 檔案約 1.7 GB，又慢；手機上沒量過，照大小看不適合（這句是我的推論）。 | 可用（程式和這個版本的權重都是 Apache-2.0）。較大的 LLM 版與第二代的權重沒標授權，待確認。 | 紙上最準（大陸普通話）、授權乾淨，值得之後實測；但又大又慢、不能串流。 |
| Zipformer（k2 的中文、中英模型） | 只有大陸普通話：串流版 AISHELL-1 1.91、WenetSpeech 網路影音 8.54；離線版 1.38／7.07。中英版的成績：找不到。台灣國語、中英夾雜：沒有。 | 找不到數字。 | 可以（有原生串流版） | 最小：壓縮版約 67–174 MB；sherpa-onnx 支援手機；手機上沒量過。 | 不能用（待確認）。程式 Apache-2.0，權重沒標授權，訓練用的 WenetSpeech 寫明僅供非商業用途。 | 最對「邊講邊出字、放進手機」的胃口，但權重授權不明，現在不能用。 |
| Moonshine（中文版） | 找不到任何中文成績。 | 找不到。 | 中文版不能。 | sherpa-onnx 有它的中文壓縮版；大小找不到；沒量過。 | 排除。中文權重是非商用的社群授權，有年營收一百萬美元上限。 | 沒成績、不能商用，不用考慮。 |

讀這張表要記三件事：

1. 各列不是同一張考卷。Breeze 的數字是混合錯誤率（中文算字、英文算詞），量在台灣與夾雜語料上。其他模型是字錯誤率，量在大陸語料上。不同列的數字不能直接比大小。reader 回報 r-models.md 第 42 行寫明沒有任何評測把非 Whisper 模型和 Breeze 放在一起（這一行我沒有自己打開）。
2. 速度不是同一台機器。Jussay 的兩個數字是開發機顯示卡上的實測（代用語料，暫定）；其他是作者或 sherpa-onnx 文件的數字，機器各不相同。
3. 「Jussay 現在用的」只確認到這裡：推論引擎是 faster-whisper，Jussay-ASR 的基準模型是 Breeze-ASR-25。app 實際載入哪一個模型，這次和第一份判決都沒有讀到。表裡 Breeze 和 turbo 兩列都列了，不論是哪一個都對得上。

### 3. 比較的結論

1. 準確度在紙上分不出勝負。Breeze 是唯一考過台灣國語和中英夾雜的，而且多數項目贏原版 Whisper。其他模型在大陸普通話上分數漂亮，換成台灣腔沒有人量過。
2. sherpa-onnx 是跑模型的工具，不是模型。它帶來的差別不是「更準」，而是 Whisper 這一家沒有的三樣：檔案小、用 CPU 就夠快、能邊講邊出字。
3. 授權把候選砍到兩個：Paraformer-zh 和 FireRedASR-AED-L。SenseVoice、Zipformer 待確認，Moonshine 中文版非商用。
4. 換工具和換模型是兩件事。sherpa-onnx 也能跑 Breeze：Hugging Face 上官方的 Breeze-ASR-25-onnx-250806，卡上寫明照 sherpa-onnx 的 Android 教學轉檔，檔案排列就是 sherpa-onnx 讀 Whisper 的格式。但沒有人實際載入過。
5. 對 Jussay 寫下來的需求（3–15 秒短句、講完 2 秒內出字、準確優先），Breeze 的延遲已達標，又是唯一有台灣成績的。紙上沒有換的理由，也沒有不換的證明。

### 4. 要做的一件事：一條待辦

在 F:/ymlab/Jussay-ASR 用它自己的 todo.js 開一條（README.md:38 寫「每條一檔，todo.js 管理」），內容建議：

- 標題：中文評估集到位後，加量 Paraformer-zh 與 FireRedASR-AED-L。
- 前提：自錄句子錄好（docs/todo/self-dictation-recording.md）或 Common Voice zh-TW 下載好（docs/todo/cv-zhtw-download.md）。兩條目前都是 `state: decision`，都在等使用者本人。
- 做法：eval.py 加 sherpa-onnx 後端（第一份判決估 40–80 行）。
- 先做：兩個模型目前在 reports/licenses.md 沒有列，要先由 scripts/make_licenses.py 補上。
- 不量：SenseVoice、Zipformer（授權待確認）、Moonshine（非商用）。
- 連回：F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-26-jussay-sherpa-onnx.md。

兩個提醒。這條不需要使用者做決定，state 不該填 `decision`；可用的 state 值我沒查到，請看 todo.js。Jussay-ASR 工作目錄裡有未提交的 `.fankeel/profile.json` 和未追蹤的 `jussay_export_20261101_gold.zip`，提交時只加這條待辦的檔案。

### 5. 如果使用者改口要實跑（選項 C）的成本

- 要裝：`pip install sherpa-onnx`。本機還沒裝。PyPI 上 2.0.3 版有 Windows x64 的安裝檔，每個約 2.5 MB，Python 3.12、3.13 都有。它是否自帶 onnxruntime 沒驗。建議另開一個虛擬環境，不動 F:/ymlab/Jussay-ASR/envs 底下兩個。
- 要下載：Paraformer 約 0.24 GB；FireRedASR 第一代壓縮版約 1.7 GB；Breeze 官方 ONNX 最小一組約 1.8 GB（766 MB 加 1.01 GB）。合計約 3.7 GB，F 槽剩 2.9 TB。
- Breeze 那一組檔名帶「half」，卡上沒解釋是什麼，也沒有執行說明。載不起來的退路是用現成的 faster-whisper 跑 Breeze（envs/win-latency 已有 faster-whisper 1.2.1）；Windows 上那份權重放在哪裡沒查。
- 時間：機器是 64 核、127 GB 記憶體，34 秒的音檔即使用最慢的 FireRedASR 也是一兩分鐘。主要花在下載和寫一支約四十行的腳本，我估一小時內，這是估計不是實測。
- 音檔：11 段 gold 在 `$JUSSAY_DATA/corpus`，預設是 WSL 家目錄，沒有上磁碟確認。repo 根目錄另有 `jussay_export_20261101_gold.zip`（562 KB、13 個項目、音檔是 .flac），reader 只列了檔名。LibriSpeech 是英文，幫不上中文比較；ASCEND 的音檔不在 repo 裡。
- 授權：licenses.md 第 5 行只擋標了「待確認，不得使用」的列，而且只擋「用於評估或訓練」。這三個模型都沒有這個標記；自錄集是「可用」（第 26 行），ASCEND 是「可用（僅評估）」（第 44 行）。檔案沒有定義什麼算「評估」，所以沒有寫到「只看輸出」算不算。實跑時不要帶 SenseVoice、Zipformer、Moonshine，結果不要當成績寫進報告。
- 看得到什麼：輸出是繁體還是簡體、標點、英文字的寫法。看不到誰比較準。

### 6. 各 reader 找到什麼

- 第一份判決（sonnet）：比較表在判決檔 144–155 行；pick D 在 74 行；問使用者的那一題在 85–96 行；使用者回答「我想要比較看看而已」在 201 行；更正在 136–138 行（two-pass 範例存在、匯出腳本支援微調 Whisper、Hugging Face 有官方 Breeze ONNX 但當時沒打開）。context.md 只有四條。reader 說字數上限讓它沒逐格引用，所以表格我自己打開了。
- r-models.md（sonnet）：準確度在 30–38 行，速度 51–57 行，串流與授權 11–22 行，空格清單 128–137 行。來源都標為一手且打開過，只有一個是二手（184 段長音檔上 turbo 21.71、v3 20.02）。
- r-sherpa.md（sonnet）：第 31 行，串流的是 Zipformer 與 Paraformer 線上版，Whisper 不是；第 15 行，SenseVoice 228M、單執行緒 RTF 0.109；第 9、10 行，平台與 Apache-2.0。該檔第 47 行說找不到 two-pass，已被判決檔 136 行更正。檔內沒有 WebAssembly、沒有 pip 指令。
- licenses.md（opus）：全檔 63 行，由 scripts/make_licenses.py 產生。唯一的通則在第 5 行。模型列只有 Breeze（第 12、13、18 行，可用）與 turbo（第 11、16 行，可用）。SenseVoice、Paraformer、FireRedASR、Zipformer、Moonshine 都沒有列。ml-lecture 是「待確認，不得使用」（第 22 行）。
- 自錄待辦（sonnet）：第 16 行，15 段、48.1 秒、gold 11 段約 34 秒、bronze 4 段；第 22 行，目標約 300 句；狀態 `decision`。repo 內的 850 個 .wav 全是語音合成的輸出，不是自錄。
- Jussay-ASR 待辦與模型（sonnet）：docs、reports、scripts 搜尋 sherpa、paraformer、firered、sensevoice、zipformer、moonshine 零命中。docs/todo 有七條。baseline.md 13–22 行是各模型英文錯誤率與延遲；24–25 行說 large-v2、large-v3 把英文翻成中文，turbo 有 27–45% 的錯來自中文輸出。
- 本機（sonnet）：Python 3.12.10 與 3.13；sherpa-onnx 未安裝；Windows 虛擬環境在 envs/win-latency 與 envs/win-record；F 槽剩 2.9 TB；Threadripper PRO 64 核、約 127 GB、RTX PRO 6000 Blackwell；Hugging Face 快取裡沒有任何語音模型。
- 網路（researcher，sonnet）：打開 14 頁。Breeze ONNX repo 共 14 個檔、14.1 GB，是 sherpa-onnx 的 Whisper 格式；卡上授權寫 MIT，上游權重是 Apache-2.0。Paraformer-zh-2023-09-14 只有壓縮版，RTF 0.180。FireRedASR 第一代 RTF 1.945，第二代壓縮版 RTF 0.333。

### 7. 抽查

每個 reader 各開一處，全部相符：

- 判決檔 136–155 行：表格與三條更正和 reader 說的一致。
- r-models.md 30–38 行：七個模型的數字逐一對上。
- r-sherpa.md 第 31 行：串流與離線的分法一致。
- licenses.md 第 5 行與第 44 行：規則原文與 ASCEND「可用（僅評估）」一致。
- self-dictation-recording.md 第 16 行：15 段、48.1 秒、gold 11 段一致。
- baseline.md 13–25 行：延遲與英文錯誤率一致。
- r-compare-cost.md 第 9、10、12、14、21 行：Breeze 檔案清單、兩個 RTF、安裝檔大小一致。
- 重跑 `python -m pip show sherpa-onnx`：仍是未安裝；envs 底下確實是那兩個環境；zip 是 562,445 位元組。

### 8. 沒查到、沒驗過的

- Jussay app 實際載入哪個模型。
- `$JUSSAY_DATA/corpus` 裡的音檔（在 WSL 家目錄）。
- r-models.md 第 42 行（沒有同卷評測）與 51–57 行（速度），我只有 reader 的回報。
- 官方 Breeze ONNX 能不能被 sherpa-onnx 載入；「half」是什麼。
- sherpa-onnx 的 release 檔案清單（載入失敗）；安裝檔是否自帶 onnxruntime。
- Paraformer 輸出繁體或簡體。
- 任何模型在手機上的速度。
- Jussay-ASR 的 todo.js 接受哪些 state 值。

我在 F:/ymlab/fankeel/.fankeel/build/task-20261126T091722/context.md 加了四條事實（第 5–8 條）：授權規則的範圍、自錄語料現況、Breeze ONNX 的格式、Jussay-ASR 的待辦慣例。前兩次寫 fanout 腳本因指令過長失敗，沒有留下檔案；第三次成功，腳本是 F:/ymlab/fankeel/.fankeel/build/task-20261126T091722/workflow-ask-2.js。
