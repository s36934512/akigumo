# 概念反向引用

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

按 Concept 取引用它的 Archive 摘要，可選擇展開等價集合。

## 2. 設計目標與原因

**設計依據**　同一概念可出現在直接關聯、鍵與值，先聯集再依實體去重可避免重複展示。

## 3. 職責與邊界

只提供引用實體，沒有逐條 Statement 或歸屬明細。

## 4. 程式碼結構

入口與實作見 [archive/archive-by-concept](../../../../backend/src/modules/archive/archive-by-concept)。

- 模組根目錄　[archive-by-concept.cypher.ts](../../../../backend/src/modules/archive/archive-by-concept/archive-by-concept.cypher.ts)、[archive-by-concept.handler.ts](../../../../backend/src/modules/archive/archive-by-concept/archive-by-concept.handler.ts)、[archive-by-concept.route.ts](../../../../backend/src/modules/archive/archive-by-concept/archive-by-concept.route.ts)、[archive-by-concept.schema.ts](../../../../backend/src/modules/archive/archive-by-concept/archive-by-concept.schema.ts)、[archive-by-concept.service.ts](../../../../backend/src/modules/archive/archive-by-concept/archive-by-concept.service.ts)、[index.ts](../../../../backend/src/modules/archive/archive-by-concept/index.ts)

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/reference

- 輸入為 `{includeEquivalent?: boolean, conceptId: uuid, showDeleted?: boolean}`。
- `200` 回應為 `[{id: uuid, name: string, type: WORK/SERIES/COLLECTION/FILE_CONTAINER}]`。

showDeleted 預設 false，includeEquivalent 為真才解析等價成員。結果不分頁。

## 6. 資料模型

以 Concept.id 匹配圖節點，Archive.id 對應 SQL 名稱與類型。

## 7. 執行流程

展開概念 ID，依序 OPTIONAL MATCH 值、鍵與直接引用。合併清單、UNWIND、DISTINCT 後檢查歸屬，再批次補值。

## 8. 核心邏輯與演算法

值路徑為 WITH 接 WITH，鍵路徑為 WITH 接 ABOUT_KEY，排除標 Delete 的中介。直接 HAS_CONCEPT 排除標 Delete 的來源 Archive。最後依 archive.id 升冪，SQL Map 重建此順序。

## 9. 業務規則與不變條件

showDeleted 放寬位置條件，仍需要合法父節點。查詢入口未對目標 Concept 額外套用 Delete 過濾。

## 10. Workflow 與事件

無 Workflow。等價展開也是讀取。

## 11. 一致性、併發與冪等性

等價集合、引用與 SQL 各次讀取可能落在不同時間。相同 ID 只輸出一次。

## 12. 錯誤處理與復原

無圖記錄視為空清單。SQL 缺列略過，無專用缺投影錯誤。

## 13. 模組依賴與互動

與詳情不同，引用包含 Statement 的鍵。群組解析由等價服務提供。

相關設計見 [等價邊與連通分量投影](../ontology/ontology-equivalence.md)、[單筆與批次詳情](archive-by-id.md)、[共用圖查詢片段](../graph/cypher.md)。

## 14. 測試規格與覆蓋

整合測試覆蓋根及巢狀位置去重，等價測試提供展開語意的交叉核對。

驗證依據見 [整合 · archive-by-concept](../../../../backend/test/integration/archive-by-concept.spec.ts)、[整合 · equivalence](../../../../backend/test/integration/equivalence.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　此查詢未檢查中介 validTo，若保留退役 Statement，結果可能與只取現行敘述的查詢不同。
