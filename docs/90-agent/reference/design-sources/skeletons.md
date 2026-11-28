# 內部系統骨架截圖索引

這份索引把內部系統（後台、管理介面、監控、看板）常見的頁面骨架分成 11 類，每類列出幾個真實產品的截圖例子，並寫出該骨架適合什麼工作、適合多少筆資料、資料多到什麼程度版面會壞。目的是讓設計工作在選版型之前，先看過真實產品在實際資料量下長什麼樣子，而不是憑空想像。

截圖方式：一律用 render.js --act 對公開的匿名 demo 或公開頁面操作，視窗 1600x1000，拍攝日期 2026-11-28。只有開源授權的列才附縮圖；授權為 closed 的列只保留網址與文字描述，不放縮圖。機器可讀的資料在 skeletons.jsonl，圖庫頁面由 skeletons-html.js 產生。

每類的「會壞的筆數」都標了來源：標 `seen` 的是我在截圖裡親眼看到的數字（分頁、捲動、截斷），並註明例子 id；標 `inferred` 的是用視窗與元件尺寸算出來的推估，並附公式。原本的第 3 類（側拉面板）已併入第 2 類，所以沒有第 3 類標題。

## 1. 側欄＋全寬表格（清單型後台）

排法：頂部或左側放導覽，主區是一張全寬的清單或表格，上方一列搜尋、篩選、排序與主要按鈕，每一列放一筆資料與少數欄位。這三個例子只有部分符合「側欄＋全寬表格」：Gitea 與 shadcn Tasks 都沒有真正的左側欄，只有頂部導覽，只有 GitHub Issues 有左側導覽欄。
適合的工作：瀏覽、搜尋、篩選一長串同質資料，例如工單、儲存庫、任務；一列一筆、逐筆掃讀與點進去處理。
適合的筆數：一屏內看得完到幾十筆，再多靠分頁或篩選縮小範圍；我看到的三個例子一屏都只露出約 5 到 10 筆。
會壞的筆數：三個例子一屏都放不下整個清單，一屏只露出約 9 筆（seen，1-github-issues-react）、約 10 筆（seen，1-gitea-explore-repos，列高因標籤列而不一，約 64 到 115 像素）、約 5 列完整加 1 列被截斷（seen，1-shadcn-tasks，上方行銷區塊吃掉約 500 像素）。純文字單行列的推估：視窗高 1000 − 頂部與篩選列約 200 = 800，÷ 列高 48 ≈ 17 列，超過約 17 列需要捲動（inferred）。標題過長時會被截成「…」（seen，1-shadcn-tasks）。
例子：
- 1-shadcn-tasks — shadcn/ui Tasks example, https://ui.shadcn.com/examples/tasks, 可見 5 列完整任務加 1 列被截斷（編號、標題、狀態、優先級、列操作），表格全寬，上方有篩選與 View 按鈕，標題被截成「…」；沒有左側欄，只有頂部導覽，只部分符合。
- 1-gitea-explore-repos — Gitea (demo.gitea.com), https://demo.gitea.com/explore/repos, 約 10 筆儲存庫列（列高不一，部分列帶標籤列），頂部有搜尋、篩選、排序，頁面可下捲；沒有左側欄，只有頂部分頁籤（儲存庫、使用者、組織），只部分符合。
- 1-github-issues-react — GitHub Issues, https://github.com/facebook/react/issues, 約 9 筆 issue 列，左側有導覽欄（Issues、Assigned to me、Views 等），列表全寬，上方有 Open 878 與 Closed 計數及篩選，標題換行不截斷；三個例子中唯一有真正側欄的，授權 closed 無縮圖。

## 2. 清單＋右側詳情（master-detail 與側拉面板）

