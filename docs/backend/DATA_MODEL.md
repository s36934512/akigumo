# 儲存策略與資料模型

[索引](README.md) · [執行模型](ARCHITECTURE.md) · [差異紀錄](REVIEW.md)

## 權威來源與連接鍵

| 問題 | 判定依據 | 不足以單獨判定的資訊 |
|---|---|---|
| 內容叫什麼、屬於哪種類型 | PostgreSQL Archive、Concept 等實體 | 索引中的名稱可能滯後 |
| Archive 在哪裡、順序為何、移除了哪個位置 | Neo4j 父節點到 Archive 的 CONTAINS | SQL Archive 沒有父欄或 deletedAt |
| 哪些檔案可顯示與下載 | DISPLAY_AS、DERIVED 選檔，SQL File 指向實際位元內容 | 只有實體列未必已有檔案 |
| 哪筆刪除仍需處理 | ArchiveDeletion 與未結明細，加上圖邊 deletionId | 批次欄位無法表達共享子樹的所有邊 |
| 哪些概念互相等價 | EQUIVALENT_TO 直接邊及其連通分量 | 群組 ID 可因重建改變 |
| 工作是否完成 | WorkflowState、對應 Outbox 及領域結果 | BullMQ 完成、Stream ACK 或 SSE 都只證明局部步驟 |
| 搜尋是否可見 | 搜尋文件、SQL 補值及有效歸屬 | 單一同步任務完成無法保證其他服務也已更新 |

## PostgreSQL

[Prisma 配置](../../backend/prisma/models/schema.prisma) 產生 Client 與 Zod。資料庫依[初始 migration](../../backend/prisma/models/migrations/20261223141828_init/migration.sql)、[派送 trigger](../../backend/prisma/models/migrations/20261223142000_add_outbox_dispatch_trigger/migration.sql) 和[活動 migration](../../backend/prisma/models/migrations/20261228000000_activity/migration.sql) 建立。trigger 不在 Prisma model 內，驗證模型時須另讀 SQL。

以下只有刪除批次與明細為實際外鍵。其他 ID 包含跨庫和多型參照，需由操作層維持。表格後附完整持久欄位，邏輯名稱與欄名分列。

```mermaid
erDiagram
    ArchiveDeletion ||--o{ ArchiveDeletionItem : "包含"
    ArchiveDeletion {
        uuid id PK
        string parentType
        uuid parentId
        datetime deletedAt
        datetime restoredAt
    }
    ArchiveDeletionItem {
        uuid deletionId PK, FK
        uuid archiveId PK
        datetime resolvedAt
        string resolution
    }
```

### 實體、刪除與活動

- [Archive](../../backend/prisma/models/archive.prisma) 的 type 為 WORK、SERIES、COLLECTION、FILE_CONTAINER，建有 type 索引。前二者及集合可由建立入口產生，容器主要由上傳建立。位置模型見[清單](modules/archive/archive-query.md)。
- [File](../../backend/prisma/models/file.prisma) 允許實體路徑、格式、大小和雜湊尚未填入。extensionCode、mimeType、checksum、createdByWorkflowId 分別有索引，checksum 不唯一。createdByWorkflowId 在不同階段可能是上傳主工作或逐檔工作。isOriginal 是檔案屬性，版本讀取另以 DERIVED 邊辨認。
- [Concept](../../backend/prisma/models/concept.prisma) 區分使用者 metadata 與 systemMetadata。deletedAt 表示軟刪，verifiedAt 判定驗證狀態。version 預設 1，編輯器沒有以此做條件更新。名稱不唯一。
- [刪除帳本](../../backend/prisma/models/deletion.prisma) 兩表未另映射表名。明細另有 archiveId 索引，外鍵刪除與更新均級聯。resolution 可為 RESTORED 或 PERMANENTLY_DELETED，後者及 permanentlyDeletedAt 欄位存在，現行註冊清單未提供永久刪除操作。
- [活動](../../backend/prisma/models/activity.prisma) 以 Archive 為進度單位、session 為歷史單位。曝光複合唯一鍵依次為 sessionId、source、context、archiveId。進度按 lastViewedAt 和 archiveId 建索引。歷史以 lastActiveAt、id 建一般與指定 Archive 的索引，曝光以 occurredAt、id 建一般及按 Archive、source 的索引。來源列舉涵蓋瀏覽、搜尋、隨機推薦、概念、續看及歷史。

