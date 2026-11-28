# 內部系統骨架截圖索引

這份索引把內部系統（後台、管理介面、監控、看板）常見的頁面骨架分成 11 類，每類列出幾個真實產品的截圖例子，並寫出該骨架適合什麼工作、適合多少筆資料、資料多到什麼程度版面會壞。目的是讓設計工作在選版型之前，先看過真實產品在實際資料量下長什麼樣子，而不是憑空想像。

截圖方式：一律用 render.js --act 對公開的匿名 demo 或公開頁面操作（頁面上自己公開附帳密的 demo 例外，只看不送出），視窗 1600x1000，拍攝日期 2026-11-28。只有開源授權的列才附縮圖；授權為 closed 的列只保留網址與文字描述，不放縮圖。機器可讀的資料在 skeletons.jsonl，圖庫頁面由 skeletons-html.js 產生。

審查：每一列都用 impeccable 的 Operate 視角（畫面是給人完成工作用：掃讀性、資料密度、真實使用場景）看過原圖，在 skeletons.jsonl 的 review 寫評語、verdict 寫 keep 或 exclude。目前共 249 列，保留 74 張、排除 175 張。排除的原因有：不是工作畫面（行銷頁、登入牆、空狀態、文件頁）、橫幅或彈窗蓋住版面、首屏認不出該類骨架、玩具或近乎空白的資料、同產品同骨架重複。排除的列留在 jsonl（excludeReason 寫原因），避免之後重拍，縮圖不進 git；下面的例子只列保留的。

每類的「會壞的筆數」都標了來源：標 `seen` 的是我在截圖裡親眼看到的數字（分頁、捲動、截斷），並註明例子 id；標 `inferred` 的是用視窗與元件尺寸算出來的推估，並附公式。原本的第 3 類（側拉面板）已併入第 2 類，所以沒有第 3 類標題。

## 1. 側欄＋全寬表格（清單型後台）

排法：左側放導覽欄，主區是一張全寬的清單或表格，上方一列搜尋、篩選、排序與主要按鈕，每一列放一筆資料與少數欄位，底部分頁。已排除沒有側欄的例子（shadcn Tasks、Gitea explore），所以保留的六張都能在首屏看到側欄。
適合的工作：瀏覽、搜尋、篩選一長串同質資料，例如工單、訂單、工作項、文章；一列一筆、逐筆掃讀與點進去處理。
適合的筆數：一屏內看得完到幾十筆，再多靠分頁或篩選縮小範圍；六個例子一屏約露出 9 到 24 列，總量從 878 筆到 6374 筆。
會壞的筆數：一屏都放不下整個清單：約 9 筆（seen，1-github-issues-react，Open 878、Closed 13,983，列高約 65 像素，標題換行的列約 89 像素）、10 列共 1200 筆每頁 10 筆（seen，1-refine-orders）、約 24 列（seen，1-react-admin-orders，分頁籤 Ordered 26、Delivered 525、Cancelled 49）、14 列（seen，1-antd-pro-table-list）、約 19 列共 6374 筆每頁 50 筆分 128 頁（seen，1-openproject-work-packages）、約 16 列且右下廣告框蓋住一角（seen，1-vue-element-admin-articles）。純文字單行列的推估：視窗高 1000 − 頂部與篩選列約 200 = 800，÷ 列高 48 ≈ 17 列，超過約 17 列需要捲動（inferred，與看到的 14 到 24 列同量級）。
保留 6 張，排除 11 張。
例子：
- 1-github-issues-react — GitHub Issues, https://github.com/facebook/react/issues, 可見約 9 筆 issue 列，左側有導覽欄（Issues、Assigned to me 等），列表全寬，上方有 Open/Closed 計數與篩選，標題換行不截斷，可下捲。（授權 closed，無縮圖）
- 1-refine-orders — Refine（refine-foods 範例）, https://example.admin.refine.dev/orders, 左側欄 8 項（Dashboard、Orders 高亮、Customers、Products、Categories、Stores、Couriers、Logout），頂部搜尋列；Orders 表 10 列 × 8 欄（訂單、狀態標籤、商品縮圖、金額、店家、顧客、建立時間、操作），底部「1200 Orders in total」、頁碼 1–5…120、10/page。
- 1-react-admin-orders — react-admin（Posters Galore demo）, https://marmelab.com/react-admin-demo/#/orders, 左側欄樹狀導覽 11 項（Dashboard、Sales/Orders/Invoices、Catalog/Posters/Categories、Customers/Customers/Segments、Reviews），Orders 頁有搜尋、Add filter/Columns/Export、三個分頁籤 Ordered(26)/Delivered(525)/Cancelled(49)，表格可見約 24 列、勾選框 + 日期/參照/顧客/地址/件數/總額 6 欄。
- 1-antd-pro-table-list — Ant Design Pro, https://preview.pro.ant.design/list/table-list, 左側欄 13 項（含展開的「列表頁」子項：搜尋列表/查詢表格/標準列表/卡片列表），頂部有規則名稱/描述查詢列與重置/查詢/展開，表格 14 列 × 6 欄（規則名稱、描述、服務調用次數、狀態點、上次調度時間、操作），勾選框、新建、重新整理、密度、設定圖示。
- 1-openproject-work-packages — OpenProject（community）, https://community.openproject.org/projects/openproject/work_packages, 左側欄為「我的收藏」視圖清單約 20 項（18.0 Accessibility、Bug Backlog … OpenProject 19.0.0）加名稱搜尋，主區工作套件樹狀表可見約 19 列 × 5 欄（ID、名稱含縮排階層、類型、狀態、執行者），底部「(1 - 50/6374)」、頁碼 1–6…128、每頁 50/100/200。
- 1-vue-element-admin-articles — vue-element-admin, https://panjiachen.github.io/vue-element-admin/#/example/list, 深色左側欄約 16 項（首頁、文檔…綜合實例展開含創建文章/文章列表、Table、Tab、Excel、Zip、PDF），頂部麵包屑與分頁籤，文章列表表格可見約 16 列 × 7 欄（ID、日期、作者、重要性星星、狀態、標題、Edit 按鈕）；右下角有 Carbon 廣告框蓋住一小塊。

## 2. 清單＋右側詳情（master-detail 與側拉面板）

