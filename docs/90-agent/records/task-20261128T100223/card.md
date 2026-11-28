# 任務卡：收集內部系統版型截圖並依頁面骨架分類（design-sources）

總耗時：2h12m　拆出任務：無

## 要求

收集幾十到上百張真實內部系統截圖，依頁面骨架分類，每類寫排法、工作、筆數、會壞的筆數與來源。

## 決定

- survey：Survey -> Design | fankeel : 收集內部系統版型截圖並依頁面骨架分類（design-sources），要照 bounded 類進 design 嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : 收集內部系統版型截圖，進 verify 檢查並看圖庫頁嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : 索引與圖庫頁核對完，進 land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-28 | 5m | 6k tok | [survey.md](survey.md) |
| design | 2026-11-28 | 22m | 20k tok | [design.md](design.md) |
| build | 2026-11-28 | 40m | 19k tok | [build.md](build.md) |
| verify | 2026-11-28 | 11m | 6k tok | [verify.md](verify.md) |
| land | 2026-11-28 | 54m | 17k tok | land.md（還沒寫） |

收尾距離：領先 0、落後 0、沒推 3689

## 攔截

- 共 18 次
- budget other：4 次
- guard delete：4 次
- gate preanswer：2 次
- guard launch：2 次
- guard read-only-agent：2 次
- gate handover-labels：1 次
- guard merge：1 次
- guard one-await：1 次
- guard stage-agents：1 次

## Commit

- `6d870a9e2` docs: 內部系統骨架截圖索引（11 類、46 張）
- `94a6adf37` docs: 骨架索引審查後修正

## 檔案

- docs/
  - 90-agent/
    - reference/
      - design-sources/
        - `build.js`
        - `index.html`
        - `rows.jsonl`
        - skeletons/
          - `1-gitea-explore-repos.jpg`
          - `1-shadcn-tasks.jpg`
          - `10-grafana-state-timeline.jpg`
          - `10-openproject-gantt.jpg`
          - `12-argocd-resource-tree.jpg`
          - `12-grafana-geomap.jpg`
          - `12-grafana-node-graph.jpg`
          - `3-openproject-split-panel.jpg`
          - `4-pypi-project.jpg`
          - `5-antdesign-pro-analysis.jpg`
          - `5-coreui-react.jpg`
          - `5-tabler-dashboard.jpg`
          - `6-grafana-performance-stats.jpg`
          - `6-grafana-wikimedia-cluster.jpg`
          - `6-grafana-wind-farm.jpg`
          - `6-home-assistant-demo.jpg`
          - `6-openhab-demo.jpg`
          - `7-openproject-board.jpg`
          - `8-shadcn-settings-dialog.jpg`
          - `9-bookstack-page.jpg`
          - `9-phpmyadmin.jpg`
        - `skeletons-html.js`
        - `skeletons.jsonl`
        - `skeletons.md`
      - `design-sources.md`
- tests/
  - `design-sources-skeletons.test.js`
