# Akigumo 後端架構與執行模型

[文件索引](README.md) · [資料模型](DATA_MODEL.md) · [差異與待決事項](REVIEW.md)

## 服務與模組邊界

Node.js 程序同時提供 HTTP、執行業務處理器、派送待辦、推進狀態機與更新搜尋投影。Python 常駐 Worker 執行圖寫入。壓縮檔展開另由 Node 呼叫[獨立腳本](../../scripts/archive/extract_archive.py)。Neo4j 也接受 Node 查詢端直接讀取。

```mermaid
flowchart LR
    UI[呼叫端] --> API[Hono 與 Zod]
    API --> MOD[領域操作]
    MOD --> PG[(PostgreSQL)]
    MOD --> N[(Neo4j)]
    MOD --> M[(Meilisearch)]
    PG -->|Outbox| D[Dispatcher]
    D --> B[BullMQ]
    B --> P[核心處理器]
    P --> PG
    P -->|圖請求| R[Redis Streams]
    R --> W[Python Worker]
    W --> N
    W -->|圖結果| R
    R --> G[Graph Result 消費端]
    G --> PG
    P -->|Workflow Result| R
    R --> E[Workflow Engine]
    E --> PG
    PG -->|SearchSyncOutbox| S[Search Sync]
    S --> M
    P --> F[暫存與正式儲存]
    P --> V[SSE 發布器]
    V --> UI
```

圖中省略快取、Tus 與 SSE 重播。箭頭表示呼叫或資料方向。各服務獨立提交。

| 領域 | 主要責任 | 跨域依賴 |
|---|---|---|
| Archive | 實體、歸屬、內容與檔案生命週期 | Ontology 的等價展開與契約、Graph 任務、Search Sync |
| Activity | 曝光、工作階段與續看位置 | Archive 名稱、Graph 可見性 |
| Ontology | Concept、Statement、等價群 | Graph 寫入、Archive 引用、Search Sync |
| Graph | 查詢片段、任務轉換與結果 | 業務 schema、SQL 投影、Python 與 SSE |
| Recommendation | 候選抽樣 | Activity、圖範圍、Archive 補值 |
| Search | 全域搜尋、文件與投影工作 | Meilisearch、圖關係、SQL 實體 |
| Statistics | 跨來源聚合 | 圖位置與三類 SQL 實體 |
| System | 原始內容與下載 | File、DERIVED、快取與檔案系統 |

**設計依據**　[編排規則](../../backend/AGENTS.md) 以操作為檔案分組單位。Graph Sync 直接引用部分操作 schema，業務機器也引用圖 Intent 建構函式。維護時須沿具名檔案核對雙向依賴，避免經由註冊入口引入循環。

## 啟動、掛載與停止

1. [程序入口](../../backend/src/index.ts) 將 BigInt 序列化為字串，呼叫 [bootstrap](../../backend/src/app/bootstrap.ts)，成功後於 3000 埠服務。[環境解析](../../backend/src/config/env.ts) 決定服務連線、游標簽章及儲存位置。
2. [registerModuleRuntime](../../backend/src/app/register-modules.ts) 依 Archive、Activity、Graph、Ontology、Recommendation、Search、Statistics、System 順序註冊 workflows 與 processors。Search 直接給單一 capability。[Workflow registry](../../backend/src/workflow/registry.ts) 拒絕重複類型。Graph Sync 另由 bootstrap 注入 publisher 後註冊。
3. 驗證 PostgreSQL，啟動上傳維護，建立獨立 LISTEN 連線，檢查搜尋索引，組裝 BullMQ、兩組訊息通道、派送器、引擎與 Worker。索引建立與設定的差別見[搜尋文件](modules/search/index.md)。
4. [createApp](../../backend/src/routes.ts) 在 `/api/v1` 下掛載 logger、`GET /ui`、`GET /doc`、Tus 的 `/tus/files` 與 `/tus/files/:fileId`、`GET /stream`，再呼叫 registerModules。業務路由以 [createRouter](../../backend/src/infrastructure/http/router.ts) 與 handler 的 openapi 綁定。
5. Graph 結果消費、Workflow 結果消費、Search Sync 在停止前異常返回或拒絕時，首次錯誤會透過 failure Promise 傳回並觸發清理。派送先啟動輪詢，再訂閱通知。清理反向執行，重複 stop 共用 Promise，個別錯誤彙整為 AggregateError。上傳維護另有掃描錯誤處理。

## Workflow、Intent 與 Outbox

WorkflowState 保存一個實例。Intent 是狀態轉移算出的下一步操作描述。Outbox 是能獨立派送和認領的持久化列。一個 Workflow 可歷經多次 Outbox。上傳計畫雖借用 WorkflowState，實際由計畫服務推進。