排法：左邊是可捲動的清單，右邊是所選那一筆的詳情；變體是右側滑出的抽屜，把清單壓窄或蓋在抽屜後面。選取一筆時清單不離開畫面，不必整頁跳轉。側拉抽屜只找到 2 張好例子（GitHub Projects、Refine），不到 3 張，所以仍併在本類，沒有拆回獨立一類。
適合的工作：連續處理一批同質項目，每筆都要看完整內容再回清單挑下一筆，例如工單分流、翻譯字串、評論審核、看板卡片的詳情。
適合的筆數：清單有數十到數千筆都行，但必須靠分頁、篩選或捲動，右側詳情一次只看一筆。
會壞的筆數：左側清單一屏只露出約 14 筆，底部分頁 1 至 5，共 5530 筆（seen，2-asf-jira-split）；並排面板的表格一屏約 18 列，共 6374 筆，每頁 50 筆分 128 頁（seen，3-openproject-split-panel）；react-admin 開出詳情後清單被擠窄、留言欄被截成「…」（seen，2-react-admin-reviews）；Pontoon 左欄首屏約 12 筆字串，最長一筆折成 4 行（seen，2-pontoon-translate）；抽屜版左邊看板只剩約 5 張卡可見（seen，3-github-project-drawer），Refine 的抽屜約 380 像素寬，蓋住價格以右的欄位，清單共 79 筆每頁 10 筆（seen，3-refine-products-drawer）。推估：清單區高約 750 ÷ 列高 54 ≈ 14 列（inferred，與 2-asf-jira-split 看到的 14 筆吻合），超過約 14 筆需要捲動。
保留 6 張，排除 24 張。
例子：
- 2-asf-jira-split — Apache Jira (Kafka issue navigator), https://issues.apache.org/jira/projects/KAFKA/issues, 左側清單約 14 筆議題（標題被截斷）可垂直捲動，底部分頁 1 至 5，右側為所選議題 KAFKA-21569 的完整詳情（1 of 5530）。（授權 closed，無縮圖）
- 3-github-project-drawer — GitHub Projects (Public Roadmap), https://github.com/orgs/github/projects/4247, 左側看板僅露出 Up Next 欄約 5 張卡（被抽屜遮住右半），右側滑出約 1280px 寬抽屜顯示議題 #1025 全文與屬性欄，抽屜內可垂直捲動。（授權 closed，無縮圖）
- 3-openproject-split-panel — OpenProject Community, https://community.openproject.org/projects/openproject/work_packages/details/AA-6/overview, 左側表格可見約 18 列（共 6374 筆，每頁 50，分頁 1 至 128），右側並排開啟 AA-6 詳情面板（總覽、活動等分頁），表格被壓縮隱藏執行者欄。
- 2-react-admin-reviews — react-admin demo (Posters Galore) Reviews, https://marmelab.com/react-admin-demo/#/reviews, 左側欄 10 項（Dashboard、Sales、Catalog、Customers、Reviews 等），中間評論表約 25 列（日期、客戶頭像、商品、星等、留言截斷、狀態、左緣紅橙綠色條），選第一列後右側開出 Review detail 面板（客戶、商品、日期、星等、留言全文、Accept/Reject 按鈕），清單被擠窄、留言欄被截斷；底部分頁文字被切到。
- 3-refine-products-drawer — Refine Foods admin Products, https://example.admin.refine.dev/products, 點第 2 列眼睛按鈕後右側約 380px 抽屜滑出，背景清單被灰罩蓋住，只剩 ID、圖、名稱、描述、價格欄可見，類別以後欄被抽屜遮掉；抽屜內有大圖、名稱、描述、價格 US$16.00、類別、狀態 Unavailable、Delete/Edit。清單底部顯示 79 Products in total，10 / page。
- 2-pontoon-translate — Mozilla Pontoon（Firefox 日文翻譯）, https://pontoon.mozilla.org/ja/firefox/all-resources/, 頂端列顯示語系、專案與 98% 進度環；左欄為字串清單約 12 筆（每筆原文＋譯文兩行，最長一筆折三行），中欄為選中字串的註解、原文、「Sign in to translate」與歷史紀錄，右欄為 Terms/Comments 與 Machinery 3、Locales 136 分頁及翻譯記憶比對。

## 4. 單筆詳情頁＋分頁籤

排法：頁首是標題、狀態徽章與麵包屑，下面一排分頁籤切換同一筆資料的不同面向（說明、提交、檔案、活動），內容區常見主欄長文加右側屬性欄。
適合的工作：把一筆資料看完整、核對屬性、讀長文，並在同一頁切換相關面向；從清單點進來的終點頁。
適合的筆數：每頁一筆；分頁籤 2 到 9 個；屬性區 5 到 7 組。
會壞的筆數：分頁籤數量在例子裡是 2 個（seen，4-dockerhub）、3 個（seen，4-huggingface-model）、活動區 6 個（seen，4-asf-jira）、8 個含計數徽章（seen，4-github-repo 與 4-weblate-project）、9 個（seen，4-forgejo-issue）；籤數推估：內容寬約 1000 ÷ 每籤含計數約 130 像素 ≈ 7 個，超過約 7 個籤要折疊成「更多」（inferred；Codeberg 在 1600 寬放得下 9 個，窄視窗才需要折疊）。Weblate 語言表約 11 欄、約 15 列，數字高達 7 位數（seen，4-weblate-project）。長文超過一屏會被截斷需捲動（seen，4-huggingface-model）。標籤徽章多到約 14 個時標題區要換行（seen，4-huggingface-model）。
保留 7 張，排除 11 張。
例子：
- 4-huggingface-model — Hugging Face Hub, https://huggingface.co/google-bert/bert-base-uncased, 頂部標題與約 14 個標籤徽章，下方 3 個分頁籤（Model card、Files and versions、Community 109），左欄長文、右欄 7 個側欄區塊，內容往下截斷需捲動。（授權 closed，無縮圖）
- 4-asf-jira — Jira (Apache Software Foundation instance), https://issues.apache.org/jira/browse/KAFKA-1000, 單筆 issue：詳情欄位 7 列、People 4 列、Dates 3 列、描述、4 筆子任務，底部 Activity 有 6 個分頁籤（All、Comments、Work Log、History、Activity、Transitions），整頁未被截斷。（授權 closed，無縮圖）
- 4-github-repo — GitHub repo, https://github.com/vitejs/vite, 首屏上方為 vitejs / vite 麵包屑與分頁籤列（Code、Issues 509、Pull requests 327、Discussions、Actions、Projects、Security and quality 25、Insights），Code 為作用中；標題區有 Public 標記與 Sponsor/Notifications/Fork 9.4k/Star 84.2k；內容為檔案列表（.github、docs、packages 等約 16 列，含提交訊息與時間），右側 About 欄有說明、標籤、授權、stars、Releases 747（授權 closed，無縮圖）
- 4-redmine-issue — Redmine issue, https://www.redmine.org/issues/1000, 首屏為 Feature #1000 標題與狀態徽章，黃底屬性區（狀態、優先權、被分派者、分類、版本、Resolution 共 6 列），其下有歷史／筆記／屬性變更三個小分頁，內容為變更紀錄 #1 至 #3（頭像、作者、時間、欄位變更清單）；右側為自訂查詢 6 項
- 4-dockerhub — Docker Hub 映像頁, https://hub.docker.com/_/nginx, 首屏有 Explore / Official Images / nginx 麵包屑、標題區（nginx、官方映像標記、1B+ 下載、10K+ 星、WEB SERVERS 標籤），分頁籤 Overview／Tags 共 2 個，Overview 為作用中；內容為 Quick reference 與 Supported tags 清單，右側 Tag summary（digest、size 37 MB、docker pull 指令）；Cookie 橫幅已關閉，頂端仍有一條促銷橫幅（授權 closed，無縮圖）
- 4-forgejo-issue — Forgejo（Codeberg）issue, https://codeberg.org/forgejo/forgejo/issues/1, 首屏有 forgejo / forgejo 標題與 Watch 419、Star 5.9k、Fork 1.0k，倉庫分頁籤列 9 個（程式碼、問題 1.7k、合併請求 200、專案、版本發布 127、軟體包 1、動態、Actions 19），問題為作用中；內容為 Configure Woodpecker #1 標題、已關閉狀態、首則留言含 3 個核取項與約 7 筆時間軸事件，右側欄有標籤、里程碑、專案、負責人、參與者；頂端公告橫幅已關閉
- 4-weblate-project — Weblate 專案頁, https://hosted.weblate.org/projects/weblate/, 首屏為 Hosted Weblate 頂欄與 Weblate / Weblate 麵包屑、translated 20% 徽章，分頁籤列 8 個（語言、組件、概覽、搜尋、內容、檔案、動作、社群），語言為作用中；內容為語言表，約 11 欄（已核可、已翻譯、尚未檢閱、未完成、未翻譯字數等），約 15 列各帶進度條，數字高達 7 位數

