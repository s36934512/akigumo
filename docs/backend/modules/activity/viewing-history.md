# 觀看工作階段歷史

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

列出各觀看工作階段最後狀態，包含尚未結束的階段。

## 2. 設計目標與原因

**設計依據**　依 session 保留同一 Archive 的多次觀看，供歷史檢視與單一續看位置各自使用。

## 3. 職責與邊界

此入口唯讀。新增、晚到事件與結束判定由進度儲存服務負責。

## 4. 程式碼結構

入口與實作見 [activity/viewing-history](../../../../backend/src/modules/activity/viewing-history)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/activity/viewing-history/index.ts)、[viewing-history.handler.ts](../../../../backend/src/modules/activity/viewing-history/viewing-history.handler.ts)、[viewing-history.route.ts](../../../../backend/src/modules/activity/viewing-history/viewing-history.route.ts)、[viewing-history.service.ts](../../../../backend/src/modules/activity/viewing-history/viewing-history.service.ts)

跨目錄追蹤見 [activity.schema.ts](../../../../backend/src/modules/activity/activity.schema.ts)、[activity.prisma](../../../../backend/prisma/models/activity.prisma)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /activity/history

- 輸入為 `{archiveId?: uuid, offset?: integer≥0≤2147483647, limit?: integer≥1≤100}`。
- `200` 回應為 `{nextOffset: integer 或 null, itemList: [{id: string, archiveId: string, source: EXPLORER/SEARCH/RANDOM_RECOMMENDATION/ONTOLOGY/CONTINUE_WATCHING/VIEWING_HISTORY 或 null, startedAt: date-time, lastActiveAt: date-time, endedAt: date-time 或 null, sequence: integer, fileId: string, pageIndex: integer 或 null, positionMs: integer 或 null, completed: boolean, archiveName: string/null, available: boolean}]}`。

可選 archiveId。預設 offset 0、limit 30。nextOffset 為 null 表示末頁。

## 6. 資料模型

ViewingHistory.id 即 sessionId。startedAt、lastActiveAt、endedAt 表示開始、最後活動與可空的結束時間。source 可缺。

## 7. 執行流程

listHistory 查詢 PostgreSQL，套用 skip、take，交由 getHistoryPage 補上目前可用性。

## 8. 核心邏輯與演算法

按 lastActiveAt、id 降冪。多取一列判斷續頁，無需 COUNT。

## 9. 業務規則與不變條件

不以 completed 或 endedAt 排除資料，刪除歸屬後仍保留內容。

## 10. Workflow 與事件

無 Workflow。讀取進度交易已提交的列。

## 11. 一致性、併發與冪等性

session 續寫可改變排序，跨頁時可能重讀或漏讀。

## 12. 錯誤處理與復原

無歷史回空頁。資料庫錯誤交由框架處理，無離線回退。

## 13. 模組依賴與互動

進度寫入同步維護歷史，清單與曝光共用補值。

相關設計見 [活動分頁與可用性](shared.md)、[續看進度與工作階段寫入](viewing-progress.md)。

## 14. 測試規格與覆蓋

整合案例驗證逆序更新與晚到結束事件後的歷史資料，未涵蓋高頻更新下的分頁。

驗證依據見 [整合 · activity](../../../../backend/test/integration/activity.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　每個 session 一列，無法重建逐次位置變更。
