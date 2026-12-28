# 批次重排與位置鍵

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

在單一父節點內重排完整有效子項，同步保留垃圾桶位置。

## 2. 設計目標與原因

**設計依據**　刪除項目可能復原。保留其位置作為區間邊界，再盡量沿用有效鍵，能減少需改寫的關係。

## 3. 職責與邊界

客戶端提交 ID 順序，Node 做快照預檢，只有 Python 分配鍵及改圖。

## 4. 程式碼結構

入口與實作見 [archive/archive-reorder](../../../../backend/src/modules/archive/archive-reorder)。

- 模組根目錄　[archive-reorder.handler.ts](../../../../backend/src/modules/archive/archive-reorder/archive-reorder.handler.ts)、[archive-reorder.route.ts](../../../../backend/src/modules/archive/archive-reorder/archive-reorder.route.ts)、[archive-reorder.schema.ts](../../../../backend/src/modules/archive/archive-reorder/archive-reorder.schema.ts)、[archive-reorder.workflow-input.ts](../../../../backend/src/modules/archive/archive-reorder/archive-reorder.workflow-input.ts)、[index.ts](../../../../backend/src/modules/archive/archive-reorder/index.ts)
- `workflow`　[archive-reorder.logic.ts](../../../../backend/src/modules/archive/archive-reorder/workflow/archive-reorder.logic.ts)、[archive-reorder.machine.ts](../../../../backend/src/modules/archive/archive-reorder/workflow/archive-reorder.machine.ts)、[archive-reorder.workflow-schema.ts](../../../../backend/src/modules/archive/archive-reorder/workflow/archive-reorder.workflow-schema.ts)

跨目錄追蹤見 [archive-reorder.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-reorder/archive-reorder.task.ts)、[contains_position.py](../../../../python/graph_refinement/operations/contains_position.py)、[contains_position.py](../../../../python/graph_refinement/services/contains_position.py)、[longest_increasing_subsequence.py](../../../../python/graph_refinement/algorithms/longest_increasing_subsequence.py)、[fractional_index.py](../../../../python/graph_refinement/position/fractional_index.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/reorder

- 輸入為 `{parent: {type: ROOT} 或 {type: ARCHIVE, archiveId: uuid}, expectedCollectionRevision?: string, orderedArchiveIdList: [uuid]≥1}`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 409。

### GET /archive/reorder/{workflowId}

- 輸入為 `{workflowId: uuid}`。
- `200` 回應為 `{status: PENDING/SUCCESS/FAILED}`。
- 另列狀態碼 404。

清單非空且唯一。舊呼叫端省略修訂值時仍以目前值送入佇列。GET 同時比對 Workflow 類型。

## 6. 資料模型

資料以父節點修訂值、關係 position 和 deletedAt 為準。傳給 Worker 時改名為 orderedChildIdList，父拆成 parentType 與可選 parentId。

## 7. 執行流程

1. 讀完整順序。若提供的修訂值不符、集合大小不同或缺成員，在入列前拒絕。
2. ARCHIVE_REORDER 透傳已補修訂值的 payload。Graph Sync 送 CONTAINS_POSITION 的 REORDER_BATCH。
3. `_reorder_batch` 更新父 _positionLock 取寫鎖，再驗修訂值及有效成員。相同順序回 reordered false。
4. 在交易內分段計算位置，UNWIND 更新未刪除邊，核對筆數，實際改序時父修訂值加一。

## 8. 核心邏輯與演算法

按 position、child.id 讀取含已刪項的完整順序。以每個刪除鍵切段，保留原段中有效名額，依名額切分新序列。ID 可跨段。每段僅原本在該段的項目可沿用舊鍵。把它們映回原索引，以 bisect_left 維護最長遞增子序列的尾值與前驅，再回溯得到保留集合，計算成本 O(n log n)。

每段連續待改項以上下保留鍵或刪除錨點為界，交給 generate_positions 生成多個分數索引鍵。例如，A、已刪 X、B 改為 B、A 時，兩者跨段都要換鍵，X 不移動。

## 9. 業務規則與不變條件

不能以局部清單覆寫父節點。相同 Archive 在其他父節點下的 position 不受影響。

## 10. Workflow 與事件

`ARCHIVE_REORDER_FLOW_V1` 的初始狀態為 `RECEIVING_REQUEST`。收到輸入成功才建立 archive-reorder Intent。圖發布回執只清空 nextIntent，結果成功才結束，未匹配事件走 FAILED。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `RECEIVING_REQUEST` | `ARCHIVE_REORDER_SUCCEEDED` | — | `SYNCING_GRAPH` | `handleReorderSuccess`、`prepareGraphSyncIntent` |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

同一修訂值的兩筆變更由父鎖序列化，後到者可因過期失敗。已提交的原命令重播可能遭拒，不能假設回應相同。

## 12. 錯誤處理與復原

預檢不符回 409 ARCHIVE_ORDER_STALE。入列後不符是工作失敗。讀回最新清單再套用使用者意圖，避免覆蓋新成員。

## 13. 模組依賴與互動

歸屬增刪與還原也會改修訂值，造成舊順序和清單游標失效。

相關設計見 [完整子項順序](archive-order.md)、[Archive 清單與雙向游標](archive-query.md)、[Graph Sync 任務與 Python 執行](../graph/graph-sync.md)。

## 14. 測試規格與覆蓋

端對端測試核對刪除錨點、不同父、過期及外來 ID 和併發提交。Python 驗證修訂值。單元的鍵插入案例只驗 Node 工具。

驗證依據見 [端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)、[test_archive_revision.py](../../../../python/tests/test_archive_revision.py)、[單元 · shared](../../../../backend/test/unit/shared.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　舊客戶端未帶修訂值時，無法發現讀取至送出間只改順序而未改成員的更新。
