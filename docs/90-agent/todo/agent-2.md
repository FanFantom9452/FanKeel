---
label: agent
title: Agent Teams 能不能進 fankeel
description: 判決暫不採用：開關是整個 session 的、隊友 transcript 路徑沒文件、fankeel 沒有需要兩個 agent 中途協商的站；條件變了再重開
state: watch
link: hooks/agent-end.js
group: Agent Teams 的開放條件
timing: if: Agent Teams 改成每次派工可選、官方寫出隊友 transcript 路徑與 Subagent* hook 是否觸發，且 fankeel 出現必須兩個 agent 中途協商的站
stamp: 2026-11-09
---

來源：2026-11-09 使用者問朋友在用的 Agent Teams 對我們的 skill 有沒有用，判官判定暫不採用（docs/90-agent/judgements/2026-11-08-agent-teams-for-fankeel.md，官方文件的研究表在該判決引用的 research 檔）。現況：Claude Code 2.1.32 起有，仍是實驗功能，開關 CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1；開了之後帶名字的 subagent 派工可能變成隊友。擋住的三件事：一、開關是整個 session 的，不能只開一站；二、隊友 transcript 位置沒文件，station、judge.js record --transcript、budget、bundle 都讀 subagents/agent-<id>.jsonl；三、fankeel 刻意不讓審查者與被審查者對話，唯一可能省事的 build 修正回合反而會失去過濾、提交點與審查獨立性。要做：三個條件都成立時重開這題，重新查官方文件，並指名要用在哪一站、取代什麼。完成條件：一份新判決，說明採用或續放 Watch。
