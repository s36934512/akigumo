# Concept 共用契約與識別策略

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

集中 Concept 註冊、關聯、鍵值與等價的可傳遞形狀。

## 2. 設計目標與原因

**設計依據**　將新概念與已有 ID 正規化成概念池和引用清單，可在圖操作中先建立節點再連邊。

## 3. 職責與邊界

此層只驗結構。跨項衝突、實體存在及版本有效性由入口或 Worker 檢查。

## 4. 程式碼結構

入口與實作見 [ontology/schema](../../../../backend/src/modules/ontology/schema)。

- 模組根目錄　[association.ts](../../../../backend/src/modules/ontology/schema/association.ts)、[concept-id-list.ts](../../../../backend/src/modules/ontology/schema/concept-id-list.ts)、[concept.ts](../../../../backend/src/modules/ontology/schema/concept.ts)、[equivalence.ts](../../../../backend/src/modules/ontology/schema/equivalence.ts)、[index.ts](../../../../backend/src/modules/ontology/schema/index.ts)、[registry.ts](../../../../backend/src/modules/ontology/schema/registry.ts)

跨目錄追蹤見 [constants.ts](../../../../backend/src/modules/ontology/constants.ts)、[object.ts](../../../../backend/src/utils/object.ts)。

## 5. API 契約

內部 ConceptRegistrySchema、ConceptAssociationSyncSchema、ConceptPairAssociationSchema。EquivalenceSchema 由具名檔直接引用。

## 6. 資料模型

名稱至少一個非空白字元。description 可省略，metadata 為 JSON。WithId、WithTemporaryId 分別增加正式與暫時 UUID。

## 7. 執行流程

一般註冊用名稱和 ONTOLOGY_NAMESPACE 算 UUIDv5。關聯及配對 preparation 給新物件 temporaryId，移除暫時 ID 後正規化再序列化，以命名空間 UUIDv5 作批內比對鍵。

## 8. 核心邏輯與演算法

normalizeValue 對物件鍵排序，保留陣列次序。相同鍵再比原內容，一致則共用池中 UUIDv7，不一致拋錯。以暫時到正式的 Map 替換引用。

## 9. 業務規則與不變條件

ConceptIdListSchema 拒絕空陣列及重複值。一般 association 清單沒有這項共用限制。Pair 的 targetType 只允許 CONCEPT 或省略。

## 10. Workflow 與事件

無獨立 Workflow。association 同步池只需 id、name。pair 可帶 retireStatementId 與 removeValueIdList。

## 11. 一致性、併發與冪等性

批內 UUIDv7 對照不跨次保存，同名並不保證與獨立註冊相同 ID。

## 12. 錯誤處理與復原

型別正確仍可能在後續階段找不到引用。解析錯誤由使用契約的邊界處理。

## 13. 模組依賴與互動

Archive 與 Ontology 都使用相同池結構，展開後交給 Graph Sync。

相關設計見 [註冊 Concept](ontology-registry.md)、[Concept 鍵值增刪與版本](ontology-pair.md)、[直接概念關聯與集合差異](../archive/archive-concept.md)。

## 14. 測試規格與覆蓋

單元案例檢查最小輸入、定向移除條件與物件鍵正規化。

驗證依據見 [單元 · concept-association](../../../../backend/test/unit/concept-association.spec.ts)、[單元 · concept-pair](../../../../backend/test/unit/concept-pair.spec.ts)、[單元 · shared](../../../../backend/test/unit/shared.spec.ts)。

## 15. 已知限制與技術債

**待確認**　不同入口的識別策略是否應維持分離，影響重送時的重複概念與名稱政策。