## 5. KPI 卡＋圖表格（dashboard）

排法：頂部一列數張 KPI 數字卡（常帶迷你圖或進度條），下面是幾塊大圖表與排名或清單卡，用 12 欄格線排列；導覽在左側或頂部。
適合的工作：一眼掌握整體健康度與趨勢，看總量、增減、排名；不適合逐筆處理資料。
適合的筆數：KPI 卡 4 到 6 張一列最常見，首屏 4 到 13 張卡；圖表 1 到 4 塊；排名清單 5 到 10 列。
會壞的筆數：首屏約 12 張卡後第二列起就被截斷需捲動（seen，5-tabler-dashboard）；首列 4 張 KPI 卡、中間大圖加排名 7 列，底下兩塊卡被截斷（seen，5-antdesign-pro-analysis）；Plausible 一排 6 張 KPI 分頁卡，28 天折線圖有一個約 115k 的尖峰，其餘日子約 5–12k，線被壓扁（seen，5-plausible-public）；Matomo 的管道類型表 6 列（seen，5-matomo-demo）；Simple Analytics 四張排名表各約 9 列後被截斷（seen，5-simpleanalytics-public）；shadcn 範本 4 張 KPI 卡加只露 4 列的表格（seen，5-shadcn-dashboard01）。推估：首屏可用高約 1000 − 頂部約 110 = 890，÷ KPI 卡列高約 170（含間距）≈ 5 列，每列 4 張，最多約 20 張迷你卡一屏看完（inferred）；實際放了圖表後一屏約 12 張（seen，5-tabler-dashboard）。
保留 7 張，排除 11 張。
例子：
- 5-tabler-dashboard — Tabler, https://preview.tabler.io/, 首屏約 12 張卡：歡迎卡、Total/Active users、4 張 KPI 迷你圖卡、4 張圖示統計卡、下方 Traffic 長條圖與世界地圖，第二列起被截斷需捲動，深色主題。
- 5-antdesign-pro-analysis — Ant Design Pro, https://preview.pro.ant.design/dashboard/analysis, 首列 4 張 KPI 卡（含迷你面積圖、長條圖、進度條），中間一塊含 2 個分頁籤的 12 月長條圖加店家排名 7 列，底下兩塊圖表卡被截斷，左側 7 項選單，簡體中文介面。
- 5-github-pulse — GitHub Insights (Pulse), https://github.com/facebook/react/pulse, 左側 9 項洞察選單，主欄 4 格數字統計（10、62、5、17）、Summary 文字卡、Top committers 長條圖，下方 PR 清單 6 筆以上被截斷，需捲動。（授權 closed，無縮圖）
- 5-plausible-public — Plausible Analytics（plausible.io 公開 dashboard）, https://plausible.io/plausible.io, 深色頁，上方一排 6 張 KPI 分頁卡（Unique visitors 345k、Total visits 490k、Total pageviews 1.5M、Views per visit 3.21、Bounce rate 56%、Visit duration 5m 42s，各附漲跌百分比），其下近全寬 28 天折線圖（y 軸 0–120k，中段一個尖峰），再下兩欄表格 Sources（Direct/None 308k、Google 15k…）與 Top pages（/:dashboard 165k…），表格底部被首屏截斷；沒有側欄，頂端有 Filter 與 Last 28 days。
- 5-matomo-demo — Matomo（官方 demo 展示板）, https://demo.matomo.cloud/index.php?module=CoreHome&action=index&idSite=3&period=day&date=yesterday, 白底，左側欄約 17 項（展示板、訪客、行為、客戶開發、電子商務、目標、漏斗…），上方一排網站/日期/區段/展示板管理，內容三欄卡片：即時訪問（最近 24 小時 3007 訪問/7070 活動、一串逐筆訪客紀錄）、最近訪問折線圖（0–6,530）、訪客分佈地圖（不重複訪客 2,692）、管道類型表（直接流量 1,172 等 6 列）、訪問總覽（訪問數 2,926，-17.3%）；變動最大的項目卡顯示「沒有符合條件的列」。
- 5-simpleanalytics-public — Simple Analytics（公開 dashboard）, https://dashboard.simpleanalytics.com/simpleanalytics.com, 深色頁，頂端 4 個大數字 KPI（visitors 20k -28%、pageviews 27k -27%、time on page 19s -1%、live pageviews 0），30 天面積圖（y 軸 0–1k），下方四欄表格：Referrals（11k (direct)、5.8k google…）、Pages（12k /、1.9k /pricing…）、Devices（23%/0.2%/76%）、Countries（14%/8%/7%…），首屏最底部被截斷；沒有側欄。（授權 closed，無縮圖）
- 5-shadcn-dashboard01 — shadcn/ui dashboard-01 區塊, https://ui.shadcn.com/view/new-york-v4/dashboard-01, 深色，左側欄約 12 項（Quick Create、Dashboard、Lifecycle、Analytics、Projects、Team、Data Library、Reports…），頂端 4 張 KPI 卡（Total Revenue $1,250.00 +12.5%、New Customers 1,234 -20%、Active Accounts 45,678、Growth Rate 4.5%），其下全寬面積圖 Total Visitors（Apr 4–Jun 30），再下分頁（Outline/Past Performance…）與資料表（Cover page、Table of contents、Executive summary…，欄：Header/Section Type/Status/Target/Limit/Reviewer）。

