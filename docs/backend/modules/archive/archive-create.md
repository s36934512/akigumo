# 建立 Archive

[文件索引](../../README.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

建立一般 Archive，支援多父歸屬。

## 2. 設計目標與原因

舊版依類型建立節點。新版分離身分與不可變屬性，初始歸屬和狀態使用相同修訂值。

## 3. 職責與邊界

不建立 WORK、SERIES、COLLECTION 或空 FileContainer。檔案流程另行處理。

## 4. 程式碼結構

[註冊](../../../../backend/src/modules/archive/archive-create/index.ts) · [服務](../../../../backend/src/modules/archive/archive-create/archive-create.service.ts) · [入口處理器](../../../../backend/src/modules/archive/archive-create/archive-create.workflow-input.ts) · [狀態機](../../../../backend/src/modules/archive/archive-create/workflow/archive-create.machine.ts) · [圖任務](../../../../backend/src/modules/graph/graph-sync/archive-create/archive-create.task.ts) · [Worker](../../../../python/graph_refinement/operations/archive_create.py)

## 5. API 契約

已掛載 [POST /archive/create](../../../../backend/src/modules/archive/archive-create/archive-create.route.ts)。[輸入](../../../../backend/src/modules/archive/archive-create/archive-create.schema.ts)為單一物件，省略 `parentList` 時由後端填入 `[{"type":"ROOT"}]`，明確傳入空陣列會被拒絕。每筆 name 須包含非空白字元，可附 description 字串和 metadata JSON。格式錯誤回 400，受理回 202 與 workflowId。

## 6. 資料模型

應用程式產生 archiveId（UUIDv7）。[狀態寫入](../../../../backend/src/shared/entity-state.ts) 由 PostgreSQL 配發 stateId。圖上 Archive 僅以 id 建立，EntityState 投影保存 id 與 name。

## 7. 執行流程

[同一筆 SQL 交易](../../../../backend/src/workflow/publisher.ts) 新增狀態、WorkflowState 和入口 Outbox。入口結果帶入圖 Intent，由 [Graph Sync](../graph/graph-sync.md) 轉送 Redis Streams。Neo4j 交易提交後實體成立。

## 8. 核心邏輯與演算法

Worker 依非空的 `parentList` 逐筆建立歸屬。ROOT 可與 ARCHIVE 並列，ROOT 最多一次，ARCHIVE 的 archiveId 不可重複或指向自身。鎖父後排除 Delete、FileContainer，再[配置尾端位置鍵](../../../../python/graph_refinement/services/contains_position.py)。

## 9. 業務規則與不變條件

HAS_STATE 與所有初始 CONTAINS 共用 validFromRevision。

## 10. Workflow 與事件

`ARCHIVE_CREATE_FLOW_V2` 從 RECEIVING_REQUEST 收到 ARCHIVE_CREATE_SUCCEEDED 進入 SYNCING_GRAPH。GRAPH_INTENT_CREATED_SUCCEEDED 清除 Intent，GRAPH_OPERATION_RESULT_SUCCEEDED 進入 SUCCESS，失敗事件進入 FAILED。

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
