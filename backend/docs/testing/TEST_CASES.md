# 測試案例

搭配 [測試索引](TEST_INDEX.md) 找到對應檔案。下表描述驗收條件，當前偏差另列於 [已知問題](KNOWN_ISSUES.md)。同一列內列出的多種輸入各自套用該列預期。預設各寫入案例從空的測試資料表及唯一 Root 開始，ID 為相互獨立的 UUID。單元測試及唯讀查詢均不得產生持久變更。

## 單元測試

| 編號 | 前置條件、輸入與操作 | 預期輸出與狀態 |
| --- | --- | --- |
| U01 | 建立 SERIES，名稱前後留白。先省略 parentList，再傳入兩個不同父層 | 去掉留白，預設空清單代表隱含 ROOT，明確指定時保留兩個父層 |
| U02 | 分別以 FILE_CONTAINER、空白名稱、重複父層、ROOT 混合父層、缺父 ID 建立 | 五種輸入都無法通過 RequestSchema |
| U03 | 對 Attach、Delete、Reorder、批次明細分別傳空清單、重複 UUID、無效 UUID | 各契約均拒絕，不能造成部分選取 |
| U04 | 傳一筆還原要求，再試空陣列、重複批次、非法排除 ID | 有效輸入預設不排除，其他均拒絕 |
| U05 | 同一查詢改變類型順序及 token，再單獨改範圍、刪除旗標、類型、搜尋詞、include、頁長 | 前兩者維持指紋，其餘各自使指紋改變。0、101 與非整數頁長無效 |
| U06 | collectionRevision 分別為 null、負值、小數、負數字串、小數字串、超過安全範圍的 JS number | 拒絕版本且錯誤指出 collectionRevision |
| U07 | 以十進位字串 9007199254740993、PREVIOUS、位置 a0、總數 31 編解碼 | 大整數不失真，保留總數、方向及邊界 |
| U08 | 省略排序、重複欄位、自訂 id、未知方向 | 預設 position 升序，其餘拒絕 |
| U09 | name 降序、createdAt 升序，分別產生下一頁和上一頁計畫 | 日期使用 datetime，比較方向一致，追加唯一 id，反向全部反轉 |
| U10 | 使用含 null 的混合鍵游標，改欄位、方向或優先序 | 原查詢保留 null，新查詢各得到 CURSOR_STALE |
| U11 | 圖含循環、空節點、不可達自訂目標、巢狀封面。逐次移除有效影像 | 依 placement 選第一個有效群組，候選不重複，尊重有效自訂順序，最後回傳空陣列 |
| U12 | 送重複容器、反序的兩個容器或空陣列到封面任務 | 重複被拒，合法輸入原序送出，空陣列可重設 |
| U13 | 僅一個合法候選。提交外部、重複及合法容器，依序送出兩個成功事件 | 前兩次 HTTP 400 且無 intent，最後 202 且只有一筆指定順序的 intent，完成改圖才成功 |
| U14 | 非 UUID 查父層 | HTTP 400，無 Graph 查詢 |
| U15 | 無歸屬或只有 ROOT | 200，回傳空清單或 ROOT，無需讀 SQL |
| U16 | 兩個 Archive 父層加 ROOT | 一次批次取得名稱與類型，ROOT 在首位，其他按名稱與 ID |
| U17 | Graph 存在父層但 SQL 缺投影 | 503 ARCHIVE_PROJECTION_STALE，避免傳回殘缺清單 |
| U18 | 最小新 Concept 池或空池，指向既有 ID | 都可建立相同 targetId 與 conceptIdList 任務 |
| U19 | 分別缺池、缺關聯、池缺 ID、缺名稱、空白名、錯用 archiveId 或 conceptId、缺 ID 清單、清單含壞 ID | 九組都產生 ZodError |
| U20 | 以 Archive、Concept 為目標，各同時加入既有和新概念，執行處理器、狀態機和圖形處理器 | 新 ID 串起資料、UPSERT 與 association，輸出 1.0.0 訊息，收到結果後 SUCCESS。此層攔截交易及發送，真實交易見 I13–15 |
| U21 | 將關係投影欄位交給 RelationshipSchema | propertyMap 保留 weight。實際 Cypher 見 I18 |
| U22 | 查空鄰居，limit 30 | 取 Neo4j 整數 31，只有起點、無 Statement、無下一頁 |
| U23 | isolated 首頁 10 筆，keyOnly 第 3 頁 20 筆 | 使用整數偏移 0、40 與對應上限，回傳正確頁長 |
| U24 | 同一參與者重複作 VALUE，另有 SUBJECT 同時作 VALUE | 去重、無自環，四條有向邊 ID 不同且角色正確 |
| U25 | 在兩位置間插入 100 筆，再於尾端補一筆，另請求零筆 | 全部位置唯一、有序、位於錨點內，零筆回空 |
| U26 | 巢狀 metadata 含大小寫、留白、陣列、null、0 | 物件鍵排序，字串小寫去空白，保留陣列順序及原始輸入 |
| U27 | 依序判斷 ZIP、JpG、null、pdf 的處理策略 | 僅解壓、僅轉碼、兩者皆否、兩者皆否 |
| U28 | 檔名帶中文、引號、換行與括號 | attachment 無換行，ASCII 備援安全，UTF-8 檔名完整編碼 |
| U29 | Attach 成功後送 intent ACK，再送 Graph 成功結果 | 產生一筆正確任務，ACK 清空 intent 但仍等待，結果才進入 SUCCESS |
| U30 | 先收到 Graph 完成，再送 Attach 成功 | FAILED 終態不可重新開啟，無後續任務 |
| U31 | 等待 Graph 時回報父層不存在，另測非標準錯誤 payload | 保留原始錯誤且清空 intent，非標準錯誤轉成 KERNEL_NON_RETRYABLE_ERROR |
| U32 | 解碼含 64 位來源 ID 的 WorkflowResult 和 Graph 失敗訊息 | 保留 BigInt，錯版及缺 error 的失敗訊息無效 |
| U33 | 錯欄位、損壞 JSON、附加欄位 | 三種錯誤均指出訊息 ID |
| U34 | 載入應用設定並核對五個服務 | test 模式且位址均以 .invalid 結尾 |
| U35 | Archive、Concept 分別使用兩個目標，重用新鍵和值並混入既有 ID | 每種目標只建兩個新概念，跨目標共用同一鍵值 ID，既有 ID 原樣保留，順序不變 |
| U36 | 兩種 Pair 請求各傳入空值清單、同時含名稱與 ID 的鍵、空白鍵 | 各種錯誤均由 request schema 拒絕 |
| U37 | 兩種目標分別提交空的 Pair 批次供準備函式處理 | 回傳空概念池與空關聯清單，沒有額外 Statement |

