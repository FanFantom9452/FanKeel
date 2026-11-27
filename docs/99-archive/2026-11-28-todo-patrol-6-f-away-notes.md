# F away — notes for the plan session

## 1. owns 要換：`hooks/hooks.json` 換成 `.claude-plugin/plugin.json`（已套用 11-28：index F 列已換，plan Task 1 第 6 步直接改 plugin.json）

- command hook 的註冊在 `.claude-plugin/plugin.json`（判決 :139、:156；away-16.md:9 也寫 plugin.json）。
- `hooks/hooks.json` 只能是 `{"modules":["mod.ts"]}`：`tests/inventory.test.js:79-82` 斷言它只有 `modules` 一個鍵，而且 `hooks/*.js` 要與 plugin.json 引用的檔一一對上（:84-103）。所以 F 拿著 hooks.json 用不上，新增 `hooks/away-deny.js` 卻不能改 plugin.json，inventory 測試必紅。
- 沒有別組 owns `.claude-plugin/plugin.json`（index 各列查過）。請把 F 列的 `hooks/hooks.json` 改成 `.claude-plugin/plugin.json`，然後把 Task 1 的 `Read: .claude-plugin/plugin.json` 改成 `Modify:`，第 6 步加上這段（放在 `"PreToolUse"` 陣列之後、`"SessionEnd"` 之前）：

```json
    "PermissionRequest": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"${CLAUDE_PLUGIN_ROOT}/hooks/away-deny.js\"",
            "timeout": 5,
            "statusMessage": "Checking whether the user is away before showing the permission prompt..."
          }
        ]
      }
    ],
```

  不加 `onFailure: block`：這支 hook 失敗時要照常跳詢問，不能把人鎖在外面。

## 2. Task 2 會寫一個不在 owns 的新檔（plan session 已接受不列在 Files）

away-17 完成條件允許「已另開 TODO」；`skills/fankeel-build/SKILL.md` 不在任何組（也不在 F）的 owns，所以 Task 2 第 3 步用 `node scripts/todo.js new` 開一條 build 標籤的 TODO，它會新建 `docs/90-agent/todo/build-<n>.md`（id 由腳本決定，plan 寫不出確切路徑）。請在 F 的 owns 加 `docs/90-agent/todo/build-*.md` 這類新檔，或接受這個由腳本產生的檔不列在 Files。

## 3. Task 3（Desktop 實測）排在最後

away-16 寫「動工先實測」，但 SKILL 規定 `Dispatch: user` 的任務要放最後、不可有派出去的任務依賴它；而實測本身需要 Task 1 的 hook 檔存在。hook 預設不輸出、人在場時不出聲，先建不會傷到任何 session。實測不通過時，Task 3 第 5 步把 away-stops.md 改成 A，hook 與註冊要由 plan 補一個 `Delete:` 讓 build 下一輪拿掉。
