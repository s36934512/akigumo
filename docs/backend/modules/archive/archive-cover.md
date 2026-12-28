# 封面群組與候選圖片

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

為 Work、Series、Collection 保存有序封面容器，讀取時解析可用圖片。

## 2. 設計目標與原因

**設計依據**　COVER 連向容器，能跟隨版本切換。一般讀取只查已存目標，編輯時才走訪候選後代。

## 3. 職責與邊界

Node 檢查檔案投影，Worker 替換整組 COVER。另有上傳初始化機制。

## 4. 程式碼結構

入口與實作見 [archive/archive-cover](../../../../backend/src/modules/archive/archive-cover)。

- 模組根目錄　[archive-cover.cypher.ts](../../../../backend/src/modules/archive/archive-cover/archive-cover.cypher.ts)、[archive-cover.service.ts](../../../../backend/src/modules/archive/archive-cover/archive-cover.service.ts)、[index.ts](../../../../backend/src/modules/archive/archive-cover/index.ts)
- `read`　[read.handler.ts](../../../../backend/src/modules/archive/archive-cover/read/read.handler.ts)、[read.route.ts](../../../../backend/src/modules/archive/archive-cover/read/read.route.ts)、[read.schema.ts](../../../../backend/src/modules/archive/archive-cover/read/read.schema.ts)
- `update`　[update.handler.ts](../../../../backend/src/modules/archive/archive-cover/update/update.handler.ts)、[update.route.ts](../../../../backend/src/modules/archive/archive-cover/update/update.route.ts)
- `workflow`　[archive-cover.machine.ts](../../../../backend/src/modules/archive/archive-cover/workflow/archive-cover.machine.ts)

跨目錄追蹤見 [archive-cover.task.ts](../../../../backend/src/modules/graph/graph-sync/archive-cover/archive-cover.task.ts)、[archive_cover.py](../../../../python/graph_refinement/operations/archive_cover.py)、[cover.py](../../../../python/graph_refinement/services/cover.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/cover

- 輸入為 `{archiveId: uuid, includeCandidates?: boolean}`。
- `200` 回應為 `{coverList: [{containerId: uuid, fileId: uuid, name: string}], custom: boolean, candidateList?: [{containerId: uuid, fileId: uuid, name: string}]}`。

### POST /archive/cover/update

- 輸入為 `{archiveId: uuid, orderedContainerIdList: [uuid]}`。
- `202` 回應為 `{workflowId: uuid}`。
- 另列狀態碼 400。

includeCandidates 預設 false。更新不可重複，空清單為清除。custom 依解析後的 coverList 是否非空計算。

## 6. 資料模型

COVER.position 為零起始索引。_coverInitialized 記錄已初始化，即使手動清除也保留。

## 7. 執行流程

讀取依 cover.position、容器 ID 排序。要求候選時另查所有有效 CONTAINS 路徑可達的 FileContainer。非空更新先驗全部 ID 在可選集合，然後直接發布圖 Intent。

## 8. 核心邏輯與演算法

多路徑候選取各跳 position 與終點 ID 組成的最小路徑序列排序。單一容器按有效 File 中 DISPLAY_AS 優先、建立時間降冪、ID 排序。SQL 只保留未刪、MIME 以 image/ 開始且 physicalPath 非空值的 File，取首個命中。

## 9. 業務規則與不變條件

已有封面不因後代排序重算。既有讀取不再要求從 owner 沿有效歸屬可達。候選才要求整條路徑有效。

[離線回填](../../../../backend/src/maintenance/backfill-archive-cover.ts) 預設只預覽，程式註解要求先排空 Graph Sync。每次按 ID 取 200 個未初始化的 owner。既有 COVER 只補標記，否則取第一張合格候選。沒有候選且未設定者略過。實際套用時重查初始化標記，因此手動清除並已初始化的群組不會被重新填入。

## 10. Workflow 與事件

`ARCHIVE_COVER_FLOW_V1` 的初始狀態為 `SYNCING_GRAPH`。archive-cover 送 ARCHIVE_COVER。發布成功維持等待，圖成功才完成。上傳的 initialize_cover 另依 isCoverImage 與初始化標誌決定初始封面。

同一狀態與事件有多個分支時，依表列順序取第一個符合條件者。維持原狀態的動作仍可能更新 context，隨後重新檢查自動轉移。

| 狀態 | 事件 | 條件 | 目標 | 動作 |
|---|---|---|---|---|
| `SYNCING_GRAPH` | `GRAPH_INTENT_CREATED_SUCCEEDED` | — | 維持原狀態 | — |
| `SYNCING_GRAPH` | `GRAPH_OPERATION_RESULT_SUCCEEDED` | — | `SUCCESS` | — |
| `SYNCING_GRAPH` | 未匹配事件 | — | `FAILED` | 記錄 `event.error` |

## 11. 一致性、併發與冪等性

在圖交易重查 owner 和所有目標可達性，標記已初始化、刪舊邊、依索引 CREATE 新邊，寫入數須相等。多次替換沒有用戶端版本前提。

## 12. 錯誤處理與復原

查無 owner 拋 404，讀取路由僅列 200。候選不符回 400。圖端驗證失敗回滾整組，應重讀候選。

## 13. 模組依賴與互動

清單消費已保存的封面。圖同步轉送容器順序，圖片有效性依賴 File。

相關設計見 [Archive 清單與雙向游標](archive-query.md)、[Graph Sync 任務與 Python 執行](../graph/graph-sync.md)。

## 14. 測試規格與覆蓋

測試驗證無需檔案系統存取、候選拒絕、指定順序、清空及回填不覆蓋已清項目。

驗證依據見 [單元 · archive-cover](../../../../backend/test/unit/archive-cover.spec.ts)、[單元 · archive-cover-api](../../../../backend/test/unit/archive-cover-api.spec.ts)、[整合 · archive-cover](../../../../backend/test/integration/archive-cover.spec.ts)、[端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)、[test_archive_cover.py](../../../../python/tests/test_archive_cover.py)。

## 15. 已知限制與技術債

**已知限制**　實體路徑非 null 不保證檔案存在。Worker 重驗圖可達性時不重查 SQL 圖片條件。
