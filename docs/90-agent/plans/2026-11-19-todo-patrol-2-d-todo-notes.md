# D 組 notes

1. build-17 若 knip 6.46.1 已認得 CJS namespace（`--trace-export clearBadge` 找到 import，`clearBadge` 不在 Unused exports 裡），完成條件要把 `knip.json` 的 `"exclude": ["exports"]` 拿掉，並更新 `docs/01-guide/development.md:473` 起的 knip 一節，然後才能 `todo.js done build-17`。這兩個檔不在 D 組 owns，`## 共用介面` 也沒有。Task 1 第 3 步在這種情況停下回報；主控要另排一個 owns `knip.json`、`docs/01-guide/development.md`、`docs/90-agent/todo/build-17.md` 的任務。knip 仍不認得（歷次都是如此）時，D 組自己就做完。
2. `scripts/todo.js` 沒有改 state、timing、stamp 的指令（只有 list、new、done、migrate），所以除了 station-ui-7 的關檔以外（E 組亦同），都是手改 frontmatter。
