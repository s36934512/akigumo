# 直接概念關聯與集合差異

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

支援建立概念並加入關聯，以及編輯器一次增刪多個 Archive 的直接關聯。

## 2. 設計目標與原因

**設計依據**　編輯器只提交改變的邊，保留未涉及的並行操作。[集合編輯歷史](../../../concept-set-editor.md) 記錄草稿、重做及輪詢決策。

## 3. 職責與邊界

只更動 HAS_CONCEPT。鍵值 Statement、等價群和排序由其他操作負責。

## 4. 程式碼結構

入口與實作見 [archive/archive-concept](../../../../backend/src/modules/archive/archive-concept)。

- 模組根目錄　[archive-concept.workflow-input.ts](../../../../backend/src/modules/archive/archive-concept/archive-concept.workflow-input.ts)、[index.ts](../../../../backend/src/modules/archive/archive-concept/index.ts)
- `associate`　[associate.handler.ts](../../../../backend/src/modules/archive/archive-concept/associate/associate.handler.ts)、[associate.preparation.ts](../../../../backend/src/modules/archive/archive-concept/associate/associate.preparation.ts)、[associate.route.ts](../../../../backend/src/modules/archive/archive-concept/associate/associate.route.ts)、[associate.schema.ts](../../../../backend/src/modules/archive/archive-concept/associate/associate.schema.ts)、[associate.service.ts](../../../../backend/src/modules/archive/archive-concept/associate/associate.service.ts)
- `batch`　[batch.handler.ts](../../../../backend/src/modules/archive/archive-concept/batch/batch.handler.ts)、[batch.route.ts](../../../../backend/src/modules/archive/archive-concept/batch/batch.route.ts)、[batch.schema.ts](../../../../backend/src/modules/archive/archive-concept/batch/batch.schema.ts)
- `workflow`　[archive-concept.logic.ts](../../../../backend/src/modules/archive/archive-concept/workflow/archive-concept.logic.ts)、[archive-concept.machine.ts](../../../../backend/src/modules/archive/archive-concept/workflow/archive-concept.machine.ts)、[archive-concept.workflow-schema.ts](../../../../backend/src/modules/archive/archive-concept/workflow/archive-concept.workflow-schema.ts)

跨目錄追蹤見 [concept-association.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-association/concept-association.task.ts)、[concept.py](../../../../python/graph_refinement/operations/concept.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/concept

- 輸入為 `[{archiveId: uuid, conceptIdList: [uuid], newConceptList: [{name: string, description?: string, metadata?: JSON}]}]`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

### PATCH /archive/concept/batch

- 輸入為 `{changeList: [{archiveId: uuid, addConceptIdList: [uuid], removeConceptIdList: [uuid]}]≥1}`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400、404。

### GET /archive/concept/batch/{workflowId}

- 輸入為 `{workflowId: uuid}`。
- `200` 回應為 `{status: PENDING/SUCCESS/FAILED}`。
- 另列狀態碼 404。

POST 接受既有與新概念。PATCH 將 UUID 轉小寫，拒絕重複 Archive、空變更及增刪交集。同方向 ID 去重。GET 依工作 ID 與類型查詢。

## 6. 資料模型

一般輸入轉 conceptPool 和 associationList。PATCH 的 targetId 取 archiveId，conceptIdList 取新增項，removeConceptIdList 即使空也保留。

## 7. 執行流程

1. POST 為新概念配置暫時 ID，依正規化內容在批內共用正式 UUIDv7，串接既有 ID。SQL 交易建立新概念及搜尋 UPSERT。
2. PATCH 則在發布前平行核對 Archive 與未刪 Concept 的 SQL 數量，處理器以空池建立差異。
3. Graph Sync 以有無 removeConceptIdList 選擇 CONCEPT_ASSOCIATION 的 changeList 或一般 taskList。
4. Python 操作成功回報，Graph Result 發送 GRAPH_CHANGED。

## 8. 核心邏輯與演算法

一般分支先 MERGE 概念池，再 MATCH 主體和目標並合併邊，回傳 associationCount。差異分支 UNWIND 各 Archive 及增刪項，要求有效入邊和未刪概念。收集舊邊後依操作 MERGE 或全部 DELETE。最後 matched 必須等於編輯項總數，否則整筆回滾。

## 9. 業務規則與不變條件

差異分支只接受已知實體。新增已存在的邊或移除不存在的邊仍可成功，端點缺失則失敗。一般分支未做相同數量檢查。

## 10. Workflow 與事件

`ARCHIVE_CONCEPT_FLOW_V1` 的初始狀態為 `ASSOCIATING`。成功事件填入概念池與關聯陣列，兩者皆非 null 時排入 concept-association。差異結果首列附 association，SSE 再加 workflowId，輪詢可讀終態。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `ASSOCIATING` | `ARCHIVE_CONCEPT_SUCCEEDED` | — | `CHECK_GRAPH_SYNC` | `handleAssociationSuccess` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | `hasGraphSyncData` | `SYNCING_GRAPH` | `prepareGraphSyncIntent` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | 其餘情形 | `SUCCESS` | — |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

圖差異單一交易，根資料修訂值與變更共同提交。無關聯版本，同一邊依執行先後決定。一般輸入重跑可能為新概念再分配 ID。

## 12. 錯誤處理與復原

PATCH 預檢缺實體回 404。202 後圖端點已失效則工作失敗。已知工作 ID 時先查狀態再決定是否重送。

## 13. 模組依賴與互動

詳情提供初始集合。只有建立新實體才新增搜尋任務，純關聯差異靠圖查詢與 SSE。

相關設計見 [獨立移除直接概念](archive-concept-remove.md)、[單筆與批次詳情](archive-by-id.md)、[Concept 共用契約與識別策略](../ontology/schema.md)、[圖結果回寫與變更通知](../graph/graph-result.md)。

## 14. 測試規格與覆蓋

端對端測試核對格式拒絕、缺 SQL 端點、混合增刪、重送與缺圖端點整批回滾，單元另驗狀態註冊。

驗證依據見 [單元 · archive-concept-status](../../../../backend/test/unit/archive-concept-status.spec.ts)、[單元 · concept-association](../../../../backend/test/unit/concept-association.spec.ts)、[端對端 · concept-set](../../../../backend/test/e2e/concept-set.spec.ts)、[test_concept_association.py](../../../../python/tests/test_concept_association.py)。

## 15. 已知限制與技術債

**已知限制**　一般分支和差異分支的可見性與回報精度不同。第一次 HTTP 回應遺失時缺乏跨請求去重鍵。
