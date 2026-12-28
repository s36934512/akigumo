# 概念關係詳情

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

回傳概念涉及的敘述、直接關係及參照的 Archive 與 Concept。

## 2. 設計目標與原因

**設計依據**　敘述包含多個角色，直接關係帶自身屬性。分開聚合可保留兩類資訊並避免每個參與者獨立查 SQL。

## 3. 職責與邊界

提供完整鄰接詳情。分頁探索圖由 resolver 處理。

## 4. 程式碼結構

入口與實作見 [ontology/ontology-relationship](../../../../backend/src/modules/ontology/ontology-relationship)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/ontology/ontology-relationship/index.ts)、[ontology-relationship.cypher.ts](../../../../backend/src/modules/ontology/ontology-relationship/ontology-relationship.cypher.ts)、[ontology-relationship.handler.ts](../../../../backend/src/modules/ontology/ontology-relationship/ontology-relationship.handler.ts)、[ontology-relationship.processor.ts](../../../../backend/src/modules/ontology/ontology-relationship/ontology-relationship.processor.ts)、[ontology-relationship.route.ts](../../../../backend/src/modules/ontology/ontology-relationship/ontology-relationship.route.ts)、[ontology-relationship.schema.ts](../../../../backend/src/modules/ontology/ontology-relationship/ontology-relationship.schema.ts)、[ontology-relationship.service.ts](../../../../backend/src/modules/ontology/ontology-relationship/ontology-relationship.service.ts)

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /ontology/relationship

- 輸入為 `{includeEquivalent?: boolean, conceptId: string}`。
- `200` 回應為 `{conceptList: [{id: string, name?: string}], archiveList: [{id: string, name?: string}], statementList: [{id: string, type: string, keyConceptId: string/null, subject: {id: string, entityType: CONCEPT/ARCHIVE}, valueList: [{id: string, entityType: CONCEPT/ARCHIVE}]}], relationshipList: [{id: string, type: string, source: {id: string, entityType: CONCEPT/ARCHIVE}, target: {id: string, entityType: CONCEPT/ARCHIVE}, propertyMap: object}]}`。
- 另列狀態碼 400。

可選 includeEquivalent。輸入 conceptId 在路由形狀為字串，結構解析另有 UUID 約束。

## 6. 資料模型

Statement 含單一 subject、鍵 ID 與 valueList。直接關係用 elementId、type、source、target、propertyMap 表示。

## 7. 執行流程

視需要展開等價 ID。每個種子查三種角色、直接邊及 HAS_CONCEPT Archive。解析後以 ID Map 合併敘述與邊，Set 合併實體參照，平行查兩張 SQL 表。

## 8. 核心邏輯與演算法

主體經出向 WITH、鍵經入向 ABOUT_KEY、值經入向 WITH 找敘述。去重後只保留 validTo 為空且非 Delete 者。沒有主體則排除。head 取主體與鍵，敘述缺 ID 時回退 elementId。直接邊雖雙向匹配，回傳仍用 startNode 與 endNode 決定方向。

## 9. 業務規則與不變條件

直接邊只接受 Concept 或 Archive 端點。種子、參與者和 SQL 補值未全面過濾軟刪除。

## 10. Workflow 與事件

無 Workflow。成功的圖寫入會影響下次查詢。

## 11. 一致性、併發與冪等性

多次讀取無共用交易，缺 SQL 實體不會移除敘述中的引用。

## 12. 錯誤處理與復原

無圖結果仍保留種子供 SQL 查詢。未啟用等價展開時，多於一列視為結構異常。

## 13. 模組依賴與互動

鍵值工作產生版本。詳情保留直接邊屬性，鄰居讀取聚焦敘述參與者。

相關設計見 [Concept 鍵值增刪與版本](ontology-pair.md)、[等價邊與連通分量投影](ontology-equivalence.md)、[概念圖根分類與鄰居分頁](ontology-resolver.md)。

## 14. 測試規格與覆蓋

單元及整合測試涵蓋 propertyMap、鍵、主體、值與直接 Archive 引用。

驗證依據見 [單元 · ontology-relationship](../../../../backend/test/unit/ontology-relationship.spec.ts)、[整合 · ontology](../../../../backend/test/integration/ontology.spec.ts)、[端對端 · ontology](../../../../backend/test/e2e/ontology.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　head 沒有明確排序，異常多主體或多鍵可能遺失資訊。查詢無分頁。
