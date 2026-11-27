---
status: current
last_verified: 2026-11-07
source_of_truth: station-ui/src/components/Mobile.tsx
---

# @ux_snacks UI/UX 守則（從 183 則圖文貼文的輪播圖整理）

來源：https://www.tiktok.com/@ux_snacks；全部用自己的話改寫，共 368 條（合併重複後；各條 count 為合併了幾則貼文內的小技巧）。每條勾選框可直接拿來檢查自己 App 的畫面。

## 最常出現的 10 條原則

1. **每個畫面只留一顆主要按鈕（實心、飽和色），次要用外框或淡色，第三層用純文字**（出現次數 約 24）
   - 細節：每個操作區只留一顆實心主按鈕，次要動作改外框或淡色底，第三層用純文字(可加底線)；若兩顆長得一樣重，使用者分不出該按哪個，視覺權重要對應重要程度
   - 來源：https://www.tiktok.com/@ux_snacks/photo/7699439685994761492 https://www.tiktok.com/@ux_snacks/photo/7692679028343459093 https://www.tiktok.com/@ux_snacks/photo/7681813592982801685
2. **按鈕與連結文字寫成「動詞＋受詞／結果」，不用 Submit、OK、Yes/No、Click here**（出現次數 約 20）
   - 細節：按鈕文字不要用 Submit／Done／Buy／Cart／Basket 這類泛稱或名詞，改成動詞加受詞並寫出結果（Subscribe、Send、Add to Cart、Complete Payment）；為什麼：使用者不用猜按下去會發生什麼，也比較敢點
   - 來源：https://www.tiktok.com/@ux_snacks/photo/7698406030874643718 https://www.tiktok.com/@ux_snacks/photo/7692515943309741333 https://www.tiktok.com/@ux_snacks/photo/7673418203053444372
3. **錯誤訊息貼在出錯欄位下方、欄位標紅，並寫出原因與修正方式**（出現次數 約 19）
   - 細節：表單錯誤訊息放在出錯欄位正下方，並把該欄位邊框標紅（可加警示圖示），不要集中堆在按鈕下或表單頂端；錯誤貼近出處，使用者不必自己對照
   - 來源：https://www.tiktok.com/@ux_snacks/photo/7697612849438313780 https://www.tiktok.com/@ux_snacks/photo/7672637468809710869 https://www.tiktok.com/@ux_snacks/photo/7682098775577414932
4. **數字要有層級也要有脈絡：數值放大加粗、標籤單位縮小調淡；旁邊補增減、進度或趨勢**（出現次數 約 30（含層級類））
   - 細節：孤立的大數字要補脈絡：旁邊加增減百分比徽章（綠升紅降）、進度環／進度條、占比環形圖或折線圖加期間切換；數字配上變化與比例才知道好壞與進度
   - 來源：https://www.tiktok.com/@ux_snacks/photo/7695205287707364629 https://www.tiktok.com/@ux_snacks/photo/7684051840769461524 https://www.tiktok.com/@ux_snacks/photo/7701071982284295445
5. **載入時用骨架畫面取代轉圈圈；長時間等待要說明在做什麼並附進度**（出現次數 約 21）
   - 細節：載入內容時用骨架畫面（灰色佔位塊預先畫出頭像、圖片、文字行的版型）取代單一置中的轉圈圈；骨架預告結構，等待感較短，內容出現時版面也不會跳動
   - 來源：https://www.tiktok.com/@ux_snacks/photo/7699835574584102164 https://www.tiktok.com/@ux_snacks/photo/7693701350831557908 https://www.tiktok.com/@ux_snacks/photo/7692515943309741333
6. **使用者觸發動作後立即給回饋：載入中文字、完成畫面、成功或失敗提示**（出現次數 約 18）
   - 細節：使用者觸發動作（儲存、送出、下單）後立即顯示載入狀態與具體動詞文字（「儲存中…」「Placing order...」），完成再給成功確認（綠色「已儲存」、Message sent!），載入中擋掉重複點擊；快速回應避免誤以為壞掉或重複下單
   - 來源：https://www.tiktok.com/@ux_snacks/photo/7699439685994761492 https://www.tiktok.com/@ux_snacks/photo/7679946926699187476 https://www.tiktok.com/@ux_snacks/photo/7692119566532611348
7. **所有可點目標至少 44x44pt（Android 48dp），圖示小也要擴大熱區**（出現次數 12）
   - 細節：所有可點目標(圖示、返回箭頭、關閉 X、分頁格、清單列、導覽項)觸控區至少 44x44pt(Android 48dp)，圖示可小但用隱形熱區放大，目標周圍再留約 8px，避免誤觸與漏點
   - 來源：https://www.tiktok.com/@ux_snacks/photo/7692679028343459093 https://www.tiktok.com/@ux_snacks/photo/7683122125192023317 https://www.tiktok.com/@ux_snacks/photo/7688082355981995285
8. **間距取自固定尺度（4/8 倍數），組內小、組間大，並把擁擠處的留白加倍**（出現次數 約 34）
   - 細節：間距一律取自固定尺度(4/8 的倍數,如 8、12、16、24、32、48),不要憑眼睛調:改成 8pt 系統,節奏一致、設計與開發好對齊
   - 來源：https://www.tiktok.com/@ux_snacks/photo/7699513757159968021 https://www.tiktok.com/@ux_snacks/photo/7699061927799999764 https://www.tiktok.com/@ux_snacks/photo/7697324092831173908
9. **顏色收斂：約四色或 1–2 個色加灰階，中性色微偏品牌色相**（出現次數 約 18）
   - 細節：一個畫面的色票收斂到約四色（底色、主色、強調色、深色），或只留 1 到 2 個顏色，其餘用灰階，因為顏色越少畫面越安靜、重點色才突出
   - 來源：https://www.tiktok.com/@ux_snacks/photo/7694909352813137153 https://www.tiktok.com/@ux_snacks/photo/7693355481888345364 https://www.tiktok.com/@ux_snacks/photo/7694169005581487380
10. **深色模式獨立設計：不用純黑底、降低強調色飽和度、用表面亮度表達層級**（出現次數 約 25）
   - 細節：深色模式下檢查所有強調色、按鈕、圖表色是否過飽和：把飽和度降約 20%，改用較淺較柔的藍紫、薰衣草或霧綠，因為高飽和色在暗底會震動刺眼、造成疲勞
   - 來源：https://www.tiktok.com/@ux_snacks/photo/7699620344071474453 https://www.tiktok.com/@ux_snacks/photo/7696205276692630804 https://www.tiktok.com/@ux_snacks/photo/7682860943809744148

## 層級與版面