排法：左邊是可捲動的清單，右邊是所選那一筆的詳情；變體是右側滑出的抽屜或並排面板，把清單壓窄或壓在抽屜後面。選取一筆時清單不離開畫面，不必整頁跳轉。
適合的工作：連續處理一批同質項目，每筆都要看完整內容再回清單挑下一筆，例如工單分流、對話收件匣、看板卡片的詳情。
適合的筆數：清單有數十到數千筆都行，但必須靠分頁、篩選或捲動，右側詳情一次只看一筆。
會壞的筆數：左側清單一屏只露出約 14 筆，底部分頁 1 至 5，共 5530 筆（seen，2-asf-jira-split）；並排面板的表格一屏約 18 列，共 6374 筆，每頁 50 筆分 128 頁（seen，3-openproject-split-panel）；抽屜版左邊看板只剩約 5 張卡可見（seen，3-github-project-drawer）；清單只有 2 筆時左欄大半空白（seen，2-odoo-discuss）。推估：清單區高約 750 ÷ 列高 54 ≈ 14 列（inferred，與 2-asf-jira-split 看到的 14 筆吻合），超過約 14 筆需要捲動。詳情欄在抽屜版寬約 1280 像素，會把左邊清單擠到只剩半欄（seen，3-github-project-drawer）；並排面板會把表格欄位壓縮隱藏（seen，3-openproject-split-panel）。
例子：
- 2-asf-jira-split — Apache Jira (Kafka issue navigator), https://issues.apache.org/jira/projects/KAFKA/issues, 左側清單約 14 筆議題（標題被截斷）可垂直捲動，底部分頁 1 至 5，右側為所選議題 KAFKA-21569 的完整詳情（1 of 5530）；授權 closed 無縮圖。
- 2-odoo-discuss — Odoo Discuss (demo.odoo.com), https://demo.odoo.com/, 左側對話清單只有 2 筆（OdooBot、Marc Demo，預覽文字被截斷）加一張通知卡，無分頁，右側為所選對話串與輸入框；清單太短，較弱的 master-detail 例子。
- 3-github-project-drawer — GitHub Projects (Public Roadmap), https://github.com/orgs/github/projects/4247, 左側看板只露出 Up Next 欄約 5 張卡（被抽屜遮住右半），右側滑出約 1280 像素寬的抽屜顯示議題 #1025 全文與屬性欄，抽屜內可垂直捲動；授權 closed 無縮圖。
- 3-openproject-split-panel — OpenProject Community, https://community.openproject.org/projects/openproject/work_packages/details/AA-6/overview, 左側表格約 18 列（共 6374 筆，每頁 50，分頁 1 至 128），右側並排開啟 AA-6 詳情面板（總覽、活動、檔案等分頁），表格被壓縮隱藏執行者欄。

## 4. 單筆詳情頁＋分頁籤

排法：頁首是標題、狀態徽章與麵包屑，下面一排分頁籤切換同一筆資料的不同面向（說明、提交、檔案、活動），內容區常見主欄長文加右側屬性欄。
適合的工作：把一筆資料看完整、核對屬性、讀長文，並在同一頁切換相關面向；從清單點進來的終點頁。
適合的筆數：每頁一筆；分頁籤 3 到 6 個最常見；右側屬性區塊 5 到 7 組。
會壞的筆數：分頁籤數量在例子裡是 3 個（seen，4-huggingface-model）、4 個（seen，4-github-pr 與 4-pypi-project）、5 個（seen，4-gitlab-mr）、活動區 6 個（seen，4-asf-jira）；籤數推估：內容寬約 1000 ÷ 每籤含計數約 130 像素 ≈ 7 個，超過約 7 個籤要折疊成「更多」（inferred）。長文超過一屏會被截斷需捲動（seen，4-huggingface-model、4-gitlab-mr、4-pypi-project）；分頁籤下沒有內容時頁面下半空白（seen，4-github-pr，Commits 只有 1 筆）。標籤徽章多到約 16 個時標題區要換行（seen，4-huggingface-model）。
例子：
- 4-github-pr — GitHub Pull Request, https://github.com/facebook/react/pull/28000/commits, 標題加狀態徽章加 4 個分頁籤（Conversation 7、Commits 1、Checks 0、Files changed 1，皆帶計數），目前分頁只列 1 筆 commit，頁面下半空白；授權 closed 無縮圖。
- 4-huggingface-model — Hugging Face Hub, https://huggingface.co/google-bert/bert-base-uncased, 頂部標題與約 16 個標籤徽章，下方 3 個分頁籤（Model card、Files and versions、Community 109），左欄長文、右欄約 7 個側欄區塊，內容往下截斷；授權 closed 無縮圖。
- 4-asf-jira — Jira (Apache Software Foundation instance), https://issues.apache.org/jira/browse/KAFKA-1000, 單筆 issue：詳情欄位 7 列、People 4 列、Dates 3 列、描述、4 筆子任務，底部 Activity 有 6 個分頁籤，整頁未被截斷；授權 closed 無縮圖。
- 4-gitlab-mr — GitLab (gitlab.com merge request), https://gitlab.com/gitlab-org/gitlab/-/merge_requests/271245, MR 標題加狀態，5 個分頁籤（概覽 30、提交 3、流水線 9、報告 5、變更 4），左側長文描述、右側約 7 個屬性區塊，內容往下截斷，頂部有一條紅色錯誤橫幅。
- 4-pypi-project — PyPI (Warehouse), https://pypi.org/project/requests/, 套件頁：藍色標頭加 4 個分頁籤（Description、Release files、Security、Release history），主欄 README 長文、右側約 5 個資訊區塊，往下截斷需捲動。

