---
judged: 2026-11-26T09:51:21.471Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 23fa3367-e2e7-42eb-8254-c19771453941
stage: ask
human: yes
sources: aiposthub.com/sherpa-onnx-15k-stars-offline-voice-asr-tts/@2026-11-26, k2-fsa/sherpa-onnx@696ce07efd1cd67cfd7b7fed57f2e34d56568942
---

# JUSSAY 語音整合了嗎？sherpa-onnx 跟我們現在的路線差在哪、要不要換或並用

## Question

sources: https://www.aiposthub.com/sherpa-onnx-15k-stars-offline-voice-asr-tts/@2026-11-26, k2-fsa/sherpa-onnx@696ce07efd1cd67cfd7b7fed57f2e34d56568942

# JUSSAY 語音整合了嗎？sherpa-onnx 跟我們現在的路線差在哪、要不要換或並用

## Question

使用者貼了一篇介紹 sherpa-onnx（k2-fsa，約 15k stars，離線 ASR／TTS／VAD／KWS，ONNX Runtime，跨 Windows/Android/iOS/WebAssembly）的文章，問兩件事：

1. 「我們的 JUSSAY 語音整合進來了嗎？」——要回答：Jussay 語音（Jussay-ASR 專案的成果，或 Jussay 語音輸入本身）有沒有接進 fankeel 這套工具（fankeel 的長期方向是長成一整套 suite）；以及 Jussay-ASR 專案本身現在進行到哪一步。兩種讀法都要給事實答案，並說哪一種較可能是使用者的意思。
2. 「如果還沒整合，幫我比較這個 MODEL 差異」——把 sherpa-onnx 能跑的模型（例如 SenseVoice、Paraformer、Zipformer transducer、sherpa-onnx 版 Whisper、Moonshine 等，以 repo 與文章實際列的為準）跟 Jussay-ASR 現在量的四個 Whisper 系模型（large-v2、large-v3、large-v3-turbo、Breeze-ASR-25，faster-whisper／CTranslate2）比較：中文（台灣國語、中英夾雜）準確度、延遲、串流能力、部署（Windows 桌機、手機）、授權、微調可行性。

這是開放式問題。

### Options

- A. 不換：Jussay 照現在 faster-whisper + Breeze-ASR-25 路線走，sherpa-onnx 不碰。
- B. 並用：sherpa-onnx 當部署/串流層或手機端（VAD、KWS、串流 ASR、甚至 TTS），Whisper/Breeze 微調照做；或把微調好的 Whisper 匯出成 ONNX 給 sherpa-onnx 跑。
- C. 換：改用 sherpa-onnx 上的非 Whisper 模型（如 SenseVoice／Paraformer）作為 Jussay 主模型，加入基準評估。
- D. 先把 sherpa-onnx 的一兩個模型加進 Jussay-ASR 的 `scripts/eval.py` 基準一起量，量完再決定（需要說明加哪幾個、成本多大）。

另外：把名詞換成動詞（「Jussay 要做的是：聽、切段、轉寫、校正、上螢幕」），再從別的領域借一兩個做法當候選（例如字幕產業的 two-pass：串流草稿＋離線重打；或嵌入式 KWS 的 always-on 小模型＋大模型喚醒），寫明借的是什麼做法。最後仍收斂成一個 `pick:`。

## Background

- `F:\ymlab\Jussay-ASR` 是獨立 repo（不是 fankeel 的一部分）。README：「Jussay 語音輸入的 ASR 微調專案。階段 0–1：建環境、建評估集、量四個 Whisper 系模型的基準（MER、幻覺率、Windows 延遲），並量 BreezyVoice 的合成即時率。」最新 commit `3493792 docs: task-20261113T073328 survey conclusion`。
- `reports/baseline.md`（2026-10-29）：目前**尚無任何中文 MER**，只有英文 LibriSpeech；cv-zhtw-test、ml-lecture、self-dictation 都未跑。large-v3-turbo 英文 MER 5.67、Windows 延遲中位數 0.327s；breeze-asr-25 英文 2.77。int8 在 sm_120 上正確。
- 待使用者親手做：WSL 記憶體設定、Common Voice zh-TW 下載（Task 15）、自錄 300 句（Task 16）。
- `docs/todo/` 有 jussay-1.md、from-jussay-fix.md、self-dictation-recording.md、cv-zhtw-download.md、sources-gold.md、kakeibo-import.md、aclclp-corpora.md。
- 2026-11-13 有一個 task（task-20261113T073328）survey 與 `F:\ymlab\.fankeel\build\task-20261113T073328\scratch\research-breeze.md`，可能與 Breeze 模型研究有關。
- 我在 Jussay-ASR 的 docs/reports/src/scripts 搜 `sherpa|onnx|sensevoice|paraformer`，只命中 `docs/archive/2026-10-28-stage0-1-baseline.md`、`reports/tts_rtf.md`、`scripts/tts_rtf.py`（多半是 BreezyVoice 依賴的 onnxruntime，請 reader 確認）。
- fankeel（`F:\ymlab\fankeel`）裡 grep `jussay`/`sherpa` 只在 station 前端與 judgements 頁命中，多半是 session 名稱或無關字串；我沒確認 fankeel 有任何語音輸入功能。
- seen.js：兩個來源都 `not seen`。

