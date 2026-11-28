# Demo Implementation Plan

**Spec:** demo-design.md

## Task 1: retry loop

Retries a failed push three times, a second apart.

**Covers:** R1, R2

**Files:**
- Modify: `lib/push.js`
- Test: `tests/push.test.js`

## Task 2: summary mail

Sends the daily summary.

**Covers:** R4

**Files:**
- Modify: `lib/mail.js`

## Task 3: docs

**Covers:** R4

## Coverage

| R | promise | task |
|---|---|---|
| R1 | 推播失敗要重試三次 | Task 1 |
| R2 | 重試之間等一秒 | Task 1 |
| R3 | 失敗寫進日誌 | struck — 併入 R1 |
| R4 | 每天寄一封摘要 | Task 2 |
| R5 | 摘要附上圖表 | struck |
