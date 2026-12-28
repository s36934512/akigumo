# 註冊 Concept

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

按名稱批次建立 Concept 並投影至圖與搜尋。

## 2. 設計目標與原因

**設計依據**　名稱衍生 ID 配合主鍵衝突略過，可使併發同名註冊只建立一列與一個搜尋項目。

## 3. 職責與邊界

保留首次寫入的內容。修改既有實體另有 editor。

## 4. 程式碼結構

入口與實作見 [ontology/ontology-registry](../../../../backend/src/modules/ontology/ontology-registry)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/ontology/ontology-registry/index.ts)、[ontology-registry.handler.ts](../../../../backend/src/modules/ontology/ontology-registry/ontology-registry.handler.ts)、[ontology-registry.route.ts](../../../../backend/src/modules/ontology/ontology-registry/ontology-registry.route.ts)、[ontology-registry.schema.ts](../../../../backend/src/modules/ontology/ontology-registry/ontology-registry.schema.ts)、[ontology-registry.service.ts](../../../../backend/src/modules/ontology/ontology-registry/ontology-registry.service.ts)、[ontology-registry.workflow-input.ts](../../../../backend/src/modules/ontology/ontology-registry/ontology-registry.workflow-input.ts)
- `workflow`　[ontology-registry.logic.ts](../../../../backend/src/modules/ontology/ontology-registry/workflow/ontology-registry.logic.ts)、[ontology-registry.machine.ts](../../../../backend/src/modules/ontology/ontology-registry/workflow/ontology-registry.machine.ts)、[ontology-registry.workflow-schema.ts](../../../../backend/src/modules/ontology/ontology-registry/workflow/ontology-registry.workflow-schema.ts)

跨目錄追蹤見 [concept-registry.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-registry/concept-registry.task.ts)、[concept.py](../../../../python/graph_refinement/operations/concept.py)、[nodes.py](../../../../python/graph_refinement/cypher/nodes.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /ontology/registry

- 輸入為 `[{name: string, description?: string, metadata?: JSON}]`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

請求是陣列，未設最小長度。name 必須含非空白字元，未統一大小寫或去除邊緣空白。

## 6. 資料模型

`uuidv5(concept.name, ONTOLOGY_NAMESPACE)` 作主鍵，description、metadata 寫 SQL。圖僅同步 ID 與名稱。

## 7. 執行流程

處理器以 createManyAndReturn 加 skipDuplicates 新增，在同筆 SQL 交易為實際新增列 enqueueBatch UPSERT。成功事件回傳新增 ID。

## 8. 核心邏輯與演算法

concept-registry 依 ID 重查現有列，組成 conceptId 和 conceptProps.name。CONCEPT_CREATE 以 UNWIND 和 MERGE 更新節點，建立時記 createdAt，命中時寫 updatedAt。

## 9. 業務規則與不變條件

重複名稱不覆蓋 metadata，已軟刪除的原 ID 仍可能擋住重建。

## 10. Workflow 與事件

`ONTOLOGY_REGISTRY_FLOW_V1` 的初始狀態為 `CREATING_CONCEPT`。CHECK_GRAPH_SYNC 只在新增 ID 非空才發送圖命令。搜尋任務不參與 Workflow 終態。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `CREATING_CONCEPT` | `ONTOLOGY_REGISTRY_SUCCEEDED` | — | `CHECK_GRAPH_SYNC` | `handleRegistrySuccess` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | `hasConceptToSync` | `SYNCING_GRAPH` | `prepareGraphSyncIntent` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | 其餘情形 | `SUCCESS` | — |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

同名收斂依賴決定性 ID，資料表沒有 name 唯一索引。圖提交獨立於 SQL。

## 12. 錯誤處理與復原

圖工廠完全查無列時拋 concept not found。若 SQL 成功後輸入重跑，新增清單可能為空，應另核對圖投影。

## 13. 模組依賴與互動

搜尋回讀 SQL。編輯沿用相同圖任務。

相關設計見 [Concept 共用契約與識別策略](schema.md)、[單筆與批次編輯 Concept](ontology-editor.md)、[搜尋同步工作與租約](../search/sync.md)、[Graph Sync 任務與 Python 執行](../graph/graph-sync.md)。

## 14. 測試規格與覆蓋

整合測試核對併發同名只有一列與一個任務，端對端涵蓋註冊、重送及刪除。

驗證依據見 [整合 · ontology](../../../../backend/test/integration/ontology.spec.ts)、[端對端 · ontology](../../../../backend/test/e2e/ontology.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　改名不換 ID，後續再以舊名註冊仍可能命中該主鍵。
