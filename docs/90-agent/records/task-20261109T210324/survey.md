fankeel map：1956 份 markdown，5 份 planned not built，492 份 retired，400 份 undeclared（HEAD e5d7a9aa9）。
survey.js model version family prices：source: git；skipped 1 份超過大小上限、1535 份無對應副檔名模式；命中 lib/prices.js、lib/title.js、hooks/pane-agents.ts 等。

- lib/title.js:76-83,165-166 — 派工標題的版本來自最近 50 份 subagent transcript 裡同家族最新的 message.model；沒有同家族就只寫別名（已驗證）。別名換版後會顯示上一次跑的版本，hook 在派工前執行，真版本此時不可知。傳完整 id 時（title.js:162-163）才是即時且正確。
- hooks/pane-agents.ts:22-26,89 — Pane 的 agent 列依序取 prefix.json 的 state.model（完整 id，會轉成 `fable 5.2`），再取標題前綴，最後取 meta.model；所以只要標題錯，Pane 多半跟著錯，除非 state.model 存的是完整 id。
- hooks/pane.ts:562-563 + hooks/pane-band.ts:173 — 狀態列的 session 模型來自 `$.session.model()` 經 modelAlias 轉成 `fable 5.2`，是真值，前提是宿主回完整 id。
- hooks/pane-status.ts:266,307 — 任務列在 agent 出發前顯示計畫 Dispatch 行的別名（無版本），出發後換成 agent.model。
- assets/station/fmt.js:76-83 與 lib/weekly-render.js:477-482 — station 與週報由 transcript 的 message.model 解析成 `Fable 5.2`，是真值；唯 assets/station/dispatch-table.js:90 只去掉 `claude-` 前綴，顯示 `fable-5-2`，格式不同但是真版本，無 id 時退回 alias。
- scripts/judge.js:153,162 + :106 — 判決紀錄 frontmatter 的 model 與索引列來自 --model，預設 `fable`，從不讀 --transcript 的 message.model；所有舊判決檔都是 `model: fable`（已 grep 確認）。要修：從 transcript 取最後一筆 assistant message.model 經 parseModel 轉為 `fable 5.2`。
- lib/prices.js:44-46 — 沒有 claude-fable-5-2，現在以 5.1 列估價並標 estimated（family 取第一列）；要加在 5.1 列之上：input 8、output 40。
- docs/90-agent/reference/subagents.md:575 — 成本句仍寫 Fable 5.1 的 $10/$50 與 2.5 倍，需改成 5.2 的 $8/$40（2 倍 Opus 5.5）。
- 本 session 的判決檔（untracked，在主樹）frontmatter 已被手改為 `model: fable 5.1`，與真值無關；歸檔時要依 transcript 改正。
- scripts/record.js:109-111 — land 紀錄的模型來自 transcript 的實際 id，以短名顯示（records/2026-11.md:58 已有 `fable-5-1`），是真值，不需修改。gate 文字（lib/stages.js、lib/gatepage.js、lib/gatereport.js）沒有模型名稱，不涉及。

planned, not built: 5 份，與模型顯示無關
not found: 無（四個詞皆有命中）
unknown: 主樹的 untracked 判決檔不在 worktree，歸檔要從主樹複製。
resolved after the second answer: 派工前標題無法得知完整 id（agent 檔與 profile 只存別名，環境沒有 ANTHROPIC_DEFAULT_*，裝的 CLI 是 2.1.321 按其文件 `fable` 應解析到 5.2，但本 session 實測 judge 跑的是 claude-fable-5-1，所以別名對照表不可靠）。但宿主在派工時會寫 agent-<id>.prefix.json，其 state.model 是真 id（我開了本 session 三個檔：claude-sonnet-5-5、claude-sonnet-5-5、claude-fable-5-1）。Pane 已讀它（hooks/pane-agents.ts:89）所以 Pane 是真值；設計方向是派工後再從這個檔或 transcript 回填真版本，標題前綴只能是派工前的最佳猜測。
resolved after the answer: 5.2 快取費率已查到（官方價格頁，F:/ymlab/fankeel/.fankeel/build/ask/70-research-5-fable-52-cache.md）：input 8、output 40、cacheRead 0.2、cacheWrite5m 10、cacheWrite1h 16；5.1 的 cacheRead 0.25 也核對相符。頁面只顯示名稱 Claude Fable 5.2，未見 id 字串，且文字被截斷。
open item: handoff path mismatch between the worktree and the main tree (stage agent wrote under the task worktree; hooks/gate.js and await use the root) — for the controller to file as a fankeel defect.
skipped: 1535 份無模式副檔名多為 md／json，不含模型顯示邏輯；1 份超大檔未開。
users: none — 這是 CLI／hook／station 工具，沒有需要使用者地圖的前端角色
considerations: stops=none; away=n; neighbours=none
class: bounded — 結果是「每個模型名稱都顯示真實版本」，改的是既有的 title、pane、judge、prices 流程，不新增子系統
route: unchanged

reads:
lib/title.js — 派工標題前綴與版本來源，修 versionFor 的主戰場
scripts/judge.js — record 的 model 欄位與索引列
lib/prices.js — 加 claude-fable-5-2 一列
hooks/pane-agents.ts — Pane 的模型取值順序
tests/prices.test.js — 加 5.2 的測試
docs/90-agent/reference/subagents.md — 575 行附近成本句
/ymlab/fankeel/docs/90-agent/judgements/2026-11-09-fable-52-opus-nerf.md — 待歸檔的判決檔（主樹）

```json gate
{"plain":{"done":"查了派工標題能否在派工前得知完整 id：不能，但宿主寫的 prefix.json 在派工後提供真 id。","result":"標題前綴只能是猜測；Pane 已讀 prefix.json 所以是真值；真值回填可用同一個檔或 transcript 的 message.model。","decide":"確認以 bounded 進入設計，並決定標題猜測與真值不同時要不要在 station 或 Pane 標出差異。","risk":"我只抽驗三個 prefix.json；別名對照表實測與文件不符（judge 跑 5.1），所以不能用表預測。"},"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 標題版本無法預知的結論已查實，是否以 bounded 進入設計？","multiSelect":false,"options":[{"label":"Go to Design (Recommended)","description":"接受 bounded：prices 加 5.2，判決紀錄與 station 以派工後的真 id（prefix.json／transcript）為準，標題前綴降為派工前的最佳猜測並在設計中決定怎麼標。"},{"label":"Stay in Survey","description":"仍想再查：例如為何 judge 在 CLI 2.1.321 下仍跑 5.1（agent 檔是否寫死）。"},{"label":"暫停","description":"停在這裡，不進設計，之後再接。"}]}],"next":"確認 bounded 後進設計：以 prefix.json 真 id 回填，prices 加 5.2"}
```
