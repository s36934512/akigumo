# 建立 Archive

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

建立作品、系列或集合，支援隱含根目錄與明確多父歸屬。

## 2. 設計目標與原因

**設計依據**　以 Workflow ID 衍生實體 ID，使工作結果發布失敗後再執行仍指向同一列。

## 3. 職責與邊界

Node 建立實體及搜尋意圖。圖投影、標籤及尾端位置由 Worker 處理。檔案容器另由上傳建立。

## 4. 程式碼結構

入口與實作見 [archive/archive-create](../../../../backend/src/modules/archive/archive-create)。

- 模組根目錄　[archive-create.handler.ts](../../../../backend/src/modules/archive/archive-create/archive-create.handler.ts)、[archive-create.route.ts](../../../../backend/src/modules/archive/archive-create/archive-create.route.ts)、[archive-create.schema.ts](../../../../backend/src/modules/archive/archive-create/archive-create.schema.ts)、[archive-create.service.ts](../../../../backend/src/modules/archive/archive-create/archive-create.service.ts)、[archive-create.workflow-input.ts](../../../../backend/src/modules/archive/archive-create/archive-create.workflow-input.ts)、[index.ts](../../../../backend/src/modules/archive/archive-create/index.ts)
- `workflow`　[archive-create.logic.ts](../../../../backend/src/modules/archive/archive-create/workflow/archive-create.logic.ts)、[archive-create.machine.ts](../../../../backend/src/modules/archive/archive-create/workflow/archive-create.machine.ts)、[archive-create.workflow-schema.ts](../../../../backend/src/modules/archive/archive-create/workflow/archive-create.workflow-schema.ts)

跨目錄追蹤見 [archive-create.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-create/archive-create.task.ts)、[archive_create.py](../../../../python/graph_refinement/operations/archive_create.py)、[contains_position.py](../../../../python/graph_refinement/services/contains_position.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/create

- 輸入為 `{type: WORK/SERIES/COLLECTION, name: string, parentList?: [{type: ROOT} 或 {type: ARCHIVE, archiveId: uuid}]}`。
- `202` 回應為 `{workflowId: uuid}`。

名稱 trim 後非空。雖然共用型別包含 ROOT，superRefine 拒絕任何明列 ROOT 及重複父。省略或空清單表示隱含 ROOT。

## 6. 資料模型

Archive.id 取 `v5("archive", workflowId)`。Graph Sync 重讀 id、type、name、createdAt、updatedAt 並整理 archiveProps。

## 7. 執行流程

先建立工作。處理器在 SQL 交易驗父、createManyAndReturn 並排入 ARCHIVE UPSERT。收到成功後送出 archive-create。Python 按型別 merge_work、merge_series 或 merge_collection，再逐父 append_contains。

## 8. 核心邏輯與演算法

WORK 可置於 COLLECTION 或 SERIES，其餘僅能置於 COLLECTION。SQL 合格父數須等於指定數。圖端空父列轉單一 ROOT，鎖父後在末鍵之後分配新鍵。

## 9. 業務規則與不變條件

指定一般父時不額外建立 ROOT。沒有以名稱唯一化 Archive。

## 10. Workflow 與事件

`ARCHIVE_CREATE_FLOW_V1` 的初始狀態為 `RECEIVING_REQUEST`。ARCHIVE_CREATE_SUCCEEDED 帶回 archiveId 和 parentList，交給圖同步。搜尋同步獨立完成。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `RECEIVING_REQUEST` | `ARCHIVE_CREATE_SUCCEEDED` | — | `SYNCING_GRAPH` | `handleCreateSuccess`、`prepareGraphSyncIntent` |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

同一工作重跑時 skipDuplicates，無新列就沿用 ID 且不再 enqueue。新 HTTP 產生另一工作。圖端已存在位置可沿用。

## 12. 錯誤處理與復原

父類型不合法拋 NonRetryableError。圖投影失敗時 SQL 與搜尋任務可能已提交，應先按衍生 ID 查證。

## 13. 模組依賴與互動

和掛接共用 Python 位置服務，與 Search Sync 共用 PostgreSQL 任務表。

相關設計見 [多父掛接與候選預覽](archive-attach.md)、[Graph Sync 任務與 Python 執行](../graph/graph-sync.md)、[搜尋同步工作與租約](../search/sync.md)。

## 14. 測試規格與覆蓋

契約驗證父清單。整合測試包含結果發布失敗後重送，端對端驗證多父且無隱含根。

驗證依據見 [單元 · archive-contract](../../../../backend/test/unit/archive-contract.spec.ts)、[整合 · workflow](../../../../backend/test/integration/workflow.spec.ts)、[端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　SQL 驗父不判定圖上的有效歸屬。圖節點存在與否須待 Worker 驗證。
