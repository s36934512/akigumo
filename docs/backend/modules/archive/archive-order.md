# 完整子項順序

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

提供單一父節點下可參與重排的完整 ID 序列和修訂值。

## 2. 設計目標與原因

**設計依據**　分頁或篩選後的子集無法驗證重排是否遺漏成員，故使用獨立快照。

## 3. 職責與邊界

只讀圖，不補內容或回傳可寫入的位置鍵。

## 4. 程式碼結構

入口與實作見 [archive/archive-order](../../../../backend/src/modules/archive/archive-order)。

- 模組根目錄　[archive-order.cypher.ts](../../../../backend/src/modules/archive/archive-order/archive-order.cypher.ts)、[archive-order.handler.ts](../../../../backend/src/modules/archive/archive-order/archive-order.handler.ts)、[archive-order.route.ts](../../../../backend/src/modules/archive/archive-order/archive-order.route.ts)、[archive-order.schema.ts](../../../../backend/src/modules/archive/archive-order/archive-order.schema.ts)、[archive-order.service.ts](../../../../backend/src/modules/archive/archive-order/archive-order.service.ts)、[index.ts](../../../../backend/src/modules/archive/archive-order/index.ts)

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/order-list

- 輸入為 `{parent: {type: ROOT} 或 {type: ARCHIVE, archiveId: uuid}}`。
- `200` 回應為 `{collectionRevision: string, orderedChildIdList: [uuid]}`。
- 另列狀態碼 400、404。

輸入為 ROOT 或帶 ID 的 ARCHIVE。collectionRevision 是十進位數字字串。

## 6. 資料模型

父節點持有 _collectionRevision，位置鍵屬於 CONTAINS。

## 7. 執行流程

依父類型選擇 matchRoot 或 Archive ID，外層先綁定父，再用 COLLECT 子查詢列出子項。

## 8. 核心邏輯與演算法

只含未刪除且終點為 Archive 的邊，按 position、archiveId 升冪。修訂值缺省為 1，在 Cypher 轉字串避免數值精度問題。

## 9. 業務規則與不變條件

父存在而無有效子項時回空陣列。查詢不對 ID 去重。

## 10. Workflow 與事件

無 Workflow。提交重排時 handler 會再次呼叫此服務。

## 11. 一致性、併發與冪等性

單條圖查詢讀出修訂值及子項。回傳後沒有持續鎖，客戶端應保留修訂值。

## 12. 錯誤處理與復原

找不到父回 404 PARENT_NOT_FOUND。回傳結構經 ResponseSchema 驗證。

## 13. 模組依賴與互動

重排比對完整清單，瀏覽清單另有篩選及資料修訂值。

相關設計見 [批次重排與位置鍵](archive-reorder.md)、[Archive 清單與雙向游標](archive-query.md)、[共用圖查詢片段](../graph/cypher.md)。

## 14. 測試規格與覆蓋

端對端案例使用此快照測試同範圍併發重排和刪除位置隔離。

驗證依據見 [端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)、[單元 · archive-contract](../../../../backend/test/unit/archive-contract.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　全量回傳，成本隨父節點下的邊數上升。
