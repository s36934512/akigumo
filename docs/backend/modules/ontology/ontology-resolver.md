# 概念圖根分類與鄰居分頁

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

以 ROOT 取得兩種入口清單，以 NEIGHBORS 延伸 Concept 的 Statement 鄰域。

## 2. 設計目標與原因

**設計依據**　孤立及只作鍵使用的節點不易從主體和值路徑發現，分兩組各自計數及分頁。

## 3. 職責與邊界

組裝節點、敘述參與者與頁資訊。statement.mapper 另提供角色配對工具，HTTP NEIGHBORS 回傳 statementList。

## 4. 程式碼結構

入口與實作見 [ontology/ontology-resolver](../../../../backend/src/modules/ontology/ontology-resolver)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/ontology/ontology-resolver/index.ts)、[ontology-resolver.handler.ts](../../../../backend/src/modules/ontology/ontology-resolver/ontology-resolver.handler.ts)、[ontology-resolver.processor.ts](../../../../backend/src/modules/ontology/ontology-resolver/ontology-resolver.processor.ts)、[ontology-resolver.repository.ts](../../../../backend/src/modules/ontology/ontology-resolver/ontology-resolver.repository.ts)、[ontology-resolver.route.ts](../../../../backend/src/modules/ontology/ontology-resolver/ontology-resolver.route.ts)、[ontology-resolver.schema.ts](../../../../backend/src/modules/ontology/ontology-resolver/ontology-resolver.schema.ts)
- `neighbors`　[neighbors.cypher.ts](../../../../backend/src/modules/ontology/ontology-resolver/neighbors/neighbors.cypher.ts)、[neighbors.service.ts](../../../../backend/src/modules/ontology/ontology-resolver/neighbors/neighbors.service.ts)、[statement.mapper.ts](../../../../backend/src/modules/ontology/ontology-resolver/neighbors/statement.mapper.ts)、[statement.type.ts](../../../../backend/src/modules/ontology/ontology-resolver/neighbors/statement.type.ts)
- `root`　[root.cypher.ts](../../../../backend/src/modules/ontology/ontology-resolver/root/root.cypher.ts)、[root.service.ts](../../../../backend/src/modules/ontology/ontology-resolver/root/root.service.ts)

跨目錄追蹤見 [nodes.py](../../../../python/graph_refinement/cypher/nodes.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /ontology/resolver

- 輸入為 `{operation: ROOT, isolated: {page?: integer≥1, pageSize?: integer≥1≤100}, keyOnly: {page?: integer≥1, pageSize?: integer≥1≤100}, showDeleted?: boolean} 或 {operation: NEIGHBORS, conceptId: string, includeEquivalent?: boolean, limit?: integer≤100, cursor?: string, showDeleted?: boolean}`。
- `200` 回應為 `{operation: ROOT, data: {isolated: {nodeList: [{id: string, name: string}], pagination: {page: integer, pageSize: integer, total: integer, totalPage: integer, hasNextPage: boolean}}, keyOnly: {nodeList: [{id: string, name: string}], pagination: {page: integer, pageSize: integer, total: integer, totalPage: integer, hasNextPage: boolean}}}} 或 {operation: NEIGHBORS, data: {nodeList: [{id: string, name: string}], statementList: [{statementId: string, statementType: string, participantList: [{conceptId: string, role: SUBJECT/VALUE/KEY}]}], pagination: {nextCursor: string/null, hasNextPage: boolean}}}`。
- 另列狀態碼 400。

ROOT 要求 isolated、keyOnly 分頁物件。NEIGHBORS 預設 limit 30，上限 100。showDeleted 預設 false。handler 包裝 operation 和 data。

## 6. 資料模型

圖的角色為 SUBJECT、KEY、VALUE。SQL 依 ID IN 補 id 和 name。敘述版本 ID 可拆為 Outbox ID 與最多兩段索引。

## 7. 執行流程

ROOT 兩類平行查 ID 與 count，依 createdTime 降冪、id 升冪 SKIP、LIMIT。NEIGHBORS 視需要展開種子，先取 limit 加一個敘述 ID，再查當頁角色、去重節點 ID 並補名稱。

## 8. 核心邏輯與演算法

兩種根類別均排除以 WITH 連到現行敘述者，再按是否存在 ABOUT_KEY 分為 keyOnly 或 isolated。鄰居以三方向 UNION、DISTINCT，按數字三元組遞增，比較前綴相同且下一位較大者，缺段用 −1。多取的列只用於判定續頁。參與者另查按 s.id 字串排序，頁界仍取第一段查詢的末項。

## 9. 業務規則與不變條件

validTo 必須為 null。showDeleted 只放寬 Delete 標籤。映射工具按角色加 ID 去重，展開主體到值、主體到鍵、鍵到值，略過同 ID 自環。

## 10. Workflow 與事件

唯讀。沒有工作。等價展開時游標前綴包含 conceptId、showDeleted 與成員清單的 SHA-256 摘要。

## 11. 一致性、併發與冪等性

展開集合改變會使前綴失效。一般游標沒有修訂值，兩次圖查詢及 SQL 名稱補值也非同一快照。

## 12. 錯誤處理與復原

前綴不合回 409 CURSOR_STALE。非法段數、非數字或超出安全整數範圍拋一般錯誤。應捨棄舊游標重查。

## 13. 模組依賴與互動

依賴版本敘述與共用可見性條件。SQL findMany 未重排，節點陣列不保證與圖 ID 順序相同。

相關設計見 [Concept 鍵值增刪與版本](ontology-pair.md)、[等價邊與連通分量投影](ontology-equivalence.md)、[共用圖查詢片段](../graph/cypher.md)。

## 14. 測試規格與覆蓋

測試涵蓋 Neo4j 整數參數、2 先於 10、刪除過濾、根分類、角色映射和 ROOT 回應包裝。

驗證依據見 [單元 · ontology-resolver](../../../../backend/test/unit/ontology-resolver.spec.ts)、[單元 · shared](../../../../backend/test/unit/shared.spec.ts)、[整合 · ontology](../../../../backend/test/integration/ontology.spec.ts)、[端對端 · ontology](../../../../backend/test/e2e/ontology.spec.ts)。

## 15. 已知限制與技術債

**差異**　根查詢按 createdTime 排序，merge_concept 寫 createdAt。缺 createdTime 時可能主要由 ID 決定先後。
