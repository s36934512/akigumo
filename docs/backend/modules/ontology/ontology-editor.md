# 單筆與批次編輯 Concept

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

依 ID 修改名稱、說明與 metadata，同步搜尋和圖投影。

## 2. 設計目標與原因

**設計依據**　將單筆包成陣列，使兩種入口共用交易，避免批次部分修改卻排入完整同步。

## 3. 職責與邊界

不調整關係、驗證狀態或主鍵。

## 4. 程式碼結構

入口與實作見 [ontology/ontology-editor](../../../../backend/src/modules/ontology/ontology-editor)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/ontology/ontology-editor/index.ts)、[ontology-editor.service.ts](../../../../backend/src/modules/ontology/ontology-editor/ontology-editor.service.ts)、[ontology-editor.workflow-input.ts](../../../../backend/src/modules/ontology/ontology-editor/ontology-editor.workflow-input.ts)
- `batch`　[batch.handler.ts](../../../../backend/src/modules/ontology/ontology-editor/batch/batch.handler.ts)、[batch.route.ts](../../../../backend/src/modules/ontology/ontology-editor/batch/batch.route.ts)、[batch.schema.ts](../../../../backend/src/modules/ontology/ontology-editor/batch/batch.schema.ts)
- `edit`　[edit.handler.ts](../../../../backend/src/modules/ontology/ontology-editor/edit/edit.handler.ts)、[edit.route.ts](../../../../backend/src/modules/ontology/ontology-editor/edit/edit.route.ts)、[edit.schema.ts](../../../../backend/src/modules/ontology/ontology-editor/edit/edit.schema.ts)
- `workflow`　[ontology-editor.logic.ts](../../../../backend/src/modules/ontology/ontology-editor/workflow/ontology-editor.logic.ts)、[ontology-editor.machine.ts](../../../../backend/src/modules/ontology/ontology-editor/workflow/ontology-editor.machine.ts)、[ontology-editor.workflow-schema.ts](../../../../backend/src/modules/ontology/ontology-editor/workflow/ontology-editor.workflow-schema.ts)

跨目錄追蹤見 [concept-registry.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-registry/concept-registry.task.ts)、[concept.py](../../../../python/graph_refinement/operations/concept.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /ontology/editor

- 輸入為 `{name: string, description?: string, metadata?: JSON, id: uuid}`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

### POST /ontology/editor/batch

- 輸入為 `[{name: string, description?: string, metadata?: JSON, id: uuid}]≥1`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

批次非空且 ID 不重複。單筆亦必填 name。可省略的 description 和 metadata 不指定時保留原值。

## 6. 資料模型

metadata 明列 null 轉 Prisma.JsonNull。更新條件只有 id，未加入 deletedAt 或 version。

## 7. 執行流程

handler 統一 payload，updateConceptList 在互動交易中 Promise.all 各筆 update，再為更新列批次建立 CONCEPT UPSERT。

## 8. 核心邏輯與演算法

圖任務按 ID 重讀最新 name，CONCEPT_CREATE 以 MERGE 覆寫節點名稱。沒有更新歷史 Statement.type 的步驟。

## 9. 業務規則與不變條件

缺任一 ID 令整個交易失敗。改名不重新計算註冊時的 UUID。

## 10. Workflow 與事件

`ONTOLOGY_EDITOR_FLOW_V1` 的初始狀態為 `SAVING_CONCEPT`。CHECKING_GRAPH_SYNC 有資料時送 concept-registry，圖成功才完成該分支。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `SAVING_CONCEPT` | `ONTOLOGY_EDITOR_SUCCEEDED` | — | `CHECKING_GRAPH_SYNC` | `handleEditSuccess` |
| `CHECKING_GRAPH_SYNC` | 自動轉移 | `hasGraphSyncData` | `SYNCING_GRAPH` | `prepareGraphSyncIntent` |
| `CHECKING_GRAPH_SYNC` | 自動轉移 | 其餘情形 | `SUCCESS` | — |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

同一交易保證 SQL 編輯與搜尋意圖一致。未使用版本比較，較晚完成的更新可能改寫較早內容。

## 12. 錯誤處理與復原

缺目標在工作執行時失敗，202 不驗證存在性。圖或搜尋失敗需比對各自進度。

## 13. 模組依賴與互動

與註冊共用圖轉換。搜尋 Worker 再判斷目前軟刪除狀態。

相關設計見 [註冊 Concept](ontology-registry.md)、[Concept 軟刪除](ontology-delete.md)、[搜尋同步工作與租約](../search/sync.md)。

## 14. 測試規格與覆蓋

整合案例刻意讓批次缺一個目標，核對其他列及搜尋意圖共同回滾。端對端涵蓋共用投影鏈。

驗證依據見 [整合 · ontology](../../../../backend/test/integration/ontology.spec.ts)、[端對端 · ontology](../../../../backend/test/e2e/ontology.spec.ts)。

## 15. 已知限制與技術債

**待確認**　Concept.version 預設 1，此服務未遞增。已刪實體是否允許改名亦未在條件中限定。
