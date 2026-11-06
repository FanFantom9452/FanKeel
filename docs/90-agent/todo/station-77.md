---
label: station
title: CLI 2.1.319 花費顯示 $0
description: 2.1.319 沒寫對話紀錄，花費算不出
state: ready
---

Found in task-20261106T110923 (station account fix). CLI 2.1.319 writes no conversation transcript anywhere we looked (not under projects/, not beside sessions/*.key), so the station's spend for those sessions reads $0. Out of scope there. It should become: find where 2.1.319 keeps its usage, or have the hook record usage in the registry entry itself, so the station can price a session without a transcript. Done when a 2.1.319 session's row shows a non-zero spend that matches its usage.
