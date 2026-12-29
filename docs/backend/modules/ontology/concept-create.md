# 建立 Concept

[文件索引](../../README.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

批次建立 Concept。每筆輸入各有獨立身分。

## 2. 設計目標與原因

舊版依名稱衍生 ID。新版允許同名實體，重送依操作 ID 去重。

## 3. 職責與邊界

編輯由 concept-edit 圖任務處理。語義關係由既有操作負責。

## 4. 程式碼結構

[註冊](../../../../backend/src/modules/ontology/concept-create/index.ts) · [服務](../../../../backend/src/modules/ontology/concept-create/concept-create.service.ts) · [入口處理器](../../../../backend/src/modules/ontology/concept-create/concept-create.workflow-input.ts) · [狀態機](../../../../backend/src/modules/ontology/concept-create/workflow/concept-create.machine.ts) · [圖任務](../../../../backend/src/modules/graph/graph-sync/concept-create/concept-create.task.ts) · [Worker](../../../../python/graph_refinement/operations/concept_create.py)

## 5. API 契約

已掛載 [POST /concept/create](../../../../backend/src/modules/ontology/concept-create/concept-create.route.ts)。[輸入](../../../../backend/src/modules/ontology/concept-create/concept-create.schema.ts)為非空物件陣列。每筆 name 須包含非空白字元，可附 description 字串和 metadata JSON。格式錯誤回 400，受理回 202 與 workflowId。

## 6. 資料模型

應用程式產生 conceptId（UUIDv7）。[狀態寫入](../../../../backend/src/shared/entity-state.ts) 由 PostgreSQL 配發 stateId。圖上 Concept 僅以 id 建立，EntityState 投影保存 id 與 name。

## 7. 執行流程

[同一筆 SQL 交易](../../../../backend/src/workflow/publisher.ts) 新增狀態、WorkflowState 和入口 Outbox。入口結果帶入圖 Intent，由 [Graph Sync](../graph/graph-sync.md) 轉送 Redis Streams。Neo4j 交易提交後實體成立。

## 8. 核心邏輯與演算法

以 itemList 保留各 conceptId、stateId 與 name 的配對。整批用 UNWIND 建圖，任一身分或狀態鍵衝突即整批回滾。

## 9. 業務規則與不變條件

同批 HAS_STATE 的 validFromRevision 相同。名稱不參與去重。

## 10. Workflow 與事件

`CONCEPT_CREATE_FLOW_V1` 從 RECEIVING_REQUEST 收到 CONCEPT_CREATE_SUCCEEDED 進入 SYNCING_GRAPH。GRAPH_INTENT_CREATED_SUCCEEDED 清除 Intent，GRAPH_OPERATION_RESULT_SUCCEEDED 進入 SUCCESS，失敗事件進入 FAILED。

## 11. 一致性、併發與冪等性

[Pipeline](../../../../python/graph_refinement/core/pipeline.py) 將 workflowId 作為 operationId。[唯一約束](../../../../python/graph_refinement/bootstrap.py) 保護 DomainOperation。[首次執行](../../../../python/graph_refinement/services/entity_state.py) 在同一圖交易遞增 Root._globalRevision、保存操作修訂值並建圖。重送沿用原修訂值。

## 12. 錯誤處理與復原

SQL 失敗整筆回滾。圖交易失敗時已提交的狀態仍保留。重送原工作沿用原 ID，重新 POST 會建立新工作。

## 13. 模組依賴與互動

結果由[圖結果處理器](../graph/graph-result.md)回送 Workflow。建立流程未發送舊版搜尋同步。

## 14. 測試規格與覆蓋

舊契約的測試紀錄無法證明本版行為。本次未修改或執行測試。

## 15. 已知限制與技術債

舊讀取端仍依賴原資料模型。尚未實作歷史查詢或孤立狀態清理。
