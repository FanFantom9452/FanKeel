---
title: 多平台交付｜等第二平台再定
description: 現在：簡報比較過兩種把 fankeel 交付到多個 host（像 Gemini CLI、Codex CLI 這類跑 agent 的程式）的做法：caveman 用 compile.mjs 編出各平台的檔，SEPIA 用 symlink（檔案捷徑）支援四個平台。 缺什麼：要走 compiler、實體複製加 CI 比對，還是 symlink，還沒決定；hook（在固定時機自動跑的腳本）在別的 host 有沒有對應的，只查過 Gemini CLI 的 BeforeAgent 與 Codex CLI 的 UserPromptSubmit 兩個。 不補會怎樣：第二個 host 的使用者出現時沒有現成做法，而且 Windows 上的 symlink 只會變成 18 bytes 的純文字檔，照搬 SEPIA 行不通。
state: watch
link: docs/90-agent/reference/improvement-brief.md
group: 第二個平台的使用者
timing: if: 出現第二個 host（Gemini CLI、Codex CLI 等）的使用者或 issue
stamp: 2026-11-07
---

來源：47059a63（2026-09-08）把簡報收進 docs/ 時列出這一條，起因是簡報 §2.7 比較 caveman 的 compile.mjs 與 SEPIA 用 symlink 支援四平台；hook 對等只查過 Gemini CLI 的 BeforeAgent 與 Codex CLI 的 UserPromptSubmit 兩個，這項查證出自 2026-09-18 的檢查（docs/90-agent/reference/improvement-brief.md 後記）。

要做成：一旦有第二個 host 的使用者或 issue，再決定交付走 compiler、實體複製加 CI cmp 閘門，還是 symlink；簡報後記指出 Windows 上 symlink 只得到 18 bytes 的純文字檔。

完成條件：決定寫進 docs/03-decisions，並說明第二個 host 的 hook 對等已逐一查過。