## 6. 監控牆：等大面板格、時序圖

排法：頁面是由等大或幾種固定大小的面板鋪成的格子，每格一張時序圖、stat 數字或狀態磁磚；頂部是變數與時間範圍控制，面板常分成可摺疊的區段。首頁橫幅、房間分組的裝置卡片與啟動器磁磚牆都不算（已排除 Home Assistant、openHAB、Dashy）。
適合的工作：持續觀察多個指標隨時間的走勢，找異常；一眼看到全貌，點進單一面板再鑽研。
適合的筆數：每個畫面 6 到 20 張面板；每張時序圖 1 到 10 條線；時間範圍數小時到數天。
會壞的筆數：6 張 stat 磁磚加 1 張延遲圖加 3 張等大時序圖，第二區段之後被截斷需捲動（seen，6-grafana-performance-stats）；3 張 stat 加 4 張 2x2 時序圖，下面的熱圖被截斷（seen，6-grafana-wikimedia-cluster）；首屏 6 張等大時序圖加 1 張全寬圖，每張圖例 8 條線、約占面板高度 1/3（seen，6-wikimedia-ats-cluster）；Gatus 首屏 3 欄 9 張完整卡，第 10 張被截斷，每張約 50 格狀態色條（seen，6-gatus-health）。圖例表在面板內自己捲動：Request rate by path 可見 13 條完整加 1 條被截斷，更多要捲（seen，6-grafana-performance-stats）。推估：1000 − 頂部控制約 130 = 870，÷ 單張時序圖約 300 ≈ 2.9 列，乘每列 2 欄，一屏約 6 張時序圖，超過約 6 張需要捲動（inferred）。
保留 7 張，排除 23 張。
例子：
- 6-grafana-wind-farm — Grafana (play.grafana.org, Demo Wind Farm), https://play.grafana.org/d/avzwehmz/demo-wind-farm, 簡介文字卡、2 列「時序圖＋大數字 stat」面板（Total Average Power、Current Power、Turbine RPM、Current RPM），圖有時間軸，底下被截斷需捲動；深色主題，含左側導覽。
- 6-grafana-performance-stats — Grafana (play.grafana.org, QuickPizza Performance Stats), https://play.grafana.org/d/a581fb5a-df38-45d7-83cb-d10835930fa1/performance-stats, 頂部變數列＋標題，6 張彩色 stat 磁磚（附迷你折線）、1 張延遲時序圖、3 張等大時序圖（Request rate、Response Latency、Error Rate，含圖例表），底下被截斷需捲動。
- 6-grafana-wikimedia-cluster — Grafana (grafana.wikimedia.org, Cluster overview), https://grafana.wikimedia.org/d/000000607/cluster-overview?orgId=1&var-datasource=thanos&var-site=eqiad&var-prometheus=k8s, 頂部 4 個變數／時間範圍控制，3 張 stat（Nodes、CPUs、Memory），再 2×2 共 4 張等大時序圖（Load、Memory、CPU、Network，附 Mean/Last/Max 圖例表），第三列熱力圖被截斷，淺色主題，分組可摺疊。
- 6-gatus-health — Gatus (status.twin.sh, Health Dashboard), https://status.twin.sh/, 深色主題；頂部搜尋列＋Filter by／Sort by 下拉；3 欄等大端點卡片，首屏可見 3 列共 9 張完整卡片加第 10 張（nas，Unhealthy，紅色）被截斷；每張卡有名稱、群組、Healthy 徽章、約 ms 延遲、一排約 50 格時序色條。
- 6-wikimedia-ats-cluster — Grafana (grafana.wikimedia.org，ATS Cluster View), https://grafana.wikimedia.org/d/kHk7W6OZz/ats-cluster-view?orgId=1&from=now-3h&to=now, 左側欄 3 項（Starred、Dashboards、Alerting）；頂部麵包屑、Site／Cluster 兩個變數、時間範圍與 Refresh；首屏 2 列共 6 張等大時序圖（每列 3 張）加 1 張全寬 5xx errors 圖，另有 HTTP 2xx 面板被截斷；每張圖有 8 條 cp30xx 主機曲線與圖例，資料有值。
- 6-wikimedia-haproxykafka — Grafana (grafana.wikimedia.org，HaproxyKafka Cluster View), https://grafana.wikimedia.org/d/7d195d90-5fea-4182-9990-4c42e5998c7e/haproxykafka-cluster-view?orgId=1&from=now-3h&to=now, Site／Cluster 變數列；首屏 2×3 面板：Valid messages、Invalid messages、Processed messages 三張有值折線並附 Name／Min／Mean／Max／Last 表格（如 sent 3.26K msg/s），DLQ messages 顯示 No data、Saturation errors 顯示 0；第 3 列被截斷。
- 6-wikimedia-ats-cache — Grafana (grafana.wikimedia.org，ATS Cache Operations), https://grafana.wikimedia.org/d/O9zAmeOWz/ats-cache-operations?orgId=1&from=now-3h&to=now, site／layer 變數列；首屏 1 張全寬 ATS Cache Operations Total 面積圖（圖例約 10 條）加 3 張等大圖（Hits、Misses、Errors）；面板下方約 40% 版面空白。

## 7. 看板（kanban）

