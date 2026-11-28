---
label: foreign-model
title: Gemini 訂閱｜不准程式接
description: 現在：Google 的 Antigravity 常見問題頁寫明，把 agy 包進第三方程式助手或應用程式，個人方案不支援，還點名 Claude Code。 缺什麼：沒有；使用者選了不接 agy。 不補會怎樣：Google AI 方案的額度用不到 fankeel；接了的話帳號裡的 Antigravity 與 Gemini CLI 可能被停，申訴只有一次。
state: watch
link: lib/profile.js
group: 外部模型實驗
timing: if: Google 的常見問題頁改成允許個人方案把 agy 包進自己的應用程式，或員工公開明講可以
stamp: 2026-11-25
accept: 09947e0edfc7bb0b0c07d4c680e6578140073e3286cf9d1f0feec1df08b3fe4d
---

來源：判決 2026-11-25-agy-ban-evidence.md 的 pick 1，使用者在 ask human 選了「不接 agy」。公開打得開的本人貼文約 229 則，程式或助手叫官方工具後被停的 9 則、約 8 人，其中一位只跑一次。使用者 2026-11-25 說：「不然留在 WATCH 因為 GEMINI 現在不允許接入 然後 CODEX 風評現在沒有很好 開源的東西我玩玩而已 可以做做看 反正 PROFILE 關閉就好」。（判決路徑：docs/90-agent/judgements/2026-11-25-agy-ban-evidence.md ）

要重看的時機：Google 把常見問題頁改成允許個人方案把 agy 包進自己的應用程式，或員工公開明講「本機程式啟動、提示由助手產生」可以，而且 agy 有了唯讀旗標。Google 自己指的另一條路是 AI Studio 的 API 金鑰，費用和方案分開，這次沒評估。

不做的事：不安裝 model-relay，不寫 user-level settings.json，不設全域 ANTHROPIC_BASE_URL 或 TLS 代理；不做「另一個 Claude 帳號」那一段；不接 agy；Codex 先不接；外部模型的結果不能關 gate、不能寫進工作樹。

判決逐行出處（todo.js 要求的否定句）：2026-11-25-agy-ban-evidence.md:42、2026-11-25-agy-ban-evidence.md:46、2026-11-25-agy-ban-evidence.md:52、2026-11-25-agy-ban-evidence.md:96、2026-11-25-agy-ban-evidence.md:100、2026-11-25-agy-ban-evidence.md:110、2026-11-25-agy-ban-evidence.md:111、2026-11-25-agy-ban-evidence.md:198、2026-11-25-agy-ban-evidence.md:204、2026-11-25-agy-ban-evidence.md:205、2026-11-25-agy-ban-evidence.md:212、2026-11-25-agy-ban-evidence.md:229、2026-11-25-agy-ban-evidence.md:262、2026-11-25-agy-ban-evidence.md:295。（判決路徑：docs/90-agent/judgements/2026-11-25-agy-ban-evidence.md ）

2026-11-25 判決：[2026-11-25-agy-ban-evidence](../judgements/2026-11-25-agy-ban-evidence.md) 使用者原話（2026-11-25）：「不然留在 WATCH 因為 GEMINI 現在不允許接入 然後 CODEX 風評現在沒有很好 開源的東西我玩玩而已 可以做做看 反正 PROFILE 關閉就好」（判決路徑：docs/90-agent/judgements/2026-11-25-agy-ban-evidence.md ）

2026-11-25 冷讀補充（2026-11-25）： - 案例分類：約 229 則本人貼文，第三方工具借登入 121、沒說做了什麼 59、只手動用官方工具 33、程式或助手叫官方工具 9（清楚 5、較弱 4）、其他原因 7；agy 那 8 列都在 2026-11-01 到 11-24，沒有一列確認解封，兩列是解封後又被停（agy-ban-evidence.md:70）。 - 判決用 curl 逐字核對過常見問題頁那句（:71）。被抓的機率算不出來，因為沒有分母；用量小也不保險；Google 不公開判定方式；申訴只有一次，再犯永久（:72）。選項 3 的縮小做法沒有一項落在允許那一邊，備用帳號撞上「automating account rotation」（:73）。 - 第三個重看條件：11-03 那則被解封並說明是誤判（:75）。 - ask human 的第二個選項是「不接 agy，另外記一條待辦評估 AI Studio API 金鑰」；使用者選了第一個「不接 agy」，所以這條待辦沒開，只在這裡留一句。 - 判決說「先接 Codex」站得住（:242）；使用者 2026-11-25 之後說 Codex 風評不好、先觀望，見 foreign-model-4。上面那串行號出處是 todo.js 要求的否定句引用，不全是規則來源（例如 :198 是回覆者身分未核對的提醒）。（判決路徑：docs/90-agent/judgements/2026-11-25-agy-ban-evidence.md ）

2026-11-25 冷讀第二輪補充：選項 2（被停的都是另一種用法）的前提不成立（agy-ban-evidence.md:73）。機率雖算不出來，但「有乾淨的事故」與「有明文禁止」兩件都成立，所以把風險當成真的（:229）。fankeel 是 Claude Code 外掛，提示又由助手產生，落在常見問題頁不支援的那一邊（:71）。上面「不做的事」裡 Codex 與另一個 Claude 帳號那兩項來自其他判決與使用者後來的話，不是本判決的結論。（判決路徑：docs/90-agent/judgements/2026-11-25-agy-ban-evidence.md ）

## 要做的
- lib/profile.js — 只在 Google 的常見問題頁改成允許個人方案把 agy 包進自己的應用程式、或員工公開明講可以、而且 agy 有了唯讀旗標之後，才在 foreign.via 加 agy；條件沒成立前不改

## 驗收
- user: docs/90-agent/todo/foreign-model-5.md 「Gemini 訂閱｜不准程式接」

## 不算完成
- touch: hooks/gate.js
- touch: hooks/guard.js

驗收改過：2026-11-29 改成三段驗收