## 5. KPI 卡＋圖表格（dashboard）

排法：頂部一列數張 KPI 數字卡（常帶迷你圖或進度條），下面是幾塊大圖表與排名或清單卡，用 12 欄格線排列；導覽在左側或頂部。
適合的工作：一眼掌握整體健康度與趨勢，看總量、增減、排名；不適合逐筆處理資料。
適合的筆數：KPI 卡 4 張一列最常見，首屏 4 到 13 張卡；圖表 2 到 4 塊；排名清單 5 到 10 列。
會壞的筆數：首屏約 13 張卡後第二列起就被截斷需捲動（seen，5-tabler-dashboard）；首列 4 張 KPI 卡、中間大圖加排名 7 列，底下兩塊卡被截斷（seen，5-antdesign-pro-analysis）；4 張 KPI 卡加 1 塊圖，下方 4 張社群色塊被截斷（seen，5-coreui-react）；數字統計 4 格加 6 筆以上的 PR 清單被截斷（seen，5-github-pulse）。推估：首屏可用高約 1000 − 頂部約 110 = 890，÷ KPI 卡列高約 170（含間距）≈ 5 列，每列 4 張，最多約 20 張迷你卡一屏看完（inferred）；實際放了圖表後一屏約 12 張（seen，5-tabler-dashboard）。圖表資料未載入時整塊空白（seen，5-coreui-react，折線圖動畫未載入）。
例子：
- 5-tabler-dashboard — Tabler, https://preview.tabler.io/, 首屏約 13 張卡：歡迎卡、Total users、Active users、4 張 KPI 迷你圖卡、4 張圖示統計卡、下方 Traffic 長條圖與世界地圖，第二列起被截斷；深色主題，頂部導覽（無側欄）。
- 5-antdesign-pro-analysis — Ant Design Pro, https://preview.pro.ant.design/dashboard/analysis, 首列 4 張 KPI 卡（含迷你面積圖、長條圖、進度條），中間一塊含 2 個分頁籤的 12 月長條圖加店家排名 7 列，底下兩塊圖表卡被截斷；左側約 10 項頂層選單，簡體中文介面。
- 5-coreui-react — CoreUI React Free Admin, https://coreui.io/demos/react/5.0/free/, 4 張彩色 KPI 卡、1 塊 Traffic 圖（動畫未載入，折線圖呈空白）含 5 項彙總指標，下方 4 張社群色塊被截斷；左側約 12 項選單，深色主題。
- 5-github-pulse — GitHub Insights (Pulse), https://github.com/facebook/react/pulse, 左側約 8 項洞察選單，主欄 4 格數字統計（10、62、5、17）、Summary 文字卡、Top committers 長條圖，下方 PR 清單 6 筆以上被截斷；授權 closed 無縮圖。