排法：橫向排成多個欄（階段或狀態），每欄由上而下堆疊卡片，欄頭顯示名稱與卡數，卡片可拖曳換欄；欄內垂直捲動、整板橫向捲動。匿名可看的公開看板很少，新增的三張都是 GitHub Projects 的不同公開看板（內容與欄位各異）。
適合的工作：追蹤項目在流程階段間移動，例如待辦、進行中、完成；看每個階段卡了多少。
適合的筆數：3 到 6 欄，每欄 0 到幾百張卡；例子裡欄計數從 1 到 171。
會壞的筆數：欄計數 60、27、66、5（seen，7-github-project）時，每欄一屏只約 5 張卡，欄內出現垂直捲軸、卡片被截斷；5 欄完整加第 6 欄被右側截斷，欄內最多 11 張卡，底部出現水平捲軸（seen，7-trello-roadmap）；4 欄加第 5 欄被截斷（seen，7-openproject-board）；4 欄、每欄 1 至 4 張卡時沒有捲軸（seen，7-odoo-crm）；欄計數 Backlog 106、12.0 24 時欄內捲動、第 5 欄右側被截斷（seen，7b-gh-dotnet-101）；欄計數 Needs Triage 106、Backlog 78，單張卡最多 8 個以上標籤、卡高不一（seen，7b-gh-kubernetes-116）；Done 欄 171 張（seen，7b-gh-rust-lang-22）。推估：欄寬約 350 像素（7-github-project 看到的欄寬），1600 ÷ 350 ≈ 4.5 欄，超過約 4 到 5 欄需要橫向捲動（inferred）；卡高約 120 像素，欄高約 750 ÷ 120 ≈ 6 張，超過約 6 張卡需要欄內捲動（inferred）。
保留 7 張，排除 15 張。
例子：
- 7-github-project — GitHub Projects (Public Roadmap), https://github.com/orgs/github/projects/4247, 畫面可見 4 欄（Up Next 60、Exploring 27、Shipped 66、Paused 5 張卡），每欄約 5 張卡可見，欄內有垂直捲軸、卡片被截斷，上方另有 5 個視圖分頁。（授權 closed，無縮圖）
- 7-trello-roadmap — Trello, https://trello.com/b/nC8QJJoZ/trello-development-roadmap, 畫面可見 5 欄完整加第 6 欄被右側截斷，每欄 2 至 11 張卡（欄頭計數 2、4、11、6、8），欄內有垂直捲軸，底部有水平捲軸。（授權 closed，無縮圖）
- 7-odoo-crm — Odoo CRM, https://demo.odoo.com, 畫面可見 4 欄（New 2、Qualified 3、Proposition 4、Won 1 張卡），欄頭顯示進度條與金額加總，右上有摺疊欄的 » 箭頭，無捲軸。（授權 closed，無縮圖）
- 7-openproject-board — OpenProject, https://community.openproject.org/projects/OP/boards/2077, 畫面可見 4 欄加第 5 欄被右側截斷（版本 10.5.0、11.0.0、11.1.0、10.6.0），欄內卡片 0 至 9 張以上、底部被截斷，左側另有 16 個看板清單。
- 7b-gh-dotnet-101 — .NET Source Build（GitHub Projects 看板）, https://github.com/orgs/dotnet/projects/101, 頂端 4 個視圖分頁（Board、Triage、SB Monitor、Standup）與篩選列；首屏 5 欄：Backlog 106、12.0 24、Servicing 1、In Progress 2、Blocked 6（第 5 欄右側被截）；卡片含 repo 編號、標題、area 標籤，Backlog 與 12.0 欄有欄內捲軸，底部有橫向捲軸。（授權 closed，無縮圖）
- 7b-gh-kubernetes-116 — Kubernetes SIG Auth（GitHub Projects 看板）, https://github.com/orgs/kubernetes/projects/116, 視圖分頁 Triage、Backlog；首屏 5 欄：Needs Triage 106、Subprojects - Needs Triage 20、Pre-triage follow-up 4、Backlog 78、Needs KEP 9（第 5 欄被截）；卡片有 PR/Issue 圖示、repo 編號與多達 8 個以上的彩色標籤，第一欄含一張 Draft 卡。（授權 closed，無縮圖）
- 7b-gh-rust-lang-22 — Rust 型別別名 impl trait 穩定化（GitHub Projects 看板）, https://github.com/orgs/rust-lang/projects/22, 單一視圖 View 1；首屏 5 欄：No Status 2、Todo 9、In Progress 4、Can do after stabilization 13、Done 171（第 5 欄被截）；多張 Draft 卡與 Issue 卡混排，Done 欄 171 筆。（授權 closed，無縮圖）

## 8. 設定頁：左側分類＋右側表單

排法：左邊是設定分類的垂直清單（常按群組分段），右邊是所選分類的表單，欄位按兩欄或單欄由上而下排列，常帶保存按鈕與群組標題。
適合的工作：修改系統或帳號的各項設定，一次進一個分類、改幾個欄位、儲存；不常用但要找得到。
適合的筆數：左側分類約 4 到 25 個；每個分類頁約 5 到 30 個欄位或群組。
會壞的筆數：左側分類 20 個且仍有更多被截斷（seen，8-odoo-settings）；14 個分類分 5 組（seen，8-directus-settings）；WordPress 的 Settings 子選單 8 項，General 表單首屏約 12 個欄位（seen，8-wordpress-general）；帳號頁的分類只有 4 到 6 項、表單 3 到 7 個欄位（seen，8-shadcn-admin-profile、8-tabler-account、8-antdpro-account）。右側表單 6 個欄位加 Modules 清單後就需要垂直捲動（seen，8-directus-settings）；Odoo 的 3 個設定群組一屏放不下（seen，8-odoo-settings）。推估：左欄項目高約 40，(1000 − 頂部約 60) ÷ 40 ≈ 23 個，超過約 23 個分類左欄需要自己捲動（inferred）；兩欄表單每列約 90 像素（標籤加輸入加說明），(1000 − 100) ÷ 90 ≈ 10 列，約 20 個欄位一屏（inferred）。
保留 6 張，排除 21 張。
例子：
- 8-odoo-settings — Odoo, https://demo.odoo.com, 左側分類欄可見 20 個模組項目（General Settings 選取中、仍有更多被截斷），右側為 Users、Languages、Companies 三個設定群組，有垂直捲軸、群組被截斷。（授權 closed，無縮圖）
- 8-directus-settings — Directus, https://sandbox.directus.io/admin/settings/project, 左側為 14 個設定分類項目（分成 5 組，Settings 選取中），右側為兩欄表單（6 個欄位）加 Modules 清單，有垂直捲軸，清單被截斷。（授權 closed，無縮圖）
- 8-wordpress-general — WordPress wp-admin 一般設定, https://playground.wordpress.net/?url=/wp-admin/options-general.php, 左側深色管理選單 Dashboard 到 Collapse Menu，Settings 展開 8 個子項（General、Connectors、Writing、Reading、Discussion、Media、Permalinks、Privacy）；右側 General Settings 單欄表單約 12 個欄位（站台標題、Tagline、Site Icon、網址、管理員信箱、註冊勾選、預設角色、語言、時區、日期格式），底部被 Playground 浮動工具列蓋住一角。
- 8-shadcn-admin-profile — shadcn-admin 設定（Profile）, https://shadcn-admin.netlify.app/settings, 首屏左側主選單約 15 項，設定頁內有垂直分類清單 5 項（Profile 選取、Account、Appearance、Notifications、Display），右側 Profile 表單：Username、Email 下拉、Bio、2 個 URL 欄、Update profile；右側有捲軸。
- 8-tabler-account — Tabler 帳號設定, https://preview.tabler.io/settings.html, 頂部橫向導覽；內容卡片左側垂直分類 6 項（My Account 選取、My Notifications、Connected Apps、Plans、Billing & Invoices、Give Feedback），分 BUSINESS SETTINGS 與 EXPERIENCE 兩組；右側 My Account 表單含頭像、Business Name/ID/Location 三欄、Email、Password、Public profile 開關，底部 Cancel/Submit。
- 8-antdpro-account — Ant Design Pro 個人設置, https://preview.pro.ant.design/account/settings/, 左側主側欄約 11 項（個人頁展開、個人設置選取），內容區左側垂直分類 4 項（基本设置選取、安全设置、账号绑定、新消息通知），右側基本設置表單：邮箱、昵称、个人简介、国家/地区、所在省市、街道地址、联系电话、更新基本信息，右上頭像。

