# 共用圖查詢片段

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

組合父節點、歸屬、Concept 與 Statement 的 Cypher 條件。

## 2. 設計目標與原因

**設計依據**　已綁定關係需保留位置屬性，單純檢查存在性則可避免增加列數，故分開提供片段。

## 3. 職責與邊界

只構造字串，不開啟圖交易。呼叫端負責綁定值和選擇變數。

## 4. 程式碼結構

入口與實作見 [graph/cypher](../../../../backend/src/modules/graph/cypher)。

- 模組根目錄　[archive.ts](../../../../backend/src/modules/graph/cypher/archive.ts)、[concept.ts](../../../../backend/src/modules/graph/cypher/concept.ts)、[identifier.ts](../../../../backend/src/modules/graph/cypher/identifier.ts)

## 5. API 契約

內部 matchRoot、isActivePlacement、hasArchivePlacement、hasArchiveConcept 等函式回傳模式或述詞。

## 6. 資料模型

Root 有固定 singletonKey。CONTAINS.deletedAt 標記位置，Concept、Statement 用 Delete 標籤，Statement.validTo 表示退役。

## 7. 執行流程

先檢查識別名稱，再組合 MATCH 或 EXISTS。hasArchivePlacement 針對外層已綁定 Archive 分別檢查 active、deleted 或 showDeleted。

## 8. 核心邏輯與演算法

概念匹配以兩個 EXISTS 聯集直接 HAS_CONCEPT 與經 Statement 的 WITH 或 ABOUT_KEY。只有 idList 分支允許 showDeleted。明細 matchValueConcept 則只走值，允許無標籤中介。isCurrentStatement 額外檢查 validTo，hasArchiveConcept 本身沒有這項檢查。

## 9. 業務規則與不變條件

hasRootLabel 僅分類。合法父節點是 Archive 或 singletonKey 為 ROOT 的 Root。名稱須符合 `^[A-Za-z_][A-Za-z0-9_]*$`。

## 10. Workflow 與事件

不適用。片段無狀態。

## 11. 一致性、併發與冪等性

不同位置獨立檢查，同一實體可同時有有效與刪除位置。資料快照由外層決定。

## 12. 錯誤處理與復原

名稱非法或同組變數衝突會在建構時拋錯，需修正呼叫端。資料值應用參數綁定。

## 13. 模組依賴與互動

父子查詢和推薦共用位置條件，詳情與清單分別採取值和篩選語意。

相關設計見 [Archive 清單與雙向游標](../archive/archive-query.md)、[單筆與批次詳情](../archive/archive-by-id.md)、[直接歸屬查詢](../archive/archive-parents.md)、[隨機推薦](../recommendation/recommendation-random.md)。

## 14. 測試規格與覆蓋

單元與整合測試覆蓋識別字、範圍及實際圖匹配，變更時須同查各使用端。

驗證依據見 [單元 · cypher-fragments](../../../../backend/test/unit/cypher-fragments.spec.ts)、[整合 · cypher-fragments](../../../../backend/test/integration/cypher-fragments.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　局部名稱檢查無法辨識所有外層變數捕獲。退役 Statement 的可見性須逐查呼叫端。
