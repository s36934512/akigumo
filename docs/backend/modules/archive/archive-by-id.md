# 單筆與批次詳情

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

一次組合 Archive 實體、目前檔案、版本及概念。

## 2. 設計目標與原因

**設計依據**　單筆轉成一項陣列，讓兩種入口共用圖查詢和批次補值。

## 3. 職責與邊界

唯讀，回傳目前可組合的資料。未計算所有父節點。

## 4. 程式碼結構

入口與實作見 [archive/archive-by-id](../../../../backend/src/modules/archive/archive-by-id)。

- 模組根目錄　[archive-by-id.cypher.ts](../../../../backend/src/modules/archive/archive-by-id/archive-by-id.cypher.ts)、[archive-by-id.handler.ts](../../../../backend/src/modules/archive/archive-by-id/archive-by-id.handler.ts)、[archive-by-id.route.ts](../../../../backend/src/modules/archive/archive-by-id/archive-by-id.route.ts)、[archive-by-id.schema.ts](../../../../backend/src/modules/archive/archive-by-id/archive-by-id.schema.ts)、[archive-by-id.service.ts](../../../../backend/src/modules/archive/archive-by-id/archive-by-id.service.ts)、[index.ts](../../../../backend/src/modules/archive/archive-by-id/index.ts)

跨目錄追蹤見 [file-format.ts](../../../../backend/src/modules/archive/file-format.ts)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/id

- 輸入為 `{archiveId: uuid, showDeleted?: boolean}`。
- `200` 回應為 `[{archive: {id: string, name: string, description: string/null, metadata: JSON 或 null, type: WORK/SERIES/COLLECTION/FILE_CONTAINER, createdAt: date-time, updatedAt: date-time}, currentFileId: uuid 或 null, currentFileFormat?: {mimeType: string/null, extensionCode: string/null}, versionList?: [{fileId: uuid, name: string/null, current: boolean}], conceptList: [{concept: {id: string, name: string, description: string/null, metadata: JSON 或 null, systemMetadata: JSON 或 null, version: integer, createdAt: date-time, updatedAt: date-time, deletedAt: date-time 或 null, verifiedAt: date-time 或 null, verifiedBy: string/null}, type: string/null}]}]`。
- 另列狀態碼 404。

### POST /archive/id/batch

- 輸入為 `[{archiveId: uuid, showDeleted?: boolean}]≥1`。
- `200` 回應為 `[{archive: {id: string, name: string, description: string/null, metadata: JSON 或 null, type: WORK/SERIES/COLLECTION/FILE_CONTAINER, createdAt: date-time, updatedAt: date-time}, currentFileId: uuid 或 null, currentFileFormat?: {mimeType: string/null, extensionCode: string/null}, versionList?: [{fileId: uuid, name: string/null, current: boolean}], conceptList: [{concept: {id: string, name: string, description: string/null, metadata: JSON 或 null, systemMetadata: JSON 或 null, version: integer, createdAt: date-time, updatedAt: date-time, deletedAt: date-time 或 null, verifiedAt: date-time 或 null, verifiedBy: string/null}, type: string/null}]}]`。
- 另列狀態碼 404。

單筆 strict，批次非空且 archiveId 不可重複。兩者都回陣列，showDeleted 各項預設 false。

## 6. 資料模型

直接 HAS_CONCEPT 的 type 為 null，經 WITH 中介取得值時帶 s.type。只有 FILE_CONTAINER 補 versionList。

## 7. 執行流程

UNWIND 輸入，接受有有效歸屬的 Archive，或個別允許 showDeleted 且只有已刪歸屬者。選取 DISPLAY_AS，分別聚合未標 Delete 的值及直接概念，再平行取 Archive、Concept 和格式 Map。

## 8. 核心邏輯與演算法

版本只收有效 CONTAINS 指向且沒有 DERIVED 入邊的原檔。原檔等於目前 File 或直接 DERIVED 至目前 File 即 current，依 current 優先、createdAt 降冪、ID 排序。概念結果兩組內各自 DISTINCT，再串接。

## 9. 業務規則與不變條件

無任何合法歸屬仍不可見。showDeleted 不會打開已標 Delete 的概念。服務省略 Concept.systemMetadata。

## 10. Workflow 與事件

不適用。沒有讀取事件。

## 11. 一致性、併發與冪等性

圖先讀、SQL 後補。缺 Archive 跳過整列，缺 Concept 跳過該項。無顯式輸入序重排。

## 12. 錯誤處理與復原

缺資料可回空陣列，批次使用端應核對要求的 ID。結構解析失敗向上傳播。

## 13. 模組依賴與互動

集合編輯器從 type 為 null 的項目建草稿，格式取自實際顯示檔。參見[既有設計](../../../concept-set-editor.md)。

相關設計見 [Archive 共用契約與檔案格式](schema.md)、[直接概念關聯與集合差異](archive-concept.md)、[上傳計畫、確認與回復](archive-upload.md)。

## 14. 測試規格與覆蓋

整合測試檢查逐項刪除可見性及非法父節點。端對端測試包含不存在 ID 和集合編輯。

驗證依據見 [整合 · cypher-fragments](../../../../backend/test/integration/cypher-fragments.spec.ts)、[端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)、[端對端 · concept-set](../../../../backend/test/e2e/concept-set.spec.ts)。

## 15. 已知限制與技術債

**差異**　路由列 404，archive 端對端案例也要求單筆不存在回 404。但 handler 對服務回傳的空陣列仍送 200。回應 schema 採完整 ConceptModelSchema，服務另省略 systemMetadata。