- [ ] 間距一律取自固定尺度(4/8 的倍數,如 8、12、16、24、32、48),不要憑眼睛調:改成 8pt 系統,節奏一致、設計與開發好對齊（count=9）來源：https://www.tiktok.com/@ux_snacks/photo/7699513757159968021 https://www.tiktok.com/@ux_snacks/photo/7699061927799999764 https://www.tiktok.com/@ux_snacks/photo/7697324092831173908
- [ ] 檢查卡片內距、列表列距、區塊間距是否過窄；把留白加倍（例如標題到內容 12px、區塊間 24px、卡片貼邊處加大內距），因為留白讓分組清楚、可讀性與觸控準確度都提升，但不可大到元素彼此脫節（count=9）來源：https://www.tiktok.com/@ux_snacks/photo/7683122125192023317 https://www.tiktok.com/@ux_snacks/photo/7645219450333220116 https://www.tiktok.com/@ux_snacks/photo/7678679136566594836
- [ ] 組內間距小、組間距大(例:標籤到輸入框 12、欄位組之間 24;標題到內容 16、區塊之間 24/32),用距離表達分組(接近性原則),別讓兩者相同（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7699905308818148629 https://www.tiktok.com/@ux_snacks/photo/7694024391734218004 https://www.tiktok.com/@ux_snacks/photo/7694169005581487380
- [ ] 最重要的資訊(價格、金額)放在最先被看到的位置(如標題同列),用放大、加粗或強調色拉高視覺權重,標籤縮小變淡,避免與次要文字同大小同顏色（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7700609431247064340 https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7694024391734218004
- [ ] 留足留白與外邊距,刪掉次要內容與多餘插圖,不要把元素擠在一起或貼齊螢幕邊緣(手機左右邊距統一如 24px):留白提升清晰度與焦點（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7699513757159968021 https://www.tiktok.com/@ux_snacks/photo/7698858356152356117 https://www.tiktok.com/@ux_snacks/photo/7696848684805508372
- [ ] 一個畫面只留一個主要行動:主按鈕用實心高對比,次要按鈕改淡色底、文字或描邊,其餘不加框;元素都想搶焦點等於沒有焦點（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7697324092831173908 https://www.tiktok.com/@ux_snacks/photo/7694751179481304321 https://www.tiktok.com/@ux_snacks/photo/7692609539341831445
- [ ] 檢查關係近的元素是否靠近、關係遠的是否拉開；標籤緊貼自己的欄位（12px），欄位組之間 24px，送出鈕前 32px，卡片貼近自己的標籤，用區段標題或較大間距分群，因為靠近的東西會被視為一組（接近原則）（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7680679374047218964 https://www.tiktok.com/@ux_snacks/photo/7679946926699187476 https://www.tiktok.com/@ux_snacks/photo/7683608606293675285
- [ ] 檢查所有元件是否貼齊同一組欄位格線與左右邊界；標題、卡片、按鈕、文字基線共用同一條對齊線，兩欄卡片等寬等距，因為對齊建立秩序，視線能順著同一條線掃讀（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7689223310625770773 https://www.tiktok.com/@ux_snacks/photo/7648246518058601749 https://www.tiktok.com/@ux_snacks/photo/7703276301439831317
- [ ] 檢查陰影是否濫用或過重；只在需要表現高度的元素（如主要按鈕、浮起卡片）使用，加大模糊、降低不透明度、全站方向一致，或改用細淡邊框，因為陰影代表光源與層次，濫用會雜亂並搶走內容（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7648246518058601749 https://www.tiktok.com/@ux_snacks/photo/7635473262079724821 https://www.tiktok.com/@ux_snacks/photo/7646383704956226836
- [ ] 首頁與首屏把最常用、最關鍵的資訊放在不必捲動處,hero 只留一個大標、一句副標、一個主按鈕,並附數據建立可信度,選定單一版型(置中、分割、輪播)而非內容互搶（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7695358501278829845 https://www.tiktok.com/@ux_snacks/photo/7693634585183374613 https://www.tiktok.com/@ux_snacks/photo/7695274242853702918
- [ ] 檢查最亮、最飽和的顏色是否只留給最重要的動作（播放、登入、購買）；其他元素與次要按鈕用暗淡低調色或淡底無框退後，因為視線先被最鮮明處吸引，色彩強弱就是層級，全都強調等於沒有重點（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7682746517559463189 https://www.tiktok.com/@ux_snacks/photo/7641515827375770900 https://www.tiktok.com/@ux_snacks/photo/7680527237476584724
- [ ] 檢查標題、分頁、內文、中繼資訊的字級、字重、顏色是否有明確差距；頁面標題放大加粗，次要資訊（日期、作者、分類）縮小並降為淡灰，目前分頁用填色凸顯，因為清楚的視覺階層讓人一眼分出先後（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7674584265711111444 https://www.tiktok.com/@ux_snacks/photo/7646751229585919253 https://www.tiktok.com/@ux_snacks/photo/7638151877682629909
- [ ] 用字級、字重與對比拉出主次(標題加粗、內文一般字重、說明縮小並降低對比、作者日期用淺灰小字),不要全部同字級同字重,讓讀者知道先看什麼（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7698304343526624532 https://www.tiktok.com/@ux_snacks/photo/7696043544787602709 https://www.tiktok.com/@ux_snacks/photo/7694909352813137153
- [ ] 巢狀圓角要同心:內層圓角 = 外層圓角 - 內距(例:外 20、內距 12、內 8),不要內外用同一半徑,轉角才平行協調（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7700609431247064340 https://www.tiktok.com/@ux_snacks/photo/7697239632827796757 https://www.tiktok.com/@ux_snacks/photo/7692854752559795476
- [ ] 使用網格與參考線,讓標籤、數字、卡片與圖表的左緣對齊同一組欄位與邊界,對齊建立秩序、視線好預測（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7699061927799999764 https://www.tiktok.com/@ux_snacks/photo/7697324092831173908 https://www.tiktok.com/@ux_snacks/photo/7696043544787602709
- [ ] 長表單、設定與大段內容用群組標題、對比背景容器、小標題或圖示分段,避免全部平鋪成文字牆,讓人快速掃讀並找到所屬區塊（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7700336444094647572 https://www.tiktok.com/@ux_snacks/photo/7697612849438313780 https://www.tiktok.com/@ux_snacks/photo/7696581567279271188
- [ ] 依 Z 型(落地頁、稀疏版面)或 F 型(資訊量大)掃視路徑配置:左上品牌、右上導覽、重點沿對角線或頂部橫列與左側,主按鈕放路徑終點(右下)（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7700609431247064340 https://www.tiktok.com/@ux_snacks/photo/7700204938223291669 https://www.tiktok.com/@ux_snacks/photo/7692515943309741333
- [ ] 檢查一個畫面是否只有一個視覺焦點；最重要的橫幅或主視覺做最大，標題放左上依 F 型路徑遞減，次要資訊降階或收合，新手引導每屏只講一件事，因為使用者先掃再讀，尺寸與位置決定注意力（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7641194180009544981 https://www.tiktok.com/@ux_snacks/photo/7679475621600169237 https://www.tiktok.com/@ux_snacks/photo/7703641649527770388
- [ ] 網格卡片的橫向與縱向 gap 統一為同一個值,避免忽大忽小,排列才整齊有節奏（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7699835574584102164 https://www.tiktok.com/@ux_snacks/photo/7696581567279271188 https://www.tiktok.com/@ux_snacks/photo/7694024391734218004
- [ ] 平鋪的長清單或設定項改用 Bento 式大小不一的圓角卡片格:大卡放主打、小卡放次要,間距與圓角一致、每格一個重點,尺寸直接表達重要性（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7700011632180743444 https://www.tiktok.com/@ux_snacks/photo/7696125106615045428 https://www.tiktok.com/@ux_snacks/photo/7694466459501694229
- [ ] 同類元件(價格卡標題色與按鈕、標籤晶片、按鈕圓角)統一形狀、顏色與圓角風格並套用全產品,一致性降低認知負擔、便於比較（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7696781714114317589 https://www.tiktok.com/@ux_snacks/photo/7696581567279271188 https://www.tiktok.com/@ux_snacks/photo/7692679028343459093
- [ ] 商品卡把價格放標題同列、描述截斷加 Read more,購買按鈕做成全寬放卡片底部,主要行動放在內容讀完的終點,商品大圖為主、圖上只留少數浮動鈕（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7695800560804465940
- [ ] 檢查是否所有留白都取自固定間距階梯（4pt/8pt 的倍數，如 8、16、24、40），不要憑眼睛估，因為一致的節奏讓版面整齊，設計與開發也不必逐一猜數字（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7682482437372382485 https://www.tiktok.com/@ux_snacks/photo/7680527237476584724 https://www.tiktok.com/@ux_snacks/photo/7681813592982801685
- [ ] 檢查深色模式是否仍用陰影表示層級；改成越靠前、越高的表面底色越亮（疊合色階、透明度變化），因為暗底上陰影幾乎看不見，要靠明度差傳達前後關係（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7682860943809744148 https://www.tiktok.com/@ux_snacks/photo/7638540787734580501 https://www.tiktok.com/@ux_snacks/photo/7702276997363322133
- [ ] 檢查跨頁面、跨裝置的色彩、字體、版式與同類元件樣式是否一致；相關元素用同樣外觀、不同組別用外觀區隔，且狀態相同的項目排在一起，因為一致性讓使用者預期行為、降低學習成本（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7681813592982801685 https://www.tiktok.com/@ux_snacks/photo/7641194180009544981 https://www.tiktok.com/@ux_snacks/photo/7680679374047218964
- [ ] 檢查選項過多或內容過長時是否分段與收合；精簡選項數量、用可展開區塊做漸進揭露並顯示已選摘要、長內容切成有終點的短段，因為選項越多決策越慢（Hick's Law），需要時才看細節（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7683608606293675285 https://www.tiktok.com/@ux_snacks/photo/7676792054327971092 https://www.tiktok.com/@ux_snacks/photo/7635846998964391189
- [ ] 去掉卡片巢狀、框中有框與多餘分隔線,改用間距與文字層級呈現結構,每個容器都增加視覺重量,要有理由才加（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7699513757159968021 https://www.tiktok.com/@ux_snacks/photo/7697239632827796757
- [ ] 陰影要柔和:降低不透明度、加大模糊半徑與垂直位移,不用預設又黑又硬的陰影,有深度感卻不搶內容（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7696848684805508372 https://www.tiktok.com/@ux_snacks/photo/7696043544787602709
- [ ] 深色模式不靠陰影表達層次,改用越高層越亮的表面色加邊框,並移除沉重陰影,因暗底上陰影幾乎看不見（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7699620344071474453 https://www.tiktok.com/@ux_snacks/photo/7696205276692630804
- [ ] 刻意製造不對稱:一張大卡放最重要內容、其餘較小並用強調色標出主項(如價格卡推薦方案),別讓所有卡片一樣大一樣重（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7699513757159968021 https://www.tiktok.com/@ux_snacks/photo/7696581567279271188
- [ ] 重要設定與設定頁項目要提前並加大圖示與說明,進下一頁的項目加箭頭、開關直接放主畫面,不要藏在多層選單（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7700336444094647572
- [ ] 流程步驟排在同一水平線,用連續的線、箭頭、編號與簡短說明串接,引導視線沿流向閱讀,不要零散並列（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7698858356152356117 https://www.tiktok.com/@ux_snacks/photo/7700760292665462036
- [ ] 檢查卡片內項目之間是否多畫了分隔線與邊框；移除分隔線，改用間距分組，只保留主要按鈕的底色，因為留白比線條更輕，多餘的線是視覺噪音（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7649012913520430357 https://www.tiktok.com/@ux_snacks/photo/7639277188868590869
- [ ] 檢查內容區背景是否有無功能的裝飾色塊或弧形；移除並保持純色底，讓商品圖與文字成為焦點，因為裝飾只會搶走內容的注意力（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7646383704956226836 https://www.tiktok.com/@ux_snacks/photo/7641874759097191701
- [ ] 檢查巢狀容器的圓角；外層圓角大於內層，內圓角 = 外圓角 - 內距（例如 20 - 12 = 8），因為內外弧線同心才和諧（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7677553997699550485 https://www.tiktok.com/@ux_snacks/photo/7649012913520430357
- [ ] 檢查按鈕位置是否落在視線與手勢的終點；表單按鈕在欄位下方，彈窗主要動作放右下，手機主要按鈕貼近底部，忘記密碼等次要連結放密碼欄右上、字級略小，因為使用者不該尋找主要動作，次要動作也不該與它競爭（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7673418203053444372 https://www.tiktok.com/@ux_snacks/photo/7683233572420865301
- [ ] 檢查重要項目是否被塞在清單中段；把最強的好處或關鍵項目放最前面、重要行動放最後，因為人對第一個與最後一個記得最牢（序列位置效應）（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7674879822740475156 https://www.tiktok.com/@ux_snacks/photo/7679946926699187476
- [ ] 檢查不對稱圖示（如播放三角形）是否只靠數值置中；依視覺重心用眼睛微調（三角形往右移），因為不對稱形狀的重心不在幾何中心（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7680321505401638165 https://www.tiktok.com/@ux_snacks/photo/7635475603457608980
- [ ] 檢查相似的並列選項（如方案卡）是否完全相同；把想推薦的那張改成實心主色按鈕、主色外框、稍微放大，其餘維持描邊，因為突出的東西最容易被記住（Von Restorff）（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7683608606293675285 https://www.tiktok.com/@ux_snacks/photo/7680679374047218964
- [ ] 檢查單一事項的相關資訊是否聚在同一個卡片或 bento 格；每格一個重點、並列時結構相同，大小格自然形成層級，因為容器讓資訊成為一個易掃視、易比較的視覺單元（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7679377729631931669 https://www.tiktok.com/@ux_snacks/photo/7647138376323190037
- [ ] 檢查畫面是否能以重疊與透明表現景深；頭像壓在封面下緣，影音全幅畫面上疊半透明圓形控制鈕、時間軸分層在下，因為主體保持沉浸且區塊歸屬更清楚（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7673086475961142549 https://www.tiktok.com/@ux_snacks/photo/7684051840769461524
- [ ] 檢查版面左右重量是否有意圖；依調性選擇對稱（穩定有序）或不對稱但整體平衡（有動感），並以規則簡單的形狀組織圖示，因為平衡與簡潔讓人更快辨識（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7641194180009544981 https://www.tiktok.com/@ux_snacks/photo/7702138038981233941
- [ ] 用尺寸、字級、字重與間距分出視覺層級：最大的元素（精選橫幅、主標題）當視覺主角，次要說明字小、末位最小，讓使用者知道先看哪裡、哪些可略過（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7701511296604294420
- [ ] 把同組元素（圖、文字、按鈕、相關欄位與其儲存鈕）收進同一張卡片或群組，用背景色塊或邊框框出邊界並讓間距靠近，因為共享邊界與距離近會被感知為同一組（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7701354092807064853 https://www.tiktok.com/@ux_snacks/photo/7701901669960879381
- [ ] 全頁沿用同一套欄數(如固定 2 欄),不要混用 2、3、4 欄,一致才可擴充（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7699513757159968021
- [ ] 輕量互動(如評分)用內容底部的行內區塊,不要彈出 modal 擋住畫面打斷閱讀（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7697612849438313780
- [ ] 觸控目標至少 44x44,並搭配固定間距刻度與同一格線對齊,才好點又整齊（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7696781714114317589
- [ ] 水平捲動的標籤或卡片間距用 8 或 12px,並讓最後一個元素露出一部分在螢幕邊緣,暗示可橫向捲動（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7699905308818148629
- [ ] 檢查同一排按鈕是否分出輕重；主要用實心、次要用外框、三級用純文字，依重要性排列，因為樣式強度傳達先按哪個（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7688082355981995285
- [ ] 檢查深色介面中是否出現大面積純白卡片；改用比背景稍亮的深色表面，按鈕降為深色底配彩色文字，因為暗環境中大塊亮色刺眼且出乎預期（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7638540787734580501
- [ ] 檢查白底清單是否缺少灰階層次；背景改淺灰、每個項目做成白色卡片，用灰階明暗建立區塊與強調，不必再加顏色（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7638151877682629909
- [ ] 檢查設計稿是否尊重系統安全區；以 375x812 建框，保留狀態列 44 與 Home 指示條 34，再設 4 欄、間距 16、邊距 20 的格線，因為內容才不會被遮擋（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7680629124741762324
- [ ] 定價方案等並列卡片只讓一個推薦項用主色整卡填色，其餘保持中性，因為突出的項目最容易被記住與點選（Von Restorff）（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7702138038981233941
- [ ] 功能介紹避免一排等大區塊，改用大小不一的 Bento 格狀卡片建立主次，在規整網格中保留個性又好掃讀（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701757724773715220
- [ ] 版面對稱或不對稱依內容調性選用（雙欄磚求秩序、瀑布流求動感），但兩者都要讓視覺重量平衡，才有穩定感（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701511296604294420
- [ ] 關鍵資訊放在列表開頭與結尾，次要內容放中間，因為人最容易記住序列的首尾（序列位置效應）（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701354092807064853
- [ ] 影像或影片編輯畫面讓影像滿版，控制鈕用半透明圓角浮在其上，時間軸等工具另放下方分層，避免控制項直接壓畫面而雜亂（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701071982284295445

## 色彩與對比

