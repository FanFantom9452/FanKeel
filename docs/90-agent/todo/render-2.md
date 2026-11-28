---
label: render
title: 渲染審查｜UI-TARS 還沒試成
description: 現在：想用本機模型在渲染審查（看截圖判畫面正不正常）前先篩一輪；2026-09-28 試過 moondream，壞圖五張只抓到一張，不夠用；UI-TARS 下載時被擋，一題都沒問到。 缺什麼：換一條拉得到 UI-TARS 的路，並讓試跑腳本 judge.sh 能把模型當參數，現在它寫死 moondream。 不補會怎樣：渲染審查一直全靠 sonnet；花費成瓶頸或要離線跑時，沒有替代可用。
state: watch
link: agents/fankeel-render-reviewer.md
group: sonnet 花費成瓶頸或要離線
timing: if: 渲染審查的 sonnet 花費成了瓶頸，或需要離線跑
stamp: 2026-11-07
accept: a43544dab4a7c90ace13b63c1281baa85d397d66908fa1db6b9aceb1a485ec07
---

來源：根目錄 TODO.md 第 176 行的條目（2026-09-26 記），改成逐條的 todo 檔。

原本要做成：本地判斷模型當渲染審查前的篩子：moondream2（`ollama run moondream`）判畫面是否正常、UI-TARS 驅動頁面；兩者都沒在本機試過，Jev 是雲端不吃圖

## 為什麼還開著

這條原本的前提是「moondream2 與 UI-TARS 都沒在本機試過」（決策頁 `docs/03-decisions/2026-09-23-render-review.md:20` 就是這樣寫），這句已經過時。2026-09-28 的試跑 `docs/90-agent/reports/2026-09-28-local-judge-trial.md`（commit 2af091e2）跑過了：moondream 對十張圖，正常的五張全判對，壞的五張只抓到一張（`broken-d`），門檻是四張以上，所以不夠當篩子；UI-TARS 在 `ollama pull` 時被擋（跨主機 redirect），一題都沒問到。

所以還開著的只剩兩件事：UI-TARS 沒有結果，以及渲染審查的 sonnet 花費是否成了瓶頸（`agents/fankeel-render-reviewer.md` 現在是 `model: sonnet`）。等花費或離線成為實際問題時，先換一條能拉到 UI-TARS 的路（例如手動下載 gguf 再 `ollama create`）。直接重跑 `docs/90-agent/reports/evidence/2026-09-28-local-judge-trial/judge.sh` 沒有用：它第 23 行寫死 `ollama run moondream "$PROMPT" "$f"`，十張圖也寫死，模型不是參數，重跑只會重現 moondream 的一抓五。所以要先讓 judge.sh 把模型當參數（改第 23 行）。完成的標準：用 UI-TARS 的模型名帶進參數的那次執行，所產生的 `results.tsv` 顯示壞圖抓到四張以上、正常圖誤判一張以下，就寫進渲染審查，並把 `description` 那句「都沒在本機試過」改掉；達不到，就以這份 tsv 為證結案，同樣改掉那句。

## 要做的
- docs/90-agent/reports/evidence/2026-09-28-local-judge-trial/judge.sh — 第 23 行的模型改成參數，不再寫死 moondream。
- agents/fankeel-render-reviewer.md — UI-TARS 那次的 results.tsv 壞圖抓到四張以上、正常圖誤判一張以下，才把本地篩子寫進渲染審查；達不到就不改，以 tsv 為證結案。

## 驗收
- measure: count-matches "ollama run moondream" docs/90-agent/reports/evidence/2026-09-28-local-judge-trial/judge.sh == 0
- user: docs/90-agent/todo/render-2.md 「渲染審查｜UI-TARS 還沒試成」

## 不算完成
- touch: docs/90-agent/reports/2026-09-28-local-judge-trial.md
- touch: docs/03-decisions/2026-09-23-render-review.md

驗收改過：2026-11-29 改成三段驗收
