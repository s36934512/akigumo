# Graph Sync 任務與 Python 執行

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

把業務 Workflow 的圖 Intent 轉換為有版本的操作，透過 Redis Streams 送至 Python 執行。

## 2. 設計目標與原因

**設計依據**　taskName 標識業務資料組裝方式，operation 標識圖操作。掛接與重排使用同一操作的不同 action，兩者的輸入與限制可分開維護。

## 3. 職責與邊界

Node 負責驗證和查回所需投影，Python 擁有圖寫入交易。bootstrap 注入 publisher 建立 processor，Graph 領域的 capabilityList 只列結果處理器。

## 4. 程式碼結構

入口與實作見 [graph/graph-sync](../../../../backend/src/modules/graph/graph-sync)。

- 模組根目錄　[archive-concept.factory.ts](../../../../backend/src/modules/graph/graph-sync/archive-concept.factory.ts)、[graph-refinement-queue.port.ts](../../../../backend/src/modules/graph/graph-sync/graph-refinement-queue.port.ts)、[graph-sync.contract.ts](../../../../backend/src/modules/graph/graph-sync/graph-sync.contract.ts)、[graph-sync.operation.ts](../../../../backend/src/modules/graph/graph-sync/graph-sync.operation.ts)、[graph-sync.processor.ts](../../../../backend/src/modules/graph/graph-sync/graph-sync.processor.ts)、[graph-sync.schema.ts](../../../../backend/src/modules/graph/graph-sync/graph-sync.schema.ts)、[graph-sync.task.ts](../../../../backend/src/modules/graph/graph-sync/graph-sync.task.ts)、[index.ts](../../../../backend/src/modules/graph/graph-sync/index.ts)、[item-contain.factory.ts](../../../../backend/src/modules/graph/graph-sync/item-contain.factory.ts)
- `archive-attach`　[archive-attach.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-attach/archive-attach.task.ts)
- `archive-cover`　[archive-cover.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-cover/archive-cover.task.ts)
- `archive-create`　[archive-create.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-create/archive-create.task.ts)
- `archive-delete`　[archive-delete.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-delete/archive-delete.task.ts)
- `archive-reorder`　[archive-reorder.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-reorder/archive-reorder.task.ts)
- `archive-restore`　[archive-restore.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-restore/archive-restore.task.ts)
- `archive-transcode`　[archive-transcode.factory.ts](../../../../backend/src/modules/graph/graph-sync/archive-transcode/archive-transcode.factory.ts)、[archive-transcode.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-transcode/archive-transcode.task.ts)
- `archive-uncompress`　[archive-uncompress.factory.ts](../../../../backend/src/modules/graph/graph-sync/archive-uncompress/archive-uncompress.factory.ts)、[archive-uncompress.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-uncompress/archive-uncompress.task.ts)
- `concept-association`　[concept-association.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-association/concept-association.task.ts)
- `concept-association-remove`　[concept-association-remove.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-association-remove/concept-association-remove.task.ts)
- `concept-delete`　[concept-delete.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-delete/concept-delete.task.ts)
- `concept-equivalence`　[concept-equivalence.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-equivalence/concept-equivalence.task.ts)
- `concept-pair`　[concept-pair.factory.ts](../../../../backend/src/modules/graph/graph-sync/concept-pair/concept-pair.factory.ts)、[concept-pair.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-pair/concept-pair.task.ts)
- `concept-create`　[concept-create.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-create/concept-create.task.ts)
- `concept-edit`　[concept-edit.factory.ts](../../../../backend/src/modules/graph/graph-sync/concept-edit/concept-edit.factory.ts)、[concept-edit.task.ts](../../../../backend/src/modules/graph/graph-sync/concept-edit/concept-edit.task.ts)
- `file-registry`　[file-registry.factory.ts](../../../../backend/src/modules/graph/graph-sync/file-registry/file-registry.factory.ts)、[file-registry.task.ts](../../../../backend/src/modules/graph/graph-sync/file-registry/file-registry.task.ts)、[file-registry.upload-layout.ts](../../../../backend/src/modules/graph/graph-sync/file-registry/file-registry.upload-layout.ts)
- `shared`　[archive-projection.schema.ts](../../../../backend/src/modules/graph/graph-sync/shared/archive-projection.schema.ts)、[cover-image.predicate.ts](../../../../backend/src/modules/graph/graph-sync/shared/cover-image.predicate.ts)、[upload-work.service.ts](../../../../backend/src/modules/graph/graph-sync/shared/upload-work.service.ts)

跨目錄追蹤見 [bootstrap.ts](../../../../backend/src/app/bootstrap.ts)、[graph-refinement.ts](../../../../backend/src/contracts/graph-refinement.ts)、[publisher.ts](../../../../backend/src/infrastructure/message-queue/graph-refinement/publisher.ts)、[bootstrap.py](../../../../python/graph_refinement/bootstrap.py)、[batch_processor.py](../../../../python/graph_refinement/batch_processor.py)、[worker.py](../../../../python/graph_refinement/core/worker.py)、[pipeline.py](../../../../python/graph_refinement/core/pipeline.py)、[registry.py](../../../../python/graph_refinement/core/registry.py)、[worker.py](../../../../python/infrastructure/message_queue/worker.py)。

## 5. API 契約

內部 createSyncIntentOutbox 回傳 GRAPH_INTENT_CREATED 及 `{taskName, payload}`。請求帶 version、workflowId、intentOutboxId、operation、operationVersion、payload，外層及現有操作版本均為 1.0.0。

## 6. 資料模型

