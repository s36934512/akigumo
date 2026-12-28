# 搜尋同步工作與租約

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

從 PostgreSQL 專用 Outbox 將實體變更傳至搜尋索引。

## 2. 設計目標與原因

**設計依據**　同實體按建立次序處理，跨實體可平行執行，避免正常派送時較新刪除被較舊更新覆寫。

## 3. 職責與邊界

專用輪詢 Worker 不經 BullMQ 或 Workflow Result。模組不直接變更業務實體。

## 4. 程式碼結構

入口與實作見 [search/sync](../../../../backend/src/modules/search/sync)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/search/sync/index.ts)、[search-sync.handler.ts](../../../../backend/src/modules/search/sync/search-sync.handler.ts)、[search-sync.worker.ts](../../../../backend/src/modules/search/sync/search-sync.worker.ts)

跨目錄追蹤見 [search-sync-outbox-repository.ts](../../../../backend/src/infrastructure/search-sync/repository/search-sync-outbox-repository.ts)、[search.prisma](../../../../backend/prisma/models/search.prisma)。

## 5. API 契約

enqueue 與 enqueueBatch 在呼叫端交易內寫入。claimBatch 取正安全整數上限。complete、retry 需 id 和 processingId。

## 6. 資料模型

SearchSyncOutbox 以 entityType、entityId 分流。operation 為 UPSERT 或 DELETE，不保存整份文件。

## 7. 執行流程

每輪最多領取 50 筆，Promise.all 平行執行，無資料或迴圈錯誤休眠一秒。DELETE 直接刪索引，UPSERT 重讀 SQL，缺 Archive、缺 Concept 或 Concept 已軟刪都改為刪索引。成功後才標完成。

## 8. 核心邏輯與演算法

只取已到期 PENDING，排除同實體存在 PROCESSING 或更早 PENDING 的項目，即使早項仍在退避。以 createdAt、id 定義先後，跨實體按 scheduledAt、createdAt、id。SKIP LOCKED 取列，UPDATE RETURNING 配置新 UUID、開始時間並增加 attempts。

## 9. 業務規則與不變條件

COMPLETED 寫入 completedAt，結束租約清除識別。FAILED 不再阻擋其後的待辦。

## 10. Workflow 與事件

由 bootstrap 監督 run，重複啟動共用 runningPromise，stop 等待迴圈完成。無圖事件。

## 11. 一致性、併發與冪等性

完成與重試同時限定 PROCESSING 及持有者。所有權丟失僅警告，舊 Worker 無法更新新租約，但外部索引寫入可能已發生。

## 12. 錯誤處理與復原

第一次及每 60 秒檢查停滯，Worker 明傳五分鐘門檻，repository 預設十分鐘。逾期回 PENDING。一般失敗以一秒乘 2 的 attempts−1 次方退避，上限五分鐘，第五次失敗轉 FAILED。重試寫回失敗記錄後待回收。

## 13. 模組依賴與互動

Concept 註冊、編輯、刪除及 Archive 建立等交易供應意圖。關係變化由查詢圖時反映。

相關設計見 [搜尋文件與索引設定](index.md)、[建立 Archive](../archive/archive-create.md)、[Concept 軟刪除](../ontology/ontology-delete.md)。

## 14. 測試規格與覆蓋

整合驗證同實體 FIFO、外來持有者、過期換手、第五次失敗、傳輸中斷及非法上限。

驗證依據見 [整合 · search](../../../../backend/test/integration/search.spec.ts)、[端對端 · ontology](../../../../backend/test/e2e/ontology.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　租約回收不會取消已送出的外部任務。沒有在此迴圈自動重排終止失敗列。
