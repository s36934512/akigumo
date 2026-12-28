# 獨立移除直接概念

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

單筆及批次入口都已掛載。**差異**　入口欄位和圖任務契約不相容，不能由 202 推論已刪邊。

## 2. 設計目標與原因

**設計依據**　單筆封裝成陣列，兩種請求可共用同一輸入處理器。

## 3. 職責與邊界

僅定義移除 HAS_CONCEPT，不刪 Concept 或 Statement。與集合 PATCH 分開。

## 4. 程式碼結構

入口與實作見 [archive/archive-concept-remove](../../../../backend/src/modules/archive/archive-concept-remove)。

- 模組根目錄　[archive-concept-remove.workflow-input.ts](../../../../backend/src/modules/archive/archive-concept-remove/archive-concept-remove.workflow-input.ts)、[index.ts](../../../../backend/src/modules/archive/archive-concept-remove/index.ts)
- `batch`　[batch.handler.ts](../../../../backend/src/modules/archive/archive-concept-remove/batch/batch.handler.ts)、[batch.route.ts](../../../../backend/src/modules/archive/archive-concept-remove/batch/batch.route.ts)、[batch.schema.ts](../../../../backend/src/modules/archive/archive-concept-remove/batch/batch.schema.ts)
- `remove`　[remove.handler.ts](../../../../backend/src/modules/archive/archive-concept-remove/remove/remove.handler.ts)、[remove.route.ts](../../../../backend/src/modules/archive/archive-concept-remove/remove/remove.route.ts)、[remove.schema.ts](../../../../backend/src/modules/archive/archive-concept-remove/remove/remove.schema.ts)
- `workflow`　[archive-concept-remove.logic.ts](../../../../backend/src/modules/archive/archive-concept-remove/workflow/archive-concept-remove.logic.ts)、[archive-concept-remove.machine.ts](../../../../backend/src/modules/archive/archive-concept-remove/workflow/archive-concept-remove.machine.ts)、[archive-concept-remove.workflow-schema.ts](../../../../backend/src/modules/archive/archive-concept-remove/workflow/archive-concept-remove.workflow-schema.ts)

跨目錄追蹤見 [concept-association-remove.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-association-remove/concept-association-remove.task.ts)、[concept.py](../../../../python/graph_refinement/operations/concept.py)、[input.ts](../../../../backend/src/workflow/processor/input.ts)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/concept-remove

- 輸入為 `{archiveId: uuid, conceptIdList: [uuid]≥1}`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

### POST /archive/concept-remove/batch

- 輸入為 `[{archiveId: uuid, conceptIdList: [uuid]≥1}]≥1`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

每筆 archiveId 配至少一個 conceptId，批次至少一筆。此 schema 未檢查 ID 重複。

## 6. 資料模型

入口、事件與 context.request 都是 `{archiveId, conceptIdList}[]`。圖任務 request 要求 `{targetId, conceptIdList}[]`。

## 7. 執行流程

單筆變為一元素陣列。ARCHIVE_CONCEPT_REMOVE 使用 createWorkflowInputProcessor 原樣傳回，handleSaveSuccess 保存 event.data。prepareGraphSyncIntent 將 request 原樣放入 concept-association-remove。

## 8. 核心邏輯與演算法

defineGraphSyncTask 在執行轉換前呼叫 schema.parse，缺 targetId 將被拒絕。下游定義若收到合法資料會包為 itemList，Python 依 targetId 匹配 Archive，再按 conceptIdList 刪同向 HAS_CONCEPT，回報 removedCount。

## 9. 業務規則與不變條件

下游只對匹配邊執行 DELETE，缺邊不會自行建立實體。此行為屬下游定義，未證實兩個入口能到達。

## 10. Workflow 與事件

`ARCHIVE_CONCEPT_REMOVE_FLOW_V1` 的初始狀態為 `REMOVING_ASSOCIATION`。CHECK_GRAPH_SYNC 只判斷 request 是否為 null，無法偵測欄位不符。失敗事件可進 FAILED。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `REMOVING_ASSOCIATION` | `ARCHIVE_CONCEPT_REMOVE_SUCCEEDED` | — | `CHECK_GRAPH_SYNC` | `handleSaveSuccess` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | `hasGraphSyncData` | `SYNCING_GRAPH` | `prepareGraphSyncIntent` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | 其餘情形 | `SUCCESS` | — |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

預期圖操作重做缺邊時移除數為零。現行工作重試仍會遇到相同契約問題。

## 12. 錯誤處理與復原

排查 GRAPH_INTENT_CREATED 的 payload 和錯誤，先核對有無圖結果。重送相同內容無法補出 targetId。

## 13. 模組依賴與互動

集合編輯 PATCH 有獨立欄位轉換和圖任務分支。

相關設計見 [直接概念關聯與集合差異](archive-concept.md)、[Graph Sync 任務與 Python 執行](../graph/graph-sync.md)。

## 14. 測試規格與覆蓋

列出的測試驗證共用關聯與另一套 PATCH。未找到這兩個 POST 到 Worker 的專屬驗證。

驗證依據見 [單元 · concept-association](../../../../backend/test/unit/concept-association.spec.ts)、[端對端 · concept-set](../../../../backend/test/e2e/concept-set.spec.ts)。

## 15. 已知限制與技術債

**建議**　確認轉換應放在哪一層，補上兩種入口到圖結果的契約測試。此處僅記錄差異。