## Paths to read

- `F:\ymlab\Jussay-ASR\README.md`
- `F:\ymlab\Jussay-ASR\reports\baseline.md`、`reports\licenses.md`、`reports\tts_rtf.md`
- `F:\ymlab\Jussay-ASR\docs\decisions\2026-10-29-stage0-1-baseline.md`
- `F:\ymlab\Jussay-ASR\docs\archive\2026-10-28-stage0-1-baseline-design.md`（為何選這四個模型、Jussay 產品需求：延遲、平台）
- `F:\ymlab\Jussay-ASR\docs\todo\*.md`、`docs\plans\*.md`
- `F:\ymlab\.fankeel\build\task-20261113T073328\survey.md`、`survey-answer.md`、`design.md`、`scratch\research-breeze.md`
- `F:\ymlab\Jussay-ASR\scripts\eval.py`（加一個 sherpa-onnx 後端的成本）
- fankeel 這邊：在 `F:\ymlab\fankeel` 的 `scripts/`、`hooks/`、`skills/`、`docs/`（排除 node_modules、.claude/worktrees）找 jussay／語音／voice／asr 是否有任何整合
- 外部：https://www.aiposthub.com/sherpa-onnx-15k-stars-offline-voice-asr-tts/ ；https://github.com/k2-fsa/sherpa-onnx （README、支援模型清單、pretrained models 文件裡的中文模型、Whisper ONNX 匯出、授權）；必要時 SenseVoice（FunAudioLLM）、Paraformer 的中文 benchmark 與授權。

## What counts as an answer

- 第 1 題用檔案與 commit 回答「有／沒有／做到哪」，附 path。
- 第 2 題的比較表每格要有來源（repo 路徑、文章段落或 Jussay 報告的數字）；沒量過的寫「沒量過」，不要用印象補數字。特別指出：sherpa-onnx 是**推論框架**而不是單一模型，所以「換」的真正意思是什麼。
- 授權要逐一寫（SenseVoice、Paraformer、Breeze-ASR-25 等），Jussay-ASR 有「待確認，不得使用」規則。
- `pick:` 一個選項，加上下一步最小動作。

## Answer shape

judge 的固定七欄，`ask human:` 最後；然後 `## 白話`（600 字內，繁體中文）；然後 `## Summary`，含比較表。

## Answer

pick: D（先量再決定）— 主線照舊走 faster-whisper + Breeze-ASR-25；在 Jussay-ASR 的 eval.py 加一個 sherpa-onnx 後端，只加授權乾淨的 Paraformer-zh 與 FireRedASR-AED-L 一起量；下一步最小動作是先補中文評估集（cv-zhtw 下載／自錄），接縫可以先寫。
why: 四個 Whisper 系模型至今沒有任何中文 MER（baseline.md:7），所以現在沒有數字能支持「換」或「不換」。
  Breeze-ASR-25 是唯一同時有確認授權、又公開過台灣國語與中英夾雜成績的模型；沒有任何來源拿它跟 SenseVoice／Paraformer／FireRedASR 直接比過。
  sherpa-onnx 是推論框架不是模型；它的強項（串流、手機）不對應任何已寫下的 Jussay 需求（設計文件第 21 行：說完到出字 2 秒，現量 0.33–1.41 秒）。
  專案規則（licenses.md:5）連「評估」都禁用授權待確認的項目，所以文章主打的 SenseVoice 與 Zipformer 中文模型現在不能量；能量的是 Apache-2.0 的 Paraformer-zh 與 FireRedASR-AED-L，成本約 40–80 行加測試。
  抽查：八個 reader 的引用全部對得上；但 researcher 兩個「找不到」我查到是有的（repo 內有 two-pass 範例；匯出腳本支援微調過的 Whisper），另外 HF 上有官方的 Breeze ONNX 版。