## 9. 樹狀＋內容

排法：左側是可展開的層級樹（資料夾、文章、資料庫），右側是所選節點的內容或子項目清單；樹與內容各自捲動。
適合的工作：沿著階層導覽，找到節點再看內容，例如檔案結構、程式碼、文件章節、元件庫、資料庫與資料表。
適合的筆數：樹節點從個位數到幾十個；深度 2 到 4 層；右側內容一筆或一個目錄清單。
會壞的筆數：左樹可見 11 個根目錄加展開的 16 個子目錄，有垂直捲軸，右側清單約 16 列被視窗底部截斷（seen，9-github-tree）；7 個根加 6 個子目錄（seen，9-gitlab-tree）；約 27 個資料庫節點，底部被截斷（seen，9-phpmyadmin）；8 個節點、書本到章到頁約 3 層（seen，9-bookstack-page）；左樹首屏約 36 項、程式碼行號 1–48（seen，9-android-codesearch）；元件樹約 40 列（seen，9-storybook-official）；樹只有 15 項（seen，9-docsrs-source）。反例：樹只有 4 個節點時偏淺，沒有任何問題（seen，9-odoo-knowledge）。推估：節點列高約 32，(1000 − 頂部與搜尋約 260) ÷ 32 ≈ 23 個，超過約 23 個節點樹需要自己捲動（inferred，與 9-github-tree 看到的 27 列、9-phpmyadmin 的約 27 列相近）；縮排每層約 16 像素，深度超過約 6 層時，左欄寬 300 的剩餘寬度不到 200，標題會被截斷（inferred）。
保留 8 張，排除 6 張。
例子：
- 9-github-tree — GitHub (repo go-gitea/gitea), https://github.com/go-gitea/gitea/tree/main/models, 左側檔案樹可見 11 個根目錄加展開的 models 下 16 個子目錄（有垂直捲軸），右側目錄清單約 16 列（名稱、最後提交、日期）被視窗底部截斷。（授權 closed，無縮圖）
- 9-gitlab-tree — GitLab (gitlab-org/gitlab), https://gitlab.com/gitlab-org/gitlab/-/tree/master/app, 左側檔案樹可見 7 個根目錄加展開的 app 下 6 個子目錄（有捲軸），右側目錄清單約 14 列，被視窗底部截斷，頂部另有提交資訊列。（授權 closed，無縮圖）
- 9-odoo-knowledge — Odoo Knowledge, https://demo.odoo.com, 左側文章樹只有 4 個節點（Favorites 1、Workspace 1、Shared 1、Private 1，分四個區段），右側為文章內容並有垂直捲軸，樹本身偏淺。（授權 closed，無縮圖）
- 9-bookstack-page — BookStack, https://demo.bookstackapp.com/books/bookstack-demo-site/page/mixed-content-example-page, 左側書本導覽樹可見 4 層級共 8 個節點（含展開的 Content Examples 下 4 頁），右側為頁面內容與頁面導覽，內容往下延伸被截斷。
- 9-phpmyadmin — phpMyAdmin, https://demo.phpmyadmin.net/master-config/, 左側資料庫樹可見約 27 個資料庫節點（有垂直捲軸、底部被截斷），右側為 4 個資訊面板加頂部分頁籤。
- 9-android-codesearch — Android Code Search, https://cs.android.com/android/platform/superproject/+/main:build/make/core/Makefile, 深色畫面。頂部搜尋列與麵包屑（platform/superproject › main › build/make/core/Makefile）；左側「Files／Outline」分頁的檔案樹，首屏約 36 個項目（5 個資料夾 core、clang、combo、packaging、tasks，其餘為 .mk／.bzl 檔，目前檔 Makefile 反白）；右側顯示該檔程式碼，行號 1–48，上方有 Find／Links／View in／Blame 工具列，底部 History／References 分頁。（授權 closed，無縮圖）
- 9-storybook-official — Storybook（official-storybook 公開站）, https://storybookjs.netlify.app/official-storybook/?path=/story/addons-controls--basic, 左側元件樹約 40 列（ADDONS 群組展開 Controls，內有 Basic、Action、Image File Control 等 13 個 story，Basic 反白；其下 Controls-Sort、Docs、Interactions…Viewport 及 BASICS 群組）；右上畫布顯示 JSON 預覽，下方面板分頁 Controls (22)／Actions／Interactions／Story／Tests／Accessibility，表格列 color、Children、JSON、Type、Image Urls。
- 9-docsrs-source — docs.rs 原始碼檢視（tokio）, https://docs.rs/tokio/latest/src/tokio/lib.rs.html, 頂部深色工具列（DOCS.RS、tokio-1.54.1、Platform、Feature flags、Find crate）；左側「Files」樹展開 tokio，15 個項目（13 個資料夾 doc、fs、future、io…util，加 blocking.rs、lib.rs，lib.rs 反白）；右側顯示 lib.rs 程式碼行號 1–34，右上有 Search／Settings／Help／Summary。樹需點漢堡鈕才展開（已點開）。

## 10. 時間軸／行事曆／甘特

