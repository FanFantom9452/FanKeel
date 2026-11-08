---
status: current
last_verified: 2026-11-08
---

# 2.1.319 hook payload 的 usage 形狀（11-08）

結論：2.1.319 的 Stop／SessionEnd payload 不帶 `context_window`（也不帶 `usage`、`message.usage`、`model`），`fromPayload` 的三種形狀在 hook 裡一種都拿不到；`context_window.current_usage` 是最近一次 API 呼叫的快照、不是累計（見〈statusline payload〉一節）。

來源：TODO station-81；`lib/hookusage.js` `fromPayload` 認三種形狀（`payload.usage`、`payload.message.usage`、`payload.context_window.current_usage`），第三種在 11-07 的 build 沒有實測過（.fankeel/build/task-20261107T175528/build-e-g1.md:12）。

## 方法

`claude --version`：`2.1.319 (Claude Code)`。在 `mktemp -d` 的空目錄，以 `env -u CLAUDE_CODE_CHILD_SESSION` 跑兩輪 `claude -p --model haiku --settings <dir>/settings.json --output-format json`（第二輪 `--continue`），Stop 與 SessionEnd 各掛一個把 stdin 原樣寫進 hooks.jsonl 的 hook，再把每個 payload 與它的 `transcript_path` 裡每筆 assistant `message.usage` 對照。指令全文見 docs/90-agent/plans/2026-11-08-patrol2-d-docs.md 的 Task 2。

（工具的 worktree 隔離拒絕一行串起的整段指令，所以拆成單條指令跑，dump.js、settings.json 與讀取腳本內容照計畫原文，只是用檔案寫入代替 heredoc；量測方式不變。）

## Stop／SessionEnd payload（claude -p，2.1.319）

兩輪是同一個 session（`e1fd0888-be73-41a1-9f9d-0a29f0593e55`），每輪各觸發一次 Stop、一次 SessionEnd（`reason: other`），共四個 payload。

| 事件 | 輪 | keys | usage | message.usage | context_window | model | transcript |
|---|---|---|---|---|---|---|---|
| Stop | 1 | session_id,transcript_path,cwd,prompt_id,permission_mode,effort,hook_event_name,stop_hook_active,last_assistant_message,background_tasks,session_crons | null | null | null | null | 存在，3 筆 assistant usage |
| SessionEnd | 1 | session_id,transcript_path,cwd,prompt_id,hook_event_name,reason | null | null | null | null | 存在，3 筆 assistant usage |
| Stop | 2 | session_id,transcript_path,cwd,prompt_id,permission_mode,effort,hook_event_name,stop_hook_active,last_assistant_message,background_tasks,session_crons | null | null | null | null | 存在，3 筆 assistant usage |
| SessionEnd | 2 | session_id,transcript_path,cwd,prompt_id,hook_event_name,reason | null | null | null | null | 存在，3 筆 assistant usage |

`transcript_path` 四個都是 `C:\Users\user\.claude\projects\C--Users-user-AppData-Local-Temp-tmp-kZs4m0bj4C\e1fd0888-be73-41a1-9f9d-0a29f0593e55.jsonl`。讀取腳本是在兩輪都跑完後才執行，所以每列看到的都是同一份完整 transcript；hook 觸發當下檔案是否已在，這次沒有記錄。Stop 的 `effort` 是 `{"level":"medium"}`，`last_assistant_message` 第 1 輪 `"ok"`、第 2 輪 `"Red, blue, green"`。

transcript 的 assistant usage（同一個 `message.id` 出現兩次，是同一則回覆的兩個 content block 各寫一行）：

```
msg_011CgpcdJT5dpxUEQRXReo6R {"input_tokens":2,"cache_creation_input_tokens":37788,"cache_read_input_tokens":0,"output_tokens":27,"output_tokens_details":{"thinking_tokens":23},"server_tool_use":{"web_search_requests":0,"web_fetch_requests":0},"service_tier":"standard","cache_creation":{"ephemeral_1h_input_tokens":37788,"ephemeral_5m_input_tokens":0},"inference_geo":"global","iterations":[{"input_tokens":2,"output_tokens":27,"cache_read_input_tokens":0,"cache_creation_input_tokens":37788,"cache_creation":{"ephemeral_5m_input_tokens":0,"ephemeral_1h_input_tokens":37788},"type":"message"}],"speed":"standard","fallback_credit":null}
msg_011CgpcdJT5dpxUEQRXReo6R {"input_tokens":2,"cache_creation_input_tokens":37788,"cache_read_input_tokens":0,"output_tokens":27,"output_tokens_details":{"thinking_tokens":23},"server_tool_use":{"web_search_requests":0,"web_fetch_requests":0},"service_tier":"standard","cache_creation":{"ephemeral_1h_input_tokens":37788,"ephemeral_5m_input_tokens":0},"inference_geo":"global","iterations":[{"input_tokens":2,"output_tokens":27,"cache_read_input_tokens":0,"cache_creation_input_tokens":37788,"cache_creation":{"ephemeral_5m_input_tokens":0,"ephemeral_1h_input_tokens":37788},"type":"message"}],"speed":"standard","fallback_credit":null}
msg_011CgpceN4uSJnPAStMbtnDk {"input_tokens":2,"cache_creation_input_tokens":63,"cache_read_input_tokens":37788,"output_tokens":9,"output_tokens_details":{"thinking_tokens":0},"server_tool_use":{"web_search_requests":0,"web_fetch_requests":0},"service_tier":"standard","cache_creation":{"ephemeral_1h_input_tokens":63,"ephemeral_5m_input_tokens":0},"inference_geo":"global","iterations":[{"input_tokens":2,"output_tokens":9,"cache_read_input_tokens":37788,"cache_creation_input_tokens":63,"cache_creation":{"ephemeral_5m_input_tokens":0,"ephemeral_1h_input_tokens":63},"type":"message"}],"speed":"standard","fallback_credit":null}
```