```mermaid
sequenceDiagram
    participant H as 業務入口
    participant D as PostgreSQL
    participant K as Dispatcher 與 BullMQ
    participant P as Processor
    participant R as Redis Streams
    participant E as Workflow Engine
    H->>D: 同筆建立 INIT 與入口 Outbox
    D-->>H: 提交後可回工作 ID
    D-->>K: INSERT 通知或輪詢取得待辦
    K->>D: 認領並取得 processingId
    K->>P: 依 operation 派送
P->>P: 驗證並執行業務操作
    P->>R: 發布成功結果
    P->>D: 依持有者更新 COMPLETED
    R->>E: 按來源 Outbox 交付結果
    E->>D: 認領結果並鎖 WorkflowState
    E->>E: 還原快照並執行一個事件
    E->>D: 同筆保存快照與選用的下一個 Outbox
```

成功結果一經發布便可消費，不需要等 COMPLETED。圖請求發布和圖交易各有自己的結果。標準工作入口見 [publisher](../../backend/src/workflow/publisher.ts)，另有只對現有工作追加 Outbox 的 publishOperation。

### 派送與持有者

[SQL trigger](../../backend/prisma/models/migrations/20261223142000_add_outbox_dispatch_trigger/migration.sql) 於每列 INSERT 呼叫 pg_notify，頻道為 kernel_outbox_inserted。[監聽器](../../backend/src/infrastructure/postgres/outbox-listener.ts) 僅喚醒[執行迴圈](../../backend/src/kernel/dispatch/runtime.ts)，實際仍掃表。同程序合併並行請求，啟動立即執行且每五秒補查。

[Dispatcher](../../backend/src/kernel/dispatch/dispatcher.ts) 先回收逾十分鐘的 PROCESSING，再按 id 升冪以 FOR UPDATE SKIP LOCKED 取最多 100 筆已到期、attempts 小於 5 的 PENDING。更新 processingId 和開始時間。[轉換](../../backend/src/kernel/dispatch/outbox-to-task.ts) 失敗標 FAILED。addBulk 拋錯依持有者釋回有效列，未計一次業務失敗。

[BullMQ Worker](../../backend/src/infrastructure/queue/bullmq/worker.ts) 在 sys_kernel_tasks 並行度為 5。按 operation 尋找 processor，驗證 Task 及輸入。[執行器](../../backend/src/kernel/execution/executor.ts) 成功先發布結果再完成列。持有者條件防止過期工作覆蓋新租約狀態，無法取消已執行的外部寫入。

### 結果與狀態持久化

[Workflow Result](../../backend/src/contracts/workflow-result.ts) 版本 1.0.0，以來源 operation 和 outboxId 關聯。[事件轉換](../../backend/src/workflow/event/from-workflow-result.ts) 拼接 `_SUCCEEDED` 或 `_FAILED` 並帶 data 或 error。[引擎](../../backend/src/workflow/engine.ts) 在 [PrismaWorkflowStore](../../backend/src/workflow/store/prisma-workflow-store.ts) 交易內以 workflowResultProcessedAt 尚空為認領條件，未取得即跳過。取得後以 FOR UPDATE 鎖流程，使同一 Workflow 的不同結果逐一更新。

[狀態執行](../../backend/src/workflow/state.ts) 由 workflowType 找機器，利用 data 與 snapshot 重建 actor，訂閱錯誤、啟動、送單一事件、取快照並停止。nextIntent 非空時連同快照寫入下一筆 Outbox。巢狀狀態例如 `PROCESSING_UPLOAD:COLLECTING` 經[序列化](../../backend/src/workflow/serialize-workflow-status.ts) 存字串。只有提供[狀態路由](../../backend/src/workflow/status/service.ts) 的操作才有 HTTP 輪詢。類型或 ID 不符回 404，SUCCESS 優先，其次 FAILED 或 lastError 對應 FAILED，其餘 PENDING。

### 失敗與重送邊界

| 情境 | 持久化結果 | 對 Workflow 的影響 |
|---|---|---|
| 無效工作封套、未知 processor 或輸入不符 | 身分足以定位時標 FAILED | 沒有通用失敗事件 |
| processor 拋 NonRetryableError | 先標 FAILED，再嘗試發布失敗結果 | 發布失敗只記日誌 |
| 一般例外、成功結果發布失敗或完成列拋錯 | [失敗處理](../../backend/src/kernel/execution/failure.ts) 增加 attempts，依次延後 2、4、8、16 分鐘，第五次失敗終止 | 不保證發出終止結果，副作用可能重做 |
| 租約過期 | 增加 attempts，未達上限立即重排，否則 FAILED | 舊工作可能仍執行 |
| 找不到 WorkflowState | 記錄日誌後返回，認領可能提交 | **規劃**　engine 的 TODO 提及另存持久錯誤，目前尚未實作 |
| 機器不存在、快照或事件執行出錯 | 內層捕捉後嘗試寫 lastError | 若交易成功，認領保留，先前快照可供診斷 |
| 整個工作交易失敗 | 認領與交易內修改回滾 | 拋回消費器，待後續重領 |