排法：一條時間軸橫貫畫面：甘特圖是左邊工作表、右邊按時間排的色條；行事曆與議程是時間格加事件塊；議場×時間的議程網格也算。公開、免登入又有真實事件的行事曆很難找，這一類的新例子以議程網格與廠商範例為主。
適合的工作：看事情的先後、重疊、期限與進度；安排排程、檢視議程或資源占用。
適合的筆數：甘特圖每頁 12 到 50 列；議程網格 3 到 12 個議場欄；資源時間軸 6 到 10 個資源。
會壞的筆數：甘特圖一屏可見 17 列，共 6374 筆，每頁 50 筆分 128 頁，時間軸右側被截斷、名稱被截斷（seen，10-openproject-gantt）；Syncfusion 甘特 12 列可見、右側日期被截到某一週（seen，10-syncfusion-gantt）；FOSDEM 議場欄十餘欄，最右欄仍被截斷需橫捲，短議程標題被壓成 4 至 6 行（seen，10-fosdem-schedule）；PyCon 六間教室兩個時段，標題最多折 6 行（seen，10-pycon-us-schedule）；資源時間軸 6 間會議室約 9 個事件塊（seen，10-syncfusion-scheduler）。推估：月曆每格高約 170，扣掉日期列約 30，÷ 事件條高 22 ≈ 6，每天超過約 6 個事件就要出現「還有 N 個」（inferred）；甘特列高 40，(1000 − 表頭與分頁約 240) ÷ 40 ≈ 19 列，一屏約 17 到 19 列，超過需要捲動或分頁（inferred，與 17 列吻合）。
保留 6 張，排除 27 張。
例子：
- 10-openproject-gantt — OpenProject Community (甘特圖), https://community.openproject.org/projects/openproject/gantt, 左表右甘特，可見 17 列工作項與色條（2024–2026 季/月刻度、今日紅虛線、里程碑列），底部分頁 1–128（1-50/6374），右側名稱被截斷。
- 10-fosdem-schedule — FOSDEM 2026 (週六議程時間格), https://fosdem.org/2026/schedule/day/saturday/, 橫軸為議場（Janson、K.1.105、K.3.201、K.3.401、K.3.601、K.4.201、K.4.401、K.4.601、H.1301、H.1302、H.1308 等十餘欄，右側仍被截斷需橫向捲動），縱軸為 09:30 起每 15 分鐘一格；議程塊依長度與軌道上色，跨欄高度差很大，塊內標題擠成多行。（授權 closed，無縮圖）
- 10-ccc-fahrplan-38c3 — 38C3 Fahrplan（CCC，pretalx 排程）, https://fahrplan.events.ccc.de/congress/2024/fahrplan/schedule/, 頂部四天分頁（12/27–12/30），欄為議場（Saal 1、Saal GLITCH、Saal ZIGZAG），左側 30 分鐘刻度（10:30 AM 起），每格為彩色分類條（Ethics、Hardware、Security、Art）加標題、講者頭像、時長；首屏約 13 場議程，開幕式獨佔 Saal 1。
- 10-pycon-us-schedule — PyCon US 2025 議程, https://us.pycon.org/2025/schedule/, Tutorials 5/14 日議程，欄為 Room 310/311、317、318、319、320、321 六間教室，列為 09:00AM、12:30PM 午餐（跨欄）、01:30PM；首屏 12 場教學課，每格含標題與講者。（授權 closed，無縮圖）
- 10-syncfusion-gantt — Syncfusion EJ2 Gantt, https://ej2.syncfusion.com/demos/#/material3/gantt/default, 左側任務表（ID、名稱兩欄，12 列可見，三層縮排含展開箭頭），右側時間軸表頭兩層（週起日＋逐日 W/T/F/S），條形含完成度深淺、相依連線與菱形里程碑，右側與下方皆有捲軸；左欄是產品概念到調研完成的製造階段樣本。（授權 closed，無縮圖）
- 10-syncfusion-scheduler — Syncfusion EJ2 Scheduler（房間資源時間軸）, https://ej2.syncfusion.com/demos/#/material3/schedule/timeline-resources, 資源時間軸：左三欄（Rooms、Type、Capacity）列出 6 間會議室，橫軸 8AM 起逐小時，上方有 Today／Timeline Day／Timeline Week 切換；色塊事件約 9 個，午休以灰色整欄封鎖，右側被截斷。（授權 closed，無縮圖）

## 11. 事件流／日誌：篩選列＋分頁或載入更多（無限捲動未見於截圖）

排法：上方是篩選列（搜尋、下拉、已套用的篩選 chip），下面是由新到舊的事件列，每列有圖示、標題、時間與少數屬性；有的依日期分組。我的截圖沒有一個真的看到無限捲動，例子都是分頁或「每頁筆數」切換，這裡只能證明篩選列加事件列的框架。
適合的工作：追蹤發生了什麼事、找出某個時間點或某個人做的事、依條件過濾回溯。
適合的筆數：每頁 20 到 500 筆事件列；總筆數可到數千以上。
會壞的筆數：GitHub Actions 一屏約 10 筆，共 2500+ 次執行，每 30 秒自動刷新（seen，11-github-actions）；commits 一屏約 9 筆（seen，11-github-commits）；Wikipedia 選 100 筆時一屏約 22 筆（seen，11-wikipedia-recentchanges）；Gerrit 首屏 25 列、12 欄，底部「1 - 25 of many」，Owner 欄截斷（seen，11-gerrit-changes）；Bugzilla「100 bugs found.」首屏約 20 列（seen，11-bugzilla-buglist）；GitLab 流水線每筆約 140 像素高，一屏只剩約 5 筆（seen，11-gitlab-ci-pipelines）；Treeherder 單一 push 約 50 列平台，頂端 push 標「2 jobs failed」、下一個標「31 jobs failed」（seen，11-treeherder-autoland）。篩選表單太大會擠掉事件，已因此排除 Wikipedia Special:Log（首屏約七成是表單）。推估：事件列高約 67（11-github-actions）或 70（11-github-commits），(1000 − 頂部與篩選約 270) ÷ 67 ≈ 11 筆，超過約 11 筆需要捲動或載入更多（inferred）；單行密集列高約 24（11-wikipedia-recentchanges），(1000 − 450) ÷ 24 ≈ 23 筆（inferred，與 22 筆吻合）。
保留 8 張，排除 15 張。
例子：
- 11-wikipedia-recentchanges — MediaWiki (Wikipedia Recent changes), https://en.wikipedia.org/wiki/Special:RecentChanges?limit=100&days=1, 上方有已套用篩選 chip（Human、Page edits…）、篩選輸入列、Live updates 與「100 changes, 1 day」，下方可見約 22 筆編輯事件，頁面可捲動、無限制於一屏。（授權 closed，無縮圖）
- 11-github-commits — GitHub (grafana/grafana commits), https://github.com/grafana/grafana/commits/main, 上方分支/使用者/時間三個篩選鈕，下方依日期分組的提交時間軸，一屏可見約 9 筆提交，頁面可捲動，底部為載入更多/分頁。（授權 closed，無縮圖）
- 11-github-actions — GitHub (grafana/grafana Actions), https://github.com/grafana/grafana/actions, 左側 workflow 清單，右側搜尋列加 Workflow/Event/Status/Branch/Actor 篩選，顯示「2500+ workflow runs」，一屏可見約 10 筆執行紀錄（成功/失敗圖示、時間、耗時），Auto-refresh 30s。（授權 closed，無縮圖）
- 11-gerrit-changes — Gerrit Code Review, https://gerrit-review.googlesource.com/q/status:open, 頂端藍色導覽列加搜尋框（status:open）；下方單一寬表 25 列，欄為 Subject／Owner／Reviewers／Repo／Branch／Updated／Size／Status／CR／V／CS／FV；底部「1 - 25 of many」分頁；Owner 欄有截斷（Helmut Janus…），狀態欄有「1 missing」、WIP 與綠勾紅圈小圖示
- 11-treeherder-autoland — Mozilla Treeherder, https://treeherder.mozilla.org/jobs?repo=autoland, 深色頂欄（Infra／Repos／Tiers／Filters／Help）加第二列 autoland、「0 unclassified」、狀態圓點、1 2 3 分頁與「Filter platforms & jobs」輸入框；下方每個 push 一區，左為 commit 與作者，右為約 50 列平台（Linux／macOS／Windows／Android）各列後接一串 job 代號；頂端 push 標「2 jobs failed」，第二區標「31 jobs failed」
- 11-gitlab-ci-pipelines — GitLab, https://gitlab.com/gitlab-org/gitlab-foss/-/pipelines, 左側專案側欄（已釘選／管理／計劃／原始碼／建置…約 16 項，流水線高亮）；主區頂為整條「過濾流水線」搜尋框加「顯示流水線ID」；表格欄為狀態／流水線／建立由／階段／動作；首屏約 5 筆流水線，第 5 筆被切斷，每筆含標題、分支、commit 雜湊與兩排階段圓點（授權 closed，無縮圖）
- 11-bugzilla-buglist — Bugzilla (Mozilla), https://bugzilla.mozilla.org/buglist.cgi?order=changeddate%20DESC&limit=100&resolution=---&product=Firefox, 頂端搜尋與 Browse／Advanced Search／New Bug；其下 Product: Firefox、Resolution: ---，Show 切換 Open／Closed／All，文字「100 bugs found.」；單表欄為 ID／Type／Summary／Product／Comp／Assignee／Status／Resolution／Updated（依 Updated 降冪），首屏約 20 列，長 Summary 折成兩行
- 11-discourse-latest — Discourse, https://meta.discourse.org/latest, 左側欄（Home／討論話題／Boards／即將舉行的活動，分類 9 項，標籤 3 項）；中欄頂部分類／標記下拉加 最新／熱門／精選／分類 頁籤；表頭 話題／回覆／觀看／活動；首屏約 7 筆話題（每筆含標題、分類標籤、頭像、回覆數、觀看數、日期，首筆含摘要三行）；右欄 Spaces 分類統計與 Upcoming events

