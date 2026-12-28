# 逐檔分派、轉檔與正式儲存

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

將檔案清單分派為可獨立追蹤的 Workflow，處理解壓、影像轉檔、搬入正式儲存與完成通知。

## 2. 設計目標與原因

**設計依據**　用檔案 ID 識別工作可在分派回執遺失時重查。將原檔和衍生檔分開保存，可讓預覽使用 WebP、下載仍取原始內容。

## 3. 職責與邊界

沒有 HTTP 入口。Node 負責磁碟、分析與 SQL，解壓呼叫 Python 腳本，圖關係交由另一個常駐 Worker。上傳計畫自行彙總一般批次。

## 4. 程式碼結構

入口與實作見 [archive/archive-integration](../../../../backend/src/modules/archive/archive-integration)。

- 模組根目錄　[archive-integration.workflow-input.ts](../../../../backend/src/modules/archive/archive-integration/archive-integration.workflow-input.ts)、[index.ts](../../../../backend/src/modules/archive/archive-integration/index.ts)
- `dispatch`　[dispatch.checksum.ts](../../../../backend/src/modules/archive/archive-integration/dispatch/dispatch.checksum.ts)、[dispatch.file-analysis.ts](../../../../backend/src/modules/archive/archive-integration/dispatch/dispatch.file-analysis.ts)、[dispatch.processor.ts](../../../../backend/src/modules/archive/archive-integration/dispatch/dispatch.processor.ts)、[dispatch.service.ts](../../../../backend/src/modules/archive/archive-integration/dispatch/dispatch.service.ts)、[dispatch.strategy.ts](../../../../backend/src/modules/archive/archive-integration/dispatch/dispatch.strategy.ts)
- `notify`　[notify.processor.ts](../../../../backend/src/modules/archive/archive-integration/notify/notify.processor.ts)、[notify.service.ts](../../../../backend/src/modules/archive/archive-integration/notify/notify.service.ts)
- `storage`　[storage.processor.ts](../../../../backend/src/modules/archive/archive-integration/storage/storage.processor.ts)、[storage.service.ts](../../../../backend/src/modules/archive/archive-integration/storage/storage.service.ts)
- `transcode`　[transcode.processor.ts](../../../../backend/src/modules/archive/archive-integration/transcode/transcode.processor.ts)、[transcode.service.ts](../../../../backend/src/modules/archive/archive-integration/transcode/transcode.service.ts)
- `uncompress`　[uncompress.processor.ts](../../../../backend/src/modules/archive/archive-integration/uncompress/uncompress.processor.ts)、[uncompress.service.ts](../../../../backend/src/modules/archive/archive-integration/uncompress/uncompress.service.ts)
- `workflow`　[archive-integration.logic.ts](../../../../backend/src/modules/archive/archive-integration/workflow/archive-integration.logic.ts)、[archive-integration.machine.ts](../../../../backend/src/modules/archive/archive-integration/workflow/archive-integration.machine.ts)、[archive-integration.type.ts](../../../../backend/src/modules/archive/archive-integration/workflow/archive-integration.type.ts)、[archive-integration.workflow-schema.ts](../../../../backend/src/modules/archive/archive-integration/workflow/archive-integration.workflow-schema.ts)

跨目錄追蹤見 [file-registry.task.ts](../../../../backend/src/modules/graph/graph-sync/file-registry/file-registry.task.ts)、[archive-transcode.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-transcode/archive-transcode.task.ts)、[archive-uncompress.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-uncompress/archive-uncompress.task.ts)、[file_create_derived.py](../../../../python/graph_refinement/operations/file_create_derived.py)、[archive_uncompress.py](../../../../python/graph_refinement/operations/archive_uncompress.py)、[file_registry.py](../../../../python/graph_refinement/operations/file_registry.py)、[paths.ts](../../../../backend/src/infrastructure/storage/paths.ts)、[extract.ts](../../../../backend/src/infrastructure/storage/archive/extract.ts)、[extract_archive.py](../../../../scripts/archive/extract_archive.py)。

## 5. API 契約

ARCHIVE_DISPATCH 接受 fileIdList、prepared、target、remainingUncompressDepth 與 notifyParentOnCompletion。深度 0 至 3，預設 3。ARCHIVE_INTEGRATION 傳遞單一 fileId、策略、深度及選用目標或父工作。

## 6. 資料模型