r1.json／r2.json 的 `usage` 與 `total_cost_usd`：

```
r1.json usage: {"input_tokens":2,"cache_creation_input_tokens":37788,"cache_read_input_tokens":0,"output_tokens":27,"output_tokens_details":{"thinking_tokens":23},"server_tool_use":{"web_search_requests":0,"web_fetch_requests":0},"service_tier":"standard","cache_creation":{"ephemeral_1h_input_tokens":37788,"ephemeral_5m_input_tokens":0},"inference_geo":"global","iterations":[{"input_tokens":2,"output_tokens":27,"cache_read_input_tokens":0,"cache_creation_input_tokens":37788,"cache_creation":{"ephemeral_5m_input_tokens":0,"ephemeral_1h_input_tokens":37788},"type":"message"}],"speed":"standard","fallback_credit":null}  total_cost_usd: 0.007571300000000001
r2.json usage: {"input_tokens":2,"cache_creation_input_tokens":63,"cache_read_input_tokens":37788,"output_tokens":9,"output_tokens_details":{"thinking_tokens":0},"server_tool_use":{"web_search_requests":0,"web_fetch_requests":0},"service_tier":"standard","cache_creation":{"ephemeral_1h_input_tokens":63,"ephemeral_5m_input_tokens":0},"inference_geo":"global","iterations":[{"input_tokens":2,"output_tokens":9,"cache_read_input_tokens":37788,"cache_creation_input_tokens":63,"cache_creation":{"ephemeral_5m_input_tokens":0,"ephemeral_1h_input_tokens":63},"type":"message"}],"speed":"standard","fallback_credit":null}  total_cost_usd: 0.007966480000000001
```

r2.json 的 `usage` 與 transcript 第 2 輪那筆（`msg_011CgpceN4uSJnPAStMbtnDk`）逐鍵相同，是單輪的，不含第 1 輪；`total_cost_usd` 兩輪各自計。

## 判定

四個 payload 都沒有 `context_window`，也沒有 `usage`、`message.usage`、`model`：Stop 的鍵是 `session_id,transcript_path,cwd,prompt_id,permission_mode,effort,hook_event_name,stop_hook_active,last_assistant_message,background_tasks,session_crons`，SessionEnd 的鍵是 `session_id,transcript_path,cwd,prompt_id,hook_event_name,reason`。所以在 2.1.319 透過 hook，`hooks/stop.js` 永遠走不到 `fromPayload` 的第三種形狀——三種都拿不到，`fromPayload` 回 `null`。

這次的 `transcript_path` 存在（兩輪跑完後讀到），對這個 session `hooks/stop.js:58` 的 `hasTranscript` 為真，根本不會呼叫 `fromPayload`，用量交給 `hooks/leave.js` 讀 transcript。這次沒繼承 `CLAUDE_CODE_CHILD_SESSION`，transcript 照常寫進使用者目錄 .claude/projects 下以 cwd 命名的資料夾、以 session id 為檔名（路徑見上）；station-77 說的「沒有 transcript」這次沒有重現，而 hook 觸發當下檔案是否已在沒有記錄。

快照或累計的問題由下一節 statusline payload 回答。

## statusline payload（互動，2.1.319）

方法：互動式 Claude Code 2.1.319、model haiku（Haiku 5.5），以 `--settings` 指向一個只含 `statusLine` 指令的檔案，該指令把每次 stdin payload 追加到 jsonl，未改使用者的 settings.json，`CLAUDE_CODE_CHILD_SESSION` 已清除；與計畫不同的是沒有分兩次輸入——終端工具一次只能打一行，所以用一個 prompt 在同一個行程裡跑出兩次 API 呼叫（約 300 字短文加一次 Bash `echo`，再回只有 `OK` 的一句）。

數字（依序；回應前的列 `current` 為 null、總數為 0）：

| 列 | total_input | total_output | current.input | current.output | cache_creation | cache_read |
|---|---|---|---|---|---|---|
| 第 1 次呼叫，串流中 | 39717 | 8 | 2 | 8 | 39715 | 0 |
| 第 1 次呼叫，結束 | 39717 | 964 | 2 | 964 | 39715 | 0 |
| 第 2 次呼叫 | 42919 | 4 | 2 | 4 | 3202 | 39715 |

判定：`current_usage` 是最近一次 API 呼叫的快照，不是累計：output_tokens 由 964 降到 4；同一次呼叫內串流期間會增長（8 → 964）。另外，名稱雖叫 `total_output_tokens`，這幾列裡它也掉到 4，追的是最近一次呼叫而非累計；`total_input_tokens` 等於當次呼叫的 input + cache_creation + cache_read（39717、42919）。

對 `lib/hookusage.js` `fromPayload` 第三種形狀的結論：一個 turn 只有一次 API 呼叫時，快照即該次用量，取一次是對的；但 turn 內有多次呼叫（含工具呼叫）時只會量到最後一次，前面的呼叫漏算，而串流中取樣的列 output 只是部分值，且因 id 是 `current_usage` 的雜湊，同一次呼叫的串流列與結束列會被當成兩筆重複計入——所以第三種形狀只在「每 turn 一次呼叫、且在呼叫結束後取樣」時正確，否則會少算或重複算。目前 Stop／SessionEnd hook 不帶 `context_window`，這條路實際不會被走到，故未改程式。