**已知限制**　Outbox FAILED 與 Workflow FAILED 是不同紀錄。單靠狀態 GET 可能持續看到 PENDING。上傳計畫有自己的失敗回收邏輯，其他流程不可套用此保證。測試依據見[核心單元](../../backend/test/unit/workflow.spec.ts)、[派送及交易整合](../../backend/test/integration/workflow.spec.ts)、[狀態端點](../../backend/test/unit/workflow-status.spec.ts)。

## 跨服務傳遞與可見性

| 通道 | 發布端 → 消費端 | 交付與後續 |
|---|---|---|
| sys_kernel_tasks | Dispatcher → BullMQ Worker | addBulk 傳遞 priority，租約在 SQL |
| archive-upload-finished | 舊 Tus 完成回呼 → [上傳 Worker](../../backend/src/infrastructure/queue/archive-upload-finished/worker.ts) | 依原始檔的建立工作補 Outbox |
| akigumo:graph | [Graph Sync](modules/graph/graph-sync.md) → [Python](../../python/graph_refinement/core/worker.py) | 以 operation 及 operationVersion 決定圖操作 |
| akigumo:python | [BatchProcessor](../../python/graph_refinement/batch_processor.py) → [Graph Result](modules/graph/graph-result.md) | 以 intentOutboxId 做來源，重新派送結果 |
| akigumo:workflow | 核心 → [結果消費器](../../backend/src/infrastructure/message-queue/workflow-result/consumer.ts) | 每個來源 Outbox 只認領一次 |
| search_sync_outbox | 業務 SQL 交易 → [Search Sync](modules/search/sync.md) | 獨立輪詢，同實體先後處理，重讀資料建文件 |

[Node 消費器](../../backend/src/infrastructure/redis-stream/worker.ts) 對[解碼](../../backend/src/infrastructure/redis-stream/decoder.ts)失敗的資料記錄、確認並捨棄。能解成 JSON 但業務契約驗證失敗屬 handler 例外，留在 Pending Entries List。與 [Python 批次確認](../../python/infrastructure/message_queue/worker.py) 的粒度不同。圖與工作結果預設每批 5，閒置 30 秒可認領。見 [Stream 整合案例](../../backend/test/integration/redis-stream.spec.ts)。

### 三條典型寫入路徑

- [建立 Archive](modules/archive/archive-create.md) 與[建立 Concept](modules/ontology/concept-create.md) 在受理時一併寫入 EntityState、WorkflowState 與入口 Outbox。Neo4j 提交後實體才成立。這兩個入口不再發送舊版 Search Sync。
- [刪除](modules/archive/archive-delete.md) 先寫帳本，[還原](modules/archive/archive-restore.md) 則先變更圖再核銷。核對同一 deletionId 下的明細、邊和圖結果才能區分尚未同步與部分還原。
- [上傳計畫](modules/archive/archive-upload.md) 的一般匯入先建圖再分派，[逐檔整合](modules/archive/archive-integration.md) 的新版本先正式儲存再切換圖。硬連結、目錄複製與 SQL、Neo4j 不共享交易。

### SSE 與快取

[事件發布器](../../backend/src/infrastructure/sse/publisher/sse-event-publisher.ts) 驗證 [SSE 契約](../../backend/src/infrastructure/sse/event.ts)，先寫 akigumo:sse:events:stream，再以 akigumo:sse:events 發布 Stream ID。GRAPH_CHANGED 可帶關聯或等價範圍，ARCHIVE_CHANGED 可帶上傳結果。ARCHIVE_DELETED 和 CONCEPT_DELETED 有 schema，不能只憑定義假定刪除流程一定發送這兩種事件。
[連線](../../backend/src/infrastructure/sse/handler.ts) 優先取 after，其次 Last-Event-ID，約每 15 秒送心跳。[Broker](../../backend/src/infrastructure/sse/broker/sse-broker.ts) 先訂閱並暫存即時 ID，再用 [Stream](../../backend/src/infrastructure/sse/stream/sse-stream.ts) 排除游標重播，最後處理暫存。Stream 近似保留 10000 筆。早於首筆的游標會使連線失敗。重播與即時通知可能重疊，收到事件應依識別更新並重讀權威資料。

[共用快取](../../backend/src/infrastructure/cache/cache.ts) 以記憶體 Keyv 和 Redis cache 組成，鍵為 `akigumo:模組:識別`，批次失效先去重再每 50 筆處理。[檔案串流](modules/system/archive.md) 快取中繼資料，仍在讀取時查實體路徑。

## 診斷順序

先取得 workflowId，對照 WorkflowState 的 status、lastError 和 snapshot。再按 Outbox.id 排列該工作各 operation，檢查 attempts、scheduledAt、processingId 和 workflowResultProcessedAt。圖請求以 sourceOutboxId 找結果列。上傳先把 planId 轉到 runId 與逐檔 ID。搜尋另以 entityType 和 entityId 對照待辦與現行文件。未確認副作用前，重發 HTTP 可能建立另一個工作。