## 整合測試

| 編號 | 前置條件、輸入與操作 | 預期輸出與資料狀態 |
| --- | --- | --- |
| I01 | 建立 5 個 Work，名稱 B、A、A、C、D，位置 a、a、a、b、b，另加重複邊、奈秒日期及大版本。以頁長 2 前後翻，再以頁長 1 遍歷 10 種單欄與混合排序 | 每筆恰好一次，首尾游標正確，反向還原原頁，第一頁才計總數。日期相同或缺值以其他鍵及 ID 決勝。搜尋 Z、B、a 得 0、1、2 筆 |
| I01 續 | 對同一測試替換簽章、空字串、鍵數、不可空欄位、搜尋詞、排序、期限、兩種版本。切換已刪除 ROOT 關係、移除 SQL 投影，在兩次版本讀取之間插入寫入 | 格式錯為 400，過期、條件或版本改變為 409，投影不完整為 503。已刪除邊需明確要求才可見。Neo4j 交易結束回滾 |
| I02 | 由直接關聯、Statement 值與鍵引用同一概念，加重複引用與已刪邊 | 預設三個不同 ID，含已刪則四個，不存在的概念為空 |
| I03 | Archive 掛一個概念，切換 include.conceptCount | 預設省略欄位，要求時回傳 1 |
| I04 | 依次加入重複父邊、恢復第二父層、加入 ROOT、刪除父邊 | 僅列有效直接父層，數量依序 0、1、2、3、1、0 |
| I05 | 工作自訂封面 B、A，B 優先展示 H。使 H、G 缺檔，再檢查已刪與非圖片、改 DISPLAY_AS、移除及恢復 B | H/F 依次回退 G/F、F，失效檔不被選中。展示檔變動及 placement 刪除後按有效項目重新選擇 |
| I06 | 建立 WORK、SERIES、COLLECTION | 前兩者 DRAFT，後者 ACTIVE。每筆交易建立一個 Archive 及一個 PENDING UPSERT |
| I07 | ROOT 含 A，A 含有效 B 與已刪 C。驗證直接子層、孫層、混合清單、缺父及空輸入 | 只接受有效直接子層，空清單不可建立刪除批次 |
| I08 | 第一批選 A、B、B，第二批也選 A。第一批排除 B、重送相同還原結果，再清空剩餘項目 | 同批去重，只標記該批 A 為 RESTORED。重送不改時間，另一批未動，完全解決後不再產生命令 |
| I09 | 唯一批次的所有項目均完成還原，查垃圾桶 | 有效批次清單及總數均為零 |
| I10 | 已刪 A 的子層 B 另有有效 ROOT 引用，C 屬別批。讀摘要並嘗試以 C 當父層 | 只計 A，B 受保護，跨批父層拒絕 |
| I11 | A 下 B、C 分屬不同批次，查 B 所在批次第一頁，頁長 1 | 僅 B，total 1、無下一頁 |
| I12 | Collection 的工作與檔案名稱順序都和 position 相反。讀取名稱升序清單前後，比較工作預覽與封面 | 清單換序，原始 placement 順序、兩個 currentFileId 及首張封面保持不變 |
| I13 | 併發註冊相同名稱與 metadata | 一個 Concept、一個 ID、一筆 UPSERT |
| I14 | 同批更新既有與不存在的 ID | Prisma P2025，舊名稱不變，無新增索引意圖 |
| I15 | 更新 Sky 為 Cloudy，再建 Cloud 與 Rain。搜尋含空白且大小寫混合的 Cloud，重複刪除 Cloudy | 預設隱藏已刪，明確包含才見第二頁。相同 ID 只有兩次 UPSERT 與一次 DELETE |
| I16 | Statement ID 為 2-0、已刪 3、10-1-2。逐頁查鄰居，另試 2--1 與超大游標 | 依數值順序翻頁，角色齊全，顯示刪除才見 3，錯誤游標拋錯 |
| I17 | 同圖有一個孤立概念及一個只作鍵的概念 | ROOT 兩類各一筆，互不混入 |
| I18 | 以值概念查詢成對 Statement，另有 Archive 直接引用 | 補齊 subject、key、value 與 Archive，回應符合 schema，關係保留 source 屬性 |
| I19 | 同時投遞兩次相同 outboxId 成功結果，接著處理 intent ACK | 只有一筆後續 intent，保存 SYNCING_GRAPH 快照，ACK 清空 nextIntent 且不再派發 |
| I20 | 同一交易領取結果、更新狀態、新增任務後主動中止 | 結果領取時間仍空，狀態 INIT、快照空，只有原始任務 |
| I21 | 已存 Workflow 類型無對應註冊 | lastError 記錄未知類型，原始狀態及任務數不變 |
| I22 | 同時派發到期工作、缺 workflowId 的工作與未到期工作 | 只交付一次有效工作，壞資料 FAILED 並清租約，未到期仍 PENDING |
| I23 | 佇列 addBulk 拋出 queue offline，檢查後再派發 | 原錯誤可見，釋放 processingId 與時間後回 PENDING，可再次領取 |
| I24 | 建立過期 PROCESSING 租約，重新派發後用舊 ID 回報致命錯誤 | attempts 加一，新持有人仍為 PROCESSING |
| I25 | 發送工作結果失敗，再將嘗試次數設到最後一次並回報逾時 | 首次記錄錯誤、排程延後、釋放租約。第五次失敗後無排程 |
| I26 | ARCHIVE_CREATE 完成資料交易後發送失敗，讓同一工作再次到期並成功發布 | Outbox 完成，只能有一筆 Archive 及一筆索引工作 |
| I27 | 只有一筆合法到期任務，兩個 dispatcher 同時領取 | 只交付一個 task，持有者與資料庫一致 |
| I28 | 真實 stream 寫入壞 JSON 及有效訊息。有效訊息首次處理拋錯，再由 XAUTOCLAIM 收回 | 拒絕重複啟動。只有有效訊息進入 handler，兩次 delivery ID 相同，完成後 pending 為空 |
| I29 | 發布兩筆 SSE 事件，第三筆帶錯 UUID。用第一筆當游標 | 非法事件不寫入，重播僅有第二筆，單筆讀取及最新 ID 一致，過早游標不可用 |
| I30 | 建立 Archive 與 Concept 同名資料，重播索引、軟刪概念後重播舊 UPSERT、移除 Archive 再重播 | 直接查詢兩個 Meilisearch 索引，各命中一筆。重播不複製或復活資料，最後空清單 |
| I31 | 同一實體排入 UPSERT、DELETE，兩個 consumer 同時領取，另用錯誤持有人完成及重試 | 只先取 UPSERT，錯誤持有人收到 false 或 LOST，正確完成一次後才可領 DELETE |
| I32 | 從三次嘗試開始，第四次領取後租約過期，再領及重試 | 舊租約失效，第五次失敗後狀態 FAILED，不再領取 |
| I33 | 在同步介面注入傳輸錯誤，讓真實 SearchSyncWorker 處理 | 單筆 PENDING、attempts 1、無完成及持有人欄位，排程比更新時間晚一秒 |
| I34 | 領取上限 0 | 無效領取拋錯 |
| I35 | 空資料庫執行統計 | 各數值為 0，大小為字串 0，無分組 |
| I36 | 混合有效及已刪 Archive、File、Concept，含 null MIME/大小及超大檔案 | 僅統計有效資料，已刪另計。總大小精確為 9007199254740995，已驗證與未驗證各一個 |
| I37 | 有可用暫存空間，提交含 metadata 的零位元檔案 | 200 與 workflowId，同時有原始檔、同 ID 的 PROCESSING 容器、INIT、上傳任務及搜尋意圖 |
| I38 | 以負數檔案大小送出意圖 | 400，不建立 File 或 Workflow |

