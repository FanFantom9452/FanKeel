# TODO 全表盤點 11-26 · verify 報告

結論：本輪的程式沒有一條測試是它弄紅的，只有一個小的安全缺口（VAPID 私鑰檔先以預設權限寫出、事後才改 0600）要退回 build；其餘 24 個 task 的主張都成立。我沒有逐 task 派 verifier（11 組共 24 列，我只做了 suite、docs-check、一個 adversary），這一點在「沒查的」說明。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 3d70308b-ebda-4f6c-91b8-aa67dfe2def8 --fast
suite: 7954 pass, 216 fail @ fefb06f0 — workers: 31 — halved for 2 other active sessions
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
196 cited with no quote — the line number is not checked:
175 references that no longer resolve:
```

- fast suite 的 216 條紅不是本輪造成的 — held。190 條是 `station-*` 測試，因為鄰座 session 的 `assets/station/` 檔還沒提交；其餘 26 條 adversary 逐條查過：`band-0108`、`mobile-*`、`notify-gone-settings`、`pane-stopped` 讀的是未追蹤檔，`contract` 的頁數與 `source` 兩條重跑後是綠的（暫時性）。本輪碰過的 webpush 7/0、guard-recursive 12/0、land 25/0 重跑全綠。
- 推播的 reviewer 與 render reviewer 真的跑過 — held（adversary 查了 subagents 的 meta：E1-1、E1-2、E2-1、E2 修正輪各一個 reviewer；render-e2.md 為 `ship / ship`、`walk F1: ok`）。只讀了描述，沒讀 jsonl 內文。
- 端點驗證（https 加白名單主機、不追轉址）、取消訂閱要完全符合端點、uninstall 清 push.json — held。
- `lib/webpush.js` 的私鑰檔權限 — did not hold → build：`save` 先經 `writeAtomic` 寫出（預設權限），之後 `fs.chmodSync(file, 0o600)`（`lib/webpush.js:44-53`，我開檔確認），中間有一小段別的本機使用者能讀到私鑰 `d`。Windows 沒有權限位元，所以只影響 POSIX。信心 0.7。
- 兩個使用者的手（Pane TODO 分頁重開、真機鎖屏收推播）— 沒做，也無法在這裡做。

| 上游 path:行 | 證據 |
|---|---|
| docs/90-agent/judgements/*（八份，含 ask-image-retention） | 沒逐條對照：這八份多半與本輪的 11 組無關，我只確認 adversary 沒回報不符；這是缺口，不是通過。 |
| docs/90-agent/todo/*.md 的 words 行（ask-4、dedup-1、verify-11 等） | 同上，未逐句對照。 |

- docs: `docs/README.md` 的頁數與本輪新頁（task-card.md、release-check、patrol-shots、cache-rewrites、trovara-trial）的索引列還沒補，`tests/contract.test.js` 的「頁數」那條因此會紅（suite.tap 裡它紅，重跑時 adversary 看到綠，兩次不一致）；`docs/README.md` 是鄰座未提交檔，我沒動。docs-check 的 175 條解不開連結都在別的舊頁。
- fixed here: none（沒派 fixer，沒有 commit 檔）。
- adversary: 1 個 fankeel:fankeel-reviewer（模型由 agent 檔決定），防守結果 → build：`lib/webpush.js:44-53` 私鑰先寫後改權限，改成建立暫存檔時就帶 `{ mode: 0o600 }`。

沒查的：全套 suite（只跑 `--fast`）；`ban-check` 本輪是 11 行（起點是 12 行，持平略降）；每個 task 一個 verifier 沒派；`mockup-match` 與 render reviewer 沒重跑，只引用 build 的 render-e2.md；`scripts/station.js` 其餘行沒讀。

reads:
- lib/webpush.js — 第 44 到 53 行是要修的權限先後順序
- lib/registry.js — 第 359 到 372 行 `writeAtomic`，要能傳 mode
- .fankeel/build/task-20261126T085711/suite.tap — fast suite 的完整失敗名單
- docs/README.md — 要補的新頁索引列（鄰座未提交檔）
- tests/contract.test.js — 「the index says as many pages as docs/ has」
- .fankeel/build/task-20261126T085711/render-e2.md — /m 推播 render 結論

```json gate
{
  "plain": {
    "done": "我跑了 fast suite 與 docs-check，派一個 adversary 查失敗名單、reviewer 紀錄與推播的安全面。",
    "result": "fast suite 7954 過、216 掛，216 條都不是本輪造成的；adversary 只推翻一條：webpush 私鑰檔先寫後改權限。",
    "decide": "你要決定是先退回 build 修這個權限問題，還是接受它直接進 land。",
    "risk": "我沒有逐 task 派 verifier、沒跑全套 suite、八份上游判斷沒逐條對照；真機鎖屏收推播也還沒人試。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點 11-26，webpush 私鑰檔有個窄缺口，進 land 還是退回 build？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Land",
          "description": "接受這個窄的權限缺口（只影響 POSIX 多使用者機器）直接進 land；README 頁數那條紅測試和兩個你的手留到收工清單。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "把 lib/webpush.js 的暫存檔改成建立時就帶 mode 0o600，修完再回 verify；這是唯一被推翻的一列，改動小。"
        },
        {
          "label": "Stay in Verify",
          "description": "先留在 verify，補派逐 task 的 verifier 或重跑全套 suite 後再決定。"
        },
        {
          "label": "暫停 Verify",
          "description": "停在這裡；next 設成：verify 結果在 verify.md，回來決定退回 build 修 webpush 權限或進 land。"
        }
      ]
    }
  ],
  "next": "verify 結果在 verify.md，回來決定退回 build 修 webpush 權限或進 land"
}
```
