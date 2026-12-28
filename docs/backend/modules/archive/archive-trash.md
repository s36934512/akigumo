# 垃圾桶批次與子樹

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

按未結刪除批次瀏覽，支援在同一批次內向下展開。

## 2. 設計目標與原因

**設計依據**　使用者當初選取的入口與失去所有有效歸屬的實體數可以不同，分開提供兩者。

## 3. 職責與邊界

只查帳本及圖，不清除檔案也不變更 resolution。

## 4. 程式碼結構

入口與實作見 [archive/archive-trash](../../../../backend/src/modules/archive/archive-trash)。

- 模組根目錄　[archive-trash.cypher.ts](../../../../backend/src/modules/archive/archive-trash/archive-trash.cypher.ts)、[archive-trash.graph-repository.ts](../../../../backend/src/modules/archive/archive-trash/archive-trash.graph-repository.ts)、[archive-trash.handler.ts](../../../../backend/src/modules/archive/archive-trash/archive-trash.handler.ts)、[archive-trash.route.ts](../../../../backend/src/modules/archive/archive-trash/archive-trash.route.ts)、[archive-trash.schema.ts](../../../../backend/src/modules/archive/archive-trash/archive-trash.schema.ts)、[archive-trash.service.ts](../../../../backend/src/modules/archive/archive-trash/archive-trash.service.ts)、[index.ts](../../../../backend/src/modules/archive/archive-trash/index.ts)

跨目錄追蹤見 [deletion.prisma](../../../../backend/prisma/models/deletion.prisma)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/trash/query

- 輸入為 `{type: TRASH, page?: integer≥1, pageSize?: integer≥1≤100} 或 {type: TRASH_CHILDREN, deletionId: uuid, parentId: uuid, page?: integer≥1, pageSize?: integer≥1≤100}`。
- `200` 回應為 `{type: TRASH, deletionList: [{id: uuid, parent: {type: ROOT} 或 {type: ARCHIVE, archiveId: uuid}, deletedAt: date-time, selectedArchiveList: [{archive: {id: string, name: string, description: string/null, metadata: JSON 或 null, type: WORK/SERIES/COLLECTION/FILE_CONTAINER, createdAt: date-time, updatedAt: date-time}, currentFileId: uuid 或 null, conceptList: [{conceptId: uuid, type: string/null}]}], affectedArchiveCount: integer≥0}], pagination: {page: integer, pageSize: integer, total: integer, totalPage: integer, hasNextPage: boolean}} 或 {type: TRASH_CHILDREN, archiveList: [{archive: {id: string, name: string, description: string/null, metadata: JSON 或 null, type: WORK/SERIES/COLLECTION/FILE_CONTAINER, createdAt: date-time, updatedAt: date-time}, currentFileId: uuid 或 null, conceptList: [{conceptId: uuid, type: string/null}]}], pagination: {page: integer, pageSize: integer, total: integer, totalPage: integer, hasNextPage: boolean}}`。

TRASH 列批次，TRASH_CHILDREN 另需 deletionId、parentId。從第 1 頁起，每頁預設 30。

## 6. 資料模型

activeDeletionWhere 要求 restoredAt、permanentlyDeletedAt 均空且至少一筆 resolvedAt 為空。selectedArchiveList 只含未結入口。

## 7. 執行流程

根頁在 Prisma 交易中取分頁和總數，按 deletedAt 降冪。平行查 SQL 實體、圖中顯示檔及概念、批次影響數。子頁先讀未結明細，查圖分頁後按圖序補值。

## 8. 核心邏輯與演算法

受影響數按 deletionId 收集 CONTAINS 終點，排除仍有任何有效入邊者，計 DISTINCT Archive。子頁要求父為選取入口或沿同批次邊從入口可達。只取同批次直接子項，以 position、id 升冪 SKIP 和 LIMIT，總數另按節點去重。

## 9. 業務規則與不變條件

根頁 total 單位為批次，子頁為子項。共享節點可在選取清單中但不增加受影響數。

## 10. Workflow 與事件

不啟動工作。刪除提交帳本後即可能被查到，還原核銷後退出列表。

## 11. 一致性、併發與冪等性

圖與 SQL 無共同快照。影響數缺值補零。根頁按時間分頁，時間相同無第二排序鍵。

## 12. 錯誤處理與復原

找不到有效批次、父越界、缺父 ID 或缺實體補值會拋一般錯誤，路由未指定分別的失敗碼。

## 13. 模組依賴與互動

刪除提供入口和批次 ID，還原依剩餘入口核銷。統計頁採全體刪除定義。

相關設計見 [將歸屬移入垃圾桶](archive-delete.md)、[批次還原與帳本核銷](archive-restore.md)、[統計總覽](../statistics/statistics-overview.md)。

## 14. 測試規格與覆蓋

整合測試核對完整核銷、共享保護、越界拒絕和只讀同批次邊。

驗證依據見 [整合 · archive-lifecycle](../../../../backend/test/integration/archive-lifecycle.spec.ts)、[端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　根頁不驗證所有入口邊仍帶批次標記。帳本與圖不一致時需分別查驗。