## 6. 監控牆：等大面板格、時序圖

排法：頁面是由等大或幾種固定大小的面板鋪成的格子，每格一張時序圖、stat 數字或狀態磁磚；頂部是變數與時間範圍控制，面板常分成可摺疊的區段。
適合的工作：持續觀察多個指標隨時間的走勢，找異常；一眼看到全貌，點進單一面板再鑽研。
適合的筆數：每個畫面 6 到 20 張面板；每張時序圖 1 到 10 條線；時間範圍數小時到數天。
會壞的筆數：6 張 stat 磁磚加 1 張延遲圖加 3 張等大時序圖，第二區段之後被截斷需捲動（seen，6-grafana-performance-stats）；3 張 stat 加 4 張 2x2 時序圖，下面的熱圖被截斷（seen，6-grafana-wikimedia-cluster）；2 列時序圖加 stat 之後被截斷（seen，6-grafana-wind-farm）。圖例表在面板內自己捲動，約 14 條以上的線被截斷（seen，6-grafana-performance-stats 的 Request rate by path）。推估：1000 − 頂部控制約 130 = 870，÷ 單張時序圖約 300 ≈ 2.9 列，乘每列 2 欄，一屏約 6 張時序圖，超過約 6 張需要捲動（inferred）。磁磚型例子一屏約 35 張（seen，6-home-assistant-demo），但它不是時序圖。
例子：
- 6-grafana-wind-farm — Grafana (play.grafana.org, Demo Wind Farm), https://play.grafana.org/d/avzwehmz/demo-wind-farm, 簡介文字卡、2 列「時序圖加大數字 stat」面板（Total Average Power、Current Power、Turbine RPM、Current RPM），圖有時間軸，底下被截斷需捲動；深色主題，含左側導覽。
- 6-grafana-performance-stats — Grafana (play.grafana.org, QuickPizza Performance Stats), https://play.grafana.org/d/a581fb5a-df38-45d7-83cb-d10835930fa1/performance-stats, 頂部變數列加標題，6 張彩色 stat 磁磚（附迷你折線）、1 張延遲時序圖、3 張等大時序圖（Request rate、Response Latency、Error Rate），底下被截斷。
- 6-grafana-wikimedia-cluster — Grafana (grafana.wikimedia.org, Cluster overview), https://grafana.wikimedia.org/d/000000607/cluster-overview?orgId=1&var-datasource=thanos&var-site=eqiad&var-prometheus=k8s, 頂部變數與時間範圍控制，3 張 stat（Nodes、CPUs、Memory），再 2x2 共 4 張等大時序圖（Load、Memory、CPU、Network），下方 2 張熱圖被截斷。
- 6-home-assistant-demo — Home Assistant (demo), https://demo.home-assistant.io/#/lovelace/0, 約 8 個分組區塊、約 35 張等大狀態磁磚，只有 1 張溫度小面積圖，沒有時序圖格；一屏看完無捲動。弱例子：它是設備磁磚牆，不是時序監控。
- 6-openhab-demo — openHAB (demo), https://demo.openhab.org/, Overview 頁：2 個大按鈕、5 張場景磁磚、5 張頁面入口卡，沒有時序圖，底部 4 個分頁籤，整頁約一屏。弱例子：只有按鈕與入口卡，沒有時序圖。

## 7. 看板（kanban）