would flip if: 量完後某個授權乾淨的非 Whisper 模型在 cv-zhtw 與自錄集（含中英夾雜）明顯贏過 Breeze-ASR-25 → 變成「換」；SenseVoice 的授權若被權利人正式確認 → 加進要量的清單。
  中文評估集長期拿不到 → 實際上等於「不換、不碰」，因為沒有東西可量。
unread: Jussay 應用程式本身的程式碼（不在 F:/ymlab，只有 Jussay-ASR）；F:/ymlab/Jussay-ASR/docs/archive/2026-10-28-stage0-1-baseline.md 只 grep 沒通讀；docs/plans/source-prompts.md 只 grep；sherpa-onnx 文件的 Paraformer 與 Zipformer 細頁（索引頁只讀到 200k/324k 字元）；ModelScope 的 Paraformer 卡（連不上）；WenetSpeech 官網（憑證過期，改用 HF 頁）；FireRedASR-LLM-L 卡；Zipformer zh-en 的 RESULTS.md；Moonshine 中文模型的大小與 CER；HF 上各個 Breeze ONNX 轉檔的內容（只看到名稱）；fankeel 裡 lib/prose.js 等「voice」命中未逐一打開（reader 依字面判為「語氣」）。
delegated: sonnet reader「state」— F:/ymlab/Jussay-ASR/README.md、reports/baseline.md、reports/licenses.md、reports/tts_rtf.md、docs/decisions/2026-10-29-stage0-1-baseline.md、git log；sonnet reader「design」— docs/archive/2026-10-28-stage0-1-baseline-design.md（全讀）、docs/archive/2026-10-28-stage0-1-baseline.md（grep）；sonnet reader「todo」— docs/todo 七個檔、docs/plans；sonnet reader「eval」— scripts/eval.py、scripts/latency_win.py、scripts/prepare_models.py、src/jussay_asr/normalize.py、src/jussay_asr/mer.py、pyproject.toml、uv.lock、tests/test_eval.py；sonnet reader「task1113」— F:/ymlab/.fankeel/build/task-20261113T073328/ 的 survey.md、survey-answer.md、design.md、scratch/research-breeze.md；sonnet reader「fankeel」— F:/ymlab/fankeel 的 lib/jussay.js、scripts/station.js、station-ui/src/components/MobileMedia.tsx 與 GatePage.tsx、docs/03-decisions/2026-11-24-mobile-station-redesign.md、docs/90-agent/todo/station-ui-22.md、記憶檔 fankeel-whole-suite-direction.md、F:/ymlab 頂層清單；sonnet researcher「web-sherpa」— 16 頁，表在 F:/ymlab/fankeel/.fankeel/build/task-20261126T091722/scratch/r-sherpa.md；opus researcher「web-models」— 37 頁，表在 F:/ymlab/fankeel/.fankeel/build/task-20261126T091722/scratch/r-models.md；sonnet reader 冷讀 ask human 區塊。
checklist: 1 Jussay-ASR 做到哪（README＋git log）— answered；2 baseline.md 有哪些數字、有無中文 MER — answered；3 決策紀錄定了什麼 — answered（沒定下一步，也沒定基底模型）；4 為何選這四個模型、產品需求 — answered（理由沒寫，只寫「這是 Jussay 實際的推論路徑」；需求有寫）；5 授權表與「待確認，不得使用」規則 — answered；6 onnx 命中是什麼 — answered（全是 BreezyVoice 語音合成的 onnxruntime，與 ASR 無關）；7 todo 與 plans — answered（階段 2 之後沒有任何計畫檔）；8 11-13 那個任務 — answered（談的是合成語音資料，不是模型或部署）；9 eval.py 加後端的成本 — answered；10 fankeel 有無語音整合 — answered；11 Jussay 應用程式 repo 在不在 — answered（不在這台機器的 F:/ymlab）；12 文章與 sherpa-onnx — answered，兩處由我補查更正；13 各模型授權與中文成績 — answered，缺口列在 unread；cold read: 通過。
ask human:
  - q: Jussay 語音輸入接下來需不需要「邊講邊出字」，或是讓手機不靠桌機、自己離線辨識？
    option: 維持現在的做法：講完一句、兩秒內出字，辨識在 Windows 桌機上跑 (assumed)
      pro: 現在的路線不用動，補量完中文準確度就能繼續做微調（拿自己的錄音和合成語音再訓練模型）。
      con: 講話的當下畫面是空的，要等一句講完才看得到字。
    option: 要邊講邊出字 → 改成兩段式並用：先用 sherpa-onnx（一套在自己電腦上跑語音模型的免費工具）裡的即時模型出草稿，講完再由現在的 Breeze（聯發科針對台灣國語調過的辨識模型）重打一遍，把草稿換掉
      pro: 一開口就看到字在跑，講完後草稿會被比較準的版本換掉。
      con: 草稿常有錯字，被換掉時畫面會跳一下，而且電腦上要多裝一個模型。
    option: 手機要能自己離線辨識 → 改成並用：手機上用 sherpa-onnx 跑一個小模型，桌機維持現在的做法
      pro: 手機沒連到桌機、沒有網路時也能用語音輸入。
      con: 手機上的小模型遇到中英夾雜時準不準還沒量過，可能比桌機差。
    reason: 專案文件只寫了「講完到出字不超過兩秒」，沒有寫你之後想不想要即時出字或手機獨立辨識；Jussay 應用程式本身的程式碼也不在這台電腦的專案資料夾裡，讀不到它現在怎麼做。

