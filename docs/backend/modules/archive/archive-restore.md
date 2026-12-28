# 批次還原與帳本核銷

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

按刪除批次恢復位置，可指定暫不還原的子樹，再以圖結果核銷明細。

## 2. 設計目標與原因

**設計依據**　入口是否完全還原取決於其範圍內是否仍有刪除邊，故由執行圖操作的一端回傳剩餘入口。

## 3. 職責與邊界

SQL 先提供原父與有效批次。Python 清除關係標記，另一次 SQL 交易更新帳本。原位置鍵不重算。

## 4. 程式碼結構

入口與實作見 [archive/archive-restore](../../../../backend/src/modules/archive/archive-restore)。

- 模組根目錄　[archive-restore.command-schema.ts](../../../../backend/src/modules/archive/archive-restore/archive-restore.command-schema.ts)、[archive-restore.handler.ts](../../../../backend/src/modules/archive/archive-restore/archive-restore.handler.ts)、[archive-restore.result-processor.ts](../../../../backend/src/modules/archive/archive-restore/archive-restore.result-processor.ts)、[archive-restore.route.ts](../../../../backend/src/modules/archive/archive-restore/archive-restore.route.ts)、[archive-restore.schema.ts](../../../../backend/src/modules/archive/archive-restore/archive-restore.schema.ts)、[archive-restore.service.ts](../../../../backend/src/modules/archive/archive-restore/archive-restore.service.ts)、[archive-restore.workflow-input.ts](../../../../backend/src/modules/archive/archive-restore/archive-restore.workflow-input.ts)、[index.ts](../../../../backend/src/modules/archive/archive-restore/index.ts)
- `workflow`　[archive-restore.logic.ts](../../../../backend/src/modules/archive/archive-restore/workflow/archive-restore.logic.ts)、[archive-restore.machine.ts](../../../../backend/src/modules/archive/archive-restore/workflow/archive-restore.machine.ts)、[archive-restore.workflow-schema.ts](../../../../backend/src/modules/archive/archive-restore/workflow/archive-restore.workflow-schema.ts)

跨目錄追蹤見 [archive-restore.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-restore/archive-restore.task.ts)、[archive_restore.py](../../../../python/graph_refinement/operations/archive_restore.py)、[pipeline.py](../../../../python/graph_refinement/core/pipeline.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/restore

- 輸入為 `[{deletionId: uuid, excludedArchiveIdList?: [uuid]}]≥1`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

批次 ID 不得重複，排除清單預設空。找不到、已結或無待處理明細的批次跳過。

## 6. 資料模型

命令為 deletionId、parent、excludedArchiveIdList。結果為 deletionId、restoredRelationshipCount、remainingArchiveIdList。剩餘清單單位為原選取入口。

## 7. 執行流程

1. restoreArchiveDeletion 在交易內逐批讀未結明細，組成命令。空命令走成功分支。
2. Graph Sync 包成 itemList。Worker 在共用包含關係鎖下於同一圖交易逐批執行。
3. 成功結果由 handleRestoreResultSuccess 驗證為非空陣列，排入 ARCHIVE_RESTORE_RESULT。
4. updateArchiveDeletion 以同一 resolvedAt 將不在剩餘清單的未結明細標為 RESTORED。剩餘為空且已無未結明細才填批次 restoredAt。

## 8. 核心邏輯與演算法

從原父帶指定 deletionId 的入口邊起，收集同批次向下路徑，按選取根去重關係。排除 ID 必須在所有終點內。保留進入排除點的範圍內邊與其下範圍內路徑。其他邊逐一增加起點修訂值並移除 deletionId、deletedAt。若原入口集合仍有任一該批次已刪邊，就回報入口未結。

## 9. 業務規則與不變條件

排除不是只略過單一節點。越界會使整批圖交易失敗。已結明細不被後續 updateMany 覆寫。

## 10. Workflow 與事件

`ARCHIVE_RESTORE_FLOW_V1` 的初始狀態為 `RESTORING_ARCHIVE`。CHECK_GRAPH_SYNC 判斷命令，圖結果成功後進 UPDATING_PRISMA，須等核銷事件成功才完成。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `RESTORING_ARCHIVE` | `ARCHIVE_RESTORE_SUCCEEDED` | — | `CHECK_GRAPH_SYNC` | `handleRestoreSuccess` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | `hasArchiveToSync` | `SYNCING_GRAPH` | `prepareGraphSyncIntent` |
| `CHECK_GRAPH_SYNC` | 自動轉移 | 其餘情形 | `SUCCESS` | — |
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `UPDATING_PRISMA` | `handleRestoreResultSuccess`、`prepareRestoreResultIntent` |
| `UPDATING_PRISMA` | `ARCHIVE_RESTORE_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED` | `handleFailure` |

## 11. 一致性、併發與冪等性

圖與帳本分段提交。依未結條件重做 SQL 可略過已解決列。圖重播依當下仍有標記的入口重建範圍，不能假設會重現前一次結果。

## 12. 錯誤處理與復原

越界排除使圖端拋錯，先核對同批次範圍。圖已成功而核銷失敗時先查原 execution.records 與明細，避免盲目重送。

## 13. 模組依賴與互動

還原改變垃圾桶可見性及清單修訂值。GRAPH_CHANGED 可能早於 SQL 核銷。

相關設計見 [將歸屬移入垃圾桶](archive-delete.md)、[垃圾桶批次與子樹](archive-trash.md)、[圖結果回寫與變更通知](../graph/graph-result.md)。

## 14. 測試規格與覆蓋

測試涵蓋重複批次、部分核銷、直接入口復原、越界整批回滾及修訂值。

驗證依據見 [單元 · archive-contract](../../../../backend/test/unit/archive-contract.spec.ts)、[整合 · archive-lifecycle](../../../../backend/test/integration/archive-lifecycle.spec.ts)、[端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)、[test_archive_revision.py](../../../../python/tests/test_archive_revision.py)。

## 15. 已知限制與技術債

**待確認**　只排除深層後代時，上層入口邊可先被清除批次標記。再次還原仍從有標記的入口開始，可能無法重新找到留下的深層邊。建議補兩次連續還原的案例。
