# 實作差異、待決事項與驗收紀錄

[索引](README.md) · [架構](ARCHITECTURE.md) · [模型](DATA_MODEL.md) · [維護標準](DOCUMENTATION_STANDARD.md)

**建立流程改版**　以下測試紀錄屬改版前。舊版查詢、編輯與搜尋同步仍有 Prisma Archive、Concept 相依，未接入 EntityState。新建立流程尚無失敗狀態清理或讀取側同步。

本頁以工作區程式、註冊入口和測試為準。只有第一項有本次失敗測試直接佐證。其餘依原始碼核對，推導影響與建議均另行標示。未修改程式、資料庫、路由或測試規則。

## 契約與實作

| 狀態 | 觀察與證據 | 影響及待決事項 |
|---|---|---|
| 已重現 | [詳情路由](../../backend/src/modules/archive/archive-by-id/archive-by-id.route.ts) 列出 404。[handler](../../backend/src/modules/archive/archive-by-id/archive-by-id.handler.ts) 對陣列一律回 200。[端對端測試](../../backend/test/e2e/archive.spec.ts) 查不存在的單一 ID，預期 404，實收 200 | 確認單筆不存在的回應，另決定批次部分缺失及全部缺失的政策 |
| 靜態差異 | [獨立移除](modules/archive/archive-concept-remove.md) 將 archiveId 原樣放入 request，[圖任務](../../backend/src/modules/graph/graph-sync/concept-association-remove/concept-association-remove.task.ts) 要求 targetId | 現行獨立 POST 路徑的資料無法通過任務解析。確認欄位映射及失敗回報。集合 PATCH 使用另一條路徑 |
| 靜態差異 | [Concept 清單](modules/ontology/ontology-query.md) 回應宣告省略 systemMetadata，實作讀整列。[Archive 詳情](modules/archive/archive-by-id.md) 使用完整 Concept 模型，實作反而省略此欄 | 確認不同 API 的欄位公開邊界，建議補實際 JSON 斷言 |
| 靜態差異 | [Archive 鍵值](modules/archive/archive-concept-pair.md) 的 targetId 描述為 Concept，Worker 在 targetType 未設定時匹配 Archive | 文件以實際主體為準，待確認 API 說明 |
| 靜態差異 | [清單](modules/archive/archive-query.md) 可拋 409、503，[鄰居](modules/ontology/ontology-resolver.md) 可拋 409，[封面讀取](modules/archive/archive-cover.md) 可拋 404，對應路由未完整列出 | 用戶端僅依路由宣告生成型別時可能漏接分支 |
| 定義與掛載 | [Concept 直接關聯](modules/ontology/ontology-association.md) 定義完整 capability，但[領域入口](../../backend/src/modules/ontology/index.ts) 未列入 | 確認停用、保留或移除政策，不能將其算成現行可用 API |
| 啟動差異 | [搜尋整合測試](../../backend/test/integration/search.spec.ts) 明確執行 [initializeModules](../../backend/src/app/initialize-modules.ts)。[bootstrap](../../backend/src/app/bootstrap.ts) 只呼叫 initializeSearchIndex 建缺少的索引 | 需查明正式部署何時套用搜尋欄位及篩選設定 |
| 投影差異 | [根分類](../../backend/src/modules/ontology/ontology-resolver/root/root.cypher.ts) 依 createdTime 排序。[merge_concept](../../python/graph_refinement/cypher/nodes.py) 設 createdAt | 確認時間欄位及舊資料是否另有填值，SQL 補值也未固定回傳順序 |
| 訊息差異 | [Python 結果](../../python/graph_refinement/batch_processor.py) 含 execution.metadata。[Node 契約](../../backend/src/contracts/graph-refinement.ts) 的成功結構只列 records | 確認是否需要持久化該欄，現行 Workflow 不應依賴它 |

## 仍需人工確認的邊界