- [ ] 深色模式下檢查所有強調色、按鈕、圖表色是否過飽和：把飽和度降約 20%，改用較淺較柔的藍紫、薰衣草或霧綠，因為高飽和色在暗底會震動刺眼、造成疲勞（count=11）來源：https://www.tiktok.com/@ux_snacks/photo/7699620344071474453 https://www.tiktok.com/@ux_snacks/photo/7696205276692630804 https://www.tiktok.com/@ux_snacks/photo/7682860943809744148
- [ ] 一個畫面的色票收斂到約四色（底色、主色、強調色、深色），或只留 1 到 2 個顏色，其餘用灰階，因為顏色越少畫面越安靜、重點色才突出（count=10）來源：https://www.tiktok.com/@ux_snacks/photo/7694909352813137153 https://www.tiktok.com/@ux_snacks/photo/7693355481888345364 https://www.tiktok.com/@ux_snacks/photo/7694169005581487380
- [ ] 中性色（背景、文字、灰階）要微微偏向品牌色相，不用純灰或純黑，例如藍灰、極深藍或深紫，因為帶色調的中性色與品牌色協調、更有個性（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7696848684805508372 https://www.tiktok.com/@ux_snacks/photo/7693266923294821652 https://www.tiktok.com/@ux_snacks/photo/7698786111962877204
- [ ] 每個畫面只讓一個主要動作（CTA、購買）用飽和的品牌色實心呈現，次要動作改成描邊、淡灰字或灰線圖示，結構與卡片用中性色；因為顏色等於視覺重量，主次相近就看不出該按哪裡（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7641194180009544981 https://www.tiktok.com/@ux_snacks/photo/7648246518058601749 https://www.tiktok.com/@ux_snacks/photo/7701511296604294420
- [ ] 深色模式要獨立設計，不可把淺色版直接反相：重新檢查文字對比、用表面越亮代表層級越高來表現深度（遠暗近亮）、並加入細緻修飾，因為反相會讓層次與對比失衡（count=7）來源：https://www.tiktok.com/@ux_snacks/photo/7695205287707364629 https://www.tiktok.com/@ux_snacks/photo/7699620344071474453 https://www.tiktok.com/@ux_snacks/photo/7694087622922145045
- [ ] 深色模式的底不用純黑 #000，改用 #121212～#1A1A1A 的深灰或帶一點色相的深色，卡片再亮一階，文字也略降亮度（如 #F2F2F2）；因為純黑配純白對比過強、刺眼，也讓層次消失（count=7）來源：https://www.tiktok.com/@ux_snacks/photo/7638055020469980437 https://www.tiktok.com/@ux_snacks/photo/7636294218264202517 https://www.tiktok.com/@ux_snacks/photo/7638540787734580501
- [ ] 深色底改用深灰（約 #121212 到 #1E1E1E）、文字改柔和淺灰白，避免純黑配純白，卡片以略亮的深灰疊上；淺色版也以近黑近白取代純黑純白，因為極端對比會眩光、閱讀疲勞（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7696205276692630804 https://www.tiktok.com/@ux_snacks/photo/7682860943809744148 https://www.tiktok.com/@ux_snacks/photo/7692974620378467636
- [ ] 所有按鈕文字與一般文字對比至少 4.5:1（大型粗體 3:1、小字約 7:1），含深色設定頁的圖示與箭頭，並可用 WCAG 或 APCA 檢查，因為對比不足是缺陷不是風格；底部分頁標籤字級也不低於 10–12pt（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7699439685994761492 https://www.tiktok.com/@ux_snacks/photo/7683977546395962644 https://www.tiktok.com/@ux_snacks/photo/7681813592982801685
- [ ] 強調色只給可互動且重要的元素（主按鈕、目前選中的標籤），其餘維持中性；若要推某一項（如 PRO），讓它是唯一高對比者，因為什麼都突出等於沒有突出（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7698858356152356117 https://www.tiktok.com/@ux_snacks/photo/7682860943809744148 https://www.tiktok.com/@ux_snacks/photo/7692119566532611348
- [ ] 先用灰階（黑白灰）做出版面與層級，確認結構成立後才加色，因為灰階站得住代表結構不依賴顏色，也能避免一開始就用色失控（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7695126552475979028 https://www.tiktok.com/@ux_snacks/photo/7694169005581487380 https://www.tiktok.com/@ux_snacks/photo/7693266923294821652
- [ ] 文字壓在圖片上時，在圖片加半透明或由深到透明的漸層遮罩（或把資訊放進白底膠囊標籤），因為這樣不用換圖也能保證任何圖片上文字可讀（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7699835574584102164 https://www.tiktok.com/@ux_snacks/photo/7683122125192023317 https://www.tiktok.com/@ux_snacks/photo/7694169005581487380
- [ ] 背景用沉穩的中性色、淡色或低飽和深色，不用鮮豔紫、青或螢光漸層；內容密集的畫面（聊天、設定）尤其保持中性，因為鮮豔背景刺眼又搶走內容焦點（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7696581567279271188 https://www.tiktok.com/@ux_snacks/photo/7682396568963566868 https://www.tiktok.com/@ux_snacks/photo/7693266923294821652
- [ ] 把顏色分層並命名成語意 token：主色、強調色、語意色（紅錯誤、綠成功、黃警告、藍資訊）、中性色，元件指向色階而非直接寫色碼，因為每色只負責一種意義，換主題只需改對應（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7697706540664474900 https://www.tiktok.com/@ux_snacks/photo/7695126552475979028 https://www.tiktok.com/@ux_snacks/photo/7691061998326467860
- [ ] 強調色只留給可互動或重要的元素（被選中的標籤、主要卡片），其餘維持中性，暗色底尤其如此；因為強調色用得少才有訊號作用，視線才會被導向重點（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7647138376323190037 https://www.tiktok.com/@ux_snacks/photo/7638540787734580501 https://www.tiktok.com/@ux_snacks/photo/7648637133493767444
- [ ] 用固定規則建色階：在 HSL 固定色相、亮度每步約 ±10 做出 8 到 12 階淺深色，越極端的色階適度補飽和度避免褪色，因為規則化能得到一致和諧的整套色階（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7698786111962877204 https://www.tiktok.com/@ux_snacks/photo/7695126552475979028
- [ ] 陰影改為淡而柔和（例如 Y 15、模糊約 30、黑色約 5%、擴散略負），取代重陰影、邊框或深色填色來表現卡片浮起，因為重陰影沉重且搶內容（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7694819509831519494 https://www.tiktok.com/@ux_snacks/photo/7694169005581487380 https://www.tiktok.com/@ux_snacks/photo/7682396568963566868
- [ ] 以 60-30-10 分配色彩（約六成中性底、三成主色、一成強調色），整體收斂到三個核心色；因為固定比例使畫面平衡，少量強調色與 CTA 才跳得出來（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7641515827375770900 https://www.tiktok.com/@ux_snacks/photo/7646383704956226836 https://www.tiktok.com/@ux_snacks/photo/7641874759097191701
- [ ] 方案卡只讓推薦的那一個突出（主色、光暈邊框、放大墊高、「推薦」標籤、實心按鈕），其餘用低調外框按鈕；因為相似元素中唯一不同者最容易被記住（Von Restorff），全部突出等於都不突出（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7679946926699187476 https://www.tiktok.com/@ux_snacks/photo/7674879822740475156 https://www.tiktok.com/@ux_snacks/photo/7701354092807064853
- [ ] 暗底上降低高飽和色（圖表色、亮綠按鈕、純亮紫）的飽和度與亮度，改用柔和色階；因為高飽和色與暗背景並置會視覺震動、顯髒（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7638540787734580501 https://www.tiktok.com/@ux_snacks/photo/7636294218264202517 https://www.tiktok.com/@ux_snacks/photo/7702276997363322133
- [ ] 要做玻璃感卡片時，把填色與描邊不透明度壓到極低、加柔和下方陰影與背景模糊，必要時用混合模式（Plus lighter）疊光；因為每層只做一點點疊加才可信（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7639281750132215060 https://www.tiktok.com/@ux_snacks/photo/7701757724773715220 https://www.tiktok.com/@ux_snacks/photo/7636294218264202517
- [ ] 依 60-30-10 分配顏色：六成背景中性、三成深色文字與結構、一成主色只用於主按鈕等最重要處，並檢查對比，因為固定比例讓畫面平衡且重點突出（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7699061927799999764 https://www.tiktok.com/@ux_snacks/photo/7682746517559463189
- [ ] 不要只靠顏色傳達資訊，同時加圖示或文字；狀態（通過、待審、拒絕）用綠黃紅膠囊標籤，因為色覺差異者會漏看，標籤讓掃視更快（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7697324092831173908 https://www.tiktok.com/@ux_snacks/photo/7698406030874643718
- [ ] 刪除等破壞性動作的按鈕用紅色，取消維持淡色次要樣式，不沿用品牌主色，因為紅色慣例上代表危險、提醒使用者小心（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7693701350831557908 https://www.tiktok.com/@ux_snacks/photo/7692974620378467636
- [ ] 毛玻璃只用在需要聚焦的面板（如輸入框、導覽列），搭配柔和底色與淺邊框並維持文字對比，因為透明只用來做層次，可讀性不可被犧牲（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7700011632180743444 https://www.tiktok.com/@ux_snacks/photo/7682396568963566868
- [ ] 深色首屏可用發光邊框、漸層光束或光暈營造縱深，並集中在主按鈕等關鍵位置，因為光的亮度對比自然吸引視線（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7696125106615045428 https://www.tiktok.com/@ux_snacks/photo/7684051840769461524
- [ ] 主色依品牌個性、受眾與用途挑選並與競品區隔，回饋色與強調色的飽和度和明度跟主題一致；可從自然照片取色，因為主色是辨識核心，色感一致才像同一產品（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7695126552475979028 https://www.tiktok.com/@ux_snacks/photo/7693266923294821652
- [ ] 同時在淺色與深色模式下測試配色並提供切換，淺色版飽和度略高於深色版，因為兩種底色上的色彩感受不同，上線前才不出問題（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7693266923294821652 https://www.tiktok.com/@ux_snacks/photo/7692974620378467636 https://www.tiktok.com/@ux_snacks/photo/7700011632180743444
- [ ] 狀態（已核准／待審／拒絕等）改成帶底色的膠囊標籤，綠＝通過、黃＝等待、紅＝拒絕，同時保留文字；因為顏色是免閱讀的語意，掃視列表更快（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7678679136566594836 https://www.tiktok.com/@ux_snacks/photo/7673086475961142549
- [ ] 漸層只在相近色相間變化（如洋紅到珊瑚橘、紫到深藍紫），避免紅直跳藍或兩端高飽和；因為色相差太大過渡生硬、顯廉價（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7680679374047218964 https://www.tiktok.com/@ux_snacks/photo/7638151877682629909
- [ ] 整組圖示統一風格（同線寬、圓角、線框或填色方式），不要混用填滿、半透明與線框；因為風格一致才像同一個系統（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7680321505401638165 https://www.tiktok.com/@ux_snacks/photo/7635475603457608980
- [ ] 巢狀圓角讓內層取外層的一半（外 24、內 12）；因為內外曲線同心才會視覺貼合（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7649385855202626836 https://www.tiktok.com/@ux_snacks/photo/7639277188868590869
- [ ] 陰影不用預設的硬黑影，改為低濃度、擴散、帶淡色調的柔和陰影；因為柔影有層次又不搶內容、不造成壓迫（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7674584265711111444 https://www.tiktok.com/@ux_snacks/photo/7645219450333220116
- [ ] 卡片與搜尋列若陰影難調，改用 1px 細淡邊框並留出間距；因為髮絲邊框更乾淨輕盈，不會髒或被鄰卡截斷（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7641874759097191701 https://www.tiktok.com/@ux_snacks/photo/7703276301439831317
- [ ] 淺色底不用純白 #FFF，改用微染色溫的近白（#FAFAFA、#F7F9FA 等）；因為純色飽和過頭刺眼，近白柔和並能定調品牌氛圍（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7646016588017077525 https://www.tiktok.com/@ux_snacks/photo/7645636440298196244
- [ ] 深色模式不要只反相淺色版：降低對比、避免純白文字，並加入玻璃質感、漸層與主次文字層次；因為暗底下亮度與飽和度需要重新調校才耐看（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7641515827375770900 https://www.tiktok.com/@ux_snacks/photo/7701071982284295445
- [ ] 深色介面避免大面積純白卡片或整塊亮色橫幅，改用深灰卡片，品牌色只點綴在按鈕等小處；因為大面積亮色抵銷深色模式減輕眼疲勞的目的（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7702276997363322133
- [ ] 次要文字、標籤不要用固定灰，改用白色加透明度（如 40%）或帶色調的淺灰；主要內容（姓名、訊息預覽）用夠深的字色，次要資訊如日期才用灰；因為對比不足降低可讀（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7638151877682629909 https://www.tiktok.com/@ux_snacks/photo/7636294218264202517
- [ ] 漸層限制在相近色相（如淡紫到深紫），避免從紅跨到藍紫，因為近色漸層和諧有質感，不搶內容（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7693701350831557908
- [ ] 全站圖示統一同一描邊粗細，選不輕不重的中間值，因為混用粗細看起來像不同套件、視覺重量不平衡（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7698474296313711892
- [ ] 深色介面的大面積表面（卡片）維持深色，用比背景略亮的深藍灰，不放大片純白卡片，因為亮斑突兀、違反使用者對深色模式的預期（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7682860943809744148
- [ ] 單調的空白或起始背景可放大局部照片，調低透明度與曝光並疊 Multiply 混合模式做柔和雲霧質感，因為能增添氛圍又不干擾前景（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7682396568963566868
- [ ] 避免直接用純紅綠藍黃等純色當介面色，改用略降飽和或調明度的替代色；因為純色在自然光影中不存在，廉價刺眼（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7645636440298196244
- [ ] 底部導覽圖示只用兩色：強調色標示選中項、其餘灰色；因為色彩精簡後選中狀態才有意義，減少認知負擔（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7673086475961142549
- [ ] 破壞性動作（刪除）用紅色，取消維持次要色；因為紅色是既定的風險語意（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7680679374047218964
- [ ] 顏色不是唯一的資訊通道，狀態與用途要輔以文字、圖示；因為色盲或強光下會看不出差異，也是無障礙基本要求（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7680527237476584724
- [ ] 背景不用螢光或高飽和色，改低飽和、偏暗或偏淡的沉穩色，讓內容卡片凸顯；先用單色線框設計，必要處才上色（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7645219450333220116
- [ ] 配色用一淺一深、高明度差的成對色票，前景與背景可互換並附 HEX；因為保證文字可讀又維持品牌一致（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7643735207975144725
- [ ] 主題型 App（如天氣）用同一色系漸層為底、半透明同色卡片、全白文字，僅以單一點綴色標示重點；因為單色系統一且貼合情境（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7703641649527770388
- [ ] 設計決策要能回溯到研究洞察，例如把外送時間放在餐廳旁，因為速度比評分更影響選擇，而非「藍色讓人信任」這類主觀偏好（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7675309920895405333

## 按鈕與操作