## 端對端測試

所有路徑以 `/api/v1` 為前綴。E05 的既有批次只用來標記較早刪除的關係。其他批次的邊不能因本次操作而改變。

```mermaid
flowchart TD
    R[ROOT] -->|本次刪除| A
    R -->|保持有效| B
    A -->|本次刪除| S[共享 Series]
    B -->|外部引用| S
    S -->|保持有效| L[Leaf]
    A -.較早批次.-> O[Old]
```

| 編號 | 前置條件、輸入與操作 | 預期 HTTP 或最終資料狀態 |
| --- | --- | --- |
| E01 | 提交空白名稱、直接建立 FILE_CONTAINER、空 Attach、錯誤排序 ID、空還原 | 全部 400，Workflow 與 Outbox 皆空 |
| E02 | 建立有留白的 WORK，向已有兄弟的 Collection 重複 Attach，再交換順序 | 202 後各工作 SUCCESS。名稱修剪、DRAFT，保留 ROOT 與 Collection，只產生一條新關係，排序只影響該父層 |
| E03 | A 已含 B，再向 B 附加 A | 工作應失敗，圖上沒有 A 回到 A 的路徑。防護時機待確認 |
| E04 | 以未知 UUID 查 `/archive/id` | 依 route 定義回 404 |
| E05 | 如上圖，DELETE `/archive` 指定 ROOT 下 A | 批次只記 A。只有 ROOT→A 與 A→S 取得這次 deletionId 及 deletedAt。六條邊全部保留 |
| E06 | 同批 A、B 及別批 Old。還原時排除 B | 只恢復 A，B 和 Old 仍帶原批次。Workflow 成功，SQL 只結案 A |
| E07 | 還原時排除不屬該批次的 ID | Workflow FAILED，原邊仍標記刪除，SQL 項目未結案 |
| E08 | 依現有建立視窗限制，測 WORK 建 WORK、SERIES 建 COLLECTION | 兩組均不應形成父子邊。此規則是否適用後端仍需確認 |
| E09 | 建立 WORK 明確指定 SERIES 與 COLLECTION | Workflow SUCCESS，依名稱列出兩個父層，沒有隱含 ROOT |
| E10 | ROOT 有 A、已刪 B、C。讀取有效清單再提交 C、A | 原本讀到 A、C，合法重排應成功並改成 C、A |
| E11 | 兩筆資料取第一頁，另送壞游標，再建立第三筆並重用舊游標 | 第一頁 200、總數 2，壞游標 400，成員變更後 409 CURSOR_STALE |
| E12 | 工作有 A、B 兩容器。指定 B、A 自訂封面，再傳空陣列 | 兩次工作成功。第一次依 B、A 展示，第二次恢復自動選 A |
| E13 | 六位元組 abcdef，分別請求 bytes=1-3、-2、4-、5-99 | 206，回傳 bcd、ef、ef、f。Content-Range 為 1–3、4–5、4–5、5–5，總長 6，長度及 MIME 正確 |
| E14 | 同檔自位移 6 開始讀 | 416、bytes */6，空本文 |
| E15 | 以舊日期、相符 Last-Modified 各搭配 bytes=2- 下載 | 前者 200 完整檔案，後者 206 cdef |
| E16 | 由原檔 DERIVED 指向衍生檔，兩條路由都傳衍生 ID | Raw 回衍生內容及預設 MIME，Download 回 abcdef、原始中文檔名及 UTF-8 編碼 |
| E17 | 檔案長度為零，完整請求與後綴一位元組請求 | 完整回 200 空內容，後綴回 416、bytes */0 |
| E18 | SQL 有 File，實體路徑不存在 | Raw 回 404 與 File not accessible JSON |
| E19 | Raw、Download 各以不存在的 fileId 請求 | 均按契約回 404 與 File not accessible JSON |
| E20 | 經 HTTP 註冊唯一名稱兩次，等索引可查，再刪除並查詢 | 首次與重送後只有一個 Concept、Graph 節點、索引工作及搜尋結果。刪除後 SQL 有時間戳、Neo4j 有 Delete 標籤、預設查詢與搜尋回空 |
| E21 | 對 Archive、Concept 各以 Season 建立 Autumn，再使用同一鍵 ID 改為 Winter | 兩次流程成功，舊 Statement 已設定 validTo，新 Statement 仍有效，SQL 只保留一個 Season 鍵 |
| E22 | 以空的 isolated、keyOnly 分頁設定查詢 Resolver ROOT | HTTP 200，回傳符合 ResponseSchema 的 operation 及 data，兩類節點與總數均為空或零 |
