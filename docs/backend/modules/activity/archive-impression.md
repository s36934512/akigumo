# 曝光紀錄

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

批次記錄已曝光的 Archive，提供按來源及實體回查的清單。

## 2. 設計目標與原因

**設計依據**　曝光與實際觀看是獨立訊號。來源和情境參與去重，允許同一工作階段在不同畫面各自計數。

## 3. 職責與邊界

只接收顯式曝光事件，不改變觀看進度。

## 4. 程式碼結構

入口與實作見 [activity/archive-impression](../../../../backend/src/modules/activity/archive-impression)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/activity/archive-impression/index.ts)
- `batch`　[batch.handler.ts](../../../../backend/src/modules/activity/archive-impression/batch/batch.handler.ts)、[batch.route.ts](../../../../backend/src/modules/activity/archive-impression/batch/batch.route.ts)、[batch.service.ts](../../../../backend/src/modules/activity/archive-impression/batch/batch.service.ts)
- `list`　[list.handler.ts](../../../../backend/src/modules/activity/archive-impression/list/list.handler.ts)、[list.route.ts](../../../../backend/src/modules/activity/archive-impression/list/list.route.ts)、[list.service.ts](../../../../backend/src/modules/activity/archive-impression/list/list.service.ts)

跨目錄追蹤見 [activity.schema.ts](../../../../backend/src/modules/activity/activity.schema.ts)、[activity.prisma](../../../../backend/prisma/models/activity.prisma)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /activity/impressions/batch

- 輸入為 `{eventList: [{archiveId: uuid, sessionId: uuid, source: EXPLORER/SEARCH/RANDOM_RECOMMENDATION/ONTOLOGY/CONTINUE_WATCHING/VIEWING_HISTORY, context: string, occurredAt: date-time}]≥1≤100}`。
- `200` 回應為 `{count: integer≥0}`。

### POST /activity/impressions/list

- 輸入為 `{archiveId?: uuid, offset?: integer≥0≤2147483647, limit?: integer≥1≤100, source?: EXPLORER/SEARCH/RANDOM_RECOMMENDATION/ONTOLOGY/CONTINUE_WATCHING/VIEWING_HISTORY}`。
- `200` 回應為 `{nextOffset: integer 或 null, itemList: [{id: string, archiveId: string, source: EXPLORER/SEARCH/RANDOM_RECOMMENDATION/ONTOLOGY/CONTINUE_WATCHING/VIEWING_HISTORY, context: string, sessionId: string, occurredAt: date-time, archiveName: string/null, available: boolean}]}`。

context 去除首尾空白後長度 1 至 400。時間最多超前五分鐘。清單預設 offset 0、limit 30。

## 6. 資料模型

ArchiveImpression 使用 UUID 主鍵，sessionId、source、context、archiveId 組合唯一。occurredAt 不參與去重。

## 7. 執行流程

驗證後時間轉 Date，createMany 開啟 skipDuplicates，回傳實際插入數。清單按 archiveId 或 source 篩選後補值。

## 8. 核心邏輯與演算法

occurredAt、id 雙降冪，多取一筆決定 nextOffset。不可用項目仍占頁面位置。

## 9. 業務規則與不變條件

相同組合即使時間不同也不覆寫原事件。不要求已有觀看工作階段。

## 10. Workflow 與事件

不適用。同步等待批次寫入。

## 11. 一致性、併發與冪等性

唯一索引裁決併發重送，相同批次再送可回 count 0。新增曝光可能使分頁位移。

## 12. 錯誤處理與復原

單筆不合法會阻止整批寫入。重送須保留原 sessionId 和情境才能去重。

## 13. 模組依賴與互動

推薦依曝光存在性或最大時間篩選。清單採共用活動分頁。

相關設計見 [活動分頁與可用性](shared.md)、[隨機推薦](../recommendation/recommendation-random.md)。

## 14. 測試規格與覆蓋

整合測試驗證相同情境去重、不同情境保留與被動讀取不產生曝光。

驗證依據見 [整合 · activity](../../../../backend/test/integration/activity.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　無 Archive 外鍵與使用者維度。成功寫入不保證實體存在。
