# Concept 直接關聯定義（未掛載）

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

目錄內定義以 Concept 為主體的 HAS_CONCEPT 工作。現行領域清單未匯入此 capability。

## 2. 設計目標與原因

**設計依據**　targetId 及共用概念池能讓同一個圖任務接受 Archive 或 Concept 作為主體。

## 3. 職責與邊界

以下描述目錄內實作能組合出的流程。bootstrap 未據此註冊路由、輸入 processor 或機器。

## 4. 程式碼結構

入口與實作見 [ontology/ontology-association](../../../../backend/src/modules/ontology/ontology-association)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/ontology/ontology-association/index.ts)、[ontology-association.handler.ts](../../../../backend/src/modules/ontology/ontology-association/ontology-association.handler.ts)、[ontology-association.preparation.ts](../../../../backend/src/modules/ontology/ontology-association/ontology-association.preparation.ts)、[ontology-association.route.ts](../../../../backend/src/modules/ontology/ontology-association/ontology-association.route.ts)、[ontology-association.schema.ts](../../../../backend/src/modules/ontology/ontology-association/ontology-association.schema.ts)、[ontology-association.service.ts](../../../../backend/src/modules/ontology/ontology-association/ontology-association.service.ts)、[ontology-association.workflow-input.ts](../../../../backend/src/modules/ontology/ontology-association/ontology-association.workflow-input.ts)
- `workflow`　[ontology-association.logic.ts](../../../../backend/src/modules/ontology/ontology-association/workflow/ontology-association.logic.ts)、[ontology-association.machine.ts](../../../../backend/src/modules/ontology/ontology-association/workflow/ontology-association.machine.ts)、[ontology-association.workflow-schema.ts](../../../../backend/src/modules/ontology/ontology-association/workflow/ontology-association.workflow-schema.ts)

跨目錄追蹤見 [index.ts](../../../../backend/src/modules/ontology/index.ts)、[concept-association.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-association/concept-association.task.ts)、[concept.py](../../../../python/graph_refinement/operations/concept.py)。

## 5. API 契約

**未掛載**，以下僅列路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /ontology/association

- 輸入為 `[{conceptId: uuid, conceptIdList: [uuid], newConceptList: [{name: string, description?: string, metadata?: JSON}]}]`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

請求以 conceptId 指主體，另含現有 ID 與新概念。不能據此假定線上接受該 URL。

## 6. 資料模型

暫時 ID 轉正式 UUIDv7。同步契約保留池中 id、name，targetId 對應原 conceptId。

## 7. 執行流程

handler 定義會發布 ONTOLOGY_ASSOCIATION。處理器準備池與引用，驗證同步形狀，建立 SQL 新列與搜尋任務。

## 8. 核心邏輯與演算法

同批按正規化內容去重，新概念 ID 串接既有 ID。concept-association 一般分支先 MERGE 池，再 MATCH 主體與 Concept 並 MERGE HAS_CONCEPT。

## 9. 業務規則與不變條件

一般分支未對主體與引用逐項要求命中，亦無等價集合語意。

## 10. Workflow 與事件

`ONTOLOGY_ASSOCIATION_FLOW_V1` 的初始狀態為 `INDEXING`。機器定義以兩個 context 欄位非 null 為送圖條件。此流程未經現行註冊入口啟用。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `INDEXING` | `ONTOLOGY_ASSOCIATION_SUCCEEDED` | — | 維持原狀態 | `handleAssociationSuccess` |
| `INDEXING` | 自動轉移 | `hasGraphSyncData` | `SYNCING_GRAPH` | `prepareGraphSyncIntent` |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

若啟用，SQL 與圖仍分開提交。池內去重不跨請求，圖邊由 MERGE 合併。

## 12. 錯誤處理與復原

直接請求沒有對應 handler。單獨註冊路由仍不足以執行工作，還需處理器與 Workflow 定義。

## 13. 模組依賴與互動

共用概念契約及圖任務，也可對照已掛載的 Archive 直接關聯。

相關設計見 [Concept 共用契約與識別策略](schema.md)、[直接概念關聯與集合差異](../archive/archive-concept.md)、[Graph Sync 任務與 Python 執行](../graph/graph-sync.md)。

## 14. 測試規格與覆蓋

單元案例只作共用結構與正規化參考，未證明該路由可用。

驗證依據見 [單元 · concept-association](../../../../backend/test/unit/concept-association.spec.ts)、[單元 · shared](../../../../backend/test/unit/shared.spec.ts)。

## 15. 已知限制與技術債

**待確認**　保留未掛載功能的原因與預期生命週期未見決議。
