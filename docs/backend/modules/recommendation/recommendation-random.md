# 隨機推薦

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

串流取得候選，以曝光或觀看條件篩選後抽樣。

## 2. 設計目標與原因

**設計依據**　蓄水池抽樣讓 Node 端候選儲存量受批次大小與 limit 限制。

## 3. 職責與邊界

被動讀取。曝光另行回報，沒有持久化名次。

## 4. 程式碼結構

入口與實作見 [recommendation/recommendation-random](../../../../backend/src/modules/recommendation/recommendation-random)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/recommendation/recommendation-random/index.ts)、[recommendation-random.cypher.ts](../../../../backend/src/modules/recommendation/recommendation-random/recommendation-random.cypher.ts)、[recommendation-random.handler.ts](../../../../backend/src/modules/recommendation/recommendation-random/recommendation-random.handler.ts)、[recommendation-random.route.ts](../../../../backend/src/modules/recommendation/recommendation-random/recommendation-random.route.ts)、[recommendation-random.schema.ts](../../../../backend/src/modules/recommendation/recommendation-random/recommendation-random.schema.ts)、[recommendation-random.service.ts](../../../../backend/src/modules/recommendation/recommendation-random/recommendation-random.service.ts)

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /recommendation/random

- 輸入為 `{mode: RANDOM/NEVER_IMPRESSED/NEVER_VIEWED/STALE_IMPRESSION/STALE_VIEW, scope: {type: ALL} 或 {type: COLLECTION, id: uuid} 或 {type: CONCEPT, id: uuid}, limit: integer≥1≤100, days?: integer≥1≤36500}`。
- `200` 回應為 `{archiveList: [{archive: {id: string, name: string, description: string/null, metadata: JSON 或 null, type: WORK/SERIES/COLLECTION/FILE_CONTAINER, createdAt: date-time, updatedAt: date-time}, placement: {parent: {type: ROOT} 或 {type: ARCHIVE, archiveId: uuid}, position: string, deletionId: uuid 或 null, deletedAt: date-time 或 null}, currentFileId?: uuid 或 null, currentFileFormat?: {mimeType: string/null, extensionCode: string/null}, conceptList?: [{conceptId: uuid, type: string/null}], conceptCount?: integer≥0}]}`。

days 預設 30。COLLECTION 與 CONCEPT 要求範圍 UUID。

## 6. 資料模型

圖提供位置及首個 DISPLAY_AS，SQL 確認 Archive 存在與活動條件。無 parentId 映射為 ROOT。

## 7. 執行流程

以 fetchSize 512 開啟圖 session，每滿 512 筆及結尾用參數化 IN 查 PostgreSQL，依合格集合抽樣，finally 關閉 session。洗牌後以 hydrateArchiveList 補目前檔案。

## 8. 核心邏輯與演算法

按 a 分組取 head(collect(placement)) 避免多位置增加權重。前 limit 個合格項目直接保留，第 i 個從 0 到 i−1 隨機取整數，落在樣本範圍才置換。最後由尾往前交換。樣本滿時每項入選機率為 limit 除以合格數。

## 9. 業務規則與不變條件

位置須有效且有 position。集合限直接子項且集合本身需有效歸屬。概念接受直接、鍵或值。NEVER 用 NOT EXISTS。STALE 要求最大曝光時間或進度時間嚴格早於現在減 days 乘 86400000 毫秒，從未發生不算過期。

## 10. Workflow 與事件

無工作或自動曝光事件。

## 11. 一致性、併發與冪等性

分批 SQL 未共享快照。重查無寫入，樣本與順序可能不同。

## 12. 錯誤處理與復原

不足 limit 不補重複項。資料形狀錯誤會中斷，session 仍關閉。

## 13. 模組依賴與互動

沿用清單補值與概念匹配。活動不依來源分組。

相關設計見 [Archive 清單與雙向游標](../archive/archive-query.md)、[曝光紀錄](../activity/archive-impression.md)、[續看進度與工作階段寫入](../activity/viewing-progress.md)、[共用圖查詢片段](../graph/cypher.md)。

## 14. 測試規格與覆蓋

整合案例驗證被動讀取、曝光情境與過期判斷，無亂數分布檢定。

驗證依據見 [整合 · activity](../../../../backend/test/integration/activity.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　須掃過所有候選。head 未指定排序，多位置的父項可能不同。
