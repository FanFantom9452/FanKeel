# Audit 報告：station token 組成圖

```
node F:/ymlab/fankeel-dist/scripts/docs-check.js
14 references that no longer resolve（本次相關的 station.md:195 已修；其餘 13 筆在 README、rationale、collisions、improvement-brief、subagents、profile、todo，皆非本次變動造成）
long-sentence: docs/03-decisions/2026-11-03-preanswered-gate.md:16（預答 session 的 commit 84985381 帶進來，非本任務）
```

```
node F:/ymlab/fankeel-dist/scripts/residue.js
.fankeel/build 下舊的瀏覽器 profile 與 scratch 目錄，1412 筆，皆為 2026-09 的舊任務殘留，非本任務
```

knip / deptry：未安裝，未跑。

```
node F:/ymlab/fankeel-dist/scripts/docs-audit.js
2 directories have no reference document: .fankeel, bench（既有，非本任務）
```

- docs/90-agent/reference/station.md:195 — 引用 `days-page.js:305-307` 已找不到 `q.perPoint`，改為 `:354-355`（已修，095c5c5c）
- docs/90-agent/reference/station.md:1396 × station.md:444 — compact mark 的欄位：:444 說有 `pre`/`post`，:1396 沒列；程式 `lib/conversation.js:193-195` 支持 :444，已補上 :1396（已修，095c5c5c）

adversary: 1 個 reviewer（sonnet）；找到 :1396 一筆，其餘（VERSION 12、顏色、station.accounts、行號引用）都成立。
prompt lens: none
routed: station 英文文案三處瑕疵 — docs/90-agent/todo/station-72.md（verify 找到的缺空格、1 compactions、浮框截斷）
clean: station.md :444–:490 新段落、docs/01-guide/profile.md station.accounts、設計文件的色值

```json gate
{"questions":[{"header":"Audit→Land","question":"Audit -> Land | fankeel : station token 組成圖（按 token 數 vs 按 USD）","options":[{"label":"Go to Land (Recommended)","description":"本次造成的兩處文件過時已修並 commit；三個英文文案瑕疵已記成 TODO「station 英文文案三處瑕疵」；其餘 docs-check 項目不屬本任務。"},{"label":"Stay in Audit","description":"沒有待決的事；留下只為再掃一次不屬本任務的 13 筆舊引用。"},{"label":"暫停","description":"先停在這裡；next 設為「Land：bump minor、commit、plugin update」。"}],"multiSelect":false}],"next":"Land：bump minor、commit、plugin update"}
```