- [ ] 每個操作區只留一顆實心主按鈕，次要動作改外框或淡色底，第三層用純文字(可加底線)；若兩顆長得一樣重，使用者分不出該按哪個，視覺權重要對應重要程度（count=16）來源：https://www.tiktok.com/@ux_snacks/photo/7699439685994761492 https://www.tiktok.com/@ux_snacks/photo/7692679028343459093 https://www.tiktok.com/@ux_snacks/photo/7681813592982801685
- [ ] 所有可點目標(圖示、返回箭頭、關閉 X、分頁格、清單列、導覽項)觸控區至少 44x44pt(Android 48dp)，圖示可小但用隱形熱區放大，目標周圍再留約 8px，避免誤觸與漏點（count=12）來源：https://www.tiktok.com/@ux_snacks/photo/7692679028343459093 https://www.tiktok.com/@ux_snacks/photo/7683122125192023317 https://www.tiktok.com/@ux_snacks/photo/7688082355981995285
- [ ] 按鈕標籤用「動詞＋受詞」寫出結果(Subscribe、Create account、Save/Discard)，不要用 Submit、OK、Yes/No、Click here，讓使用者不必猜或回頭重讀內文（count=9）來源：https://www.tiktok.com/@ux_snacks/photo/7699439685994761492 https://www.tiktok.com/@ux_snacks/photo/7692515943309741333 https://www.tiktok.com/@ux_snacks/photo/7691160205970672902
- [ ] 手機上的主要 CTA 做成滿版寬度並放在畫面底部拇指熱區(表單則放欄位之後、彈窗關閉 X 放右上)，不要放左上或頂端，依 Fitts 法則目標越大越近越好點（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7694909352813137153 https://www.tiktok.com/@ux_snacks/photo/7692119566532611348 https://www.tiktok.com/@ux_snacks/photo/7680679374047218964
- [ ] 讓可點元素看起來可點：按鈕用有底色或邊框的樣式，連結用強調色加底線或箭頭(「閱讀更多」)，列表項右側加 > 箭頭，輸入框與滑桿外觀要暗示操作方式，使用者才不必試探（count=7）來源：https://www.tiktok.com/@ux_snacks/photo/7697324092831173908 https://www.tiktok.com/@ux_snacks/photo/7695729858596621589 https://www.tiktok.com/@ux_snacks/photo/7692515943309741333
- [ ] 圖示、勾選框、輸入欄、關閉 X 等小目標，可見大小可以小，但可點熱區至少 44x44 px（外圍加內距、整列可點、與鄰近按鈕拉開間距）；手指比游標粗，目標太小太擠會誤觸（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7680629124741762324 https://www.tiktok.com/@ux_snacks/photo/7676792054327971092 https://www.tiktok.com/@ux_snacks/photo/7649385855202626836
- [ ] 按鈕文字寫成具體的「動詞＋對象」（Send、Save Post、Create Account、捨棄／儲存、看示範），不要用 Submit、Yes/No、了解更多、點這裡；按鈕自己要能說明結果，不必回頭對照問題，也利於讀屏（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7680132064125013269 https://www.tiktok.com/@ux_snacks/photo/7649385855202626836 https://www.tiktok.com/@ux_snacks/photo/7645003197790096661
- [ ] 按鈕左右內距取上下內距的兩倍(x 與 2x)，避免文字貼邊顯得擁擠，也更好點（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7700609431247064340 https://www.tiktok.com/@ux_snacks/photo/7698677751850519829 https://www.tiktok.com/@ux_snacks/photo/7694909352813137153
- [ ] 主要操作按鈕要做大並放在拇指可及區或操作流程附近（內容結尾、螢幕下半部），避免又小又遠的角落目標；點擊時間取決於大小與距離（Fitts 定律）（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7679946926699187476 https://www.tiktok.com/@ux_snacks/photo/7701354092807064853 https://www.tiktok.com/@ux_snacks/photo/7635935970541587733
- [ ] 刪除、刪帳號等不可逆動作要加警示圖示、紅色危險按鈕，確認框標題寫出對象並說明無法復原，取消用框線按鈕，不要只寫「Are you sure?」配兩顆同色按鈕，給使用者回頭想的機會（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7699439685994761492 https://www.tiktok.com/@ux_snacks/photo/7699231798835842324 https://www.tiktok.com/@ux_snacks/photo/7700336444094647572
- [ ] 在設計系統定義固定的按鈕尺寸規格(如小 32/36、中 40/48、大 52/56，字級 14-17、圖示側內距與圖文間距固定)，主要 CTA 比次要動作大，觸控按鈕目標越大間距可越小，整頁才一致（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7697546544962227477 https://www.tiktok.com/@ux_snacks/photo/7692679028343459093 https://www.tiktok.com/@ux_snacks/photo/7698304343526624532
- [ ] 深色模式用柔和配色：背景約 #121212、文字約 #F2F2F2、面板用深灰而非純白大塊，品牌色只用在按鈕與標記，飽和色改淡色低飽和，避免刺眼與視覺震動（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7697947426509819157
- [ ] 建立主要（實心）、次要（淡底或外框）、第三級（幽靈／純文字）三級按鈕，以填色、外框、純文字遞減視覺權重；不要全用同樣的實心色塊，使用者才能一眼看出最該按哪個、哪裡可點（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7680527237476584724 https://www.tiktok.com/@ux_snacks/photo/7678679136566594836 https://www.tiktok.com/@ux_snacks/photo/7672637468809710869
- [ ] 按鈕陰影要克制：改用與按鈕同色系而非黑灰、不透明度壓在 40% 以下、縮到約按鈕 70% 寬並往下偏移（如 Y 24、Blur 50、Spread -12），像按鈕發出的光，不會暈髒四周也不搶過按鈕本身（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7635473262079724821
- [ ] 完整定義按鈕所有狀態(預設、hover、focus 外圈光暈、disabled 淡化)與變體(左圖示、右圖示、純圖示)，不要留給開發者猜，互動回饋才一致；Toggle 不單靠顏色，加 ON/OFF 文字（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7697546544962227477 https://www.tiktok.com/@ux_snacks/photo/7697239632827796757 https://www.tiktok.com/@ux_snacks/photo/7692277724454456597
- [ ] 登入主按鈕用與背景對比的實心填色、高度至少 44px，放在社群登入上方；Apple/Google 按鈕做成可辨識圖示、淺灰次要樣式，放在「OR」分隔線下，提供替代但不搶主角（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7700396546944290069 https://www.tiktok.com/@ux_snacks/photo/7683233572420865301
- [ ] 卡片內的購買等 CTA 放在使用者讀完資訊的終點(圖片、標題、價格之後的卡片底部，價格貼近按鈕)，不要塞在右上角或離決策資訊太遠，位置才準確（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7700609431247064340 https://www.tiktok.com/@ux_snacks/photo/7698406030874643718 https://www.tiktok.com/@ux_snacks/photo/7695670331163430164
- [ ] 列表列支援左滑手勢露出常用動作(提醒用藍、刪除用紅)，取代每列常駐的三點選單，少一次點擊並符合手機慣例（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7698406030874643718 https://www.tiktok.com/@ux_snacks/photo/7692515943309741333
- [ ] 非通用的圖示(封存、檢舉、分享、編輯)旁要加簡短文字標籤，只有關閉、搜尋這類通用圖示可單獨出現，圖示語意常有歧義，文字能消除猜測（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7699439685994761492 https://www.tiktok.com/@ux_snacks/photo/7696581567279271188 https://www.tiktok.com/@ux_snacks/photo/7683977546395962644
- [ ] 同一畫面只留一個主要行動按鈕，用飽和色填滿並寫清楚去向（Continue →），其餘降為低調灰階，不要並列兩個外觀相同的按鈕，讓決策成本降到最低（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7679475621600169237 https://www.tiktok.com/@ux_snacks/photo/7701419379027610900
- [ ] 按鈕尺寸與內距要有規則：水平內距約為垂直內距的兩倍、高度 40–64、圖示與文字間距 4–16，圖示所在側的內距縮小一些以達視覺平衡，圓形按鈕分 44/56/72 三級；各處一致且好點好讀（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7677553997699550485 https://www.tiktok.com/@ux_snacks/photo/7673418203053444372
- [ ] 完整定義按鈕狀態（預設、hover 加深、focus 外圈、停用降低對比）與各尺寸變體，不要只畫預設狀態讓開發者猜；並做成單一元件以屬性開關、寬高隨內容自適應，全站一致好維護（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7673418203053444372 https://www.tiktok.com/@ux_snacks/photo/7649012913520430357
- [ ] 同一排或同一頁的按鈕統一圓角、高度、填色邏輯與圖示風格，只在層級上做差異，使用者學一次就會（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7688082355981995285 https://www.tiktok.com/@ux_snacks/photo/7683977546395962644
- [ ] 卡片內長文預設只顯示前幾行，下方放「Read more」展開，保持卡片精簡，想看全文的人再主動展開（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7699835574584102164 https://www.tiktok.com/@ux_snacks/photo/7698406030874643718
- [ ] 手機上優先用原生觸控元件：是/否設定用開關或核取方塊(點一下立即生效)而非下拉選單，時間與日期選擇用滾輪式選擇器，操作更快也免學習（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7683512606316924181 https://www.tiktok.com/@ux_snacks/photo/7693701350831557908
- [ ] 選項要精簡：八個平行選項縮成約三個，標出推薦預設、相關選項分組、進階選項後置；選項越多決策越慢（Hick 定律）（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7679946926699187476 https://www.tiktok.com/@ux_snacks/photo/7674879822740475156
- [ ] 購買／主要 CTA 放在使用者讀完價格與描述之後的視線終點（卡片底部、整寬按鈕），不要放在標題旁的右上角離決策資訊很遠（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7678679136566594836 https://www.tiktok.com/@ux_snacks/photo/7671842348141137172
- [ ] 卡片說明文字保持純文字，不夾多個內嵌底線連結；互動只留給整張卡片或明確的按鈕，避免與按鈕搶注意力、增加認知負荷（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7679036931241561365 https://www.tiktok.com/@ux_snacks/photo/7639277188868590869
- [ ] 連結與按鈕外觀分開：連結用底線加藍色，避免被當成灰色停用文字；第三級動作用不加底線的純文字按鈕並維持同一套樣式，讓人憑外觀預測互動（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7701419379027610900 https://www.tiktok.com/@ux_snacks/photo/7673418203053444372
- [ ] 確認對話框的取消與確定外觀要有區別：取消用灰色次要樣式，破壞性動作用紅色並寫明動作（如「是，刪除」「不，保留」），降低誤按破壞性操作（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7701419379027610900 https://www.tiktok.com/@ux_snacks/photo/7703408729617747201
- [ ] 深色模式不要沿用淺色陰影(深底上看不見)，改用純黑陰影維持卡片與背景的層次（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7697947426509819157
- [ ] 提供明確的深色/淺色切換開關，不要強制套用深色，讓使用者依環境與偏好掌控（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7697947426509819157
- [ ] 全域主要動作(新增、撰寫)做成色彩飽和的圓形浮動按鈕(FAB)，與一般導覽項目區隔並放在好按的位置（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7682191311541194005
- [ ] 多選的興趣清單改用可切換的 chip(選中填主色)取代一長列核取方塊，多欄排列更省空間且點擊目標更大（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7694024391734218004
- [ ] 要求生物辨識授權時，同時給明確的「允許」與「暫時不要」兩個選項並說明用途，保留使用者選擇權，避免強迫同意（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7695358501278829845
- [ ] 按鈕圖示放在文字前面當掃讀線索，放後面只用來表示去向(登出、送出)，前置圖示先傳達用途利於快速掃描（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7688082355981995285
- [ ] 主要按鈕用單一純色，不要套流行的多色漸層，避免偏離品牌色且容易過時，保持簡單一致（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7689223310625770773
- [ ] 阻斷程度要和任務重要性相符：Modal 用於必須先完成或取消的打斷流程並附明確 Cancel 與主按鈕，Popover 點外面即可關閉，不要混用（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7679377729631931669
- [ ] 離線等獨立畫面的重試／離開按鈕撐滿寬度，只保留系統規範的左右邊距，更好點也不會顯得沒做完（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7673086475961142549
- [ ] 影片只在使用者預期看影片的產品才自動播放；有突然出聲或耗行動數據疑慮時改為點擊播放，避免干擾（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7647517951561600277
- [ ] 對好習慣去除阻力、對不良行為刻意加阻力：開始課程零阻力，中途退出才跳出確認並用主按鈕引導繼續（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7635846998964391189
- [ ] 避免用浮動 FAB 遮住清單最後一列；改成清單下方與列同寬的整列「+ 新增」並附文字標籤，主要動作進入內容流且比單一加號更明確（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7704007602325179669
- [ ] 想要可觸摸感時，用圓潤形狀、立體圖示、陰影與彈跳、選中卡片明顯邊框與漸層，讓介面看起來可觸碰、好玩（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701757724773715220
- [ ] 同一功能的元件（加減數量、購物車列、付款按鈕）用一致的外觀與色彩，使用者會自動把相似元素歸為一組，減少思考（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701511296604294420
- [ ] 按鈕不要大到像廣告橫幅或寫「點我」；縮成一般按鈕比例、文案具體，才會被認出是按鈕而不被跳過（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701419379027610900
- [ ] 在 CTA 按鈕內加圓形箭頭等視覺提示，引導視線從資訊自然流向動作，提高點擊意願（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701419379027610900
- [ ] 通知權限不要強迫一次開啟；讓用戶分時段（早／中／晚）選擇時間與開關，並在主按鈕旁放「稍後設定」，給控制權且可延後（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701149571639987476

## 表單

- [ ] placeholder 要放範例值或格式（如 Example@gmail.com、@帳號、XXXX XXXX XXXX），不要重複標籤或只寫「Enter Email」；淺灰示範字與深色使用者輸入要能分辨。因為範例直接告訴使用者期待的格式，重複標籤毫無資訊量（count=7）來源：https://www.tiktok.com/@ux_snacks/photo/7700609431247064340 https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7691160205970672902
- [ ] 欄位標籤要常駐在輸入框上方，不可只用 placeholder 當標籤；placeholder 只放範例格式（如 name@example.com）並用較淡灰色與已輸入的深色內容區隔，因為 placeholder 一輸入就消失、使用者回頭檢查會忘記欄位用途，且對輔助技術不友善（count=7）來源：https://www.tiktok.com/@ux_snacks/photo/7680132064125013269 https://www.tiktok.com/@ux_snacks/photo/7672637468809710869 https://www.tiktok.com/@ux_snacks/photo/7644980123204177173
- [ ] 每個欄位都要有常駐在輸入框上方的標籤，不可只靠 placeholder 當標籤。因為 placeholder 一輸入就消失，使用者會忘記要填什麼（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7700396546944290069 https://www.tiktok.com/@ux_snacks/photo/7697612849438313780 https://www.tiktok.com/@ux_snacks/photo/7683233572420865301
- [ ] 登入／註冊流程要完整檢查：標籤、忘記密碼（貼近密碼欄、字小但對比足夠）、同意勾選、主按鈕、註冊入口，並把 Google／Apple 等社群登入放在顯眼處（可置頂）、email 流程拆小步驟。因為步驟與打字越少，流失越低（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7700396546944290069 https://www.tiktok.com/@ux_snacks/photo/7698406030874643718 https://www.tiktok.com/@ux_snacks/photo/7696477402062408980
- [ ] 選項很多的清單（國家等）改成可打字即時過濾、同時保留捲動的 combobox，必要時自動補全並加粗已輸入字母。因為選項多時打字比捲動快，兩種方式並存照顧不同習慣（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7694909352813137153 https://www.tiktok.com/@ux_snacks/photo/7693701350831557908 https://www.tiktok.com/@ux_snacks/photo/7683512606316924181
- [ ] 標籤放在輸入框上方，所有欄位與按鈕沿同一條左邊線單欄直排，不要左右並排或兩兩並排造成 Z 字視線，送出按鈕可滿寬。因為單一垂直路徑掃讀與填寫最快、不易漏填（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7694909352813137153 https://www.tiktok.com/@ux_snacks/photo/7693701350831557908 https://www.tiktok.com/@ux_snacks/photo/7699130406125178133
- [ ] 驗證碼拆成一格一碼的方格（4 格），填一格自動跳下一格，可帶入簡訊碼，並附重新發送連結。因為輸入元件形狀對應資料形狀，一眼知道碼長，重寄給失敗者出路（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7695205287707364629 https://www.tiktok.com/@ux_snacks/photo/7694024391734218004 https://www.tiktok.com/@ux_snacks/photo/7681719998816996629
- [ ] 價格、預算這類範圍輸入改用雙把手滑桿，兩端標最小最大值並顯示目前數值，不要兩個空白輸入框。因為拖曳比打字快，也避免無效輸入（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7699835574584102164 https://www.tiktok.com/@ux_snacks/photo/7698406030874643718 https://www.tiktok.com/@ux_snacks/photo/7692515943309741333
- [ ] 「同意條款」這類單一是／否用核取方塊（或開關），不要用單選圓鈕；多選用核取方塊、互斥單選才用單選鈕。因為元件形狀本身就在告訴使用者能選幾個、能不能取消（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7697612849438313780 https://www.tiktok.com/@ux_snacks/photo/7694380975333149973
- [ ] 日期、電話欄位加輸入遮罩與格式範本（dd/mm/yyyy、(+___) __ ___ ___），自動帶出分隔。因為格式在輸入前就看得到，減少錯誤與重填（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7699835574584102164 https://www.tiktok.com/@ux_snacks/photo/7694909352813137153 https://www.tiktok.com/@ux_snacks/photo/7692974620378467636
- [ ] 刪減欄位：Email 不在 @ 處拆兩欄、姓名合成一欄、只問當下絕對必要的資料，其餘等使用者投入後再收集。因為欄位越少阻力越小、完成率越高（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7700609431247064340 https://www.tiktok.com/@ux_snacks/photo/7697612849438313780 https://www.tiktok.com/@ux_snacks/photo/7681719998816996629
- [ ] 日期與時間各用單一欄位（附日曆圖示）或手機的滾輪選擇器，不要拆成三個下拉；信用卡到期月年直接打字。因為打字比挑選快時，下拉只是多餘操作，欄位少填得快（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7700609431247064340 https://www.tiktok.com/@ux_snacks/photo/7698406030874643718 https://www.tiktok.com/@ux_snacks/photo/7680679374047218964
- [ ] 輸入時即時驗證：錯誤用紅框、警示圖示加一句具體的修正訊息（不只「Error」），正確用綠勾；密碼欄附顯示／隱藏、強度條與規則清單，符合即打勾。因為事先講規則、即時具體回饋能防錯並讓人知道怎麼改（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7699231798835842324 https://www.tiktok.com/@ux_snacks/photo/7695670331163430164 https://www.tiktok.com/@ux_snacks/photo/7684254071678668053
- [ ] 長表單用分組標題加間距或框線把相關欄位歸組（個人資料、帳單地址、變更密碼、安全性），標籤貼近各自欄位，因為接近性法則與 Miller 定律讓使用者更易掃讀、理解結構（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7674879822740475156 https://www.tiktok.com/@ux_snacks/photo/7672637468809710869 https://www.tiktok.com/@ux_snacks/photo/7701901669960879381
- [ ] 標籤緊貼自己的輸入框，欄位組之間拉大間距（例如標籤 6px、欄位組 16px、與按鈕 24px），不要全部等距。因為接近即關聯，間距本身就是資訊（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7698858356152356117 https://www.tiktok.com/@ux_snacks/photo/7692119566532611348 https://www.tiktok.com/@ux_snacks/photo/7682098775577414932
- [ ] 只有 2–4 個選項時直接用單選鈕或膠囊列攤開，不要藏進下拉選單。因為全部可見、省一次點擊也方便比較（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7694024391734218004 https://www.tiktok.com/@ux_snacks/photo/7693355481888345364 https://www.tiktok.com/@ux_snacks/photo/7683512606316924181
- [ ] 單選選項太多（七個以上）時只留常見的幾個再加「其他」，或合併相近區間。因為選項越少決策越快，「其他」兜底又不漏接長尾（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7699835574584102164 https://www.tiktok.com/@ux_snacks/photo/7694909352813137153 https://www.tiktok.com/@ux_snacks/photo/7696581567279271188
- [ ] 每個輸入框完整設計預設、已填、聚焦、錯誤、停用（含成功）等狀態，並用變體管理。因為使用者輸入過程會碰到每種狀態，缺一個就出現無回饋的斷點（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7695429070347144469 https://www.tiktok.com/@ux_snacks/photo/7694380975333149973 https://www.tiktok.com/@ux_snacks/photo/7681635741176171797
- [ ] 輸入框結構與尺寸定成固定規格：拆出標籤、前後圖示、提示文字，高度採固定階（約 36–56px），內距、圖示大小、間距用固定數值，做成單一元件。因為一致的規則讓產品內外觀統一、設計與開發好對照（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7695429070347144469 https://www.tiktok.com/@ux_snacks/photo/7681635741176171797
- [ ] 長表單依關聯分組（個人、地址、工作）並附組標題，相關欄位（到期日與 CVV）可並排。因為人腦一次處理量有限（Miller），分組更好記好填（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7694529429711686933 https://www.tiktok.com/@ux_snacks/photo/7683608606293675285 https://www.tiktok.com/@ux_snacks/photo/7696405539340799253
- [ ] 能由系統承擔的就別丟給使用者：自動偵測位置、國家、區碼、幣別並以單一確認標籤呈現可修改；入門時收集偏好（一頁一題加進度條）據以預設。因為複雜度不會消失，應由系統承擔（Tesler）（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7694529429711686933 https://www.tiktok.com/@ux_snacks/photo/7692119566532611348 https://www.tiktok.com/@ux_snacks/photo/7700336444094647572
- [ ] 選項較多的單選／多選改用可選卡片或標籤膠囊，選中以邊框或填色標示，取代小圓鈕與一長排核取方塊。因為整張都是點擊範圍、選中狀態一目了然且更緊湊（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7697612849438313780 https://www.tiktok.com/@ux_snacks/photo/7694909352813137153 https://www.tiktok.com/@ux_snacks/photo/7683512606316924181
- [ ] 能由系統代勞的就別讓使用者輸入：用智慧預設、自動帶入、地址建議、已儲存付款，最後只留一鍵確認並註明可日後在設定修改，因為複雜度不會消失（Tesler 定律），應由產品承擔（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7679946926699187476 https://www.tiktok.com/@ux_snacks/photo/7674879822740475156 https://www.tiktok.com/@ux_snacks/photo/7702138038981233941
- [ ] 表單一律排成單欄由上而下，不要把姓/名、信箱/密碼並排成雙欄（僅到期日與 CVV、城市與郵遞區號這類短且相關的欄位可並排），因為單一閱讀路徑更快、較不漏填，窄螢幕也不易擠壞（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7677553997699550485 https://www.tiktok.com/@ux_snacks/photo/7636292626140040469 https://www.tiktok.com/@ux_snacks/photo/7701901669960879381
- [ ] 單選用 radio、可複選用 checkbox，不要混用，也不要把只有兩三個選項的單選做成下拉而應全部攤開，因為控制項形狀就暗示選擇規則，攤開可省一次點擊並方便比較（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7680679374047218964 https://www.tiktok.com/@ux_snacks/photo/7647517951561600277
- [ ] 長表單拆成多步驟，每步約三個欄位，頂端顯示進度條或「1/5」，保留返回與 Skip／Next。因為每步都顯得可完成，進度可見維持動力（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7681719998816996629 https://www.tiktok.com/@ux_snacks/photo/7680679374047218964
- [ ] 搜尋框 placeholder 寫出可搜範圍（歌手、專輯、歌曲…），不要只寫「Search」。因為順便教使用者搜尋範圍，減少試錯（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7693701350831557908 https://www.tiktok.com/@ux_snacks/photo/7680679374047218964
- [ ] 輸入欄用有邊框或底色的方框，不要只有底線。因為方框清楚界定可輸入與可點擊的範圍（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7694909352813137153 https://www.tiktok.com/@ux_snacks/photo/7694024391734218004
- [ ] 手機輸入框與按鈕至少 44px 高（桌面 36px），欄位間距一致約 16px，並依欄位彈出對應鍵盤（數字、Email）。因為足夠觸控面積避免誤點，對應鍵盤省去切換（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7683233572420865301 https://www.tiktok.com/@ux_snacks/photo/7681719998816996629
- [ ] 登入頁欄位降到最少，把社群或一鍵登入放最上方並用「或」分隔後再接帳密欄位，主按鈕用強烈色塊，其他方式用外框次要按鈕，清楚顯示錯誤與狀態，因為驗證只是障礙，越短越清楚流失越少（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7679772810935389461 https://www.tiktok.com/@ux_snacks/photo/7678679136566594836
- [ ] 日期、時間、電子郵件別拆成多個下拉或多格（日/月/年、時/分/AM-PM、帳號@網域），改為單一欄位（日期附日曆圖示），因為欄位與點擊越少負擔越低，也方便整串貼上（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7678679136566594836 https://www.tiktok.com/@ux_snacks/photo/7672637468809710869
- [ ] 帶價格或描述的選項（如儲存容量）改成卡片式，選中卡片用強調框線標示；單選與核取控制項要放大、整列可點並有懸停底色，因為點擊範圍大、資訊並列清楚、選中狀態明顯（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7672637468809710869 https://www.tiktok.com/@ux_snacks/photo/7701419379027610900
- [ ] 條件很多的篩選收進底部面板（bottom sheet），需要時才展開。因為篩選是輔助動作，收起來保留主內容空間又不必換頁（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7695358501278829845
- [ ] 密碼規則（長度、大小寫、數字、特殊字元）要在欄位下方事先列出，並可逐條打勾顯示達成，不要送出後才拒絕，因為使用者不該靠試錯猜規則（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7636292626140040469
- [ ] 驗證失敗時標籤、外框、訊息一起變紅並加驚嘆號圖示，不只靠顏色，因為多重一致的視覺訊號讓錯誤立刻被看見且色盲也能辨識（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7680132064125013269
- [ ] 錯誤訊息要直接寫出規則與下一步（如「密碼需含大寫與小寫字母」），不要只說「密碼無效」，因為指出怎麼修比責怪使用者更有用（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7645003197790096661
- [ ] 依欄位類型叫出對應鍵盤（電話用數字鍵盤、Email 用含 @ 鍵盤、姓名自動大寫），並搭配自動完成，因為對的鍵盤減少切換與輸入錯誤（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7644980123204177173
- [ ] 有格式要求的欄位（日期等）要明示格式如 DD/MM/YYYY 並可用遮罩或自動帶區碼輔助，因為避免輸入錯誤與重打（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7644980123204177173
- [ ] 預設所有欄位為必填，只在選填欄位標「(Optional)」，拿掉紅星號與「* 必填」圖例，因為多數欄位必填，只標例外更乾淨（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7677553997699550485
- [ ] 二選一的設定用 Toggle 開關，開啟時填色加 ON、關閉時灰色加 OFF，因為開關像電燈狀態直觀，顏色加文字雙重標示不易誤判（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7679377729631931669
- [ ] 短表單單頁完成；長或複雜表單拆成多頁、每頁一個問題並附進度條與上下一步（可略過），因為把負擔切成小段降低放棄率，而短表單硬拆反而多餘（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7647517951561600277
- [ ] 付款等表單的標籤放輸入框上方，所有欄位與按鈕拉成同一欄寬對齊，到期日與 CVV 並排，並提供關閉 X，因為一致對齊線讓視線沿單一垂直軸往下填完（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7671842348141137172
- [ ] 一長串可捲動的選項縮減為少數幾個單選項，每項為獨立列並帶明確選取圓點，因為選項越多決策越慢（希克定律）（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701354092807064853
- [ ] 開放式空白題改為提供具體目標讓人點選，選中項用亮色填滿加勾，並保留進度條與略過，因為選比寫容易且給使用者掌控感（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701149571639987476