## 白話
路線不換，但從文章那類模型裡挑兩個授權乾淨的，跟現在四個放在同一把尺上量一次，量完再決定。
「整合了嗎」有兩個答案：fankeel 這邊只做到「偵測這台電腦有沒有裝 Jussay，沒裝就把手機上的麥克風灰掉」，還沒有真的語音輸入；Jussay 的模型專案做完了環境和英文基準，中文準確度一個數字都還沒有，卡在要你親手做的三件事（下載台灣版 Common Voice、自己錄音、調 WSL 記憶體）。你問的比較像前者。
sherpa-onnx 不是一個模型，比較像一台什麼唱片都能放的唱機。所以「換」有兩種：換唱機（同一個 Breeze 改由它來跑），或換唱片（改用 SenseVoice、Paraformer 這些別家模型）。
現在不該換唱片：只有 Breeze 公開過台灣國語和中英夾雜的成績，別家的成績都是在大陸普通話上量的，沒有人把它們放在一起比過；文章主打的 SenseVoice 授權還沒確認，照專案自己的規則連拿來量都不行。
能量的是 Paraformer 和 FireRedASR 兩個，程式大約改幾十行；但要先有中文題庫，不然兩邊都沒有分數可比，所以下一步其實是那三件親手做的事。
如果你要的是「邊講邊出字」或手機自己辨識，答案會變成兩套並用，這一題列在上面問你。

## Summary

### 第 1 題：整合了嗎

**讀法一：Jussay 語音有沒有接進 fankeel — 只有偵測，沒有語音輸入。**
- `F:/ymlab/fankeel/lib/jussay.js:2-8, 15-28`：只檢查 `JUSSAY_HOME` 指的路徑存在，或 PATH 上有 `jussay` 執行檔；不呼叫 Jussay。檔頭寫明「How JUSSAY installs is not settled」。
- `F:/ymlab/fankeel/scripts/station.js:1277, 1341`（reader 引用，我沒抽查這兩行）：把偵測結果放進 `/station/phone.json` 與 `/station/mobile.json`。
- `F:/ymlab/fankeel/docs/03-decisions/2026-11-24-mobile-station-redesign.md:16`：使用者 11-24 選「偵測，沒裝就灰掉」；`:34`：「JUSSAY 語音輸入這次也沒做」。
- reader 另報 `station-ui/src/components/GatePage.tsx:418` 用的是瀏覽器內建的 SpeechRecognition（`lang: 'zh-TW'`、邊講邊出字）；這一行我沒抽查，手機麥克風按下去實際走哪條路 reader 也沒讀。
- fankeel 全庫 `sherpa` 0 命中，沒有任何 ASR 引擎。
- 記憶檔「fankeel 長成一整套」只點名資料庫／ERD 那一塊，且把「零相依」列為長期限制，沒提語音。這份判斷等於說「辨識引擎留在 Jussay、fankeel 只偵測」，照那條記憶該提出來：Jussay 是自家產品，真正擋住 fankeel 語音的是 `docs/90-agent/todo/station-ui-22.md`（Jussay 怎麼安裝還沒定），不是模型選哪個。

