# 統計總覽

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

彙總 Archive 類型、容量和 Concept 驗證狀態，另列刪除數。

## 2. 設計目標與原因

**設計依據**　共享 Archive 可能只刪除部分位置，先在圖層分組可避免誤計。

## 3. 職責與邊界

即時計算，不保存歷史統計。

## 4. 程式碼結構

入口與實作見 [statistics/statistics-overview](../../../../backend/src/modules/statistics/statistics-overview)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/statistics/statistics-overview/index.ts)、[statistics-overview.handler.ts](../../../../backend/src/modules/statistics/statistics-overview/statistics-overview.handler.ts)、[statistics-overview.route.ts](../../../../backend/src/modules/statistics/statistics-overview/statistics-overview.route.ts)、[statistics-overview.schema.ts](../../../../backend/src/modules/statistics/statistics-overview/statistics-overview.schema.ts)、[statistics-overview.service.ts](../../../../backend/src/modules/statistics/statistics-overview/statistics-overview.service.ts)

跨目錄追蹤見 [file.prisma](../../../../backend/prisma/models/file.prisma)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### GET /statistics/overview

- 輸入為 空。
- `200` 回應為 `{archive: {total: integer≥0, deleted: integer≥0, byType: [{type: WORK/SERIES/COLLECTION/FILE_CONTAINER, count: integer≥0}]}, file: {total: integer≥0, deleted: integer≥0, totalSize: string, byMimeType: [{mimeType: string/null, count: integer≥0, size: string}]}, concept: {total: integer≥0, deleted: integer≥0, verified: integer≥0, unverified: integer≥0}}`。

容量是十進位字串，空集合回 `"0"`。分組只含實際存在類別。

## 6. 資料模型

Archive 按歸屬判定。File 和 Concept 使用 deletedAt，Concept 以 verifiedAt 區分驗證狀態。

## 7. 執行流程

先查圖取得所有有效父類別下的歸屬均已刪除的 ID，再平行做七個 Prisma 聚合或計數並合計。

## 8. 核心邏輯與演算法

count(r.deletedAt) 只算非空值，等於 count(r) 才產生刪除 ID。以 in 計刪除、notIn 按類型分組。File 按 mimeType 含 null 分組，用 BigInt 加總 size，空和補零再轉字串。

## 9. 業務規則與不變條件

三個 total 均排除 deleted。Concept total 為已驗證與未驗證之和。無位置的 SQL Archive 未進刪除集合，仍計入 total。

## 10. Workflow 與事件

不適用。每次即時計算。

## 11. 一致性、併發與冪等性

七個讀取無共同交易，分項可能反映不同時刻。

## 12. 錯誤處理與復原

空庫回空分組及零值。非法圖 ID 或任一聚合失敗時不回局部統計。

## 13. 模組依賴與互動

共用父節點判定。垃圾桶按批次列示，計數單位不同。

相關設計見 [共用圖查詢片段](../graph/cypher.md)、[將歸屬移入垃圾桶](../archive/archive-delete.md)。

## 14. 測試規格與覆蓋

整合測試核對空庫、null MIME、大數精度、有效分組與獨立刪除數。

驗證依據見 [整合 · statistics](../../../../backend/test/integration/statistics.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　全刪 ID 需傳回 Node 再綁入 SQL，成本隨數量增加。