## 資訊密度與文案

- [ ] 按鈕文字不要用 Submit／Done／Buy／Cart／Basket 這類泛稱或名詞，改成動詞加受詞並寫出結果（Subscribe、Send、Add to Cart、Complete Payment）；為什麼：使用者不用猜按下去會發生什麼，也比較敢點（count=11）來源：https://www.tiktok.com/@ux_snacks/photo/7698406030874643718 https://www.tiktok.com/@ux_snacks/photo/7692515943309741333 https://www.tiktok.com/@ux_snacks/photo/7673418203053444372
- [ ] 長文字預設只顯示前幾行（約 2–4 行）加「Read More」展開，商品說明可收進可展開清單；為什麼：限制捲動量，先看摘要再決定要不要讀全文，卡片的主按鈕也不會被擠出畫面（count=7）來源：https://www.tiktok.com/@ux_snacks/photo/7700609431247064340 https://www.tiktok.com/@ux_snacks/photo/7679036931241561365 https://www.tiktok.com/@ux_snacks/photo/7682098775577414932
- [ ] 確認對話框的按鈕不要寫 Yes／No，寫成具體後果（「是，刪除」「否，保留」、Save Post、Decline／Allow）；為什麼：按鈕自己說明後果，不必回頭讀問題，破壞性操作更不易誤按（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7697612849438313780 https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7684254071678668053
- [ ] 每個畫面只留主功能：一個主視覺、少量元素、一個實心主要按鈕，其餘留白或做成次要樣式，卡片（天氣、錢包、個人檔案）只放一眼要知道的資訊；為什麼：元素越少，主要行動越突出，使用者一眼知道下一步（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7694819509831519494 https://www.tiktok.com/@ux_snacks/photo/7695205287707364629 https://www.tiktok.com/@ux_snacks/photo/7696125106615045428
- [ ] 文案精簡成短句，關鍵字放句首、用主動語態與肯定句（「登入後留言」、「我想保留訂閱」，避免雙重否定）、數字用阿拉伯數字；為什麼：掃讀者只看開頭，少繞一圈就降低誤按與閱讀負擔（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7693063544555998485
- [ ] 極簡不能犧牲可理解性：清單項目寫完整標籤（Episode 1 而非 #1），下載列補上檔案大小、進度百分比與取消鈕；為什麼：標籤要自帶語意，使用者才能預期等待並掌控流程（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7680679374047218964 https://www.tiktok.com/@ux_snacks/photo/7673086475961142549 https://www.tiktok.com/@ux_snacks/photo/7649385855202626836
- [ ] 狀態文字用人話而非資料庫欄位（「Only 3 left」取代「In Stock:3」）；為什麼：口語句子更易掃讀，還能帶出稀少感（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7695670331163430164 https://www.tiktok.com/@ux_snacks/photo/7683882639027309844 https://www.tiktok.com/@ux_snacks/photo/7671842348141137172
- [ ] 每個畫面先問「主要功能是什麼」，只留一個主視覺、一個輔助元素加一個 CTA；清單列只留「做什麼、何時」兩行，次要資訊（說明、標籤、頭像）移到詳情頁，天氣類資訊只留核心數值，同時強調的項目控制在約七個內（米勒定律）。因為內容精簡後主要動作才不會被淹沒，也減輕工作記憶負擔。（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7645219450333220116 https://www.tiktok.com/@ux_snacks/photo/7704007602325179669 https://www.tiktok.com/@ux_snacks/photo/7701071982284295445
- [ ] 長設定頁或資訊群拆成小群組，各有標題與間距，每組約三項（概覽／重點／範例等短區塊）；為什麼：工作記憶只能同時處理約 7 項（Miller 定律），分塊才好理解（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7691392141259590933 https://www.tiktok.com/@ux_snacks/photo/7679946926699187476 https://www.tiktok.com/@ux_snacks/photo/7674879822740475156
- [ ] 連結與按鈕標籤避免「了解更多」「點這裡」「Info」，寫出目的地（看示範、Learn more 加主題），且連結與按鈕外觀要明顯不同；為什麼：點擊前就能預期結果（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7693063544555998485 https://www.tiktok.com/@ux_snacks/photo/7683977546395962644 https://www.tiktok.com/@ux_snacks/photo/7697546544962227477
- [ ] 作品集與自我介紹不要只放漂亮成品圖或「提升使用者體驗」口號：改成大字寫一句有焦點的定位，再依「問題 → before → after → 決策理由與取捨 → 成效」敘述，圖片只當輔助。因為看的人要判斷的是你的思考與判斷力，不是畫面好不好看。（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7647866884498410772 https://www.tiktok.com/@ux_snacks/photo/7644126800741780756
- [ ] 一次給的選項縮到約三個，並用實心按鈕強調推薦項、其餘為次要樣式（Hick 法則）；為什麼：選項越多決策越慢、摩擦越大（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7694529429711686933 https://www.tiktok.com/@ux_snacks/photo/7692119566532611348
- [ ] 方案或規格說明不要寫成一整段，拆成條列：小圖示、粗體名稱與價格、下一行一句規格；為什麼：結構化內容可掃讀，比較選項不用讀長段（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7695670331163430164 https://www.tiktok.com/@ux_snacks/photo/7671842348141137172
- [ ] 錯誤訊息要簡短並直接給正確範例（請用 yourname@example.com 格式），不要官腔描述系統為何拒絕；為什麼：使用者最快知道下一步怎麼修正（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7680132064125013269 https://www.tiktok.com/@ux_snacks/photo/7684254071678668053
- [ ] 設計稿儘早放真實或接近真實的文案，不要全用 lorem ipsum；為什麼：能提早暴露標題過長、換行、空資料等版面問題（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7697324092831173908 https://www.tiktok.com/@ux_snacks/photo/7680527237476584724
- [ ] 按鈕與提示文案寫成口語、像人說的話（「看起來不錯」「拍一張新的」），不用公文式「確認並繼續」；為什麼：降低機器感與距離感，也更易懂（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7694909352813137153 https://www.tiktok.com/@ux_snacks/photo/7693701350831557908
- [ ] 權限或通知提示的標題寫具體利益（Get instant payment notifications!）並用白話說明價值，主要按鈕寫成使用者得到的好處；為什麼：說出使用者得到什麼，比說出系統做什麼更能促成點擊（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7698677751850519829 https://www.tiktok.com/@ux_snacks/photo/7694909352813137153
- [ ] 專業術語旁放小「i」圖示，點擊或懸停才彈出一兩句白話說明；設定項則用短標籤加圖示，再補一行情境說明；為什麼：需要時才給資訊，畫面保持乾淨、不必猜測（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7699231798835842324 https://www.tiktok.com/@ux_snacks/photo/7700336444094647572
- [ ] 列表主標題用 14–15pt，描述用 12–13pt 並稍淡；選單項目意思明確時省略動詞只留名詞（新視窗、下載）；為什麼：收緊字級與字數，清單清楚又不壓迫（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7698304343526624532 https://www.tiktok.com/@ux_snacks/photo/7694909352813137153
- [ ] 並列選項過多時收斂分組：十六個分類磚改成四個大分類的清單列並帶箭頭進下一層；少量選項不要塞下拉選單，直接用單選按鈕攤開並刪掉含糊選項。因為選項越多決策越慢（希克定律），攤開少量選項選擇更快。（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7701901669960879381 https://www.tiktok.com/@ux_snacks/photo/7635935970541587733
- [ ] 文案句子要短且重點在句首：把「必須先登入才能寫留言」縮成「登入以留言」，關鍵動詞與受詞放前兩個字、客套話移句尾。因為使用者多半只掃讀開頭幾個字，短句更快讀完。（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7645003197790096661
- [ ] FAQ、條款等長內容用手風琴折疊，一次只展開當前項目並以箭頭表示狀態；為什麼：按需看細節而不弄亂畫面（count=1）（fankeel 註：FAQ 不照「一次只開一項」，可同時開多題；一步接一步的流程才單開，依 designmotionhq p-62#3）來源：https://www.tiktok.com/@ux_snacks/photo/7679377729631931669
- [ ] 通知清單依「今天／較早」分組，以已讀未讀點標示輕重，文字簡短且不阻擋主要操作；為什麼：通知價值在於快速分辨輕重並行動，而非增加干擾（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7679772810935389461
- [ ] 引導流程一頁一個問題並顯示進度（如 1/6），先傳達核心價值；為什麼：步驟輕量且可預期，使用者才會完成（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7696477402062408980
- [ ] 資料自明時去掉「欄位名：值」的標籤（姓名大字、職稱灰字、信箱用連結色）；資料密集的規格頁則加粗標籤；為什麼：標籤在自明時是雜訊，需要找項目時才要突出（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7683882639027309844
- [ ] 搜尋框的 placeholder 寫出可搜範圍（Artists, Albums, Songs...），不要只寫 Search；為什麼：使用者知道能搜哪些內容（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7694024391734218004
- [ ] 取消訂閱等離開流程用同理語氣說明後果並邀請簡短回饋，不要用羞辱話術；為什麼：尊重使用者決定，保留好感與回饋（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7696405539340799253
- [ ] 可把表情符號、小頭像或圖示直接嵌入長段文案句中，增加個性與節奏；為什麼：表情符號已是文字的一部分，讓互動更有溫度（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7696125106615045428
- [ ] 小空間內只放有用的數字並淡化次要部分（如餘額小數點後），主要動作一個按鈕；為什麼：資訊密度高的卡片靠層次讓重點先被看到（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7684051840769461524
- [ ] 文案避免被動語態，改主動句（「你可以編輯此文件」「我們已更新你的帳號」）。因為主動句更短、更直接，也清楚是誰做了什麼。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7645003197790096661
- [ ] 文案禁用雙重否定（「我不想取消訂閱」），改成直白說法（「我不想保留訂閱」）。因為雙重否定增加理解負擔，確認操作時易誤點。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7645003197790096661
- [ ] 檢查介系詞是否貼切，如「同步到多個平台」改成「跨多個平台同步」。因為用字精確才能準確傳達功能的實際行為。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7645003197790096661
- [ ] 卡片只放標題加兩三行摘要，讓人剛好能決定是否點進去，不要塞整段描述。因為卡片是內容的預覽入口，不是內容本身。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7639277188868590869
- [ ] 資料區塊頂端先給一句結論摘要（如「Sunny spells until 3 pm」），再縮減格數（八格改六格）、放大字級、時間用小寫 10 am。因為先給結論再給資料，掃讀更快。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7703641649527770388
- [ ] 按鈕文案寫明點擊後會發生什麼（「建立帳號」而非「下一步」「OK」），並使用主色而非灰色。因為標籤要直接說出結果，避免含糊。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701419379027610900
- [ ] 自我介紹或落地區塊下方放明確的主要按鈕（Copy email）與次要按鈕（Connect with me）。因為清楚的下一步降低聯絡成本。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7647866884498410772
- [ ] 移除解釋顯而易見事物的問號與提示氣泡；真的需要說明就直接放欄位下方。因為多餘提示造成干擾並多一次點擊。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701419379027610900
- [ ] 優先優化使用者最常用的 20% 功能與流程，不要每個功能平均用力（帕雷托原則）。因為約八成成果來自兩成行為，集中資源效益最大。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7702138038981233941
- [ ] 開場輪播用使用者熟悉的情境當標題（如「解讀曖昧訊息」）搭配插畫，而非抽象功能名。因為從認得的情境切入，註冊價值才具體。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701149571639987476
- [ ] 設定流程用口語文案，並把先前輸入的名字帶入下一題。因為像連貫對話比填表更有溫度。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701149571639987476
- [ ] 免費試用用時間軸寫清楚（今天解鎖、第 6 天提醒、第 7 天收費），價格與計費條款貼近行動按鈕。因為講明何時扣款，才能建立信任。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701149571639987476
- [ ] 全流程對同一個優惠使用一致說法，不要試用頁寫扣款日、下一頁又稱「完全免費」。因為前後矛盾讓人不確定會不會被收費。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701149571639987476
- [ ] 召回通知用角色口吻加幽默，催促強度隨時間逐步升高，避免生硬施壓。因為俏皮的壓力能製造緊迫感又不冒犯。（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7635846998964391189

