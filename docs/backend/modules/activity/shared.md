# 活動分頁與可用性

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

為活動列補上目前名稱與可用性，統一歷史型清單的續頁判定。

## 2. 設計目標與原因

**設計依據**　活動可能比歸屬存活更久。分離事件內容和目前可見性可保留已刪項目的歷史。

## 3. 職責與邊界

負責補值與切頁。排序和是否隱藏不可用項目由呼叫端決定。

## 4. 程式碼結構

入口與實作見 [activity/shared](../../../../backend/src/modules/activity/shared)。

- 模組根目錄　[activity-page.service.ts](../../../../backend/src/modules/activity/shared/activity-page.service.ts)

跨目錄追蹤見 [activity.schema.ts](../../../../backend/src/modules/activity/activity.schema.ts)、[activity.prisma](../../../../backend/prisma/models/activity.prisma)。

## 5. API 契約

內部 describeActivityList 接受含 archiveId 的陣列。getHistoryPage 另收 offset、limit，回傳 itemList 和 nextOffset。

## 6. 資料模型

Archive.id 建立名稱 Map，圖的有效子節點 ID 建立 Set。archiveName 可空。

## 7. 執行流程

空輸入直接返回。其餘先去重 ID，平行查 Prisma 和 Neo4j，最後依輸入順序展開原欄位與補值。

## 8. 核心邏輯與演算法

UNWIND 後以有效父節點與 CONTAINS 取 DISTINCT。名稱 Map 和可見集合都有該 ID 才可用。歷史分頁先截 limit 筆再補值，多取的一筆只決定是否回傳 offset 加 limit。

## 9. 業務規則與不變條件

缺名稱不刪列。單一有效歸屬就足夠，不檢查 fileId。

## 10. Workflow 與事件

不適用。僅組合查詢結果。

## 11. 一致性、併發與冪等性

平行讀取沒有共同快照，復原後同一歷史列可重新顯示為可用。

## 12. 錯誤處理與復原

圖 ID 解析或任一服務失敗會中斷整批，單純缺資料則回傳不可用。

## 13. 模組依賴與互動

歷史與曝光使用 getHistoryPage，進度自行掃描，只共用 describeActivityList。

相關設計見 [曝光紀錄](archive-impression.md)、[續看進度與工作階段寫入](viewing-progress.md)、[觀看工作階段歷史](viewing-history.md)、[共用圖查詢片段](../graph/cypher.md)。

## 14. 測試規格與覆蓋

整合測試藉由共享、刪除和復原驗證可用性。未獨立模擬跨庫讀取途中變更。

驗證依據見 [整合 · activity](../../../../backend/test/integration/activity.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　可用性無法保證檔案可讀。
