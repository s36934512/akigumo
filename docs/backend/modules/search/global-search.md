# 跨實體搜尋與排序

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

查詢 Archive 和 Concept，整合直接命中與概念關聯原因。

## 2. 設計目標與原因

**設計依據**　搜尋索引負責文字候選，圖決定有效歸屬。限制高扇出候選可控制補值量，另以 truncated 告知可能還有結果。

## 3. 職責與邊界

唯讀。分組各自截斷，沒有完整總數、分頁游標或曝光寫入。

## 4. 程式碼結構

入口與實作見 [search/global-search](../../../../backend/src/modules/search/global-search)。

- 模組根目錄　[global-search.graph-repository.ts](../../../../backend/src/modules/search/global-search/global-search.graph-repository.ts)、[global-search.handler.ts](../../../../backend/src/modules/search/global-search/global-search.handler.ts)、[global-search.route.ts](../../../../backend/src/modules/search/global-search/global-search.route.ts)、[global-search.schema.ts](../../../../backend/src/modules/search/global-search/global-search.schema.ts)、[global-search.service.ts](../../../../backend/src/modules/search/global-search/global-search.service.ts)

跨目錄追蹤見 [file-format.ts](../../../../backend/src/modules/archive/file-format.ts)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /search

- 輸入為 `{keyword: string, targetList?: [ARCHIVE/CONCEPT]≥1≤2, includeConceptArchives?: boolean, limit?: integer≥1≤50}`。
- `200` 回應為 `{archive: {returnedCount: integer≥0, truncated: boolean, resultList: [{archive: {id: string, name: string, description: string/null, metadata: JSON 或 null, type: WORK/SERIES/COLLECTION/FILE_CONTAINER, createdAt: date-time, updatedAt: date-time}, currentFileId: uuid 或 null, currentFileFormat?: {mimeType: string/null, extensionCode: string/null}, matchList: [{source: NAME/DESCRIPTION/UNSPECIFIED} 或 {source: CONCEPT, conceptId: uuid, name: string}]}]}, concept: {returnedCount: integer≥0, truncated: boolean, resultList: [{id: string, name: string, description: string/null, metadata: JSON 或 null, version: integer, createdAt: date-time, updatedAt: date-time, deletedAt: date-time 或 null, verifiedAt: date-time 或 null, verifiedBy: string/null}]}}`。
- 另列狀態碼 400、503。

keyword trim 後不可空。預設兩組、展開概念引用、每組 20。未選取的組仍有空結構。

## 6. 資料模型

直接命中依 _matchesPosition 產生 NAME、DESCRIPTION，無資訊記 UNSPECIFIED。CONCEPT 原因帶 ID 和 SQL 名稱。

## 7. 執行流程

1. 視目標平行查兩索引。只查概念時跳過 Archive。只查 Archive 但要求展開時仍查概念名稱。各取 101 筆，只使用前 100。
2. SQL 排除已刪與缺失概念，省略 systemMetadata，照索引排名建 Map。
3. 圖查直接候選和相關候選，排除沒有有效位置者，取顯示檔及依輸入順序匹配的概念。
4. SQL 補 Archive 與格式，移除缺列或無有效原因者，排序後截取。

## 8. 核心邏輯與演算法

每個未刪概念沿 HAS_CONCEPT 或未標 Delete 的 Statement 鍵、值反查。每概念依 ID 去重取 101，再按最佳概念排名、ID 取 101，前 100 合併直接候選。對合併後的項目重新檢查全部概念原因，故直接命中即使不在相關視窗仍可取得完整候選原因。

直接命中優先，依直接排名或最佳有效概念排名升冪，其次原因數降冪、Archive ID localeCompare。Concept 組保持原索引順序。

## 9. 業務規則與不變條件

returnedCount 是實際回傳長度。索引溢出、相關圖候選溢出或組內超出 limit 都可令 truncated 為真。概念索引溢出只影響使用該索引的組。

## 10. Workflow 與事件

不發事件。Search Sync 異步更新候選。

## 11. 一致性、併發與冪等性

跨庫無共同快照。即使候選全過期，仍可回空結果且 truncated 為真。無第二輪補滿。

## 12. 錯誤處理與復原

格式錯誤在路由驗證。搜尋服務例外由 handler 記錄並回 503 SEARCH_UNAVAILABLE，不回傳半套結果。

## 13. 模組依賴與互動

圖匹配共用概念片段。實體查詢與格式補值和 Archive 讀取側共用。

相關設計見 [搜尋文件與索引設定](index.md)、[搜尋同步工作與租約](sync.md)、[Archive 共用契約與檔案格式](../archive/schema.md)、[共用圖查詢片段](../graph/cypher.md)。

## 14. 測試規格與覆蓋

單元涵蓋空結果、排序、缺列及溢出傳遞。整合案例核對高扇出、有效位置和多重原因。

驗證依據見 [單元 · global-search](../../../../backend/test/unit/global-search.spec.ts)、[整合 · global-search](../../../../backend/test/integration/global-search.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　相關候選在最終原因數排序前已截斷，結果未保證是完整集合的全域前幾名。