## 狀態回饋

- [ ] 載入內容時用骨架畫面（灰色佔位塊預先畫出頭像、圖片、文字行的版型）取代單一置中的轉圈圈；骨架預告結構，等待感較短，內容出現時版面也不會跳動（count=13）來源：https://www.tiktok.com/@ux_snacks/photo/7699835574584102164 https://www.tiktok.com/@ux_snacks/photo/7693701350831557908 https://www.tiktok.com/@ux_snacks/photo/7692515943309741333
- [ ] 表單錯誤訊息放在出錯欄位正下方，並把該欄位邊框標紅（可加警示圖示），不要集中堆在按鈕下或表單頂端；錯誤貼近出處，使用者不必自己對照（count=11）來源：https://www.tiktok.com/@ux_snacks/photo/7697612849438313780 https://www.tiktok.com/@ux_snacks/photo/7672637468809710869 https://www.tiktok.com/@ux_snacks/photo/7682098775577414932
- [ ] 使用者觸發動作（儲存、送出、下單）後立即顯示載入狀態與具體動詞文字（「儲存中…」「Placing order...」），完成再給成功確認（綠色「已儲存」、Message sent!），載入中擋掉重複點擊；快速回應避免誤以為壞掉或重複下單（count=10）來源：https://www.tiktok.com/@ux_snacks/photo/7699439685994761492 https://www.tiktok.com/@ux_snacks/photo/7679946926699187476 https://www.tiktok.com/@ux_snacks/photo/7692119566532611348
- [ ] 錯誤訊息要寫出具體原因與修正方式（例如「至少 8 個字元，包含數字與大寫」、「請輸入有效的電子郵件」），不要只寫 Invalid、Error 或「出了點問題」；訊息是幫人修正，不是責備（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7699835574584102164 https://www.tiktok.com/@ux_snacks/photo/7698677751850519829 https://www.tiktok.com/@ux_snacks/photo/7644980123204177173
- [ ] 多步驟流程（註冊、引導、付款）顯示步驟進度條與「Step 1 of 4」或百分比，已完成打勾、目前高亮、未完成灰或醒目；看得見位置與剩餘，降低不確定並促使人完成（蔡格尼效應）（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7700609431247064340 https://www.tiktok.com/@ux_snacks/photo/7695670331163430164 https://www.tiktok.com/@ux_snacks/photo/7701354092807064853
- [ ] 長時間等待（上傳、同步、分析）要說明正在做什麼，並附進度條、百分比、剩餘時間或「第 12/18 個」計數與「請勿關閉視窗」，不要只寫 Please wait；有脈絡與進度的等待感覺較短、較有信任（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7673810897445391637 https://www.tiktok.com/@ux_snacks/photo/7680132064125013269 https://www.tiktok.com/@ux_snacks/photo/7703408729617747201
- [ ] 流程結尾與關鍵時刻（付款完成、預約、完成頁）做出清楚的完成畫面：大勾勾或插圖、明確成功文字、預計到貨等資訊與下一步按鈕，不要只丟一串編號或一個「關閉」；人憑高峰與結尾評價整段體驗（峰終定律）（count=7）來源：https://www.tiktok.com/@ux_snacks/photo/7694529429711686933 https://www.tiktok.com/@ux_snacks/photo/7692119566532611348 https://www.tiktok.com/@ux_snacks/photo/7694909352813137153
- [ ] 按鈕與可互動元件定義完整狀態（預設、懸停、按下、聚焦、停用、載入），各態差異明顯但不誇張；每次點擊都該得到回應，使用者才知道能不能點（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7699439685994761492 https://www.tiktok.com/@ux_snacks/photo/7692679028343459093 https://www.tiktok.com/@ux_snacks/photo/7688082355981995285
- [ ] 密碼等有規則的欄位在輸入或離開欄位時即時驗證，逐條列出規則並用綠勾/紅叉標示已符合與否，成功時給打勾確認；使用者能一次改對，不必等送出後才知道（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7693701350831557908 https://www.tiktok.com/@ux_snacks/photo/7680679374047218964 https://www.tiktok.com/@ux_snacks/photo/7681719998816996629
- [ ] 非必要的回饋（評分、意見）改成頁面底部內嵌的一列（標題加星星），不要用遮罩彈窗蓋住內容；內嵌不打斷閱讀，使用者負擔低（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7700609431247064340 https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7691160205970672902
- [ ] 清單中被選取的項目要整列填上主色底並文字反白，不要只多一個小勾；大面積對比讓選取狀態一眼可見、確認操作已生效（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7692854752559795476 https://www.tiktok.com/@ux_snacks/photo/7649385855202626836 https://www.tiktok.com/@ux_snacks/photo/7703408729617747201
- [ ] 系統訊息與提示統一色彩語意：綠成功、紅錯誤、黃橘警告或待決定，搭配淺底色提示條；表單欄位紅框表錯誤、綠框表成功、停用灰化；使用者不必讀字就能先判斷狀況（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7682746517559463189 https://www.tiktok.com/@ux_snacks/photo/7641515827375770900 https://www.tiktok.com/@ux_snacks/photo/7691061998326467860
- [ ] 表單欄位的預設、聚焦、錯誤三態要明顯區分（淺灰描邊、2px 品牌色聚焦框加游標、紅框加下方紅字），已填內容用深色字；使用者隨時知道自己在哪一格、哪裡出錯（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7644980123204177173 https://www.tiktok.com/@ux_snacks/photo/7691061998326467860 https://www.tiktok.com/@ux_snacks/photo/7671842348141137172
- [ ] 操作後用輕量不打斷的 snackbar 或可關閉的 toast 回報結果（「已封存」），需要時附 Undo 或一個明確動作（Try again、送出回報），數秒後自動淡出；使用者安心且保有退路（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7698083054786497813 https://www.tiktok.com/@ux_snacks/photo/7694380975333149973 https://www.tiktok.com/@ux_snacks/photo/7692277724454456597
- [ ] 行程類資訊（航班）用軌跡與當前位置、抵達倒數視覺化進度，起訖時間兩側對稱，不要只列文字時間；簡單指示器讓進度一目了然、減少反覆查詢（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7695205287707364629 https://www.tiktok.com/@ux_snacks/photo/7684051840769461524 https://www.tiktok.com/@ux_snacks/photo/7701071982284295445
- [ ] 進度指示依情境選型：時長已知用進度條並顯示完成百分比，時長不確定用 spinner，不要畫不可靠的假進度條；假精確會讓使用者失去信任（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7647517951561600277 https://www.tiktok.com/@ux_snacks/photo/7694380975333149973
- [ ] 進度要同時用圖形與文字說明（進度條上方加「Downloading」與百分比），讓狀態不被猜；點數類進度加百分比進度條，凸顯離目標多近以推動完成（目標梯度效應）（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7680679374047218964 https://www.tiktok.com/@ux_snacks/photo/7691392141259590933
- [ ] 步驟指示器（Stepper）用已完成（綠勾）、進行中（實心）、待辦（灰）三態區分，圓環進度可刻意停在七到八成留缺口；讓人看出現在在哪並想把它做完（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7692277724454456597 https://www.tiktok.com/@ux_snacks/photo/7635846998964391189
- [ ] 答對或完成時立刻給正向回饋（綠勾、插畫、鼓勵短句、音效），個人檔案用彩色徽章呈現成就並保留「View all」入口；即時獎勵與成就感提升回訪動機（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7635846998964391189 https://www.tiktok.com/@ux_snacks/photo/7695800560804465940
- [ ] 搜尋無結果或出錯畫面要有插圖、明確標題、建議（檢查拼字、換關鍵字），並給主要鈕「重新搜尋」與次要鈕「瀏覽熱門主題」；把錯誤變成引導，使用者有下一步不流失（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7699231798835842324
- [ ] 密碼欄位在右側加眼睛圖示可切換明文與遮蔽，並隨狀態換成斜線眼睛；讓使用者自行確認輸入，減少打錯重來（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7683233572420865301
- [ ] 深色介面的 hover、focus、active 狀態要加大差異（發光、色彩漸層加亮、邊框、箭頭位移）；暗底讓細微明暗難辨，需加強回饋（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7636294218264202517
- [ ] 不要用阻擋式浮動提示（Something went wrong）蓋住欄位標籤；改在出錯欄位下方用小字（12-14px）說明原因並同步標紅邊框（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7636292626140040469
- [ ] 圖示上用彩色小圓點或數字徽章提示待處理的新通知，動作按鈕位置統一靠右；固定位置易找，小徽章最省空間（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7676792054327971092

## 導覽