### 工作與投影

[WorkflowState 和 Outbox](../../backend/prisma/models/outbox.prisma) 依 workflowId 邏輯相連，工作衍生關係以 correlationId 索引追蹤。snapshot 存 XState 狀態，data 另存輸入或領域資料。上傳計畫也用 snapshot 記解析進度，schemaVersion 參與條件更新。不得假設所有列都能交給同一台狀態機還原。

| 欄位或條件 | 核心 Outbox | [SearchSyncOutbox](../../backend/prisma/models/search.prisma) |
|---|---|---|
| 派送單位 | operation、JSON payload、priority | ARCHIVE 或 CONCEPT 的 UPSERT 或 DELETE |
| 認領排序 | 到期後依 id | 同實體依 createdAt、id，跨實體先看 scheduledAt |
| attempts | 可重試失敗或租約過期時增加 | 認領時增加 |
| processingId | 任務持有者，派送至 BullMQ | 工作持有者，直接呼叫索引 |
| 結果識別 | sourceOutboxId 可空且唯一，workflowResultProcessedAt 防重複推進 | completedAt 記完成，不推進業務機器 |
| 索引 | status、scheduledAt、createdAt，另有 workflowId | 同一排程索引，另有 entityType、entityId、createdAt |

## Neo4j

[啟動初始化](../../python/graph_refinement/bootstrap.py) 保證 Root.singletonKey 唯一，MERGE ROOT，兩種修訂值缺省為 1。另建立 Concept、EquivalenceGroup、EquivalenceGate、EquivalenceOperation 的 id 唯一性，以及 EQUIVALENT_TO.pair 和 MEMBER_OF.conceptId 唯一性。該初始化函式未列 Archive.id 或 File.id 的唯一約束，不由 SQL 主鍵推定圖已有同等約束。

```mermaid
flowchart LR
    R[Root 或 Archive] -->|CONTAINS| A[Archive]
    A -->|HAS_CONCEPT| C[Concept]
    A -->|WITH| S[Statement]
    C -->|WITH| S
    S -->|ABOUT_KEY| K[Concept 鍵]
    S -->|WITH| V[Concept 值]
    C -->|EQUIVALENT_TO| Q[Concept]
    C -->|MEMBER_OF| G[EquivalenceGroup]
    A -->|COVER| FC[FileContainer]
    W[Work] -->|SOURCE_OF| FC
    FC -->|CONTAINS| F[File]
    FC -->|DISPLAY_AS| D[顯示 File]
    F -->|DERIVED| D
```

上圖為可出現的關係，並非所有類型皆可作父節點。FileContainer 同時帶 Archive 標籤。容器到 File 的 CONTAINS 和父到 Archive 的歸屬以終點類型區分。COVER.position 為封面次序，歸屬 position 為分數索引鍵，兩者不可互用。檔案版本另有 NEXT。圖屬性與日期轉換見[節點生成](../../python/graph_refinement/cypher/nodes.py)、[關係生成](../../python/graph_refinement/cypher/relationships.py)及[投影 schema](../../backend/src/modules/graph/graph-sync/shared/archive-projection.schema.ts)。

- _positionLock 是取得父寫鎖的更新欄位，_collectionRevision 才是對外使用的集合修訂值。_containmentLock 用於掛接、刪除與復原等跨端點檢查。_archiveDataRevision 追蹤多範圍投影，詳見 [pipeline](../../python/graph_refinement/core/pipeline.py)。
- Archive 的有效歸屬要求父為 Archive 或指定 Root，且邊 deletedAt 為空。相同作品可在一處有效、另一處已刪。[垃圾桶](modules/archive/archive-trash.md)與[統計](modules/statistics/statistics-overview.md)的計數有不同分母。
- Concept 和 Statement 以 Delete 標籤表達刪除，Statement.validTo 非空表示已退役。查詢是否同時檢查兩條件須依各自 Cypher，詳見[共用片段](modules/graph/cypher.md)。

## 持久欄位對照

型別尾端 `?` 表示可空。表內保留 Prisma 的型別、預設值和主鍵標記。未指定預設值以「—」表示。關聯虛擬欄位不列為 SQL 欄。

### Archive · `archive`