**讀法二：Jussay-ASR 專案做到哪 — 階段 0–1 做了一半，中文基準是零。**
- 已完成：環境、四個模型共 10 個 run 的英文基準、代用集上的 Windows 延遲、BreezyVoice 合成即時率、授權表（`F:/ymlab/Jussay-ASR/reports/baseline.md:13-22`）。
- 未完成：`baseline.md:7`「目前尚無任何中文 MER」；cv-zhtw-test、兩個 ml-lecture 集、self-dictation 都未跑（`baseline.md:33-36`）。ml-lecture 兩集因授權待確認被跳過。
- 等使用者親手做：.wslconfig（Task 14）、Common Voice zh-TW 下載（Task 15，`docs/todo/cv-zhtw-download.md:12` 帳號與條款只能本人同意）、自錄（Task 16，`docs/todo/self-dictation-recording.md:14-16` 目前只有 15 段 48.1 秒，其中 11 段 gold）。
- 微調完全沒開始：設計文件 `docs/archive/2026-10-28-stage0-1-baseline-design.md:15`「不在範圍內：任何微調…（階段 2 以後）」；階段 2 之後沒有計畫檔；微調方法（LoRA 或全量）、部署格式都沒定。
- 最新 commit `3493792`（2026-11-13）是合成語音資料的 survey，結論是沿用 BreezyVoice、縮小版 Breeze 流程、目標約 200 小時；它的 design gate 沒有答覆紀錄。四個檔都沒提串流、sherpa-onnx、SenseVoice。
- Jussay 應用程式本身：`F:/ymlab` 頂層只有 `Jussay-ASR`，應用程式 repo 不在這台機器。唯一線索是設計文件 `:65`「引擎一律 faster-whisper（CTranslate2），因為這是 Jussay 實際使用的推論路徑；language="zh"、beam 5、vad_filter 與 Jussay 相同」。
- sherpa-onnx 有沒有進 Jussay：沒有。Jussay-ASR 裡 sherpa／sensevoice／paraformer／串流 0 命中；onnx 的命中全是 BreezyVoice 語音合成的 onnxruntime（`reports/tts_rtf.md:48` 等）。

**哪一種較可能**：讀法一。問題是在 fankeel 的 session 問的，「整合進來」指的是進這裡；後半句「如果還沒整合，幫我比較這個 MODEL」是在問「要接語音之前，文章這個跟我們的差在哪」。兩種讀法的比較表相同。

### sherpa-onnx 是框架，不是模型

- README：「using next-gen Kaldi with onnxruntime」，程式碼 Apache-2.0，模型權重各自授權（r-sherpa.md:10）。文章也寫「主程式採用 Apache 2.0 授權」、星數「1.57 萬」、列舉 Zipformer／Whisper／SenseVoice，比官方清單少。
- 所以「換」有兩個意思：
  1. **換跑法**：同一個 Whisper／Breeze 權重匯出成 ONNX，改由 sherpa-onnx 跑。準確度原則上不變（沒量過）；得到的是 Android／iOS 的觸及範圍與同一包裡的 VAD、關鍵詞偵測；要付的是重新驗延遲與 GPU 相容。
  2. **換模型家族**：改用 SenseVoice／Paraformer／Zipformer／FireRedASR。這會推翻專案的出發點（設計文件 `:3`「仿 Breeze ASR 25 的 Whisper 繁中聽寫模型微調」）與整條合成資料流程，而這些模型沒有任何台灣國語或中英夾雜的公開成績。