- [ ] 多步驟流程（結帳、設定、任務）頂部放步驟條：已完成打勾、目前步驟高亮、未到灰色，附步驟名稱或「Step 1 of 4」，底部配「返回」次要與「繼續」主要按鈕；因為使用者要知道位置與剩餘量，才不會焦慮放棄（count=9）來源：https://www.tiktok.com/@ux_snacks/photo/7699231798835842324 https://www.tiktok.com/@ux_snacks/photo/7698406030874643718 https://www.tiktok.com/@ux_snacks/photo/7679377729631931669
- [ ] 導覽與選單項目一律圖示搭配文字標籤（僅首頁、搜尋、個人等通用項目可只留圖示）；因為圖示給辨識錨點、標籤消除歧義，需要教人認圖示就該加字（count=9）來源：https://www.tiktok.com/@ux_snacks/photo/7698677751850519829 https://www.tiktok.com/@ux_snacks/photo/7683122125192023317 https://www.tiktok.com/@ux_snacks/photo/7647517951561600277
- [ ] 沿用通用慣例圖示與版型（漢堡=選單、放大鏡=搜尋、愛心=收藏、購物車、底部分頁列、商品頁左圖右資訊），不要自創圖示或導覽；因為使用者的習慣來自其他產品（Jakob 定律），自創就得重學（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7692119566532611348 https://www.tiktok.com/@ux_snacks/photo/7694529429711686933 https://www.tiktok.com/@ux_snacks/photo/7679946926699187476
- [ ] 目前所在分頁要有明確狀態：選中用實心圖示加深色或強調色文字（可加淡底膠囊），未選中用灰色線條圖示，且「只有選中者實心」不要隨意混用實心與線條；因為對比與規則讓位置一目了然（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7698474296313711892 https://www.tiktok.com/@ux_snacks/photo/7689285493439122709 https://www.tiktok.com/@ux_snacks/photo/7682191311541194005
- [ ] 設定與帳號頁依性質分組並加小標題，常用在前、進階在後（漸進式揭露），超過六到八項加搜尋列，重要設定別埋太深；因為分類與搜尋縮短找設定的時間（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7700336444094647572 https://www.tiktok.com/@ux_snacks/photo/7696477402062408980 https://www.tiktok.com/@ux_snacks/photo/7679772810935389461
- [ ] 依平台選對主導覽：手機 App 用底部分頁列、桌面應用用可收合成純圖示的側邊欄、網站用頂部水平列加下拉、行動網頁次要項收進漢堡選單；不要同時並用兩套導覽或重複入口；因為單一慣用模式不用猜路徑（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7700703175543655701 https://www.tiktok.com/@ux_snacks/photo/7682482437372382485 https://www.tiktok.com/@ux_snacks/photo/7680629124741762324
- [ ] 底部導覽限制在 3–5 個分頁，次要功能（設定、通知）移走或併入「More」；因為項目少才夠大、好點、好記（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7699835574584102164 https://www.tiktok.com/@ux_snacks/photo/7696581567279271188 https://www.tiktok.com/@ux_snacks/photo/7680629124741762324
- [ ] Logo 放左上角，導覽項目與它同列靠右，不要置中佔兩層；因為左上是使用者預期的品牌與回首頁位置，也省垂直空間（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7697612849438313780 https://www.tiktok.com/@ux_snacks/photo/7672637468809710869
- [ ] 同頁切換並列內容用 Tabs、篩選標籤或分段控制（互斥單軸用 segmented control），長內容用 Accordion 收合，Modal 只用於需保留背景脈絡的小任務、龐大流程用新頁面；因為不跳頁、單屏資訊少、脈絡不中斷（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7700703175543655701 https://www.tiktok.com/@ux_snacks/photo/7692277724454456597 https://www.tiktok.com/@ux_snacks/photo/7704007602325179669
- [ ] 主要動作（新增、上傳、交易）做成突出的圓形主按鈕（置中或在導覽列旁，可為浮動膠囊導覽），沒有主動作的 App 只放 3–4 個分頁；並依產品類型客製底部導覽；因為最常用動作要比分頁更突出且拇指易達（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7689285493439122709 https://www.tiktok.com/@ux_snacks/photo/7682191311541194005 https://www.tiktok.com/@ux_snacks/photo/7643035371193896212
- [ ] 深層頁面用麵包屑顯示路徑並可點回上層；因為看得到位置就不會迷路（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7694380975333149973 https://www.tiktok.com/@ux_snacks/photo/7647517951561600277 https://www.tiktok.com/@ux_snacks/photo/7700204938223291669
- [ ] 登入頁按鈕層級對應慣例：Login 為主按鈕、Sign Up 為外框次要、Forgot password 為底線連結；社群登入以「OR」分隔且視覺權重較低；登入與註冊切換時保留已填 Email；因為降低輸入摩擦且不重學（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7683608606293675285 https://www.tiktok.com/@ux_snacks/photo/7683233572420865301
- [ ] 導覽標籤改成一個詞的短標籤（Home、Search、Profile），不寫長句；因為短標籤好掃讀、不換行、寬度一致（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7699835574584102164 https://www.tiktok.com/@ux_snacks/photo/7696581567279271188
- [ ] 導覽列只留 4–6 項，用膠囊底標示目前頁，右側僅一顆實心 CTA，登入等用描邊或文字；因為位置與主要行動才不被其他連結稀釋（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7693634585183374613 https://www.tiktok.com/@ux_snacks/photo/7692609539341831445
- [ ] 引導頁在「下一步」旁加次要樣式的「略過」；因為給熟手出口，保有控制感（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7693701350831557908 https://www.tiktok.com/@ux_snacks/photo/7680679374047218964
- [ ] 輪播指示改用可點的文字標籤列並以底線標示目前項，取代小圓點；因為標籤預告內容且點擊範圍大（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7677553997699550485
- [ ] 最重要的項目放在導覽或清單的第一個與最後一個，次要放中間；因為首尾位置記憶最牢（系列位置效應）（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7692119566532611348 https://www.tiktok.com/@ux_snacks/photo/7702138038981233941
- [ ] 返回與關閉固定放左側，表單標題旁加返回箭頭且退回不丟已填內容；因為使用者要隨時有退路，符合左側先看的習慣（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7676792054327971092 https://www.tiktok.com/@ux_snacks/photo/7636292626140040469
- [ ] 搜尋框 placeholder 寫明可搜範圍（Books, Laptops and more...），輸入時顯示建議清單、前綴加粗、首項高亮；因為引導精準關鍵字並少打字（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7699231798835842324
- [ ] 首頁入口用 3x2 等大方格，每格一個線性圖示加一個詞，最後一格「更多」收納其餘；類別用可橫向切換的膠囊分類篩選；因為少量等大好辨識、其餘收納避免擁擠（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7695800560804465940
- [ ] 刪掉沒有加分的元素（多餘區塊標題、「see all」、冗餘導覽），先規劃使用流程與資訊架構（流程圖、線框、可點原型、樹狀分組）再上視覺；因為能提早發現結構問題並讓使用者專注（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7682396568963566868 https://www.tiktok.com/@ux_snacks/photo/7695729858596621589
- [ ] 小螢幕空間不足時把次要項收進「⋮」選單，漢堡圖示給容器或底色呈現可按外觀；因為保留常用項目，隱藏項仍只差一次點擊（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7676792054327971092 https://www.tiktok.com/@ux_snacks/photo/7700987804557479189
- [ ] 側邊欄與底部導覽訂固定規格（如展開 240／收合 88、邊距 16、項高 40、間距 12，iOS 底部列高 50、字 12、圖示 24），收合後圖示給 tooltip；因為一致尺寸好點好維護（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7700987804557479189
- [ ] 列表列右側加箭頭（chevron）暗示整列可點；因為給可點擊線索，不用猜（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7699130406125178133
- [ ] 底部分頁列上方留白為下方的兩倍（上 12–16px、下標籤後 8px）；因為抵消 iOS 手勢條造成的額外底部空間，視覺才平衡（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7699905308818148629

## 排版與字體

- [ ] 字級收斂成少數固定級距(先定基準字級與倍率或字級表,如內文 16、標題逐級加大),同類元素用同一尺寸;隨手設定的字級會讓層級雜亂（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7699061927799999764 https://www.tiktok.com/@ux_snacks/photo/7698406030874643718 https://www.tiktok.com/@ux_snacks/photo/7635474826743926036
- [ ] 全站只用一到兩種字體,層次靠字級與字重建立;混用襯線、無襯線、斜體與多種字重會顯得拼貼雜亂（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7697324092831173908 https://www.tiktok.com/@ux_snacks/photo/7680527237476584724 https://www.tiktok.com/@ux_snacks/photo/7646383704956226836
- [ ] 介面與內文改用簡潔耐讀的無襯線字體(Inter、Poppins、Helvetica 類),避免裝飾、等寬或花俏字體;易讀性優先於字體個性（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7694909352813137153 https://www.tiktok.com/@ux_snacks/photo/7693355481888345364 https://www.tiktok.com/@ux_snacks/photo/7645219450333220116
- [ ] 拉開主標、副標、內文、說明的字級、字重與顏色差距到明顯可見,內文用較淡的灰;差距只差一點會像失誤,也讓人不知先讀哪裡（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7698858356152356117 https://www.tiktok.com/@ux_snacks/photo/7646751229585919253 https://www.tiktok.com/@ux_snacks/photo/7641194180009544981
- [ ] 字重至少用 Regular,標題與按鈕文字加粗,內文色加深;細字加淡灰色在小螢幕與強光下難讀（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7692854752559795476 https://www.tiktok.com/@ux_snacks/photo/7649385855202626836 https://www.tiktok.com/@ux_snacks/photo/7677553997699550485
- [ ] 想要個性時,只把大標題換成有特色的字體(粗無襯線搭斜體襯線混排),內文維持易讀字體;預設字體讓畫面像通用範本（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7696043544787602709 https://www.tiktok.com/@ux_snacks/photo/7674584265711111444 https://www.tiktok.com/@ux_snacks/photo/7648246518058601749
- [ ] 手機字級定下限:內文約 14–16、說明 11–13、頁面標題 24–28(強調時才 34)、置中導覽標題 14–17;太小掃不完,太大壓迫（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7698304343526624532 https://www.tiktok.com/@ux_snacks/photo/7683122125192023317 https://www.tiktok.com/@ux_snacks/photo/7646751229585919253
- [ ] 巢狀圓角要同心:內層圓角 = 外層圓角減間距(如外 24、內 16),不要內外同值;否則轉角弧線間距不均（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7680679374047218964 https://www.tiktok.com/@ux_snacks/photo/7679036931241561365
- [ ] 內文使用預設字距,字距調整只留給大寫標籤等少數情境;亂加寬會讓閱讀變慢並佔更多寬度（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7697612849438313780 https://www.tiktok.com/@ux_snacks/photo/7672637468809710869 https://www.tiktok.com/@ux_snacks/photo/7648246518058601749
- [ ] 圖示掛在左側,標題與內文共用同一條左對齊線;文字左緣不齊時視線要來回跳,難以掃讀（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7699130406125178133 https://www.tiktok.com/@ux_snacks/photo/7697612849438313780 https://www.tiktok.com/@ux_snacks/photo/7691160205970672902
- [ ] placeholder 給範例格式或具體範圍(Example@gmail.com、Books, Laptops...),並用比輸入文字更淡的灰;重複標籤沒有資訊,同色會被誤認為已填的值（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7698021203839110420
- [ ] 多行文字(四行以上、卡片文字)改為靠左對齊,不要置中;固定左緣才好找換行起點（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7696581567279271188 https://www.tiktok.com/@ux_snacks/photo/7694751179481304321
- [ ] 不對稱圖形(播放鍵、鈴鐺)依視覺重心手動位移做光學對齊,不要只靠座標置中;判斷對齊的是眼睛（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7698474296313711892 https://www.tiktok.com/@ux_snacks/photo/7699513757159968021
- [ ] 間距採固定單位與固定垂直節奏(如全部 8px),同類元件外形與顏色一致;忽大忽小的間距使人焦躁並失去信心（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7699513757159968021 https://www.tiktok.com/@ux_snacks/photo/7679475621600169237
- [ ] 輔助文字(註腳、時間戳)縮小並用柔和色或白字透明度分級(重點約 87%、次要約 60%、停用約 38%);不要搶主內容（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7696205276692630804 https://www.tiktok.com/@ux_snacks/photo/7698304343526624532
- [ ] 按鈕文字用 Title Case,不要全大寫;大小寫混合的字形較好辨識,語氣也不像在喊（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7698021203839110420 https://www.tiktok.com/@ux_snacks/photo/7677553997699550485
- [ ] 分組靠留白或細線,不用粗線硬切;靠近的元素會被視為一組,留白比線條輕盈（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7698021203839110420
- [ ] 深色模式另行校正色彩:降低主色按鈕飽和度、調整色階,不要與淺色模式共用同一組顏色;同色在深底上顯得過亮刺眼（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7698021203839110420
- [ ] 用較長的真實內容測試卡片,標題限制行數並以刪節號截斷,長內文截行加「Read More」;版面要在最壞情況下仍成立（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7639277188868590869 https://www.tiktok.com/@ux_snacks/photo/7698021203839110420
- [ ] 表單與列表改為單欄由上而下全寬排列;雙欄會讓視線左右跳動、漏填並打斷捲動節奏（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7698021203839110420
- [ ] 行高調到適中、段落內緊密成塊、段落之間再留白,每行控制在約 40–75 字元;行高與行長失當會降低可讀性（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7646751229585919253
- [ ] 版面為掃描而設計:小標籤+大標題+兩小段短文,而非編號長句;使用者通常是掃讀而非細讀（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7671557265358441748
- [ ] 表單只在選填欄位標註(Optional),必填不加紅星號與說明;多數欄位必填,標示例外更簡潔（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7698021203839110420
- [ ] 按鈕水平內距取垂直內距的兩倍(Y 對 2Y);內距太小文字貼邊、擁擠且點擊區小（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7698021203839110420
- [ ] 輪播用文字標籤列(目前項目加底線)取代小圓點;有意義的標籤讓使用者預知內容並可直接跳轉（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7698021203839110420

## 數字與資料呈現

- [ ] 數值與標籤要拉開層級：數值放大加粗、標籤與單位縮小調淡灰，次要數字（如金額小數位）降色；因為使用者看卡片是為了數字，主次顛倒就抓不到重點（count=11）來源：https://www.tiktok.com/@ux_snacks/photo/7692974620378467636 https://www.tiktok.com/@ux_snacks/photo/7683882639027309844 https://www.tiktok.com/@ux_snacks/photo/7694909352813137153
- [ ] 孤立的大數字要補脈絡：旁邊加增減百分比徽章（綠升紅降）、進度環／進度條、占比環形圖或折線圖加期間切換；數字配上變化與比例才知道好壞與進度（count=11）來源：https://www.tiktok.com/@ux_snacks/photo/7695205287707364629 https://www.tiktok.com/@ux_snacks/photo/7684051840769461524 https://www.tiktok.com/@ux_snacks/photo/7701071982284295445
- [ ] 把關鍵成果或信任數據（用戶數、評分、成效百分比）放大成獨立數字卡，只配一行短標籤，成果先於過程；不要埋在段落裡，大數字加短標籤能被瞬間掃讀並帶來信任（count=6）來源：https://www.tiktok.com/@ux_snacks/photo/7692609539341831445 https://www.tiktok.com/@ux_snacks/photo/7647138376323190037 https://www.tiktok.com/@ux_snacks/photo/7647866884498410772
- [ ] 儀表板與小工具只放精選摘要：卡片精簡到少數高使用頻率指標、其餘退為次要，並附連到完整資料的入口；目的是快速掌握現況並決策，塞滿全部數據會淹沒主資訊（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7700204938223291669 https://www.tiktok.com/@ux_snacks/photo/7684051840769461524 https://www.tiktok.com/@ux_snacks/photo/7703641649527770388
- [ ] 數值型範圍輸入改用滑桿：價格區間用雙把手滑桿並顯示目前最小與最大值，單值用滑桿或數字輸入框（離散值加刻度），不要用下拉選單或分開打字；數值有大小順序，滑桿能同時看見區間全貌（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7694024391734218004 https://www.tiktok.com/@ux_snacks/photo/7683512606316924181
- [ ] 表格中需要比較的數字與貨幣依右緣對齊（日期等文字維持靠左）；右對齊讓個位、十位上下對齊，一眼比出大小（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7697239632827796757 https://www.tiktok.com/@ux_snacks/photo/7649012913520430357
- [ ] 趨勢圖加時間範圍分段切換（1d/1w/1m…）與拖曳顯示當點數值，變化用顏色膠囊標示；讓使用者能比較不同期間並快速判讀好壞（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7695800560804465940 https://www.tiktok.com/@ux_snacks/photo/7701071982284295445
- [ ] 「目前對目標」用視覺化呈現：分段長條或進度條標出已達成與剩餘（如 700/1000 標 70%），並在兩端標目前值與目標值；免去心算也鼓勵完成（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7695800560804465940 https://www.tiktok.com/@ux_snacks/photo/7680679374047218964
- [ ] 進度元件要回答「還剩多少、下一步是什麼」：用整數百分比圓環加主句，副句給可行動資訊（如 4 left today, next at 4:00 pm），去掉多餘小數與空洞鼓勵語（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7704007602325179669
- [ ] 依要回答的問題選圖表類型：關聯用散佈圖、比較用長條圖、組成用圓餅或堆疊、分布用直方圖；圖表類型要對應問題，不要隨手選（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7700204938223291669
- [ ] 環形或多系列圖表用同一色相的不同明度，圖例與清單用同色階對應，不要每圈一種鮮豔色；顏色應承載意義而非裝飾（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7638151877682629909
- [ ] 長串數字（卡號、代碼）每四位分組顯示，如 8392 7461 9572；分組降低短期記憶負擔，掃讀與回想更容易（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7692119566532611348
- [ ] 數量一律寫阿拉伯數字（4 images 而非 Four images）；數字比單字更容易在文字中被一眼抓到（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7645003197790096661
- [ ] 抽象的時間或長度用熟悉的錨點表達（2 分鐘閱讀、約一杯咖啡的時間、12 分鐘後抵達）；與親身經驗對照可免換算（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7673810897445391637
- [ ] 範圍型資料（如十日溫度）用區間條取代純文字數字，條上以漸層標出當日位置，列內只留縮寫、圖示、最低、最高；視覺化區間讓人一眼比較趨勢（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7703641649527770388
- [ ] 展示研究或案例時只呈現一個帶數據的洞察（如 8 人中 5 人靠截圖比較方案），不堆人物誌與旅程圖裝飾；讀者要看的是研究改變了什麼（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7675309920895405333
- [ ] 把個人數值（XP）接上每週排行榜與任務以製造同儕比較，提高持續使用；社交壓力讓單人活動變競賽（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7635846998964391189

