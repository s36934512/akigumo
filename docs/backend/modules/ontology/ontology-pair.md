# Concept 鍵值增刪與版本

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

以 Concept 為主體合併鍵值，支援針對指定舊版移除部分值或改鍵。

## 2. 設計目標與原因

**設計依據**　增量在圖交易內對目前版本計算，避免一筆更新抹去同鍵其他值。定向移除須辨認原版本。

## 3. 職責與邊界

Node 組概念池並保存新概念，Worker 裁決有效敘述及差異。

## 4. 程式碼結構

入口與實作見 [ontology/ontology-pair](../../../../backend/src/modules/ontology/ontology-pair)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/ontology/ontology-pair/index.ts)、[ontology-pair.handler.ts](../../../../backend/src/modules/ontology/ontology-pair/ontology-pair.handler.ts)、[ontology-pair.preparation.ts](../../../../backend/src/modules/ontology/ontology-pair/ontology-pair.preparation.ts)、[ontology-pair.route.ts](../../../../backend/src/modules/ontology/ontology-pair/ontology-pair.route.ts)、[ontology-pair.schema.ts](../../../../backend/src/modules/ontology/ontology-pair/ontology-pair.schema.ts)、[ontology-pair.service.ts](../../../../backend/src/modules/ontology/ontology-pair/ontology-pair.service.ts)、[ontology-pair.workflow-input.ts](../../../../backend/src/modules/ontology/ontology-pair/ontology-pair.workflow-input.ts)
- `workflow`　[ontology-pair.logic.ts](../../../../backend/src/modules/ontology/ontology-pair/workflow/ontology-pair.logic.ts)、[ontology-pair.machine.ts](../../../../backend/src/modules/ontology/ontology-pair/workflow/ontology-pair.machine.ts)、[ontology-pair.workflow-schema.ts](../../../../backend/src/modules/ontology/ontology-pair/workflow/ontology-pair.workflow-schema.ts)

跨目錄追蹤見 [concept-pair.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-pair/concept-pair.task.ts)、[concept.py](../../../../python/graph_refinement/operations/concept.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /ontology/pair

- 輸入為 `[{targetId: uuid, retireStatementId?: string, removeValueIdList?: [uuid]≥1, pairList: [{statement: {id: uuid} 或 {name: string}, value: [{id: uuid} 或 {name: string, description?: string, metadata?: JSON}]≥1}]}]`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

retireStatementId 為一至三段數字，以連字號分隔。提供 removeValueIdList 必須同時提供版本。純移除可傳空 pairList。

## 6. 資料模型

targetType 固定 CONCEPT。Statement 持有 validFrom、validTo、createdByOperationId、supersededByOperationId。鍵用 ABOUT_KEY，主體和值用不同方向的 WITH。

## 7. 執行流程

1. 正規化新鍵值，按內容共用 UUIDv7。池非空才建立 Concept 及搜尋 UPSERT。
2. 機器補 targetType。Worker 先按 Intent 檢查既有建立或退役紀錄，再合併概念池。
3. prepare_concept_pairs 逐主體在同一交易讀目前有效版本，含同批先前結果。
4. 對真正改變的鍵終止舊版，仍有值才建立新版本，最後回傳敘述 ID。

## 8. 核心邏輯與演算法

以鍵分組合併新增集合。查未刪主體下有效且未刪的 Statement，限定新增鍵或指定版本。移除集合必為指定版本值的子集。舊客戶端若未提供明確值，只允許單值版本。每鍵取目前集合減待移除值，再聯集新增值。相同集合略過，其餘排序後寫入。

## 9. 業務規則與不變條件

刪除最後一值只結束原版。指定過期版本不得套用到最新敘述。Subject、鍵及值皆須符合圖端可見性檢查。

## 10. Workflow 與事件

`ONTOLOGY_PAIR_FLOW_V1` 的初始狀態為 `INDEXING`。CHECK_GRAPH_SYNC 要求池已準備且任務非空，再送 concept-pair。空任務可直接成功。圖結果觸發 GRAPH_CHANGED。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `INDEXING` | `ONTOLOGY_PAIR_SUCCEEDED` | — | `CHECK_GRAPH_SYNC` | `handlePairSuccess` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | `hasPairToSync` | `SYNCING_GRAPH` | `prepareGraphSyncIntent` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | 其餘情形 | `SUCCESS` | — |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

Root 資料修訂鎖包覆整批。相同 intentOutboxId 若命中已建或已取代版本就提前返回，防止把原差異重新套到新狀態。無變更時未必留下版本紀錄。

## 12. 錯誤處理與復原

指定版本不存在、移除值超出範圍、必要節點缺失都使圖交易失敗。應重讀目前版本，確認已提交的 SQL 概念。

## 13. 模組依賴與互動

關係與鄰居查詢依角色組裝有效敘述。Archive 入口未使用這段集合合併。

相關設計見 [Archive 鍵值敘述](../archive/archive-concept-pair.md)、[概念關係詳情](ontology-relationship.md)、[概念圖根分類與鄰居分頁](ontology-resolver.md)。

## 14. 測試規格與覆蓋

單元測試驗證定向移除版本需求，端對端涵蓋選定版本、三種角色、值合併、編輯與部分移除。

驗證依據見 [單元 · concept-pair](../../../../backend/test/unit/concept-pair.spec.ts)、[端對端 · ontology](../../../../backend/test/e2e/ontology.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　操作重放辨識依賴保留下來的版本操作欄位，無跨 HTTP 請求的同一識別碼。
