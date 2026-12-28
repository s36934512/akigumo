# 多父掛接與候選預覽

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

把既有子項加入一或多個父節點，保留原位置。另提供雙向選取候選及工作狀態。

## 2. 設計目標與原因

**設計依據**　完整父子笛卡兒積使整批合法性可由配對總數判定。父鎖之外的共用鎖用來防止端點不重疊的併發檢查合成環。

## 3. 職責與邊界

候選是讀取當時的提示，不保留位置。正式合法性及追加由 Python 交易決定。

## 4. 程式碼結構

入口與實作見 [archive/archive-attach](../../../../backend/src/modules/archive/archive-attach)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/archive/archive-attach/index.ts)
- `attach`　[attach.handler.ts](../../../../backend/src/modules/archive/archive-attach/attach/attach.handler.ts)、[attach.route.ts](../../../../backend/src/modules/archive/archive-attach/attach/attach.route.ts)、[attach.schema.ts](../../../../backend/src/modules/archive/archive-attach/attach/attach.schema.ts)、[attach.workflow-input.ts](../../../../backend/src/modules/archive/archive-attach/attach/attach.workflow-input.ts)
- `attach/workflow`　[attach.logic.ts](../../../../backend/src/modules/archive/archive-attach/attach/workflow/attach.logic.ts)、[attach.machine.ts](../../../../backend/src/modules/archive/archive-attach/attach/workflow/attach.machine.ts)、[attach.workflow-schema.ts](../../../../backend/src/modules/archive/archive-attach/attach/workflow/attach.workflow-schema.ts)
- `candidates`　[candidates.cypher.ts](../../../../backend/src/modules/archive/archive-attach/candidates/candidates.cypher.ts)、[candidates.handler.ts](../../../../backend/src/modules/archive/archive-attach/candidates/candidates.handler.ts)、[candidates.route.ts](../../../../backend/src/modules/archive/archive-attach/candidates/candidates.route.ts)、[candidates.schema.ts](../../../../backend/src/modules/archive/archive-attach/candidates/candidates.schema.ts)、[candidates.service.ts](../../../../backend/src/modules/archive/archive-attach/candidates/candidates.service.ts)

跨目錄追蹤見 [archive-attach.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-attach/archive-attach.task.ts)、[pipeline.py](../../../../python/graph_refinement/core/pipeline.py)、[contains_position.py](../../../../python/graph_refinement/operations/contains_position.py)、[contains_position.py](../../../../python/graph_refinement/services/contains_position.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/attach

- 輸入為 `{parentList: [{type: ROOT} 或 {type: ARCHIVE, archiveId: uuid}]≥1, childArchiveIdList: [uuid]≥1}`。
- `202` 回應為 `{workflowId: uuid}`。

### POST /archive/attach/candidates

- 輸入為 `{target: {childArchiveIdList: [uuid]≥1} 或 {parent: {type: ROOT} 或 {type: ARCHIVE, archiveId: uuid}}, candidateIdList: [uuid]}`。
- `200` 回應為 `{targetNameList: [string], candidateList: [{id: string, existingCount: integer}]}`。

### GET /archive/attach/{workflowId}

- 輸入為 `{workflowId: uuid}`。
- `200` 回應為 `{status: PENDING/SUCCESS/FAILED}`。
- 另列狀態碼 404。

正式請求採 strictObject。父子清單各自非空且唯一，不得包含自己。候選固定子項時額外把 ROOT 列入可選父，固定父時只檢查傳入候選 ID。

## 6. 資料模型

一般節點限 Work、Series、Collection。existingCount 表示候選與固定集合之間的現有關係數。各父獨立保有 position 和修訂值。

## 7. 執行流程

1. 預覽以去重節點清單及 ROOT 分出固定與候選，UNWIND 配對，僅保留 validCount 等於固定數的候選。
2. 正式提交透傳請求，成功後建立 archive-attach Intent。
3. Worker 收到 CONTAINS_POSITION 的 ATTACH，先由 pipeline 更新 Root._containmentLock，再按父 ID 排序取 _positionLock。
4. 重新比對全部父子，要求 validCount 等於兩清單長度乘積，再依父追加。任一不符回滾全部。

## 8. 核心邏輯與演算法

Root 或 Collection 可包含三類子項，Series 只接受 Work。拒絕已有已刪同向邊，並以 `(c)-[:CONTAINS*0..]->(p)` 排除自環和反向可達，包含已刪路徑以防還原後成環。完整積中的新環必有一段舊的子到父路徑，對應反向配對也在本批次。

append_locked_batch 讀取含已刪位置的舊鍵。已有項目沿用，新增項目依輸入順序從末鍵向後取 generate_key_between，每父一次 UNWIND、MERGE，僅建立時設定 position 並增加父修訂值。

## 9. 業務規則與不變條件

掛接不會自動復原垃圾桶位置。既有有效關係允許重複指定於不同請求。

## 10. Workflow 與事件

`ARCHIVE_ATTACH_FLOW_V1` 的初始狀態為 `SAVING_ARCHIVE`。ARCHIVE_ATTACH 成功後保存兩個清單，CHECK_GRAPH_SYNC 決定是否排入圖操作。發布回執清 Intent，實際結果決定成功。狀態端點僅公開 PENDING、SUCCESS、FAILED。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `SAVING_ARCHIVE` | `ARCHIVE_ATTACH_SUCCEEDED` | — | `CHECK_GRAPH_SYNC` | `handleAttachSuccess` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | `hasArchiveToSync` | `SYNCING_GRAPH` | `prepareGraphSyncIntent` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | 其餘情形 | `SUCCESS` | — |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

圖內同批原子提交。共用鎖也與刪除及復原互斥。重送 HTTP 另建工作，重複配對不新增邊。

## 12. 錯誤處理與復原

候選過期或成環可能在 202 之後才失敗。用工作 ID 查結果，未知或類型不符回 404。應重新查候選與現存歸屬。

## 13. 模組依賴與互動

掛接會影響父清單、重排快照和清單游標。無需重寫 Archive 名稱索引。

相關設計見 [直接歸屬查詢](archive-parents.md)、[批次重排與位置鍵](archive-reorder.md)、[Graph Sync 任務與 Python 執行](../graph/graph-sync.md)。

## 14. 測試規格與覆蓋

單元涵蓋形狀、狀態查詢及亂序事件。端對端涵蓋完整積、混合非法批次、反向併發及互不重疊的環。

驗證依據見 [單元 · archive-contract](../../../../backend/test/unit/archive-contract.spec.ts)、[單元 · workflow](../../../../backend/test/unit/workflow.spec.ts)、[單元 · workflow-status](../../../../backend/test/unit/workflow-status.spec.ts)、[端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)、[test_archive_attach.py](../../../../python/tests/test_archive_attach.py)。

## 15. 已知限制與技術債

**差異**　預覽要求一般節點已有有效入邊。Worker 也允許完全沒有入邊的節點，僅有已刪入邊仍遭拒。兩端對孤立節點的政策待確認。