| Prisma | SQL 欄 | 型別 | 預設或自動行為 |
|---|---|---|---|
| `id` | `id` | `String (UUID)` | `dbgenerated("uuidv7()")`、主鍵 |
| `name` | `name` | `String` | — |
| `description` | `description` | `String?` | — |
| `metadata` | `metadata` | `Json?` | — |
| `type` | `type` | `ArchiveType` | — |
| `createdAt` | `created_at` | `DateTime` | `now()) @map("created_at"` |
| `updatedAt` | `updated_at` | `DateTime` | Prisma 更新時間 |

### File · `file`

| Prisma | SQL 欄 | 型別 | 預設或自動行為 |
|---|---|---|---|
| `id` | `id` | `String (UUID)` | `dbgenerated("uuidv7()")`、主鍵 |
| `originalName` | `original_name` | `String?` | — |
| `systemName` | `system_name` | `String?` | — |
| `physicalPath` | `physical_path` | `String?` | — |
| `extensionCode` | `extension_code` | `String?` | — |
| `mimeType` | `mime_type` | `String?` | — |
| `size` | `size` | `BigInt?` | — |
| `checksum` | `checksum` | `String?` | — |
| `metadata` | `metadata` | `Json?` | — |
| `isOriginal` | `is_original` | `Boolean` | `false) @map("is_original"` |
| `createdByWorkflowId` | `created_by_workflow_id` | `String? (UUID)` | — |
| `createdAt` | `created_at` | `DateTime` | `now()) @map("created_at"` |
| `updatedAt` | `updated_at` | `DateTime` | Prisma 更新時間 |
| `deletedAt` | `deleted_at` | `DateTime?` | — |
| `lastScannedAt` | `last_scanned_at` | `DateTime?` | — |

### Concept · `concept`

| Prisma | SQL 欄 | 型別 | 預設或自動行為 |
|---|---|---|---|
| `id` | `id` | `String (UUID)` | `dbgenerated("uuidv7()")`、主鍵 |
| `name` | `name` | `String` | — |
| `description` | `description` | `String?` | — |
| `metadata` | `metadata` | `Json?` | — |
| `systemMetadata` | `system_metadata` | `Json?` | — |
| `version` | `version` | `Int` | `1` |
| `createdAt` | `created_at` | `DateTime` | `now()) @map("created_at"` |
| `updatedAt` | `updated_at` | `DateTime` | Prisma 更新時間 |
| `deletedAt` | `deleted_at` | `DateTime?` | — |
| `verifiedAt` | `verified_at` | `DateTime?` | — |
| `verifiedBy` | `verified_by` | `String? (UUID)` | — |

### ArchiveDeletion · `ArchiveDeletion`

| Prisma | SQL 欄 | 型別 | 預設或自動行為 |
|---|---|---|---|
| `id` | `id` | `String (UUID)` | `uuid()`、主鍵 |
| `parentType` | `parentType` | `ArchiveParentType` | — |
| `parentId` | `parentId` | `String? (UUID)` | — |
| `deletedAt` | `deletedAt` | `DateTime` | `now()` |
| `restoredAt` | `restoredAt` | `DateTime?` | — |
| `permanentlyDeletedAt` | `permanentlyDeletedAt` | `DateTime?` | — |

### ArchiveDeletionItem · `ArchiveDeletionItem`

| Prisma | SQL 欄 | 型別 | 預設或自動行為 |
|---|---|---|---|
| `deletionId` | `deletionId` | `String (UUID)` | 複合主鍵 |
| `archiveId` | `archiveId` | `String (UUID)` | 複合主鍵 |
| `resolvedAt` | `resolvedAt` | `DateTime?` | — |
| `resolution` | `resolution` | `ArchiveDeletionResolution?` | — |

### ViewingProgress · `viewing_progress`

| Prisma | SQL 欄 | 型別 | 預設或自動行為 |
|---|---|---|---|
| `archiveId` | `archive_id` | `String (UUID)` | 主鍵 |
| `sessionId` | `session_id` | `String (UUID)` | — |
| `fileId` | `file_id` | `String (UUID)` | — |
| `pageIndex` | `page_index` | `Int?` | — |
| `positionMs` | `position_ms` | `Int?` | — |
| `completed` | `completed` | `Boolean` | `false` |
| `firstViewedAt` | `first_viewed_at` | `DateTime` | — |
| `lastViewedAt` | `last_viewed_at` | `DateTime` | — |
| `startedAt` | `started_at` | `DateTime` | — |

### ViewingHistory · `viewing_history`