排法：橫向排成多個欄（階段或狀態），每欄由上而下堆疊卡片，欄頭顯示名稱與卡數，卡片可拖曳換欄；欄內垂直捲動、整板橫向捲動。
適合的工作：追蹤項目在流程階段間移動，例如待辦、進行中、完成；看每個階段卡了多少。
適合的筆數：3 到 6 欄，每欄 0 到幾十張卡；例子裡欄計數從 1 到 66。
會壞的筆數：欄計數 60、27、66、5（seen，7-github-project）時，每欄一屏只約 5 張卡，欄內出現垂直捲軸、卡片被截斷；5 欄完整加第 6 欄被右側截斷，欄內最多 11 張卡，底部出現水平捲軸（seen，7-trello-roadmap）；4 欄加第 5 欄被截斷（seen，7-openproject-board）；4 欄、每欄 1 至 4 張卡時沒有捲軸（seen，7-odoo-crm）。推估：欄寬約 350 像素（7-github-project 看到的欄寬），1600 ÷ 350 ≈ 4.5 欄，超過約 4 到 5 欄需要橫向捲動（inferred）；卡高約 120 像素，欄高約 750 ÷ 120 ≈ 6 張，超過約 6 張卡需要欄內捲動（inferred）。
例子：
- 7-github-project — GitHub Projects (Public Roadmap), https://github.com/orgs/github/projects/4247, 4 欄（Up Next 60、Exploring 27、Shipped 66、Paused 5 張卡），每欄約 5 張卡可見，欄內有垂直捲軸、卡片被截斷，上方另有 5 個視圖分頁；授權 closed 無縮圖。
- 7-trello-roadmap — Trello, https://trello.com/b/nC8QJJoZ/trello-development-roadmap, 5 欄完整加第 6 欄被右側截斷，每欄 2 至 11 張卡（欄頭計數 2、4、11、6、8），欄內有垂直捲軸，底部有水平捲軸；授權 closed 無縮圖。
- 7-odoo-crm — Odoo CRM, https://demo.odoo.com, 4 欄（New 2、Qualified 3、Proposition 4、Won 1 張卡），欄頭顯示進度條與金額加總，右上有摺疊欄的 » 箭頭，無捲軸。
- 7-openproject-board — OpenProject, https://community.openproject.org/projects/OP/boards/2077, 4 欄加第 5 欄被右側截斷（版本 10.5.0、11.0.0、11.1.0、10.6.0），欄內卡片 0 至 9 張以上、底部被截斷，左側另有約 16 個看板清單。

## 8. 設定頁：左側分類＋右側表單

排法：左邊是設定分類的垂直清單（常按群組分段），右邊是所選分類的表單，欄位按兩欄或單欄由上而下排列，常帶保存按鈕與群組標題。
適合的工作：修改系統或帳號的各項設定，一次進一個分類、改幾個欄位、儲存；不常用但要找得到。
適合的筆數：左側分類約 10 到 25 個；每個分類頁約 5 到 30 個欄位或群組。
會壞的筆數：左側分類約 22 個時仍有更多被截斷（seen，8-odoo-settings）；14 個分類分 4 組加 1 組版本資訊（seen，8-directus-settings 與 8-directus-appearance）；11 個分類（seen，8-shadcn-settings-dialog）。右側表單 6 個欄位加 Modules 清單後就需要垂直捲動（seen，8-directus-settings）；Odoo 的 3 個設定群組一屏放不下（seen，8-odoo-settings）。推估：左欄項目高約 40，(1000 − 頂部約 60) ÷ 40 ≈ 23 個，超過約 23 個分類左欄需要自己捲動（inferred）；兩欄表單每列約 90 像素（標籤加輸入加說明），(1000 − 100) ÷ 90 ≈ 10 列，約 20 個欄位一屏（inferred）。
例子：
- 8-odoo-settings — Odoo, https://demo.odoo.com, 左側分類欄約 22 個模組項目（General Settings 選取中、仍有更多被截斷），右側為 Users、Languages、Companies 三個設定群組，有垂直捲軸、群組被截斷。
- 8-directus-settings — Directus, https://sandbox.directus.io/admin/settings/project, 左側為 14 個設定分類項目（Settings 選取中），右側為兩欄表單（6 個欄位）加 Modules 清單，有垂直捲軸，清單被截斷。
- 8-directus-appearance — Directus, https://sandbox.directus.io/admin/settings/appearance, 左側同為 14 個設定分類（Appearance 選取中），右側為 Branding 6 個欄位與 Theming Defaults 三張主題卡，有垂直捲軸，下方 Theme 客製化區塊被截斷。
- 8-shadcn-settings-dialog — shadcn/ui (sidebar-13 block), https://ui.shadcn.com/view/new-york-v4/sidebar-13, 對話框左側為 11 個設定分類（Messages & media 選取中），右側只有 2 個灰色佔位卡、沒有真實表單欄位，內容區有垂直捲軸。弱例子：右側是佔位內容，只能證明左欄加右欄的框架。

