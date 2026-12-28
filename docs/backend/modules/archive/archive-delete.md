# 將歸屬移入垃圾桶

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

按指定父節點移除一批直接歸屬，保留可供還原的批次與子樹資訊。

## 2. 設計目標與原因

**設計依據**　同一作品能同時屬於多個集合。把刪除標記放在關係上，並保護仍由外部父節點引用的分支，可讓另一個集合繼續瀏覽共用內容。

## 3. 職責與邊界

Node 驗證範圍並建立刪除帳本，Python 在圖交易內決定哪些邊要標記。本操作保留 Archive、File、實體檔和搜尋文件。

## 4. 程式碼結構

入口與實作見 [archive/archive-delete](../../../../backend/src/modules/archive/archive-delete)。

- 模組根目錄　[archive-delete.cypher.ts](../../../../backend/src/modules/archive/archive-delete/archive-delete.cypher.ts)、[archive-delete.graph-repository.ts](../../../../backend/src/modules/archive/archive-delete/archive-delete.graph-repository.ts)、[archive-delete.handler.ts](../../../../backend/src/modules/archive/archive-delete/archive-delete.handler.ts)、[archive-delete.route.ts](../../../../backend/src/modules/archive/archive-delete/archive-delete.route.ts)、[archive-delete.schema.ts](../../../../backend/src/modules/archive/archive-delete/archive-delete.schema.ts)、[archive-delete.service.ts](../../../../backend/src/modules/archive/archive-delete/archive-delete.service.ts)、[archive-delete.workflow-input.ts](../../../../backend/src/modules/archive/archive-delete/archive-delete.workflow-input.ts)、[index.ts](../../../../backend/src/modules/archive/archive-delete/index.ts)
- `workflow`　[archive-delete.logic.ts](../../../../backend/src/modules/archive/archive-delete/workflow/archive-delete.logic.ts)、[archive-delete.machine.ts](../../../../backend/src/modules/archive/archive-delete/workflow/archive-delete.machine.ts)、[archive-delete.workflow-schema.ts](../../../../backend/src/modules/archive/archive-delete/workflow/archive-delete.workflow-schema.ts)

跨目錄追蹤見 [deletion.prisma](../../../../backend/prisma/models/deletion.prisma)、[archive-delete.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-delete/archive-delete.task.ts)、[archive_delete.py](../../../../python/graph_refinement/operations/archive_delete.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### DELETE /archive

- 輸入為 `{parent: {type: ROOT} 或 {type: ARCHIVE, archiveId: uuid}, archiveIdList: [uuid]≥1}`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

`archiveIdList` 須非空且不重複。202 提供 Workflow ID，deletionId 要到處理器寫入後才產生。本模組沒有專用狀態 GET。

## 6. 資料模型

`ArchiveDeletion` 保存 parentType、parentId 和 deletedAt，ROOT 的 parentId 為 null。`ArchiveDeletionItem` 的複合鍵是 deletionId、archiveId，僅列使用者選取的入口。圖邊上的 deletionId 可涵蓋更多後代。

## 7. 執行流程

1. `publishWorkflow` 同筆建立 INIT 與 ARCHIVE_DELETE Outbox。
2. 處理器對指定父節點 UNWIND 去重後的 ID，以 OPTIONAL MATCH 計算要求與有效直接子項的 DISTINCT 數量。兩者須等於輸入長度。
3. `createArchiveDeletion` 在 PostgreSQL 交易建立批次及明細。Graph Sync 以 deletionId 重讀帳本，組出父物件與 archiveIdList。
4. `ArchiveDeleteOperation` 驗證並在同筆圖交易尋找候選邊、邊界及保留節點，標記後回傳變動邊的 elementId 和兩端 ID。結果經 Graph Result 發出 GRAPH_CHANGED，工作再進入終態。

## 8. 核心邏輯與演算法

### 候選集合與保護範圍

由入口邊接長度 `0..` 的向下路徑。每條邊必須有效或已屬於本批次。合併入口及路徑，以關係去重，使用交易內的 elementId 區分相同端點。若候選終點另有來自外部 Archive 的有效入邊，將該點列為邊界。從邊界沿有效候選邊取含自身的閉包，形成保留集合。

最後只寫入仍有效、未綁其他批次且**起點**不在保留集合的邊。例如 A 與 B 都包含 X，X 包含 Y。從 A 刪除 X 時，A 到 X 可以標記，X 到 Y 受保護。每次標記同時更新父節點 `_collectionRevision = coalesce(原值, 1) + 1`，一次批次可使同一父節點增加多次。

```mermaid
flowchart TD
    A[驗證直接子項] --> B[提交刪除帳本]
    B --> C[依批次重建圖命令]
    C --> D[收集入口及後代邊]
    D --> E[由外部有效入邊找保留集合]
    E --> F[標記未受保護的邊並更新修訂值]
    F --> G[提交圖交易並回報結果]
```

## 9. 業務規則與不變條件

不得接管其他批次的已刪除邊。Worker 再驗證時允許同批次已標記的直接子項，與首次接受要求時的有效邊檢查不同。

## 10. Workflow 與事件

`ARCHIVE_DELETE_FLOW_V1` 的初始狀態為 `SAVING_ARCHIVE`。成功事件帶回 deletionId。CHECK_GRAPH_SYNC 有 ID 才建立 `archive-delete` Intent，無 ID 分支直接成功。圖請求已發布時清除 nextIntent，收到圖操作成功才完成同步分支。全域未匹配事件轉 FAILED。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `SAVING_ARCHIVE` | `ARCHIVE_DELETE_SUCCEEDED` | — | `CHECK_GRAPH_SYNC` | `handleDeleteSuccess` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | `hasArchiveToSync` | `SYNCING_GRAPH` | `prepareGraphSyncIntent` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | 其餘情形 | `SUCCESS` | — |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

帳本與圖分開提交。同一圖命令重播會跳過已標記的邊，但會重新走訪目前子樹。重送原始 HTTP 可能產生不同批次。驗證與圖寫入之間沒有涵蓋兩個服務的父節點鎖。

## 12. 錯誤處理與復原

非直接子項使處理器失敗。圖工作失敗可能留下已提交的帳本。排查時以 workflowId 追到 deletionId，再核對實際帶該 ID 的邊與未結明細。沒有自動撤銷 PostgreSQL 批次的步驟。

## 13. 模組依賴與互動

垃圾桶從帳本與圖讀取，還原依批次解決明細。Graph Sync 重建請求，Graph Result 處理結果及事件。

相關設計見 [垃圾桶批次與子樹](archive-trash.md)、[批次還原與帳本核銷](archive-restore.md)、[Graph Sync 任務與 Python 執行](../graph/graph-sync.md)、[圖結果回寫與變更通知](../graph/graph-result.md)。

## 14. 測試規格與覆蓋

整合測試涵蓋空範圍、有效直接子項與共用分支計數。端對端測試核對外部父節點的共享後代與先前刪除批次。Python 測試可追查修訂值更新。

驗證依據見 [整合 · archive-lifecycle](../../../../backend/test/integration/archive-lifecycle.spec.ts)、[端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)、[test_archive_revision.py](../../../../python/tests/test_archive_revision.py)。

## 15. 已知限制與技術債

**待確認**　`_get_deletion_boundary_list` 限定 `externalParent:Archive`。若唯一外部父節點是 Root，共享節點下方的邊可能隨批次標記。需確認是否應比照一般父節點保護。無上限的路徑展開在高共享度圖中也可能產生大量中間列。
