---
label: docs
title: docs bucket｜單檔路徑對不上
description: 現在：docs.json 的 bucket 若 path 是單一檔（如 PRODUCT.md），`lib/docs.js` roleOf（:221）與 bucketOf（:239）只比對 b.path + '/' 底下，永遠對不上；根目錄檔只有寫死的 ROOT_REFERENCE（:112）一條路。 缺什麼：bucket 沒有單檔（完全相等）比對，ROOT_REFERENCE 也不能設定。 不補會怎樣：工具自有的根目錄檔（如 impeccable 的 PRODUCT.md）在 onboard.js 永遠列為 unfiled。
state: done
done:
  at: 2026-11-21
  sha: d67a51fce
  disposition: done
---

來源：fankeel-init on Trovara（2026-11-21），F:/ymlab/fankeel-dist/lib/docs.js:221、:239、:112
要做成：bucket 的 path 可指單一檔，roleOf 與 bucketOf 對該路徑做完全相等比對；或把 ROOT_REFERENCE 改成可設定。
完成條件：宣告 {path:"PRODUCT.md",role:"reference"} 後，onboard.js --full 不再把它列為 unfiled，並有測試。