## 9. 樹狀＋內容

排法：左側是可展開的層級樹（資料夾、文章、資料庫），右側是所選節點的內容或子項目清單；樹與內容各自捲動。
適合的工作：沿著階層導覽，找到節點再看內容，例如檔案結構、文件章節、資料庫與資料表。
適合的筆數：樹節點從個位數到幾十個；深度 2 到 4 層；右側內容一筆或一個目錄清單。
會壞的筆數：左樹可見 11 個根目錄加展開的 16 個子目錄，有垂直捲軸，右側清單約 16 列被視窗底部截斷（seen，9-github-tree）；7 個根加 6 個子目錄（seen，9-gitlab-tree）；約 27 個資料庫節點，底部被截斷（seen，9-phpmyadmin）；8 個節點、書本到章到頁約 3 層，頁面內容往下延伸（seen，9-bookstack-page）。反例：樹只有 4 個節點時偏淺，沒有任何問題（seen，9-odoo-knowledge、9-directus-files）。推估：節點列高約 32，(1000 − 頂部與搜尋約 260) ÷ 32 ≈ 23 個，超過約 23 個節點樹需要自己捲動（inferred，與 9-github-tree 看到的 27 列、9-phpmyadmin 的約 27 列相近）；縮排每層約 16 像素，深度超過約 6 層時，左欄寬 300 的剩餘寬度不到 200，標題會被截斷（inferred）。
例子：
- 9-github-tree — GitHub (repo go-gitea/gitea), https://github.com/go-gitea/gitea/tree/main/models, 左側檔案樹 11 個根目錄加展開的 models 下 16 個子目錄（有垂直捲軸），右側目錄清單約 16 列（名稱、最後提交、日期）被視窗底部截斷；授權 closed 無縮圖。
- 9-gitlab-tree — GitLab (gitlab-org/gitlab), https://gitlab.com/gitlab-org/gitlab/-/tree/master/app, 左側檔案樹 7 個根目錄加展開的 app 下 6 個子目錄（有捲軸），右側目錄清單約 14 列，被視窗底部截斷，頂部另有提交資訊列。
- 9-odoo-knowledge — Odoo Knowledge, https://demo.odoo.com, 左側文章樹只有 4 個節點（Favorites 1、Workspace 1、Shared 1、Private 1，分四個區段），右側為文章內容並有垂直捲軸。弱例子：樹本身偏淺，主要是分區而不是層級。
- 9-directus-files — Directus File Library, https://sandbox.directus.io/admin/files, 左側資料夾樹 4 個資料夾（1. Public 至 4. System）加 All Files、My Files、Recent Files 三個捷徑，右側以 4 張資料夾卡片顯示內容，無捲軸也無截斷。弱例子：樹只有一層，檔案內容區是卡片格。
- 9-bookstack-page — BookStack, https://demo.bookstackapp.com/books/bookstack-demo-site/page/mixed-content-example-page, 左側書本導覽樹 8 列（含展開的 Content Examples 下 4 頁），右側為頁面內容與頁面導覽，內容往下延伸被截斷。
- 9-phpmyadmin — phpMyAdmin, https://demo.phpmyadmin.net/master-config/, 左側資料庫樹約 27 個資料庫節點（有垂直捲軸、底部被截斷），右側為 4 個資訊面板加頂部分頁籤。

## 10. 時間軸／行事曆／甘特