- 我補查更正 researcher 的三點（公開網址，只查存在與否）：
  - `python-api-examples/two-pass-speech-recognition-from-microphone.py` 回 HTTP 200，repo 內有 two-pass 範例（researcher 寫「NOT found」）。
  - `scripts/whisper/export-onnx.py:51-52`「for fine-tuned models from icefall」、`:320`「For distil-whisper and fine-tuned models, this expects the checkpoint…」：匯出腳本支援微調過的 Whisper（要 OpenAI 格式的 checkpoint）；腳本裡沒有 Breeze 這個名字。
  - Hugging Face 搜尋有官方的 `MediaTek-Research/Breeze-ASR-25-onnx-250806`，另有多個社群 ONNX、ggml／gguf、CoreML／WhisperKit、MLX 轉檔，以及名為 `Vonernue/WhisperLiveKit-Breeze-ASR-25` 的 repo。我只看到名稱，沒打開內容，也沒確認哪一個是 sherpa-onnx 吃的格式。

### 第 2 題：比較表

來源標記：[基準] = `F:/ymlab/Jussay-ASR/reports/baseline.md`；[M:n] = r-models.md 第 n 行；[S:n] = r-sherpa.md 第 n 行；[摘] = researcher 回報的結論（對應列我沒逐列打開）；[查] = 我自己的補查。Jussay 自己的中文數字一律「沒量過」。延遲欄的 Jussay 數字是開發機（reader 引計畫檔：RTX PRO 6000 Blackwell）上的 Windows 原生中位數，量在代用集上，屬暫定（[基準]:27）。

| 模型（跑法） | 中文／台灣國語／中英夾雜 | 延遲 | 串流 | 部署 | 授權 | 微調 |
|---|---|---|---|---|---|---|
| Whisper large-v2（faster-whisper） | Jussay：沒量過。公開：CV16 zh-TW 9.84、CSZS 29.49、ASCEND-MIX 21.01 [M:30] | 1.165 s [基準]:13 | 否 | Windows 桌機已量；手機沒查 | MIT [摘]，授權表列可用 | 專案主線；方法未定 |
| Whisper large-v3（同上） | Jussay：沒量過。公開：CV16 zh-TW 8.95、CSZS 26.43、ASCEND-MIX 25.13 [M:30]；AISHELL-1 5.14、WenetSpeech net 10.48 [M:31] | 1.129 s [基準]:15 | 否 | 同上 | MIT [摘] | 同上 |
| Whisper large-v3-turbo（同上） | Jussay：沒量過。公開台灣成績：找不到。英文 MER 5.67／7.56 [基準]:17 | 0.327 s [基準]:17（四者最快） | 否 | 同上 | MIT [摘] | 同上 |
| Breeze-ASR-25（同上） | Jussay：沒量過。公開：CV16 zh-TW 7.97、ML-lecture 4.98（對它是訓練內領域，[基準]:34）、CSZS 13.01、ASCEND-MIX 16.38；Formosa-Course 9.94，比 v2 的 9.50 差 [M:30]。英文 2.77／5.33 [基準]:19 | 1.107 s [基準]:19 | 否 [M:22] | 同上；HF 有 ONNX、CoreML、gguf 轉檔名稱 [查]，沒驗 | 權重 Apache-2.0、程式 MIT [M:22] | 官方 repo 無訓練腳本 [M:22] |
| Whisper／Breeze 改由 sherpa-onnx 跑 | 沒量過（同權重） | 文件只說 large-v3 在 Tesla T4 上 RTF<1 [S:13]；本機沒量過 | 否 [摘] | Windows、Android、iOS 等；Windows 用 GPU 要自行編譯配 CUDA 11.8，或用 CUDA 12.x＋cuDNN 9 的預編檔 [S:20]；開發機那張卡能不能跑沒量過 | 框架 Apache-2.0 [S:10]；權重同上 | 匯出腳本支援微調版 [查] |
| SenseVoice-Small | 台灣／夾雜：無。AISHELL-1 2.96、WenetSpeech net 7.84、CV zh-CN 10.78 [M:31] | 作者：10 秒音訊 70 ms（A800）[摘]；sherpa 頁：int8 228M、單執行緒 RTF 0.109 [摘] | 否（無原生串流）[M:63] | sherpa-onnx 各平台；範例輸出是簡體 [S:32] | 程式 MIT；權重是 FunASR 模型授權，沒寫能否商用，issue #334 尚非權利人確認 [M:64-67] → **待確認，不得使用** | 有 finetune.sh [M:63] |
| Paraformer-zh（離線）與串流版 | 台灣／夾雜：無。AISHELL-1 1.95、WenetSpeech net 6.74、CV zh-CN 10.30 [M:32] | 作者：10 秒音訊 100 ms [摘]；串流版每塊約 600 ms [M:13] | 離線版否；串流版是 [M:12-13] | sherpa-onnx 各平台（細頁未讀） | 工具 MIT；權重在 HF 卡標 Apache-2.0（ModelScope 那份連不上）[M:12-13] → 可用 | FunASR 訓練文件有連結，未打開 [M:12] |
| k2 Zipformer 中文／中英 | 台灣／夾雜：無。串流大模型 AISHELL-1 1.91、WenetSpeech net 8.54；離線 1.38／7.07 [M:35]；中英版找不到 [M:36] | 找不到 | 有串流版 [M:14-15] | sherpa-onnx 各平台；int8 約 67–174M [M:14-15] | 程式 Apache-2.0；權重沒標授權；訓練含 WenetSpeech（「for non-commercial purposes」）或「internal dataset」[M:14-15] → **待確認，不得使用** | icefall recipe [M:14] |
| FireRedASR-AED-L | 台灣／夾雜：無。AISHELL-1 0.55、WenetSpeech net 4.88 [M:33] | 找不到 | 否，單段上限 60 秒 [M:16] | sherpa-onnx 有 FireRedAsr 頁（哪個變體 researcher 沒確認）[摘]；1.1B 參數 [M:16] | 程式與 AED-L 權重 Apache-2.0 [M:16, 84] → 可用；LLM-L 與 FireRedASR2 權重未標 → 待確認 [M:16-17] | 沒提；FireRedASR2S 寫「coming soon」[M:16] |
| Moonshine 中文 | 找不到 [M:38] | 找不到 | 中文版是非串流 [M:18] | sherpa-onnx 有 base-zh 量化版 [摘] | 中文權重是非商用的 Community License，年營收一百萬美元上限 [M:18] → 排除 | 找不到 |

