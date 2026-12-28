# 上傳計畫、確認與回復

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

在正式註冊之前接收、解析及預覽檔案。使用者確認子集後，伺服器繼續處理並提供逐項結果。

## 2. 設計目標與原因

**設計依據**　[上傳計畫原始決策與範例](../../../upload-plan.md) 要求可取消、部分選取與關閉頁面後繼續執行。暫存計畫、批次分派和逐檔工作因此有各自的狀態。

## 3. 職責與邊界

Tus 管傳輸，plan 管選取、相依條件與復原，主機器管圖註冊及分派，Integration 負責實際轉檔和儲存。計畫成功需等逐檔結果。

## 4. 程式碼結構

入口與實作見 [archive/archive-upload](../../../../backend/src/modules/archive/archive-upload)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/archive/archive-upload/index.ts)
- `finished`　[finished.processor.ts](../../../../backend/src/modules/archive/archive-upload/finished/finished.processor.ts)、[finished.schema.ts](../../../../backend/src/modules/archive/archive-upload/finished/finished.schema.ts)、[finished.service.ts](../../../../backend/src/modules/archive/archive-upload/finished/finished.service.ts)
- `intent`　[intent.handler.ts](../../../../backend/src/modules/archive/archive-upload/intent/intent.handler.ts)、[intent.route.ts](../../../../backend/src/modules/archive/archive-upload/intent/intent.route.ts)、[intent.schema.ts](../../../../backend/src/modules/archive/archive-upload/intent/intent.schema.ts)、[intent.workflow-input.ts](../../../../backend/src/modules/archive/archive-upload/intent/intent.workflow-input.ts)
- `plan`　[plan.disk-guard.ts](../../../../backend/src/modules/archive/archive-upload/plan/plan.disk-guard.ts)、[plan.execute.ts](../../../../backend/src/modules/archive/archive-upload/plan/plan.execute.ts)、[plan.handler.ts](../../../../backend/src/modules/archive/archive-upload/plan/plan.handler.ts)、[plan.prepare.ts](../../../../backend/src/modules/archive/archive-upload/plan/plan.prepare.ts)、[plan.recovery.ts](../../../../backend/src/modules/archive/archive-upload/plan/plan.recovery.ts)、[plan.route.ts](../../../../backend/src/modules/archive/archive-upload/plan/plan.route.ts)、[plan.schema.ts](../../../../backend/src/modules/archive/archive-upload/plan/plan.schema.ts)、[plan.service.ts](../../../../backend/src/modules/archive/archive-upload/plan/plan.service.ts)、[plan.store.ts](../../../../backend/src/modules/archive/archive-upload/plan/plan.store.ts)、[plan.target.ts](../../../../backend/src/modules/archive/archive-upload/plan/plan.target.ts)
- `workflow`　[archive-upload.logic.ts](../../../../backend/src/modules/archive/archive-upload/workflow/archive-upload.logic.ts)、[archive-upload.machine.ts](../../../../backend/src/modules/archive/archive-upload/workflow/archive-upload.machine.ts)、[archive-upload.workflow-schema.ts](../../../../backend/src/modules/archive/archive-upload/workflow/archive-upload.workflow-schema.ts)