排法：一條時間軸橫貫畫面：甘特圖是左邊工作表、右邊按時間排的色條；行事曆是月格加事件條；狀態時間軸是每個序列一條橫帶，依時間切成色塊。
適合的工作：看事情的先後、重疊、期限與進度；安排排程或檢視狀態隨時間的變化。
適合的筆數：甘特圖每頁 20 到 50 列；行事曆每格 0 到數個事件；狀態時間軸 3 到 10 條序列。
會壞的筆數：甘特圖一屏可見 17 列，共 6374 筆，每頁 50 筆分 128 頁，時間軸右側被截斷、名稱被截斷（seen，10-openproject-gantt）；月曆 5 週乘 7 天格只放 6 個整日事件條，每格仍很空（seen，10-google-calendar-embed）；狀態時間軸 3 條序列各約 5 到 6 段色塊，下方還有更多面板需要捲動（seen，10-grafana-state-timeline）。推估：月曆每格高約 170，扣掉日期列約 30，÷ 事件條高 22 ≈ 6，每天超過約 6 個事件就要出現「還有 N 個」（inferred）；甘特列高 40，(1000 − 表頭與分頁約 240) ÷ 40 ≈ 19 列，一屏約 17 到 19 列，超過需要捲動或分頁（inferred，與 17 列吻合）。
例子：
- 10-grafana-state-timeline — Grafana (play.grafana.org State timeline), https://play.grafana.org/d/qD-rVv6Mz/state-timeline-and-status-history, 3 條狀態時間軸（Level A/B/C，14:00 至 20:00 橫軸，各約 5 到 6 段色塊）加 Series A 三列與 Status history 格網；頁面向下仍有更多面板，無分頁。弱例子：是監控面板內的狀態圖，不是排程工具。
- 10-openproject-gantt — OpenProject Community (甘特圖), https://community.openproject.org/projects/openproject/gantt, 左表右甘特，17 列工作項與色條（2024 至 2026 季與月刻度、今日紅虛線、里程碑列），底部分頁 1 至 128（1 - 50/6374），右側名稱被截斷。
- 10-google-calendar-embed — Google Calendar (公開嵌入), https://calendar.google.com/calendar/embed?src=en.usa%23holiday%40group.v.calendar.google.com&mode=MONTH&ctz=Asia/Taipei, 2026 年 11 月月曆 5 週乘 7 天格，共 6 個整日事件條（Election Day、Thanksgiving 等），有今天、上下月、視圖切換，無捲動；授權 closed 無縮圖。

## 11. 事件流／日誌：篩選列＋分頁或載入更多（無限捲動未見於截圖）

排法：上方是篩選列（搜尋、下拉、已套用的篩選 chip），下面是由新到舊的事件列，每列有圖示、標題、時間與少數屬性；有的依日期分組。我的截圖沒有一個真的看到無限捲動，例子都是分頁或「每頁筆數」切換，這裡只能證明篩選列加事件列的框架。
適合的工作：追蹤發生了什麼事、找出某個時間點或某個人做的事、依條件過濾回溯。
適合的筆數：每頁 20 到 500 筆事件列；總筆數可到數千以上。
會壞的筆數：每頁筆數選項 20、50、100、250、500（seen，11-wikipedia-log），選 100 筆時一屏約 22 筆（seen，11-wikipedia-recentchanges）；GitHub Actions 一屏約 10 筆，共 2500+ 次執行，每 30 秒自動刷新（seen，11-github-actions）；commits 一屏約 9 筆（seen，11-github-commits）。篩選表單太大會擠掉事件：Special:Log 的篩選表單佔約 550 像素，只露出約 5 筆事件（seen，11-wikipedia-log）。推估：事件列高約 67（11-github-actions）或 70（11-github-commits），(1000 − 頂部與篩選約 270) ÷ 67 ≈ 11 筆，超過約 11 筆需要捲動或載入更多（inferred）；單行密集列高約 24（11-wikipedia-recentchanges），(1000 − 450) ÷ 24 ≈ 23 筆（inferred，與 22 筆吻合）。
例子：
- 11-wikipedia-recentchanges — MediaWiki (Wikipedia Recent changes), https://en.wikipedia.org/wiki/Special:RecentChanges?limit=100&days=1, 上方有已套用篩選 chip（Human、Page edits 等）、篩選輸入列、Live updates 與「100 changes, 1 day」，下方約 22 筆編輯事件，頁面可捲動。
- 11-wikipedia-log — MediaWiki (Wikipedia Special:Log), https://en.wikipedia.org/wiki/Special:Log?limit=100, 大型篩選表單（類型、執行者、目標、日期、Tag、附加日誌核取）在上，下方事件日誌只露出約 5 筆，另有 newer/older 與 20/50/100/250/500 分頁連結。較弱：篩選表單過重，是分頁而不是無限捲動。
- 11-github-commits — GitHub (grafana/grafana commits), https://github.com/grafana/grafana/commits/main, 上方分支、使用者、時間三個篩選鈕，下方依日期分組的提交時間軸，一屏約 9 筆，頁面可捲動；授權 closed 無縮圖。
- 11-github-actions — GitHub (grafana/grafana Actions), https://github.com/grafana/grafana/actions, 左側 workflow 清單，右側搜尋列加 Workflow、Event、Status、Branch、Actor 篩選，顯示「2500+ workflow runs」，一屏約 10 筆執行紀錄（成功或失敗圖示、時間、耗時），Auto-refresh 30s；授權 closed 無縮圖。

