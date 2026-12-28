# Concept 清單

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

依名稱搜尋並分頁列出 Concept，可用等價概念擴充名稱命中。

## 2. 設計目標與原因

**設計依據**　先展開再分頁，讓 total 與顯示集合使用同一條件。

## 3. 職責與邊界

以 Prisma 為讀取來源。全域全文檢索另走搜尋模組。

## 4. 程式碼結構

入口與實作見 [ontology/ontology-query](../../../../backend/src/modules/ontology/ontology-query)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/ontology/ontology-query/index.ts)、[ontology-query.handler.ts](../../../../backend/src/modules/ontology/ontology-query/ontology-query.handler.ts)、[ontology-query.route.ts](../../../../backend/src/modules/ontology/ontology-query/ontology-query.route.ts)、[ontology-query.schema.ts](../../../../backend/src/modules/ontology/ontology-query/ontology-query.schema.ts)、[ontology-query.service.ts](../../../../backend/src/modules/ontology/ontology-query/ontology-query.service.ts)
- `list-concept`　[list-concept.repository.ts](../../../../backend/src/modules/ontology/ontology-query/list-concept/list-concept.repository.ts)、[list-concept.schema.ts](../../../../backend/src/modules/ontology/ontology-query/list-concept/list-concept.schema.ts)、[list-concept.service.ts](../../../../backend/src/modules/ontology/ontology-query/list-concept/list-concept.service.ts)

跨目錄追蹤見 [concept.prisma](../../../../backend/prisma/models/concept.prisma)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /ontology/query

- 輸入為 `{includeEquivalent?: boolean, showDeleted?: boolean, search?: string, sort?: [{field: name/createdAt/updatedAt/verifiedAt, direction: asc/desc}], page?: integer≥1, pageSize?: integer≥1≤100}`。
- `200` 回應為 `{conceptList: [{id: string, name: string, description: string/null, metadata: JSON 或 null, version: integer, createdAt: date-time, updatedAt: date-time, deletedAt: date-time 或 null, verifiedAt: date-time 或 null, verifiedBy: string/null}], pagination: {page: integer, pageSize: integer, total: integer, totalPage: integer, hasNextPage: boolean}}`。
- 另列狀態碼 400。

預設隱藏已刪、空搜尋、名稱升冪、第 1 頁、每頁 30。排序欄位不得重複。

## 6. 資料模型

Concept 以 deletedAt 決定可見性，可按 name、createdAt、updatedAt、verifiedAt 排序。

## 7. 執行流程

先 trim 搜尋字，以 insensitive contains 查 name。只有啟用 includeEquivalent 且搜尋非空才先取所有命中 ID，再展開成員，以 ID IN 加刪除條件查詢。

## 8. 核心邏輯與演算法

排序清單最後追加 id 升冪。skip 為頁碼減一乘頁大小。查詢與 count 放在 Prisma 交易，總頁數向上取整。

## 9. 業務規則與不變條件

等價展開後不重套名稱限制，否則異名成員會被再次排除。空結果總頁數為零。

## 10. Workflow 與事件

不適用。查詢不建立事件。

## 11. 一致性、併發與冪等性

圖展開與最終 SQL 分離，跨頁沒有固定快照。頁間編輯可能造成位移。

## 12. 錯誤處理與復原

超出末頁可回空列。等價服務失敗沒有自動退回名稱查詢。

## 13. 模組依賴與互動

刪除影響預設清單，等價服務提供成員 ID。

相關設計見 [等價邊與連通分量投影](ontology-equivalence.md)、[Concept 軟刪除](ontology-delete.md)。

## 14. 測試規格與覆蓋

整合測試涵蓋大小寫、已刪資料選項與展開後計數及分頁。

驗證依據見 [整合 · ontology](../../../../backend/test/integration/ontology.spec.ts)、[整合 · equivalence](../../../../backend/test/integration/equivalence.spec.ts)。

## 15. 已知限制與技術債

**差異**　ResponseSchema 排除 systemMetadata，repository 的 findMany 未指定 omit 或 select，service 和 handler 原樣轉交，可能多回此欄位。