- 沒有任何來源把 Breeze-ASR-25 跟 SenseVoice、Paraformer、FireRedASR 直接比過；Breeze 論文的對照組只有 Whisper 與 COOL-Whisper。
- 沒有作者聲明輸出的是繁體還是簡體。評分時不受影響：`F:/ymlab/Jussay-ASR/src/jussay_asr/normalize.py:60-62` 先轉簡體再轉台灣繁體（s2twp），參考與輸出都過這一關。產品上屏要另加轉換，這是推論，不是來源寫的。
- 其他授權：faster-whisper／CTranslate2 是 MIT [摘]；sherpa-onnx 的中文關鍵詞模型用 WenetSpeech 訓練，researcher 沒查到授權，我依同一條規則視為待確認（推論）。FunASR 模型授權允許使用、複製、修改、分享，微調版算衍生物，要保留來源、作者、模型名；詆毀該軟體或違反任一條即自動終止；準據法欄位空白 [摘]。

### 把名詞換成動詞，再借兩個做法

Jussay 要做的是：聽、切段、轉寫、校正、上螢幕。
- **聽／上螢幕**：在 Jussay 應用程式裡，這台機器讀不到；sherpa-onnx 不提供這兩段。
- **切段**：現在用 faster-whisper 的 vad_filter 切成 3–15 秒。sherpa-onnx 有 silero-vad 與 ten-vad，是同一類做法，桌機上沒有增益。設計文件 `:23` 另留了一題「背景人聲：先量測，再決定要不要做個人化 VAD 前端」。
- **轉寫**：就是上面那張表。
- **校正**：評估已有正規化；熱詞用 initial_prompt，但 74 個熱詞有 6 個被截掉（[基準]:29）。

借來的做法：
1. **字幕業的兩段式**（借的是「先上暫定稿、段落結束時用定稿蓋掉」）：串流小模型出草稿，講完由 Breeze 重打。授權乾淨的草稿候選是串流版 Paraformer；repo 有現成的 Python 麥克風範例 [查]。只有在使用者要即時出字時才有價值，已列為 ask human。
2. **嵌入式裝置的哨兵**（借的是「便宜的小模型常駐，叫醒貴的大模型」）：sherpa-onnx 有中文關鍵詞模型，但授權待確認；Jussay 是按鍵觸發，按鍵本身就是哨兵，只有免手操作才需要。
3. **醫療的獨立第二意見**（借的是「第二位判讀者要錯得不一樣才算數」）：`F:/ymlab/docs/judgements/2026-10-28-finetune-methods-data.md:157` 先前已指出，三個 Whisper 家族模型錯誤高度相關，投票一致不代表正確，要加一個非 Whisper 模型才有解相關效果。這讓 D 有第二個用途：就算 Paraformer 或 FireRedASR 當主模型輸給 Breeze，量得好的那個可以當資料標註的獨立投票者。