1. **共享與部分還原**　[刪除](modules/archive/archive-delete.md) 的外部父判定只包含 Archive，Root 是否也應保護共享後代？[還原](modules/archive/archive-restore.md) 若先解除入口而留下深層排除邊，下一次如何重新定位？建議用兩次連續還原驗證深層排除範圍。
2. **掛接可見性**　[候選](modules/archive/archive-attach.md) 要求已有有效入邊，寫入也接受完全沒有入邊的節點。需確認是否刻意允許修復孤立節點。
3. **版本與身分**　[建立 Concept](modules/ontology/concept-create.md) 為每筆輸入分配獨立 UUIDv7，內嵌新概念則批內去重並分配 UUIDv7。編輯不檢查 version，部分 Archive 讀取也不檢查 Statement.validTo。需界定同名、改名、過期敘述及並行編輯政策。
4. **失敗收斂**　[核心失敗處理](ARCHITECTURE.md) 的重試耗盡、無處理器或輸入不合法不保證發出 Workflow 失敗結果。[重複圖結果](modules/graph/graph-result.md) 可能持續遭遇來源唯一衝突。需確認終止通知、待領訊息與人工復原策略。
5. **檔案可見性**　[串流](modules/system/archive.md) 按檔案 ID 查路徑，未以 deletedAt 或位置過濾。需確認移入垃圾桶後可否按 ID 讀檔，以及快取失效時機。
6. **上傳回報**　[逐檔整合](modules/archive/archive-integration.md) 中沒有 target 的遞迴工作只要求子項都已回報。是否應傳播子項失敗，需先釐清仍在使用的舊流程。
7. **永久刪除**　[模型](DATA_MODEL.md) 有永久刪除相關欄位與列舉，未找到掛載的永久刪除流程。欄位存在不能當作已交付功能或排程承諾。

## 與歷史文件的對照

| 保留的來源 | 仍具參考價值的資訊 | 現況定位 |
|---|---|---|
| [概念等價](../concept-equivalence.md) | 群組拆併、操作收據、部署與當時測試結果 | 舊 api、core、machine 目錄描述已改為 [read、update、workflow](modules/ontology/ontology-equivalence.md)，圖任務與結果位置見 [Graph Sync](modules/graph/graph-sync.md) 和 [Graph Result](modules/graph/graph-result.md) |
| [集合編輯器](../concept-set-editor.md) | 草稿、復原、差異提交及事件去重 | [直接關聯](modules/archive/archive-concept.md) 對應 PATCH。獨立移除另查上表 |
| [上傳計畫](../upload-plan.md) | 使用者確認、生命週期、版本和客戶端範例 | [上傳](modules/archive/archive-upload.md) 補述條件更新、順序、硬連結、重試與相容回呼 |
| [測試手冊](../tests/index.md) | 歷史案例分析與測試入口 | 本次 42 個後端 spec 中有 36 份同路徑手冊，應優先核對目前測試 |

未見對應手冊的測試為整合層的 [activity](../../backend/test/integration/activity.spec.ts)、[cypher-fragments](../../backend/test/integration/cypher-fragments.spec.ts)，以及單元層的 [archive-concept-status](../../backend/test/unit/archive-concept-status.spec.ts)、[cypher-fragments](../../backend/test/unit/cypher-fragments.spec.ts)、[system-archive](../../backend/test/unit/system-archive.spec.ts)、[workflow-status](../../backend/test/unit/workflow-status.spec.ts)。未覆寫生成手冊。

## 本次驗收

以下為 2026-12-28 工作區的結果，後續變更須重新核對。專案既有的 [routes.ts](../../backend/src/routes.ts) 與 [prisma.ts](../../backend/src/infrastructure/database/prisma.ts) 工作區修改保留，包含 Swagger UI 與目前 Prisma 日誌設定。

- 在 backend 執行 `tsc -p tsconfig.test.json --noEmit` 通過。`npm run lint` 結束碼為 0，報告 10 項警告及 1355 項資訊，未自動修正。
- 以 [test/run-services.sh](../../backend/test/run-services.sh) 的 all 模式建立隔離環境，套用 migration 後 Prisma diff 無差異。42 個測試檔中 41 個通過，213 個測試中 212 個通過。唯一失敗為上表的單筆詳情 404 案例。隔離設定另見[環境測試](../../backend/test/unit/test-environment.spec.ts)。
- 跨服務端對端測試使用 Python Worker。另以[測試環境](../../backend/test/compose.yaml)建立獨立的 Neo4j、Redis 與 Worker 容器，掛載目前的 [Python 測試](../../python/tests)並啟用一次性資料庫的等價群測試。6 個測試檔共 13 項全部通過。
- 靜態核對 41 頁模組文件的 15 個章節、方法與路徑、狀態機、圖任務與 Python 操作，並查驗索引、原始碼及測試連結。7 張 Mermaid 圖檢查圍欄、圖類型及括號配對，未執行渲染。