## 12. 拓撲／節點圖／地圖

排法：畫面主體是一張自由排列的圖：節點（服務、機器、地點）用圓、方塊或點表示，以線或箭頭連結，邊的粗細或顏色帶狀態；常帶縮放控制與圖例，圖可平移。地理地圖（海纜、鐵道、電網）也算這一類。
適合的工作：看事物之間的關係與依賴，找出故障的節點與受影響範圍；地圖版看地理分布。
適合的筆數：節點約 5 到 40 個，邊數不超過節點數的 2 到 3 倍；地圖版依縮放層級而定。
會壞的筆數：約 17 個橢圓節點加粗細不同的邊，仍能一屏放下，但邊會交叉糾結且沒有縮放控制（seen，12-bgp-he-graph）；約 9 個資源節點，樹向下延伸超過 1000 像素需要捲動（seen，12-argocd-resource-tree）；Argo CD 在 pod 數超過 15 時自動改成群組節點視圖（seen，12-argocd-resource-tree 畫面上的提示文字）；首屏約 40 個節點、右側面板列 67 個依賴，邊交叉到難以追蹤（seen，12-npmgraph-express）；世界地圖上上百條海纜在大西洋與地中海重疊到難以分辨（seen，12-submarine-cable-map）；一屏數百個車站縮寫標籤與底圖地名重疊（seen，12-openrailwaymap）。推估：節點直徑約 80 加間距，1000 × 1000 的畫布約放 (1000 ÷ 130)² ≈ 59 個節點、實際可讀約 20 到 30 個（inferred）；超過約 30 個節點需要分群、縮放或篩選。
保留 6 張，排除 11 張。
例子：
- 12-bgp-he-graph — Hurricane Electric BGP Toolkit (AS13335 Graph), https://bgp.he.net/AS13335#_graph4, AS13335 的 IPv4 路由傳播圖，可見約 17 個橢圓 AS 節點與粗細不同的有向邊，無縮放控制，圖完整呈現於一屏。（授權 closed，無縮圖）
- 12-argocd-resource-tree — Argo CD (example.sock-shop 資源樹), https://cd.apps.argoproj.io/, 應用資源拓撲樹，可見約 9 個節點（deploy 與 rs ReplicaSet 卡片、健康狀態）以虛線相連，上方有同步/健康摘要與縮放工具列，樹向下延伸被截斷、可捲動。
- 12-npmgraph-express — npmgraph, https://npmgraph.js.org/?q=express, 深色底的有向依賴圖，從左側 express@5.3.0 向右展開，首屏約 40 個圓角標籤節點（body-parser、send、debug、mime-types 等，含版本號），白色曲線箭頭交叉密集；右側面板顯示「Modules 1 top level, 67 dependencies」、Maintainers 34、Licenses 3、Outdated modules 12、Modules with only one maintainer 29、Suggested replacements 18；右緣節點被面板截斷；左下有 1:1 縮放與適配、匯出鈕。
- 12-submarine-cable-map — TeleGeography Submarine Cable Map, https://www.submarinecablemap.com/, 左側約 1150 像素寬為 Google 底圖的世界地圖，上百條彩色海纜線與黑點登陸站，大西洋與非洲沿岸最密；左上有 + / − 縮放鈕；右側欄有搜尋框（Search by cable, landing, country, year）與按字母排序的海纜清單（2Africa、5 Villages 6 Islands、ACS Alaska-Oregon Network、Adamasia 等，首屏可見 15 項），清單繼續向下；地圖左右邊緣被截斷。（授權 closed，無縮圖）
- 12-openrailwaymap — OpenRailwaymap, https://www.openrailwaymap.org/?style=standard&lat=50.1&lon=8.6&zoom=8, 左側約 300 像素寬的控制欄：語言選單、搜尋框、5 個地圖樣式單選（設施、最高速限、號誌、電氣化、Track gauge）與圖例（軌道類型、支線/幹線/高速線三色線、車站 KB 與調車場 KNG 記號）；右側為德國法蘭克福一帶的鐵道地圖，橘線為幹線、黃線為支線、紅線為高速線，數百個藍色車站縮寫標籤，左上有縮放鈕與圖層鈕，底部比例尺 50 km。（授權 closed，無縮圖）
- 12-openinframap — Open Infrastructure Map, https://openinframap.org/#5/50.5/10, 全幅歐洲地圖（英國到羅馬尼亞），數千條高壓輸電線依電壓以紅、紫、黃、藍色線標示，海底電纜為紫色虛線；左上標題與搜尋框，右上 + / − 、定位、圖例鑰匙、圖層四個圓鈕，左下比例尺 100 km；首屏載入時有 WebGL 警告對話框，點右上 × 後即可完全看到地圖；沒有圖例面板展開。（授權 closed，無縮圖）