workflowId 關聯流程，intentOutboxId 指向本次發送的 Outbox。Node 內部為 bigint，JSON 傳十進位字串。Archive 日期轉 sourceCreatedAt、sourceUpdatedAt 的 ISO 字串，圖端另有自身時間。

## 7. 執行流程

1. defineGraphSyncTask 先解析個別 schema。taskMap 按名稱取得 execute，透傳或回查資料後 buildGraphOperation 補版本。
2. 驗證封套並以 payload 欄送至 akigumo:graph。核心另將發布成功結果交回 Workflow。
3. Python BatchWorker 先 XAUTOCLAIM 再 XREADGROUP，預設每批 5、閒置 30000 毫秒。Jobs 解 JSON 物件。BatchProcessor 按順序處理有效要求，依操作名及版本選類別。
4. 驗證 payload 後每個要求各用一次受管理圖寫入交易。成功或失敗結果逐筆發布到 akigumo:python。批次回呼成功才逐項 XACK。

## 8. 核心邏輯與演算法

### 任務轉換與執行端

| taskName | operation | 關鍵轉換與圖效果 |
|---|---|---|
| archive-attach | CONTAINS_POSITION | ATTACH，整批檢查交叉配對、鎖父追加 |
| archive-reorder | CONTAINS_POSITION | REORDER_BATCH，完整成員及修訂值、分段換鍵 |
| archive-create | ARCHIVE_CREATE | 依 Outbox 建立身分、狀態與父位置 |
| archive-cover | ARCHIVE_COVER | 檢查有序容器 ID，重建 COVER |
| archive-delete | ARCHIVE_DELETE | 依 deletionId 讀帳本，標記未受保護的邊 |
| archive-restore | ARCHIVE_RESTORE | itemList 包含父及排除項，回傳未結入口 |
| archive-transcode | FILE_CREATE_DERIVED | 原檔、衍生檔格式與尺寸，建立 DERIVED |
| archive-uncompress | ARCHIVE_UNCOMPRESS | 作品、來源與子容器，轉移或追加歸屬 |
| file-registry | FILE_REGISTRY | 檔案及容器配對，選用已確認 layout 或版本 target |
| concept-create | CONCEPT_CREATE | 批次建立身分與狀態，共用修訂值 |
| concept-edit | CONCEPT_EDIT | 重讀名稱並合併 Concept |
| concept-delete | CONCEPT_DELETE | 清理等價投影後標 Delete |
| concept-equivalence | CONCEPT_EQUIVALENCE | 套用直接邊及連通分量投影 |
| concept-association | CONCEPT_ASSOCIATION | 一般概念池與任務，或逐 Archive 的 changeList |
| concept-association-remove | CONCEPT_ASSOCIATION_REMOVE | 期望 targetId，詳見[入口差異](../archive/archive-concept-remove.md) |
| concept-pair | CONCEPT_PAIR | 概念池、角色、鍵值及版本，寫 Statement |

## 9. 業務規則與不變條件

16 個 task 對應 15 個 operation。Python 入口要求版本匹配、兩種 ID 為字串、payload 為字典。任務表之外的工廠不代表已註冊操作。

## 10. Workflow 與事件

GRAPH_INTENT_CREATED_SUCCEEDED 只代表送出。圖結果另建 Outbox，兩個結果來源不同，消費順序未透過跨佇列交易固定。

## 11. 一致性、併發與冪等性

建立 Archive 與 Concept 先以 workflowId 查核 [DomainOperation](../../../../python/graph_refinement/services/entity_state.py)。首次執行才遞增 Root._globalRevision 和快取用的 _archiveDataRevision，並在同筆交易內投影。

掛接、APPEND_BATCH、刪除及還原先更新 Root._containmentLock。除 CONCEPT_EQUIVALENCE、CONTAINS_POSITION、ARCHIVE_DELETE、ARCHIVE_RESTORE 外，pipeline 增加全域 _archiveDataRevision。這些寫入與圖操作共同提交。其他局部修訂與收據依操作決定。

## 12. 錯誤處理與復原

查無任務或個別 schema 失敗發生在發布前。Python 業務例外轉 FAILURE，ScopeChanged 在 pipeline 最多嘗試六次。解碼或結果發布若使整批拋錯，未 ACK 的先前成功項也可能重播。

## 13. 模組依賴與互動

參見 [Python 操作實作](../../../../python/graph_refinement/operations) 與 [Cypher 建構](../../../../python/graph_refinement/cypher)。業務頁詳列各自的鎖、重送和回傳欄位。

相關設計見 [圖結果回寫與變更通知](graph-result.md)、[逐檔分派、轉檔與正式儲存](../archive/archive-integration.md)、[批次重排與位置鍵](../archive/archive-reorder.md)、[Concept 鍵值增刪與版本](../ontology/ontology-pair.md)。

## 14. 測試規格與覆蓋

Workflow 測試區分發布與真正完成。端對端測試經實際 Worker 執行，Python 另驗掛接與等價。

驗證依據見 [單元 · workflow](../../../../backend/test/unit/workflow.spec.ts)、[整合 · workflow](../../../../backend/test/integration/workflow.spec.ts)、[端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)、[端對端 · ontology](../../../../backend/test/e2e/ontology.spec.ts)、[端對端 · detail-upload](../../../../backend/test/e2e/detail-upload.spec.ts)、[test_archive_attach.py](../../../../python/tests/test_archive_attach.py)、[test_equivalence.py](../../../../python/tests/test_equivalence.py)。

## 15. 已知限制與技術債

**已知限制**　沒有所有圖操作共用的去重收據。archive-concept.factory.ts 和 item-contain.factory.ts 未在 taskList 註冊。前者的 TaskPayloadSchema transform 未回傳資料，不應當作現行任務範本。
