# 搜尋文件與索引設定

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

定義 archives 和 concepts 的文件、控制代碼、設定及存取函式。

## 2. 設計目標與原因

**設計依據**　只投影檢索欄位，避免把多父位置與概念關係複製到每份文件。

## 3. 職責與邊界

此層執行 Meilisearch 作業。需要新增、刪除或重試的決策由同步端負責。

## 4. 程式碼結構

入口與實作見 [search/index](../../../../backend/src/modules/search/index)。
- `archive`　[archive-index.document.ts](../../../../backend/src/modules/search/index/archive/archive-index.document.ts)、[archive-index.handle.ts](../../../../backend/src/modules/search/index/archive/archive-index.handle.ts)、[archive-index.service.ts](../../../../backend/src/modules/search/index/archive/archive-index.service.ts)、[archive-index.settings.ts](../../../../backend/src/modules/search/index/archive/archive-index.settings.ts)
- `ontology`　[ontology-index.document.ts](../../../../backend/src/modules/search/index/ontology/ontology-index.document.ts)、[ontology-index.handle.ts](../../../../backend/src/modules/search/index/ontology/ontology-index.handle.ts)、[ontology-index.service.ts](../../../../backend/src/modules/search/index/ontology/ontology-index.service.ts)、[ontology-index.settings.ts](../../../../backend/src/modules/search/index/ontology/ontology-index.settings.ts)

跨目錄追蹤見 [index.ts](../../../../backend/src/infrastructure/meilisearch/index.ts)、[initialize-modules.ts](../../../../backend/src/app/initialize-modules.ts)、[bootstrap.ts](../../../../backend/src/app/bootstrap.ts)。

## 5. API 契約

內部提供單筆與批次新增、刪除、search 及 initialize 函式。索引以 id 為主鍵。

## 6. 資料模型

兩份文件均含 id、name、description、createdAt、updatedAt，Archive 另含 type。日期由 Date 轉 ISO 字串。

## 7. 執行流程

bootstrap 呼叫 initializeSearchIndex，讀現有 UID，缺少才建立並等待任務。各模組 handle 指向指定 UID，寫入前用 Zod 選欄位與轉換。

## 8. 核心邏輯與演算法

兩者的 settings 定義 searchableAttributes 為 name、description，Archive 另定義 type 可篩選。全域搜尋額外將 Concept 限定 name。

## 9. 業務規則與不變條件

不投影 metadata、驗證欄位或軟刪狀態。空批次提前返回。

## 10. Workflow 與事件

沒有 XState 機器。寫入及設定使用 taskUid 等待 Meilisearch 任務。

## 11. 一致性、併發與冪等性

重送相同主鍵文件能替換投影。等待服務端任務不涵蓋資料庫交易。

## 12. 錯誤處理與復原

呼叫或等待拋錯時交上層處理。服務函式未另以回傳 task.status 分支，失敗判定需配合客戶端行為核對。

## 13. 模組依賴與互動

Search Sync 供應目前文件，global-search 只取候選並在外部補資料。

相關設計見 [跨實體搜尋與排序](global-search.md)、[搜尋同步工作與租約](sync.md)。

## 14. 測試規格與覆蓋

整合案例核對兩索引、重播、軟刪與命中順位。須分開驗證正式啟動是否套用設定。

驗證依據見 [整合 · search](../../../../backend/test/integration/search.spec.ts)、[整合 · global-search](../../../../backend/test/integration/global-search.spec.ts)。

## 15. 已知限制與技術債

**差異**　initializeModules 有呼叫兩個設定函式，但 src/index.ts 到 bootstrap 的啟動鏈只見建立缺少的索引。實際部署設定來源待確認。