### 為什麼收斂到 D，以及成本

- **A（不碰）** 的問題：投入 Whisper 微調與上千小時合成語音之前，沒有任何數字排除「現成的別家模型已經比較好」。FireRedASR-AED 在大陸普通話上的 CER 遠低於 Whisper v3（0.55 對 5.14），值得花小成本驗一次。
- **B（並用）** 現在沒有對應的需求：桌機延遲已在 2 秒內，sherpa-onnx 裡的 Whisper 同樣不能串流，開發機顯卡與它的 CUDA 要求合不合也沒量過。使用者若要即時出字或手機獨立辨識才翻過來。
- **C（換）** 沒有證據，且文章主打的 SenseVoice 被專案自己的授權規則擋住（`reports/licenses.md:5`「標『待確認，不得使用』者在確認前不得用於評估或訓練」）。
- **D 的範圍**：加 Paraformer-zh 與 FireRedASR-AED-L 兩個；先在授權表補這兩列。SenseVoice 與 Zipformer 等授權確認後再說。
- **D 的成本**（reader 估，sherpa-onnx 的 Python API 是它憑記憶寫的，未驗）：
  - `scripts/eval.py:163` 直接呼叫 `WhisperModel`，沒有後端抽象；要在 `transcribe()`（`:97-100`）與載入處（`:161-163`）加分派，加 `--backend`，run 名稱與 summary 記錄後端。約 40–80 行。
  - 模型登錄表要加後端欄位，`scripts/prepare_models.py` 要能抓非 CT2 模型；`pyproject.toml` 加選用相依並重產 `uv.lock`。
  - `scripts/latency_win.py:121-143` 是第二份載入與迴圈；第一輪可以先不動，只比準確度。
  - `normalize.py` 與 `mer.py` 不用改。延遲與幻覺率只用最終文字，不依賴 Whisper 專有輸出；但 vad_filter 與 beam 是 faster-whisper 的選項，靜音集的幻覺率未必可比。
  - 測試：假的 sherpa 辨識器走 `eval_set`、旗標衝突、簡體輸出過正規化。
  - 風險：onnxruntime 目前只是 faster-whisper 的間接相依（`uv.lock:939`，1.31.1）；sherpa-onnx 自帶的版本會不會衝突、GPU 版能不能在開發機跑，都沒驗。第一輪用 CPU 跑即可，MER 不受裝置影響。
- **順序**：沒有中文評估集，兩邊都是零分可比，所以真正的第一步仍是使用者親手的那三件事。授權表列了 ASCEND 可用於評估（reader 報 `licenses.md:42-44`），理論上能先拿到一個中英夾雜的數字，但該集有沒有備好沒人查過。

### 抽查結果

八個 reader 各抽一處以上，全部對得上：`baseline.md:7, 13-22, 27, 33-36`；設計文件 `:15, 19-23, 65-66`；`docs/todo/from-jussay-fix.md:14`；`scripts/eval.py:161-163`；`normalize.py:56-66`；`reports/licenses.md:5`；`task-20261113T073328/scratch/research-breeze.md:10-11`；`lib/jussay.js:1-29`；fankeel 決策檔 `:16, 34`；r-sherpa.md 與 r-models.md 的對應列。不符之處只有上面列的 researcher 三個「找不到」。

已記入 `F:/ymlab/fankeel/.fankeel/build/task-20261126T091722/context.md` 四條：沒有中文 MER、eval.py 寫死 faster-whisper 與正規化會折成台灣繁體、Jussay 的延遲需求與引擎、fankeel 只偵測 Jussay。

## 人類的回答

answered: 2026-11-26T09:57:17.254Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| Jussay 語音輸入接下來需不需要「邊講邊出字」，或是讓手機不靠桌機、自己離線辨識？ | 維持現在的做法：講完一句、兩秒內出字，辨識在 Windows 桌機上跑 | 我想要比較看看而已 | 分支外 |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-26T09:59:05.916Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

