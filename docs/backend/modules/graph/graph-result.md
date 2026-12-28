# 圖結果回寫與變更通知

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

將 Python 結果轉為可持久化的工作，成功時發布圖變更提示。

## 2. 設計目標與原因

**設計依據**　藉由 sourceOutboxId 將結果與原請求連結，沿用核心的執行與 Workflow Result 機制。

## 3. 職責與邊界

結果消費器負責寫 SQL，註冊的 GRAPH_OPERATION_RESULT 處理器負責業務回應與 SSE。兩者分開執行。

## 4. 程式碼結構

入口與實作見 [graph/graph-result](../../../../backend/src/modules/graph/graph-result)。

- 模組根目錄　[graph-result.processor.ts](../../../../backend/src/modules/graph/graph-result/graph-result.processor.ts)、[index.ts](../../../../backend/src/modules/graph/graph-result/index.ts)

跨目錄追蹤見 [consumer.ts](../../../../backend/src/infrastructure/message-queue/graph-refinement/consumer.ts)、[handler.ts](../../../../backend/src/infrastructure/message-queue/graph-refinement/handler.ts)、[event.ts](../../../../backend/src/infrastructure/sse/event.ts)、[graph-refinement.ts](../../../../backend/src/contracts/graph-refinement.ts)、[batch_processor.py](../../../../python/graph_refinement/batch_processor.py)。

## 5. API 契約

內部 akigumo:python 訊息須為版本 1.0.0、有效 workflowId 與可轉 bigint 的 intentOutboxId。SUCCESS 需 execution.records，FAILURE 需 error。

## 6. 資料模型

結果列的 workflowId 沿用要求，sourceOutboxId 取 intentOutboxId，自己的自增 ID 用於新的 Workflow Result。payload 經 JSON 往返。

## 7. 執行流程

先 safeParse，GraphRefinementResultWorker 建 Outbox，派送後 processor 再驗證。成功先 await SSE，再回傳解析後的結果給核心。失敗拋 NonRetryableError。

## 8. 核心邏輯與演算法

只讀 records 第一筆的 association 或 equivalence。前者合法就加入目前 workflowId，否則使用合法 UUID 陣列，兩者不符仍廣播空 payload 的 GRAPH_CHANGED。完整 records 仍可由還原等 Workflow 解析。

## 9. 業務規則與不變條件

Python 另輸出 execution.metadata，Node 成功 schema 只宣告 records，Zod 解析後 metadata 不沿此路保留。

## 10. Workflow 與事件

圖結果的成功或失敗變為 GRAPH_OPERATION_RESULT_SUCCEEDED 或 GRAPH_OPERATION_RESULT_FAILED。SSE 早於狀態機提交，不能用其代替終態。

## 11. 一致性、併發與冪等性

sourceOutboxId 唯一可避免同一 Intent 建立第二列。重複 create 沒有將唯一衝突轉為成功的分支。若 SSE 成功而核心結果發布失敗，工作重跑可再發 SSE。

## 12. 錯誤處理與復原

流解碼成功後的結果 schema 錯誤或資料庫寫入失敗屬 handler 失敗，訊息可停留待認領。業務 FAILURE 不重跑圖處理器，核心嘗試發布失敗結果。

## 13. 模組依賴與互動

關聯批次與等價提供精準失效範圍，還原則以 records 驅動 SQL 核銷。

相關設計見 [Graph Sync 任務與 Python 執行](graph-sync.md)、[批次還原與帳本核銷](../archive/archive-restore.md)、[直接概念關聯與集合差異](../archive/archive-concept.md)。

## 14. 測試規格與覆蓋

整合案例驗證未確認訊息回收及 SSE 游標。端對端案例驗證關聯事件內容與等價變更。

驗證依據見 [單元 · workflow](../../../../backend/test/unit/workflow.spec.ts)、[整合 · redis-stream](../../../../backend/test/integration/redis-stream.spec.ts)、[端對端 · concept-set](../../../../backend/test/e2e/concept-set.spec.ts)、[端對端 · equivalence](../../../../backend/test/e2e/equivalence.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　重複圖結果可能反覆觸發唯一衝突。**建議**　釐清重送確認政策及是否需要保留 Python metadata。