WorkflowState.id 使用 fileId，需要回報時 correlationId 指向父工作。context 記 currentFileId、transcodedFileId、extractedFileIdList 和按子檔 ID 索引的結果。衍生 File 以 createdByWorkflowId 追來源。

## 7. 執行流程

1. dispatchFile 拒絕空清單、缺檔案列或缺路徑，最多四筆並行分析。prepared 且有 checksum 和 size 時重用分析資料，否則重新檢查。未預備時回寫 File。
2. 在 SQL 交易內以 skipDuplicates 建工作，只有新建者加入口 Outbox。按策略依序判斷解壓、轉檔或直接儲存。
3. STORAGE 複製整個處理目錄到正式目錄，SQL 對指定檔案路徑替換 TMP_PROCESS 為 STORAGE_ORIGINALS，再刪暫存。已非處理目錄則略過。
4. 有 target 且未解出子項時送 file-registry，版本目標沿用既有容器。否則有轉檔才送 archive-transcode。等待圖結果後通知。

```mermaid
flowchart TD
    A[依副檔名與深度分派] --> B{允許解壓}
    B -->|是| C[建立子檔及容器]
    C --> D[同步解壓關係再遞迴分派]
    D --> E[等待所有子檔回報]
    B -->|否| F{需要轉檔}
    F -->|是| G[寫入 WebP 衍生檔]
    F -->|否| H[正式儲存]
    E --> H
    G --> H
    H --> I[按目標或衍生檔決定圖同步]
    I --> J[按需通知]
```

## 8. 核心邏輯與演算法

### 分析與轉檔

file-type 辨識位元內容，未知時副檔名回退至檔名，MIME 可為 null。管線串流計算 SHA-256。圖片另取 sharp metadata，失敗可返回 null。策略按小寫副檔名分類，包含 WebP 的圖片仍可轉檔。sharp 開啟 animated，輸出 compressed.webp，記錄大小、checksum、尺寸與 isOriginal=false。

FILE_CREATE_DERIVED 鎖容器、更新原檔屬性、建立衍生節點、CONTAINS 與 DERIVED。只在目前仍顯示原檔或尚無顯示檔時增加衍生 DISPLAY_AS，再刪指向該原檔的顯示邊，避免舊任務取代新版本。

### 遞迴解壓

已解析計畫通常傳深度零。舊流程深度大於零才解壓。以相對於 processDir 的路徑及來源 fileId 衍生 UUIDv5，並行搬移上限 20。子檔與同 ID 容器共同寫入 SQL。ARCHIVE_UNCOMPRESS 在圖中建立作品、SOURCE_OF 及子容器，無指定目標的分支將原歸屬位置轉給作品。圖成功後才把深度減一、設定 notifyParentOnCompletion 並重新分派。

## 9. 業務規則與不變條件

NEW_VERSION 深度強制零。APPEND_FILES 只有 EXTRACT 可解一層。策略可辨認多種壓縮副檔名，實際解壓腳本限定 ZIP 和 RAR。等待子檔需清單非空且每個 ID 均有回報。

## 10. Workflow 與事件

