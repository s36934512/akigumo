# Archive 鍵值敘述

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

以 Archive 為主體，將一個鍵和一組值保存為版本化 Statement。

## 2. 設計目標與原因

**設計依據**　鍵、值及主體各自連到敘述節點，舊版本可用 validTo 結束，仍保留當時的鍵名稱。

## 3. 職責與邊界

此入口提交指定鍵的新值集合。Concept 主體的局部值增刪另由 ontology-pair 處理。

## 4. 程式碼結構

入口與實作見 [archive/archive-concept-pair](../../../../backend/src/modules/archive/archive-concept-pair)。

- 模組根目錄　[archive-concept-pair.handler.ts](../../../../backend/src/modules/archive/archive-concept-pair/archive-concept-pair.handler.ts)、[archive-concept-pair.preparation.ts](../../../../backend/src/modules/archive/archive-concept-pair/archive-concept-pair.preparation.ts)、[archive-concept-pair.route.ts](../../../../backend/src/modules/archive/archive-concept-pair/archive-concept-pair.route.ts)、[archive-concept-pair.schema.ts](../../../../backend/src/modules/archive/archive-concept-pair/archive-concept-pair.schema.ts)、[archive-concept-pair.service.ts](../../../../backend/src/modules/archive/archive-concept-pair/archive-concept-pair.service.ts)、[archive-concept-pair.workflow-input.ts](../../../../backend/src/modules/archive/archive-concept-pair/archive-concept-pair.workflow-input.ts)、[index.ts](../../../../backend/src/modules/archive/archive-concept-pair/index.ts)
- `workflow`　[archive-concept-pair.logic.ts](../../../../backend/src/modules/archive/archive-concept-pair/workflow/archive-concept-pair.logic.ts)、[archive-concept-pair.machine.ts](../../../../backend/src/modules/archive/archive-concept-pair/workflow/archive-concept-pair.machine.ts)、[archive-concept-pair.workflow-schema.ts](../../../../backend/src/modules/archive/archive-concept-pair/workflow/archive-concept-pair.workflow-schema.ts)

跨目錄追蹤見 [concept-pair.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-pair/concept-pair.task.ts)、[concept.py](../../../../python/graph_refinement/operations/concept.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/concept-pair

- 輸入為 `[{targetId: uuid, pairList: [{statement: {id: uuid} 或 {name: string}, value: [{id: uuid} 或 {name: string, description?: string, metadata?: JSON}]≥1}]}]`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

statement 為既有 ID 或 trim 後非空名稱，每組 value 至少一個，可混用 ID 與新概念。pairList 本身可空。

## 6. 資料模型

主體 WITH 指向 Statement，ABOUT_KEY 指向鍵，另一組 WITH 指向值。type 快照取鍵名稱，validFrom 為建立時間。

## 7. 執行流程

正規化鍵值，將新概念放入批內去重池，替換暫時 ID。SQL 交易建立新列與搜尋任務。Graph Sync 組 conceptPool 和 taskList，省略 targetType，Python 因而要求 Archive。

## 8. 核心邏輯與演算法

Worker 先 MERGE 池，依任務序及配對序產生 `intentOutboxId-targetIndex-pairIndex`。值去重後要求全部未刪且匹配。新 ID 尚不存在時，將同主體同鍵有效舊版設 validTo 和 supersededByOperationId，再 MERGE 新版與角色邊。

## 9. 業務規則與不變條件

未主動聯集舊值。同批重複同鍵會依序處理，後一項可結束前一項。鍵及值不可帶 Delete。

## 10. Workflow 與事件

`ARCHIVE_CONCEPT_PAIR_FLOW_V1` 的初始狀態為 `INDEXING`。INDEXING 收到準備結果後，兩個集合非 null 即自動轉 SYNCING_GRAPH，派出 concept-pair，等待 CONCEPT_PAIR 結果。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `INDEXING` | `ARCHIVE_CONCEPT_PAIR_SUCCEEDED` | — | 維持原狀態 | `handlePairSuccess` |
| `INDEXING` | 自動轉移 | `hasGraphSyncData` | `SYNCING_GRAPH` | `prepareGraphSyncIntent` |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

相同 Intent 與索引產生相同 Statement ID。新 HTTP 或重跑準備階段可能配置不同 ID。圖交易無法撤銷已建立的 SQL 概念。

## 12. 錯誤處理與復原

缺主體、鍵或值令圖結果為空時 Worker 拋錯。復原前先核對概念池及相同 operation ID 的敘述。

## 13. 模組依賴與互動

清單及詳情從 WITH 讀取值。Concept 主體共用圖操作但額外合併差異。

相關設計見 [Concept 鍵值增刪與版本](../ontology/ontology-pair.md)、[Concept 共用契約與識別策略](../ontology/schema.md)、[單筆與批次詳情](archive-by-id.md)。

## 14. 測試規格與覆蓋

共用正規化和 Concept 配對測試可核對部分行為。未見 Archive 同鍵替換的獨立端對端案例。

驗證依據見 [單元 · concept-pair](../../../../backend/test/unit/concept-pair.spec.ts)、[單元 · shared](../../../../backend/test/unit/shared.spec.ts)、[端對端 · ontology](../../../../backend/test/e2e/ontology.spec.ts)。

## 15. 已知限制與技術債

**差異**　schema 的 targetId 描述為目標 Concept，實際未帶 targetType 的 Worker 分支匹配 Archive。部分 Archive 查詢也未排除 validTo 非空的舊版本。