## 12. 拓撲／節點圖／地圖

排法：畫面主體是一張自由排列的圖：節點（服務、機器、地點）用圓、方塊或點表示，以線或箭頭連結，邊的粗細或顏色帶狀態；常帶縮放控制與圖例，圖可平移。
適合的工作：看事物之間的關係與依賴，找出故障的節點與受影響範圍；地圖版看地理分布。
適合的筆數：節點約 5 到 30 個，邊數不超過節點數的 2 到 3 倍。
會壞的筆數：8 個圓形節點就已在右側邊緣被截斷、節點內文字很小（seen，12-grafana-node-graph）；約 17 個橢圓節點加粗細不同的邊，仍能一屏放下，但邊會交叉糾結且沒有縮放控制（seen，12-bgp-he-graph）；約 9 個資源節點，樹向下延伸超過 1000 像素需要捲動（seen，12-argocd-resource-tree）；Argo CD 在 pod 數超過 15 時自動改成群組節點視圖（seen，12-argocd-resource-tree 畫面上的提示文字）。地圖約 20 個點散布全美（seen，12-grafana-geomap）。推估：節點直徑約 80 加間距，1000 × 1000 的畫布約放 (1000 ÷ 130)² ≈ 59 個節點、實際可讀約 20 到 30 個（inferred）；超過約 30 個節點需要分群、縮放或篩選。
例子：
- 12-grafana-node-graph — Grafana (Node graph panel), https://play.grafana.org/d/bdodfbi3d57uoe/node-graph-panel, 力導向節點圖，可見 8 個圓形服務節點（service:1 至 9）與有向箭頭，節點內顯示指標，圖例與縮放鈕，右側邊緣節點被截斷。
- 12-bgp-he-graph — Hurricane Electric BGP Toolkit (AS13335 Graph), https://bgp.he.net/AS13335#_graph4, AS13335 的 IPv4 路由傳播圖，約 17 個橢圓 AS 節點與粗細不同的有向邊，無縮放控制，圖完整呈現於一屏；授權 closed 無縮圖。
- 12-argocd-resource-tree — Argo CD (example.sock-shop 資源樹), https://cd.apps.argoproj.io/, 應用資源拓撲樹，約 9 個節點（deploy 與 rs ReplicaSet 卡片、健康狀態）以虛線相連，上方有同步與健康摘要和縮放工具列，樹向下延伸被截斷、可捲動。
- 12-grafana-geomap — Grafana (Geomap panel), https://play.grafana.org/d/panel-geomap/geomap-examples?viewPanel=panel-62, 全寬深色底圖（北美），約 20 個綠色點位散布美國，左上縮放鈕、左下圖層圖例；點為暗淡色，右側被 view-panel 側欄遮住。弱例子：只是點位地圖，沒有節點之間的邊，不算拓撲。