| Prisma | SQL 欄 | 型別 | 預設或自動行為 |
|---|---|---|---|
| `id` | `id` | `String (UUID)` | 主鍵 |
| `archiveId` | `archive_id` | `String (UUID)` | — |
| `source` | `source` | `ActivitySource?` | — |
| `startedAt` | `started_at` | `DateTime` | — |
| `lastActiveAt` | `last_active_at` | `DateTime` | — |
| `endedAt` | `ended_at` | `DateTime?` | — |
| `sequence` | `sequence` | `Int` | — |
| `fileId` | `file_id` | `String (UUID)` | — |
| `pageIndex` | `page_index` | `Int?` | — |
| `positionMs` | `position_ms` | `Int?` | — |
| `completed` | `completed` | `Boolean` | `false` |

### ArchiveImpression · `archive_impression`

| Prisma | SQL 欄 | 型別 | 預設或自動行為 |
|---|---|---|---|
| `id` | `id` | `String (UUID)` | `dbgenerated("uuidv7()")`、主鍵 |
| `archiveId` | `archive_id` | `String (UUID)` | — |
| `source` | `source` | `ActivitySource` | — |
| `context` | `context` | `String (400)` | — |
| `sessionId` | `session_id` | `String (UUID)` | — |
| `occurredAt` | `occurred_at` | `DateTime` | — |

### Outbox · `outbox`

| Prisma | SQL 欄 | 型別 | 預設或自動行為 |
|---|---|---|---|
| `id` | `id` | `BigInt` | `autoincrement()`、主鍵 |
| `workflowId` | `workflow_id` | `String? (UUID)` | — |
| `sourceOutboxId` | `source_outbox_id` | `BigInt?` | 唯一 |
| `operation` | `operation` | `String` | — |
| `priority` | `priority` | `Int` | `10` |
| `payload` | `payload` | `Json` | — |
| `status` | `status` | `OutboxStatus` | `PENDING` |
| `attempts` | `attempts` | `Int` | `0` |
| `lastError` | `last_error` | `String?` | — |
| `createdAt` | `created_at` | `DateTime` | `now()) @map("created_at"` |
| `updatedAt` | `updated_at` | `DateTime` | Prisma 更新時間 |
| `scheduledAt` | `scheduled_at` | `DateTime?` | — |
| `processingStartedAt` | `processing_started_at` | `DateTime?` | — |
| `processingId` | `processing_id` | `String? (UUID)` | — |
| `workflowResultProcessedAt` | `workflow_result_processed_at` | `DateTime?` | — |

### WorkflowState · `workflow_state`

| Prisma | SQL 欄 | 型別 | 預設或自動行為 |
|---|---|---|---|
| `id` | `id` | `String (UUID)` | `dbgenerated("uuidv7()")`、主鍵 |
| `workflowType` | `workflow_type` | `String` | — |
| `correlationId` | `correlation_id` | `String? (UUID)` | — |
| `status` | `status` | `String` | — |
| `data` | `data` | `Json?` | — |
| `snapshot` | `snapshot` | `Json?` | — |
| `lastError` | `last_error` | `String?` | — |
| `schemaVersion` | `schema_version` | `Int` | `1) @map("schema_version"` |
| `createdAt` | `created_at` | `DateTime` | `now()) @map("created_at"` |
| `updatedAt` | `updated_at` | `DateTime` | Prisma 更新時間 |

### SearchSyncOutbox · `search_sync_outbox`

| Prisma | SQL 欄 | 型別 | 預設或自動行為 |
|---|---|---|---|
| `id` | `id` | `BigInt` | `autoincrement()`、主鍵 |
| `entityType` | `entity_type` | `SearchSyncEntityType` | — |
| `entityId` | `entity_id` | `String (UUID)` | — |
| `operation` | `operation` | `SearchSyncOperation` | — |
| `status` | `status` | `OutboxStatus` | `PENDING` |
| `attempts` | `attempts` | `Int` | `0` |
| `scheduledAt` | `scheduled_at` | `DateTime` | `now()) @map("scheduled_at"` |
| `completedAt` | `completed_at` | `DateTime?` | — |
| `processingStartedAt` | `processing_started_at` | `DateTime?` | — |
| `processingId` | `processing_id` | `String? (UUID)` | — |
| `createdAt` | `created_at` | `DateTime` | `now()) @map("created_at"` |
| `updatedAt` | `updated_at` | `DateTime` | Prisma 更新時間 |
