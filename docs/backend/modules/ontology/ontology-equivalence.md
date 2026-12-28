# 等價邊與連通分量投影

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

維護直接等價關係及間接等價集合。保留[原始設計與部署紀錄](../../../concept-equivalence.md)供決策追溯。

## 2. 設計目標與原因

**設計依據**　直接邊記錄使用者選擇，連通分量投影支援頻繁展開。移除一條非橋接邊不必拆群，解除直接等價後仍可能間接相連。

## 3. 職責與邊界

讀取端合併圖與 SQL。群組、鎖、收據、拆併及完整檢查均在 Python 端，不合併兩筆 Concept 實體。

## 4. 程式碼結構

入口與實作見 [ontology/ontology-equivalence](../../../../backend/src/modules/ontology/ontology-equivalence)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/ontology/ontology-equivalence/index.ts)
- `read`　[read.handler.ts](../../../../backend/src/modules/ontology/ontology-equivalence/read/read.handler.ts)、[read.route.ts](../../../../backend/src/modules/ontology/ontology-equivalence/read/read.route.ts)、[read.service.ts](../../../../backend/src/modules/ontology/ontology-equivalence/read/read.service.ts)
- `update`　[update.handler.ts](../../../../backend/src/modules/ontology/ontology-equivalence/update/update.handler.ts)、[update.route.ts](../../../../backend/src/modules/ontology/ontology-equivalence/update/update.route.ts)、[update.workflow-input.ts](../../../../backend/src/modules/ontology/ontology-equivalence/update/update.workflow-input.ts)
- `workflow`　[ontology-equivalence.machine.ts](../../../../backend/src/modules/ontology/ontology-equivalence/workflow/ontology-equivalence.machine.ts)、[ontology-equivalence.workflow-schema.ts](../../../../backend/src/modules/ontology/ontology-equivalence/workflow/ontology-equivalence.workflow-schema.ts)

跨目錄追蹤見 [concept-equivalence.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-equivalence/concept-equivalence.task.ts)、[equivalence.py](../../../../python/graph_refinement/operations/equivalence.py)、[pipeline.py](../../../../python/graph_refinement/core/pipeline.py)、[bootstrap.py](../../../../python/graph_refinement/bootstrap.py)、[equivalence.py](../../../../python/graph_refinement/equivalence.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /ontology/equivalence

- 輸入為 `{action: add/remove, itemList: [{sourceId: uuid, targetId: uuid}]≥1≤1000}`。
- `202` 回應為 `{workflowId: uuid}`。

### GET /ontology/equivalence

- 輸入為 `{conceptId: uuid}`。
- `200` 回應為 `{conceptId: uuid, groupId: uuid 或 null, memberList: [{id: uuid, name: string, direct: boolean}]}`。

GET 使用 query 參數。POST 每批採同一 add 或 remove，1 至 1000 對，不得自連。direct 依兩端間是否有實際 EQUIVALENT_TO 判斷。

## 6. 資料模型

直接邊由小 ID 指向大 ID，pair 記規範化端點。MEMBER_OF 連到 EquivalenceGroup。EquivalenceGate 協調維護，EquivalenceOperation.id 使用 workflowId，affected 保存處理範圍。

## 7. 執行流程

1. 更新處理器驗證後透傳。Worker 先 MERGE 收據，已有 affected 就回傳。
2. 對每對端點排序並去重。由種子加目前群組取得範圍、鎖定、重讀，核對所有種子存在且未刪。
3. add 使用 MERGE，remove 只刪指定直接邊。實際有變更才呼叫 project_groups。保存 affected，與直接邊及投影共同提交。
4. GET 透過群組查成員，SQL 濾未刪並按 id 排序。未命中可回 groupId null 和空清單。

## 8. 核心邏輯與演算法

compute_components 建雙向鄰接表，以堆疊走訪非孤立節點，走訪 O(V+E)，另需排序。按成員排序後的分量次序，取成員原屬且尚未使用的最小群 ID，否則建立 UUID。先刪過時群與舊成員邊，再更新 revision、重建成員。例如，A—B—C 移除 B—C，C 不建單人成員群。

resolveEquivalentConceptMap 先給每個種子含自身的集合，再加入未刪群員。展平函式去重排序。Archive 清單保留每個條件的獨立群界。

## 9. 業務規則與不變條件

群 ID 可能隨拆分或完整重建改變，外部以 Concept ID 查詢。刪除概念時先移除其直接邊並重算受影響群。

## 10. Workflow 與事件

`ONTOLOGY_EQUIVALENCE_FLOW_V1` 的初始狀態為 `PREPARING`。送出 concept-equivalence，CONCEPT_EQUIVALENCE 結果首列的 equivalence 轉為 SSE 的受影響 ID。此操作沒有增加 Root 全域資料修訂值。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `PREPARING` | `ONTOLOGY_EQUIVALENCE_SUCCEEDED` | — | `SYNCING_GRAPH` | `prepare` |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clear` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clear` |
| `FAILED` | 進入終態 | — | — | `clear` |
| 全域 | 未匹配事件 | — | `FAILED` | `fail` |

## 11. 一致性、併發與冪等性

一般寫入以最小種子 CRC32 餘 64 選一個閘門，維護依序鎖全部。再按 ID 鎖 Concept，比較鎖前後範圍。ScopeChanged 最多嘗試六次，從 10 毫秒起倍增等待。相同工作延遲重播不會覆蓋後來的反向修改。

## 12. 錯誤處理與復原

非法端點、重複或方向異常的直接邊可導致失敗。維護入口預設比對直接分量與投影。--rebuild 會刪除原投影再重建並驗證，屬寫入操作，本次未執行。

## 13. 模組依賴與互動

清單、反向引用、關係與鄰居各自在選用時展開。Concept 刪除使用同一範圍鎖及投影函式。

相關設計見 [Concept 軟刪除](ontology-delete.md)、[Concept 清單](ontology-query.md)、[Archive 清單與雙向游標](../archive/archive-query.md)、[概念圖根分類與鄰居分頁](ontology-resolver.md)。

## 14. 測試規格與覆蓋

整合案例驗證展開早於篩選與分頁，端對端驗證移邊與刪除 Concept，Python 案例覆蓋分量與投影。

驗證依據見 [單元 · equivalence](../../../../backend/test/unit/equivalence.spec.ts)、[整合 · equivalence](../../../../backend/test/integration/equivalence.spec.ts)、[端對端 · equivalence](../../../../backend/test/e2e/equivalence.spec.ts)、[test_equivalence.py](../../../../python/tests/test_equivalence.py)。

## 15. 已知限制與技術債

**已知限制**　大型連通分量增加鎖範圍、走訪和重建成本。收據持久化後的保留期限待確認。
