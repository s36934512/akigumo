# 續看進度與工作階段寫入

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

同時維護 session 歷史和每個 Archive 的續看位置。清單只顯示可用項目。

## 2. 設計目標與原因

**設計依據**　以開始時間裁決目前進度，避免舊分頁晚到的關閉事件搶回續看位置。sequence 處理單一階段內重送。

## 3. 職責與邊界

只寫入兩張活動表，不修改內容或驗證播放檔是否仍為 DISPLAY_AS。

## 4. 程式碼結構

入口與實作見 [activity/viewing-progress](../../../../backend/src/modules/activity/viewing-progress)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/activity/viewing-progress/index.ts)
- `list`　[list.handler.ts](../../../../backend/src/modules/activity/viewing-progress/list/list.handler.ts)、[list.route.ts](../../../../backend/src/modules/activity/viewing-progress/list/list.route.ts)、[list.service.ts](../../../../backend/src/modules/activity/viewing-progress/list/list.service.ts)
- `save`　[save.handler.ts](../../../../backend/src/modules/activity/viewing-progress/save/save.handler.ts)、[save.route.ts](../../../../backend/src/modules/activity/viewing-progress/save/save.route.ts)、[save.service.ts](../../../../backend/src/modules/activity/viewing-progress/save/save.service.ts)

跨目錄追蹤見 [activity.schema.ts](../../../../backend/src/modules/activity/activity.schema.ts)、[activity.prisma](../../../../backend/prisma/models/activity.prisma)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /activity/progress/list

- 輸入為 `{archiveId?: uuid, offset?: integer≥0≤2147483647, limit?: integer≥1≤100}`。
- `200` 回應為 `{nextOffset: integer 或 null, itemList: [{archiveId: string, sessionId: string, fileId: string, pageIndex: integer 或 null, positionMs: integer 或 null, completed: boolean, firstViewedAt: date-time, lastViewedAt: date-time, startedAt: date-time, archiveName: string/null, available: boolean}]}`。

### POST /activity/progress/save

- 輸入為 `{sessionId: uuid, archiveId: uuid, fileId: uuid, sequence: integer≥0≤2147483647, source?: EXPLORER/SEARCH/RANDOM_RECOMMENDATION/ONTOLOGY/CONTINUE_WATCHING/VIEWING_HISTORY, startedAt: date-time, lastActiveAt: date-time, ended: boolean, pageIndex: integer≥0≤2147483647 或 null, positionMs: integer≥0≤2147483647 或 null, completed: boolean}`。
- `200` 回應為 `{count: integer≥0}`。
- 另列狀態碼 409。

儲存採 strict 物件。兩種位置至多一個非空。startedAt 不晚於 lastActiveAt，兩者不能超前五分鐘以上。

## 6. 資料模型

歷史主鍵對應 sessionId，進度主鍵為 archiveId。ended 時將 endedAt 設為 lastActiveAt。source 只在歷史首次建立寫入，completed 與 ended 獨立。

## 7. 執行流程

1. 轉換時間，在 Prisma 交易內以規範化的 Archive UUID 文字取 hashtextextended，取得 pg_advisory_xact_lock。
2. 讀歷史並檢查身分、終止狀態、序號及時間，再建立或更新歷史。
3. 讀進度，保留最早 firstViewedAt。較舊 session 只能提前此欄，其餘情況 upsert 最新位置。
4. 清單按 lastViewedAt、archiveId 降冪，每次取 limit 加一列。補值後略過不可用列，直到滿頁且找到下一筆可用項目或讀完。

## 8. 核心邏輯與演算法

不同 session 依 startedAt 比較，同時開始時以較大 sessionId 字串勝出。舊 session 更新歷史仍回 count 1。清單 skip 對每筆已掃描原始列遞增，下一頁從首筆未回傳的可用列開始。

## 9. 業務規則與不變條件

已結束、sequence 不增或 lastActiveAt 倒退時回 count 0。同一 session 必須維持 archiveId 和 startedAt。

## 10. Workflow 與事件

不適用。同步交易完成即可回應。刪除與復原不重寫進度。

## 11. 一致性、併發與冪等性

同 Archive 由交易鎖序列化，歷史與進度共同提交。不同 Archive 搶用同一新 sessionId 仍受歷史主鍵限制。

## 12. 錯誤處理與復原

既有 session 身分衝突回 409 SESSION_CONFLICT。失敗回滾兩表，重播原序號由上述條件判定。

## 13. 模組依賴與互動

歷史頁可見舊 session。推薦使用進度判斷觀看，可用性由圖提供。

相關設計見 [觀看工作階段歷史](viewing-history.md)、[活動分頁與可用性](shared.md)、[隨機推薦](../recommendation/recommendation-random.md)。

## 14. 測試規格與覆蓋

整合測試涵蓋併發重送、逆序、晚到結束、共享歸屬、刪除及復原後保留進度。

驗證依據見 [整合 · activity](../../../../backend/test/integration/activity.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　大量不可用項目造成多輪跨庫讀取。沒有使用者分區。