## 空狀態與其他

- [ ] 空狀態不要只留空白或一句冷冰冰的文字：放一張友善插圖、一個標題、一行說明（這裡之後會出現什麼），再附一顆導向下一步的主要按鈕（如「去逛商品」「探索基金」「新增」），因為空狀態是引導使用者起步的機會而不是死路（count=8）來源：https://www.tiktok.com/@ux_snacks/photo/7699231798835842324 https://www.tiktok.com/@ux_snacks/photo/7698677751850519829 https://www.tiktok.com/@ux_snacks/photo/7679772810935389461
- [ ] 上傳區用虛線投放區加大上傳圖示與一行格式規格說明，上傳後在下方顯示檔案進度條與「取消／上傳」按鈕，因為簡單視覺搭配明確下一步能減少猶豫（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7695205287707364629 https://www.tiktok.com/@ux_snacks/photo/7684051840769461524 https://www.tiktok.com/@ux_snacks/photo/7701071982284295445
- [ ] 單一任務的設定或驗證頁用大量留白包住單一圖示（如 QR）、一句說明、驗證碼格與「重發」連結，聚焦唯一任務，因為留白能讓重要內容與下一步更好找（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7684051840769461524 https://www.tiktok.com/@ux_snacks/photo/7701071982284295445
- [ ] 搜尋無結果時保留並可清除使用者輸入的關鍵字，用插圖加「找不到」標題，說明文字高亮該關鍵字並提供建立新項目或相關入口，因為要說明原因並給出出路，使用者才不會卡死（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7695800560804465940 https://www.tiktok.com/@ux_snacks/photo/7694751179481304321
- [ ] 首頁依使用者狀態切換：沒資料時顯示帶行動按鈕的空狀態，有內容的回訪者則顯示專屬小工具與內容，因為一成不變的首頁無法引導下一步（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7696477402062408980
- [ ] 流程的結尾與里程碑要刻意設計：新手上手、清楚的確認與感謝頁、成功後有用的空狀態，因為人憑最強烈時刻與結尾評價整段體驗（峰終定律）（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7674879822740475156
- [ ] 長時間等待頁不要閒置：放可愛插圖、輕鬆文案、輪播圓點與「每日小提示」卡片，讓注意力有事可做，因為有事可做的等待感覺比較短（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7673810897445391637

## 其他

- [ ] 檢查整套圖示風格一致：統一線寬、轉角（全圓角或全尖角）、填滿方式（不混實心／雙色／外框）、視覺重量與複雜度，並全站只用同一套圖示庫與單一選中強調色；風格統一才像同一個系統、顯得專業（count=9）來源：https://www.tiktok.com/@ux_snacks/photo/7699061927799999764 https://www.tiktok.com/@ux_snacks/photo/7696947690243919125 https://www.tiktok.com/@ux_snacks/photo/7696848684805508372
- [ ] 圖示簡化到最少特徵（單一主體、一圖示一概念，如購物車只留車身加兩輪），不放多餘細節；圖示常以小尺寸顯示，細節越少越易辨識（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7696947690243919125 https://www.tiktok.com/@ux_snacks/photo/7680321505401638165 https://www.tiktok.com/@ux_snacks/photo/7701901669960879381
- [ ] 內容型圖片（尤其食物照）用明亮、構圖乾淨、完整呈現的高解析照片，並可疊「Weeknight dinner」這類情境標籤；低解析、昏暗、有雜訊的圖會直接拉低第一印象與信任（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7696043544787602709 https://www.tiktok.com/@ux_snacks/photo/7648246518058601749 https://www.tiktok.com/@ux_snacks/photo/7696405539340799253
- [ ] 建立設計系統時先定基礎值（色階、字級、4pt 間距、圓角陰影），再轉成 token、做少數核心元件、用途命名（button/primary）、不寫死色碼並指定負責人；元件用變體與 Auto layout 集中維護、限制數量，改一處全域更新、避免三個月後崩壞（count=5）來源：https://www.tiktok.com/@ux_snacks/photo/7693791277741083925 https://www.tiktok.com/@ux_snacks/photo/7697546544962227477 https://www.tiktok.com/@ux_snacks/photo/7692679028343459093
- [ ] 圖片與插圖要支撐文案、說明情境或決策，而不是裝飾（例如付帳單配信用卡與硬幣圖，勿用無關的皮夾照）；視覺只是裝飾，說明才讓人理解（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7673086475961142549 https://www.tiktok.com/@ux_snacks/photo/7700760292665462036 https://www.tiktok.com/@ux_snacks/photo/7679559892146933012
- [ ] 圖示出貨前逐項核對清單：描邊粗細、光學尺寸、轉角、填滿一致、對齊；量尺寸時開啟 preview bounds 讓邊界框含描邊，用真實尺寸對齊，否則同排圖示大小會不一（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7698474296313711892 https://www.tiktok.com/@ux_snacks/photo/7680321505401638165 https://www.tiktok.com/@ux_snacks/photo/7635475603457608980
- [ ] 裝飾效果（漸進式模糊、3D 元素、玻璃擬物）要服務內容與可讀性：模糊區讓疊字更清楚、3D 增加深度，但只用在少數容器並保證文字對比；可點擊範圍不可被效果弄得難辨（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7696125106615045428 https://www.tiktok.com/@ux_snacks/photo/7638084733703884052 https://www.tiktok.com/@ux_snacks/photo/7704154817815465237
- [ ] 先守清晰與功能再談風格：不追每個潮流，並把視覺好看與可用性分開檢驗（登入表單標籤靠左、提示字、顯示密碼圖示、滿版按鈕）；好看會掩蓋難用（count=4）來源：https://www.tiktok.com/@ux_snacks/photo/7691392141259590933 https://www.tiktok.com/@ux_snacks/photo/7691938747872447765 https://www.tiktok.com/@ux_snacks/photo/7680882761300872469
- [ ] 不對稱圖形（播放三角形）與不同形狀（圓、方）要做光學補償：憑眼睛微移位置、微調尺寸，不只對齊數字邊界框；人眼感知的是面積與重心（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7696947690243919125 https://www.tiktok.com/@ux_snacks/photo/7696848684805508372 https://www.tiktok.com/@ux_snacks/photo/7698474296313711892
- [ ] 圖示用正面、對稱、平面的畫法，不要透視或 3D（如斜鈴鐺、圓柱音箱）；平面正視輪廓最清楚，也與整套圖示一致（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7696947690243919125 https://www.tiktok.com/@ux_snacks/photo/7680321505401638165 https://www.tiktok.com/@ux_snacks/photo/7635475603457608980
- [ ] 設計過程安排真人使用者測試並依回饋修改，研究對象要是真人而非假設；自己覺得清楚不代表使用者也如此（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7697324092831173908 https://www.tiktok.com/@ux_snacks/photo/7680527237476584724 https://www.tiktok.com/@ux_snacks/photo/7690689976417160469
- [ ] 沿用使用者熟悉的慣例（登入用 Email、密碼含顯示切換、記住我、忘記密碼、主按鈕；沿用大型產品版型再疊品牌風格），不為創意改成陌生操作；經驗可遷移，學習成本低（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7701901669960879381 https://www.tiktok.com/@ux_snacks/photo/7694751179481304321 https://www.tiktok.com/@ux_snacks/photo/7637390573044813077
- [ ] 在空白或完成畫面加入有品牌感的插圖或吉祥物（外送完成頁、歡迎頁的主視覺，並保留清楚的主按鈕與次按鈕）；有趣的視覺讓 CTA 更吸睛、提高互動意願與第一印象（count=3）來源：https://www.tiktok.com/@ux_snacks/photo/7676792054327971092 https://www.tiktok.com/@ux_snacks/photo/7680629124741762324 https://www.tiktok.com/@ux_snacks/photo/7696125106615045428
- [ ] 相似元件（加入購物車按鈕、價格格式 $29.00、同畫面兩組選項的形狀與選取色）外觀文案全部統一；一致才能讓使用者預期結果並建立信任（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7698858356152356117 https://www.tiktok.com/@ux_snacks/photo/7694024391734218004
- [ ] 圖示線條與端點對齊像素格、尺寸取整數，避免邊緣出現模糊半透明；對齊像素才能保持銳利（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7696947690243919125 https://www.tiktok.com/@ux_snacks/photo/7635475603457608980
- [ ] 圖示用大眾熟悉的通用圖形（分享用三點相連），避開含意不明或過時隱喻（軟碟存檔）；圖示價值在快速傳達概念，不該讓人重新學（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7680321505401638165 https://www.tiktok.com/@ux_snacks/photo/7637782758558878997
- [ ] 外觀主題提供淺色、深色與跟隨系統選項，讓使用者自選，不預設只有深色；深色在明亮環境下可讀性較差（count=2）來源：https://www.tiktok.com/@ux_snacks/photo/7682860943809744148 https://www.tiktok.com/@ux_snacks/photo/7638540787734580501
- [ ] 啟動畫面控制在三秒內，只用輕微動態帶出品牌；啟動是等待不是內容，越短越不打擾（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7695358501278829845
- [ ] 順著 UX 法則檢查：減少選項（希克）、按鈕放大（費茨）、選單置頂主按鈕置底（雅各布）、未完成任務顯示進度條、重點方案用顏色突顯、長表單依個人／配送／帳單分組（米勒）；這些源自人的決策與記憶限制，可降低認知負擔（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7637390573044813077
- [ ] 推播通知精簡、分眾、有價值並控制時機與頻率，不連續發籠統的同款訊息；通知是打擾使用者的權限，濫發會被關閉甚至解除安裝（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7680629124741762324
- [ ] 巢狀圓角內層取外層一半（外 24px、內 12px）；半徑相同會讓內外間距不等、弧線不協調，按比例才有同心圓整齊感（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7703408729617747201
- [ ] 依資料型態選控制項：固定增量（人數）用步進器 +/-，需要範圍與微調（音量、價格區間）才用滑桿；選錯會讓使用者多花力氣或無法精準輸入（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7647517951561600277
- [ ] 一開始詢問使用者程度，並依表現持續調整難度；維持在有挑戰但不壓垮的區間，避免新手挫折、老手無聊（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7635846998964391189
- [ ] 以「快、有信心」這類情緒目標檢視每個流程與回饋，不只看畫面像素；使用者記得的是感受（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7679475621600169237
- [ ] 個人頁以人為中心：頭像、問候、最後上線狀態，再接訊息／通話／視訊等圓形快捷操作，把相關動作放在手邊，避免只堆資料（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7684051840769461524
- [ ] 價目頁：加月/年付切換並突顯年付折扣，推薦方案高亮並標「最受歡迎」，每方案有名稱與簡短描述、各自不同的主按鈕文字，不重複列相同權益、只列最重要的，以錨點與精簡內容降低比較成本（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7700987804557479189
- [ ] 個人檔案頁：放大頭貼、名字、最近上線狀態，下方一排「圖示加文字」的動作（訊息、通話、視訊、私密），讓頁面有人味又能直接行動（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701071982284295445
- [ ] 商品頁：以 3D/AR 或可旋轉的互動檢視取代扁平卡片與靜態圖庫，附縮圖與顏色選擇，讓使用者從各角度確認實物（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701757724773715220
- [ ] 視覺風格：避免過度完美冰冷的企業風，可用手繪塗鴉、粗糙邊緣、不完美插圖搭配大膽色塊，增加溫度與真實感（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701757724773715220
- [ ] 個人化：讓流程、語氣與版面依使用者調整，並以對話代理作為介面主角，使體驗像量身打造而非人人一樣（count=1）來源：https://www.tiktok.com/@ux_snacks/photo/7701757724773715220

## 審查結果

| # | 原則 | 手機頁 | 桌面站 |
|---|---|---|---|
| 1 | 單一主按鈕 | 未修正，轉 design-12 | 量到：設定頁快速設定在「這台機器」卡出現時有兩顆實心 v9-btn pri（確認，寫進這台機器；與頁腳的下一組／寫入），其餘頁各一顆 btn.go 或 pri；是否算違反要在畫面上看；未修正，轉 design-12 |
| 2 | 動詞加結果 | 已修正 | 不適用（符合：約 22 個按鈕字都是動詞加對象，如「全部套用推薦」「檢查並寫入」「寫入 n 項」「再載入 n 輪」；只有「關閉」「取消」「重試」「解除」「換一個」較泛，都緊貼其對象，未見需要改的） |
| 3 | 錯誤貼在欄位下 | 不適用（配對碼錯誤 pcode-err 已緊接輸入欄下方，無違反） | 設定頁全域的 phone.hold 自訂秒數原本只讓寫入鈕變灰，現在欄位下出現 sq-ferr 說明並標 aria-invalid，有測試；已修正 |
| 4 | 數字附脈絡 | 未修正，轉 design-12 | 不適用（符合：查 session-body.js、session-talk.js、settings-page.js、session-page.js，數字都帶單位或分母，如「已顯示 n / m 輪」「第 i 組，共 n 組」「n 次 gate」；station.js 其餘儀表數字未逐一審） |
| 5 | 骨架屏 | 已修正 | 量到：session-body.js:414,566-583、session-talk.js:25、station.js:794 的載入態只有「讀取中…」純文字，沒有骨架；要動四個檔，未修正，轉 design-10 |
| 6 | 操作後立即回饋 | 不適用（配對中、上傳百分比、按鈕 disabled 已有，無違反） | 不適用（符合：寫入鈕按下後變「寫入中⋯」並 disabled，寫完出現 v9-fin-ok 狀態列；遠端卡有 rm-say 回報；週報複製鈕有 done 態；talk 載入有「讀取中…」文字） |
| 7 | 觸控目標 44pt | 已修正 | 不適用（滑鼠指標，44pt 的自動檢查屬 render-3） |
| 8 | 8pt 間距 | 未修正，轉 design-11 | 量 station.css 的 margin／padding／gap：1261 個非零 px 值，1021 個不是 8 的倍數（最多的是 6px 157 個、10px 141 個、4px 107 個、12px 89 個）；未修正，轉 design-11 |
| 9 | 約四色 | 不適用（資料編碼色不計：階段、模型、圖表、token 類型色；介面色只有底/墨/good/bad/teal） | 不適用（資料編碼色不計：階段、模型、圖表、token 類型色；介面色只有底/墨/good/bad/teal） |
| 10 | 深色獨立設計 | 不適用（已獨立設計：非純黑底 #0e1311、強調色另調、獨立 theme-color） | 不適用（已獨立設計：非純黑底 #0e1311、強調色另調、獨立 theme-color） |

[Back to the front page](../../README.md)
