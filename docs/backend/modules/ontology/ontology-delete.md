# Concept 軟刪除

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

標記 Concept 已刪除，移出搜尋並調整等價集合。

## 2. 設計目標與原因

**設計依據**　保留實體及原有引用，可讓明確要求已刪資料的查詢仍有識別依據。

## 3. 職責與邊界

不實體刪除 Concept，也不刪除所有 Statement 或 Archive。

## 4. 程式碼結構

入口與實作見 [ontology/ontology-delete](../../../../backend/src/modules/ontology/ontology-delete)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/ontology/ontology-delete/index.ts)、[ontology-delete.handler.ts](../../../../backend/src/modules/ontology/ontology-delete/ontology-delete.handler.ts)、[ontology-delete.route.ts](../../../../backend/src/modules/ontology/ontology-delete/ontology-delete.route.ts)、[ontology-delete.schema.ts](../../../../backend/src/modules/ontology/ontology-delete/ontology-delete.schema.ts)、[ontology-delete.service.ts](../../../../backend/src/modules/ontology/ontology-delete/ontology-delete.service.ts)、[ontology-delete.workflow-input.ts](../../../../backend/src/modules/ontology/ontology-delete/ontology-delete.workflow-input.ts)
- `workflow`　[ontology-delete.logic.ts](../../../../backend/src/modules/ontology/ontology-delete/workflow/ontology-delete.logic.ts)、[ontology-delete.machine.ts](../../../../backend/src/modules/ontology/ontology-delete/workflow/ontology-delete.machine.ts)、[ontology-delete.workflow-schema.ts](../../../../backend/src/modules/ontology/ontology-delete/workflow/ontology-delete.workflow-schema.ts)

跨目錄追蹤見 [concept-delete.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-delete/concept-delete.task.ts)、[concept.py](../../../../python/graph_refinement/operations/concept.py)、[equivalence.py](../../../../python/graph_refinement/equivalence.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### DELETE /ontology

- 輸入為 `{conceptIdList: [uuid]≥1}`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

清單至少一個不重複 UUID。回應代表已接收。

## 6. 資料模型

SQL 記 deletedAt，圖使用 Delete 標籤。搜尋建立 CONCEPT DELETE。

## 7. 執行流程

updateManyAndReturn 僅更新指定且尚未刪除列，同一交易 enqueueBatch。Graph Sync 將實際更新 ID 包為 itemList。

## 8. 核心邏輯與演算法

Python ConceptDeleteOperation 先呼叫 delete_equivalence 處理等價投影，接著 UNWIND、MATCH、SET concept:Delete，兩步同一圖交易。

## 9. 業務規則與不變條件

找不到或已刪 ID 不新增搜尋項目。圖 MATCH 沒有要求回傳數等於請求數。

## 10. Workflow 與事件

`ONTOLOGY_DELETE_FLOW_V1` 的初始狀態為 `SAVING_CONCEPT`。CHECK_GRAPH_SYNC 於更新清單為空時直接完成，否則發 concept-delete 並等待結果。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `SAVING_CONCEPT` | `ONTOLOGY_DELETE_SUCCEEDED` | — | `CHECK_GRAPH_SYNC` | `handleDeleteSuccess` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | `hasConceptToSync` | `SYNCING_GRAPH` | `prepareGraphSyncIntent` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | 其餘情形 | `SUCCESS` | — |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

SQL 重送不重寫時間。同時，重送已刪 ID 不會自行補送遺漏的圖命令。

## 12. 錯誤處理與復原

圖失敗可能暫留等價群或未標籤節點。排查需分別看 SQL 時間、圖標籤、群組與搜尋任務。

## 13. 模組依賴與互動

等價模組負責拆分，讀取端依查詢個別決定 Delete 可見性。

相關設計見 [等價邊與連通分量投影](ontology-equivalence.md)、[Concept 清單](ontology-query.md)、[搜尋同步工作與租約](../search/sync.md)。

## 14. 測試規格與覆蓋

整合案例驗證軟刪冪等及顯示已刪選項，端對端檢查跨庫收斂與等價刪除。

驗證依據見 [整合 · ontology](../../../../backend/test/integration/ontology.spec.ts)、[端對端 · ontology](../../../../backend/test/e2e/ontology.spec.ts)、[端對端 · equivalence](../../../../backend/test/e2e/equivalence.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　不同讀取端套用的標籤條件有差異，標記不等於所有引用立即消失。