跨目錄追蹤見 [tus-server.ts](../../../../backend/src/infrastructure/tus/tus-server.ts)、[worker.ts](../../../../backend/src/infrastructure/queue/archive-upload-finished/worker.ts)、[file-registry.task.ts](../../../../backend/src/modules/graph/graph-sync/file-registry/file-registry.task.ts)、[file-registry.upload-layout.ts](../../../../backend/src/modules/graph/graph-sync/file-registry/file-registry.upload-layout.ts)、[upload.py](../../../../python/graph_refinement/services/upload.py)、[file_registry.py](../../../../python/graph_refinement/operations/file_registry.py)、[extract_archive.py](../../../../scripts/archive/extract_archive.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/intent

- 輸入為 `{parent: {type: ROOT} 或 {type: ARCHIVE, archiveId: uuid}, operation?: IMPORT_WORK/APPEND_FILES/NEW_VERSION, compression?: KEEP/EXTRACT, fileList: [{id: uuid, name: string, size: integer≥0, metadata?: JSON}]≥1}`。
- `200` 回應為 `{workflowId: uuid, planId: uuid}`。
- 另列狀態碼 400。

### POST /archive/upload-plan

- 輸入為 `{planId: uuid, command: READ/CONFIRM/CANCEL/RETRY, selectedIdList?: [uuid]≤10000}`。
- `200` 回應為 `{planId: uuid, status: PREPARING/READY/EXECUTING/COMPLETED/FAILED/CANCELLED/EXPIRED, expiresAt: number, target?: {archiveId: uuid, expectedDisplayId?: uuid 或 null, operation: IMPORT_WORK/APPEND_FILES/NEW_VERSION, compression?: KEEP/EXTRACT}, uploaded: number, total: number, parsed: number, itemList: [{id: uuid, name: string, size: number, mimeType: string/null, checksum: string/null, path: string, extension: string/null, sourceId: uuid 或 null, action: CREATE_WORK/CREATE_FILE_CONTAINER/APPEND_FILE_VERSION, sourceOnly?: boolean, workId?: uuid, workName?: string, sameName: boolean, sameContent: boolean, result?: SKIP/PENDING/SUCCESS/FAILED, error?: string}], current: {id: uuid, name: string, size: number, mimeType: string/null, checksum: string/null} 或 null, error: string/null, retryable: boolean}`。
- 另列狀態碼 400、404、409。

intent 回傳的 workflowId 與 planId 相同。Tus metadata 須帶 planId 與對應輸入 token 即 fileId。計畫命令為 strict 物件，只有 CONFIRM 必須且可以帶 selectedIdList。READ 取整份清單。

| 父範圍 | 操作 | 解析規則 |
|---|---|---|
| ROOT | 省略操作及 compression | 一般檔建容器，展開壓縮檔建立作品，最多三層 |
| Collection、Series | IMPORT_WORK | 頂層一般檔及展開的封裝建立作品，最多三層，禁止指定 compression |
| Work | APPEND_FILES | KEEP 保留容器，EXTRACT 只展開一層，壓縮來源另以 SOURCE_OF 保留 |
| FileContainer | NEW_VERSION | 限單檔，禁止 compression，保留原容器，不解壓 |

## 6. 資料模型

`ARCHIVE_UPLOAD_PLAN_V1` 使用 WorkflowState.data 保存 uploadList、itemList、目標、相依摘要及結果。輸入 token、伺服器項目 UUID、Tus uploadId 分開。workId 由 itemId 衍生。確認時另建 runId，correlationId 指回計畫。逐檔工作使用 File.id，非版本檔另有同 ID 的 FILE_CONTAINER。

## 7. 執行流程

### 暫存與解析

1. createPlan 查目標 SQL 類型和圖有效歸屬。驗證檔名、相對路徑、總量與磁碟，寫 PREPARING。此時沒有正式 File 或 Archive。
2. Tus 建立與結束都鎖計畫列，僅接受有效 PREPARING、相符大小與 token。首次綁定 uploadId，完成時須符合原 ID。舊版無 planId 的已開始傳輸在完成時才走 BullMQ，按 File.createdByWorkflowId 產生 ARCHIVE_UPLOAD_FINISHED，檢查原檔歸屬、移檔、驗大小及回填路徑。
3. 全部傳完後，以 status、schemaVersion 和 updatedAt 競爭 ANALYZING。由 Tus 硬連結到計畫目錄，讀格式及 SHA-256，依深度解壓。首項和每 50 項記解析進度，對外仍顯示 PREPARING。成功保存 READY。

### 確認與執行

1. 選取必須非空、無重複且不可直接點選 sourceOnly。遞迴先納入來源並用 Map 去重。APPEND_FILES 採提交順序，其他操作按計畫順序。未選項標 SKIP。
2. 確認前逐項重驗存在、大小、checksum。交易內鎖計畫及指定 Archive，重查 stamp。將檔案硬連結至 TMP_PROCESS 下的 original，已有路徑需比對 inode。
3. 同筆交易建立 File、必要的容器與作品、搜尋 UPSERT、INIT 主工作和 ARCHIVE_UPLOAD_INTENT，計畫改 EXECUTING。交易逾時為 120 秒。
4. 一般批次先走 FILE_REGISTRY。buildUploadLayout 要求選取 ID 及順序完全一致，建立 workList、sourceList 及按 owner 分組的 childList。Python 鎖父、比對修訂值、合併作品與來源、按序追加，再於第一個 Archive 記 uploadPlanId。完成後才分派已準備檔案。
5. NEW_VERSION 將 expectedDisplayId 交給逐檔工作，先完成儲存，再於圖交易驗證顯示版本，更新容器、NEXT 版本鏈和 DISPLAY_AS。已包含同一 File 直接返回。

## 8. 核心邏輯與演算法

### 相依摘要與限額

readDependencies 將目標類型、updatedAt、集合修訂值與顯示檔 ID 納入 SHA-256。追加時查有效直接容器，版本時包含目標容器，以 DERIVED 反查原檔，分批 5000 筆按 ID 讀未刪 File 資訊更新摘要。既有資料及本批同名或同 checksum 只標提示。

輸入及計畫各至多 10000 項，輸入與展開總量各限 10 GiB。空間檢查預設要求可用量的 90% 除以 1.5 大於要求量加 50 MiB。解壓預算另取剩餘總量與目前可用量 75% 扣除來源大小及 50 MiB 的較小值。實際解壓只接受 ZIP、RAR，另由 Python 腳本檢查路徑、成員數、宣告與實際寫入量，單檔上限 2 GiB。

## 9. 業務規則與不變條件

相對路徑長度上限 4096，禁止空段、點段及非法分隔字元，最後一段必須等於檔名。ROOT 分支可接受零大小，指定 Archive 分支要求正大小。未確認計畫由建立起 24 小時失效。只有未確認狀態可取消。

## 10. Workflow 與事件

`ARCHIVE_UPLOAD_FLOW_V1` 的初始狀態為 `VALIDATING_INTENT`。下圖為計畫狀態。下方狀態表則屬確認後的主工作。

```mermaid
stateDiagram-v2
    [*] --> PREPARING
    PREPARING --> ANALYZING
    ANALYZING --> READY
    ANALYZING --> FAILED
    READY --> EXECUTING
    EXECUTING --> COMPLETED
    EXECUTING --> FAILED
    FAILED --> EXECUTING: 可重試且通過檢查
```

前三個未確認狀態也可進入 CANCELLED 或 EXPIRED。主工作在 `PROCESSING_UPLOAD` 內的 COLLECTING 等待圖同步及可分派清單，DISPATCHING 期間仍接收舊傳輸完成，重複 ID 不再排入。主工作 SUCCESS 表示分派完成。reconcilePlan 等主工作達終態，再按逐檔工作更新 PENDING、SUCCESS、FAILED。無待處理項目時結案，非版本再次排入相關 Archive 搜尋同步，發出 ARCHIVE_CHANGED。

有指定目標時略過前置圖同步，無目標且有檔案時建立 `file-registry` 任務。`COLLECTING` 和 `DISPATCHING` 均為 `PROCESSING_UPLOAD` 子狀態。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `VALIDATING_INTENT` | `ARCHIVE_UPLOAD_INTENT_SUCCEEDED` | 有指定目標 | `PROCESSING_UPLOAD` | `handleIntentSuccess`、`handleSyncTaskSuccess` |
| `VALIDATING_INTENT` | `ARCHIVE_UPLOAD_INTENT_SUCCEEDED` | 檔案清單非空 | `PROCESSING_UPLOAD` | `handleIntentSuccess`、`prepareSyncTask` |
| `VALIDATING_INTENT` | `ARCHIVE_UPLOAD_INTENT_SUCCEEDED` | 其餘情形 | `SUCCESS` | — |
| `PROCESSING_UPLOAD` | 進入子狀態 | — | `COLLECTING` | — |
| `COLLECTING` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `COLLECTING` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | 維持原狀態 | `handleSyncTaskSuccess` |
| `COLLECTING` | `ARCHIVE_UPLOAD_FINISHED_SUCCEEDED` | — | 維持原狀態 | `markFileUploaded` |
| `COLLECTING` | 自動轉移 | `hasPendingDispatch` | `DISPATCHING` | `prepareDispatchIntent` |
| `COLLECTING` | 自動轉移 | `areAllFilesDispatched` | `SUCCESS` | — |
| `DISPATCHING` | `ARCHIVE_UPLOAD_FINISHED_SUCCEEDED` | — | 維持原狀態 | `markFileUploaded`、`clearNextIntent` |
| `DISPATCHING` | `ARCHIVE_DISPATCH_SUCCEEDED` | — | `COLLECTING` | `handleDispatchSuccess`、`clearNextIntent` |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

計畫列 FOR UPDATE 與 runId 阻止重複確認。Worker 另用第一項的計畫標記或版本 File 位置識別已提交操作。檔案連結、SQL 與圖各有不同提交點。計畫狀態以 schemaVersion 條件更新，避免舊分析覆寫新狀態。

## 12. 錯誤處理與復原

查無計畫回 404，非法選項回 400，已過期、目標或檔案變更回 409。啟動即掃描並每兩秒巡查，同程序最多兩個分析工作，逾 15 分鐘停滯可再接手。超過 30 秒仍未處理結果的失敗 Outbox 可被認領並將未終止工作標失敗。

RETRY 僅重開可重試的失敗計畫，主工作失敗重跑主工作，否則只重跑失敗子項。清快照及 lastError，沿用 ID 並以第一筆入口 payload 重建 Outbox。必要時重新驗 stamp，若圖已含本批或版本則容許重播。終態清理 Tus 和計畫暫存，未正式註冊的殘留連結須比對裝置與 inode 才移除。

## 13. 模組依賴與互動

圖服務決定落點與初始封面，逐檔工作決定實際可讀性。收到通知後需 READ 確認個別項目。

相關設計見 [逐檔分派、轉檔與正式儲存](archive-integration.md)、[Graph Sync 任務與 Python 執行](../graph/graph-sync.md)、[封面群組與候選圖片](archive-cover.md)、[搜尋同步工作與租約](../search/sync.md)。

## 14. 測試規格與覆蓋

整合測試核對只保留計畫、負大小與啟動回收。端對端涵蓋版本、排序、拒絕路徑穿越、取消過期、過時目標、並行確認、部分失敗重試及封面。

驗證依據見 [單元 · detail-upload](../../../../backend/test/unit/detail-upload.spec.ts)、[整合 · upload](../../../../backend/test/integration/upload.spec.ts)、[端對端 · detail-upload](../../../../backend/test/e2e/detail-upload.spec.ts)、[test_detail_upload.py](../../../../python/tests/test_detail_upload.py)。

## 15. 已知限制與技術債

**已知限制**　硬連結要求共用檔案系統。版本與一般批次的圖可見時點不同。正式註冊後某檔失敗不會整批回滾。