`ARCHIVE_INTEGRATION_FLOW_V1` 的初始狀態為 `BOOTSTRAPPING`。父回報以 ARCHIVE_CHILD_COMPLETION_REPORTED 新增父 Outbox。target 通知則視類型加搜尋同步並發布 ARCHIVE_CHANGED。NOTIFY 只在有 target 且子結果含 FAILURE 時轉失敗通知。未匹配事件進 FAILED_NOTIFY，無接收者即失敗，有接收者在通知成功或失敗後都轉 FAILED。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `BOOTSTRAPPING` | `ARCHIVE_INTEGRATION_SUCCEEDED` | — | `DECIDING_PROCESS` | `handleIntegrationBootstrapSuccess` |
| `DECIDING_PROCESS` | 自動轉移 | `shouldStartUncompress` | `UNCOMPRESSING` | `prepareChildUncompressDispatch` |
| `DECIDING_PROCESS` | 自動轉移 | `shouldStartTranscode` | `TRANSCODING` | `prepareTranscodeTask` |
| `DECIDING_PROCESS` | 自動轉移 | 其餘情形 | `STORAGE` | — |
| `UNCOMPRESSING` | `ARCHIVE_UNCOMPRESS_SUCCEEDED` | — | `WAITING_PROCESSING` | `handleUncompressSucceeded`、`prepareUncompressSyncTask` |
| `WAITING_PROCESSING` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `WAITING_PROCESSING` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | 維持原狀態 | `prepareRecursiveUncompressTask` |
| `WAITING_PROCESSING` | `ARCHIVE_DISPATCH_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `WAITING_PROCESSING` | `ARCHIVE_CHILD_COMPLETION_REPORTED_SUCCEEDED` | — | 維持原狀態 | `handleChildCompletionReported`、`clearNextIntent` |
| `WAITING_PROCESSING` | 自動轉移 | `isAllFilesDone` | `STORAGE` | — |
| `TRANSCODING` | `ARCHIVE_TRANSCODE_SUCCEEDED` | — | `STORAGE` | `handleTranscodeSucceeded` |
| `STORAGE` | 進入狀態 | — | — | `prepareStorageTask` |
| `STORAGE` | `ARCHIVE_FINALIZE_STORAGE_SUCCEEDED` | 有指定目標且無解壓子項 | `SYNCING_FILE` | 以 `file-registry` 登記目標檔案 |
| `STORAGE` | `ARCHIVE_FINALIZE_STORAGE_SUCCEEDED` | `hasDerivedFile` | `SYNCING_FILE` | `prepareTranscodeSyncTask` |
| `STORAGE` | `ARCHIVE_FINALIZE_STORAGE_SUCCEEDED` | 其餘情形 | `NOTIFY` | — |
| `SYNCING_FILE` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | `clearNextIntent` |
| `SYNCING_FILE` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `NOTIFY` | — |
| `NOTIFY` | 自動轉移 | 有指定目標且子結果含失敗 | `FAILED_NOTIFY` | — |
| `NOTIFY` | 自動轉移 | `needsNotification` | `SENDING` | — |
| `NOTIFY` | 自動轉移 | 其餘情形 | `SUCCESS` | — |
| `SENDING` | 進入狀態 | — | — | `prepareNotify` |
| `SENDING` | `ARCHIVE_NOTIFY_FAILED` | — | `FAILED` | `handleFailure` |
| `SENDING` | `ARCHIVE_NOTIFY_SUCCEEDED` | — | `SUCCESS` | — |
| `SUCCESS` | 進入終態 | — | — | `clearNextIntent` |
| `FAILED_NOTIFY` | 進入狀態 | — | — | `prepareFailedNotify` |
| `FAILED_NOTIFY` | `ARCHIVE_NOTIFY_SUCCEEDED` | — | `FAILED` | — |
| `FAILED_NOTIFY` | `ARCHIVE_NOTIFY_FAILED` | — | `FAILED` | — |
| `FAILED_NOTIFY` | 自動轉移 | 無父工作且無指定目標 | `FAILED` | — |
| `FAILED` | 進入終態 | — | — | `clearNextIntent` |
| 全域 | 未匹配事件 | — | `FAILED_NOTIFY` | `handleFailure` |

## 11. 一致性、併發與冪等性

衍生檔 ID 為 `v5("webp", fileId)`，重用前核對建立工作及 systemName。解壓重送查同工作非原始且 systemName 為 null 的檔案。子回報以 ID 覆寫 Map，不以收到訊息次數計完成。

## 12. 錯誤處理與復原

缺檔、衍生身分衝突、空解壓等屬不可重試錯誤。檔案系統與 SQL 各自生效，複製完成但改路徑前中斷可再複製。改路徑後未刪目錄則重跑可能跳過清理。已確認計畫從失敗子工作的原入口復原。

## 13. 模組依賴與互動

上傳主工作呼叫分派，Graph Sync 以 File 和 Archive 重新建構命令。直接串流讀 physicalPath，下載沿 DERIVED 找原檔。

相關設計見 [上傳計畫、確認與回復](archive-upload.md)、[Graph Sync 任務與 Python 執行](../graph/graph-sync.md)、[原始串流與下載](../system/archive.md)。

## 14. 測試規格與覆蓋

單元案例覆蓋深度與分派重送。端對端涵蓋壓縮、原檔保留、版本預覽、部分失敗重試及實際傳輸。

驗證依據見 [單元 · detail-upload](../../../../backend/test/unit/detail-upload.spec.ts)、[端對端 · detail-upload](../../../../backend/test/e2e/detail-upload.spec.ts)、[端對端 · files](../../../../backend/test/e2e/files.spec.ts)、[test_detail_upload.py](../../../../python/tests/test_detail_upload.py)。

## 15. 已知限制與技術債

**待確認**　遞迴等待的完成條件只看是否有回報。無 target 的父檔即使子檔回報失敗也可能走成功分支，需確認舊流程預期。
