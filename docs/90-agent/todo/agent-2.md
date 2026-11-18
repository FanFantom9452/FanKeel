---
label: agent
title: Agent Teams｜判定暫不採用
description: 現在：Agent Teams 是 Claude Code 的實驗功能，讓幾個 agent 當隊友互相溝通；2026-11-09 的判決認為 fankeel 暫不採用。 缺什麼：它的開關是整個 session 一起開，不能只開一站；隊友的 transcript（對話紀錄檔）放在哪裡沒有文件；fankeel 也沒有需要兩個 agent 中途商量的站。 不補會怎樣：條件沒到就硬接，station 和用量統計讀不到隊友的紀錄，審查者也會和被審查者對話、失去獨立性；所以先放觀察，三個條件都成立再重新判一次。
state: done
link: hooks/agent-end.js
group: Agent Teams 的開放條件
timing: if: Agent Teams 改成每次派工可選、官方寫出隊友 transcript 路徑與 Subagent* hook 是否觸發，且 fankeel 出現必須兩個 agent 中途協商的站
stamp: 2026-11-09
done:
  at: 2026-11-18
  sha: 0d5140fde
  disposition: abandoned
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源：2026-11-09 使用者問朋友在用的 Agent Teams 對我們的 skill 有沒有用，判官判定暫不採用（docs/90-agent/judgements/2026-11-08-agent-teams-for-fankeel.md，官方文件的研究表在該判決引用的 research 檔）。現況：Claude Code 2.1.32 起有，仍是實驗功能，開關 CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1；開了之後帶名字的 subagent 派工可能變成隊友。擋住的三件事：一、開關是整個 session 的，不能只開一站；二、隊友 transcript 位置沒文件，station、judge.js record --transcript、budget、bundle 都讀 subagents/agent-<id>.jsonl；三、fankeel 刻意不讓審查者與被審查者對話，唯一可能省事的 build 修正回合反而會失去過濾、提交點與審查獨立性。要做：三個條件都成立時重開這題，重新查官方文件，並指名要用在哪一站、取代什麼。完成條件：一份新判決，說明採用或續放 Watch。

## 完成紀錄

survey 時使用者沒有勾保留，所以關掉，沒有寫程式。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit 0d5140fde
