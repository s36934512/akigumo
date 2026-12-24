# 測試索引

[執行方式](README.md) · [案例前置條件及預期](TEST_CASES.md) · [失敗與待確認項目](KNOWN_ISSUES.md)

共 28 份測試檔、133 個 Vitest 案例。參數化測試每組輸入各算一次，單一流程內多次斷言只算一次。案例編號用於定位下頁的說明，一列可涵蓋多組參數。

## 單元測試（65）

| 業務範圍 | 測試檔 | 案例數 | 說明 |
| --- | --- | ---: | --- |
| Create、Attach、Delete、Reorder、批次明細、Restore、查詢指紋與版本 | [archive-contract.spec.ts](../../test/unit/archive-contract.spec.ts) | 17 | U01–06 |
| Cursor 精度與方向 | [archive-cursor.spec.ts](../../test/unit/archive-cursor.spec.ts) | 1 | U07 |
| 排序白名單、邊界及優先順序 | [archive-sort.spec.ts](../../test/unit/archive-sort.spec.ts) | 3 | U08–10 |
| 封面解析與 Graph 任務 | [archive-cover.spec.ts](../../test/unit/archive-cover.spec.ts) | 2 | U11–12 |
| 封面 API 與 XState | [archive-cover-api.spec.ts](../../test/unit/archive-cover-api.spec.ts) | 1 | U13 |
| 直接父層與投影錯誤 | [archive-parents.spec.ts](../../test/unit/archive-parents.spec.ts) | 4 | U14–17 |
| Archive 與 Concept 關聯契約、處理器及狀態機 | [concept-association.spec.ts](../../test/unit/concept-association.spec.ts) | 12 | U18–20 |
| 關係屬性契約 | [ontology-relationship.spec.ts](../../test/unit/ontology-relationship.spec.ts) | 1 | U21 |
| Resolver 分頁型別 | [ontology-resolver.spec.ts](../../test/unit/ontology-resolver.spec.ts) | 2 | U22–23 |
| Statement、位置、正規化、檔案策略與下載檔名 | [shared.spec.ts](../../test/unit/shared.spec.ts) | 8 | U24–28 |
| 狀態轉換、錯誤與訊息傳輸格式 | [workflow.spec.ts](../../test/unit/workflow.spec.ts) | 7 | U29–33 |
| 單元環境隔離 | [test-environment.spec.ts](../../test/unit/test-environment.spec.ts) | 1 | U34 |
| Concept Pair 與 Archive Concept Pair | [concept-pair.spec.ts](../../test/unit/concept-pair.spec.ts) | 6 | U35–37 |

## 整合測試（40）

| 業務範圍 | 測試檔 | 案例數 | 說明 |
| --- | --- | ---: | --- |
| Neo4j 雙向游標、排序、版本與 Prisma 投影 | [list-archive.spec.ts](../../test/integration/list-archive.spec.ts) | 1 | I01 |
| 反向引用 | [archive-by-concept.spec.ts](../../test/integration/archive-by-concept.spec.ts) | 1 | I02 |
| 選用 Concept 計數 | [archive-concept-count.spec.ts](../../test/integration/archive-concept-count.spec.ts) | 1 | I03 |
| 直接父層與去重 | [archive-parents.spec.ts](../../test/integration/archive-parents.spec.ts) | 1 | I04 |
| 封面與檔案存取 | [archive-cover.spec.ts](../../test/integration/archive-cover.spec.ts) | 1 | I05 |
| Create、Delete、Restore、Trash、Order 與預覽 | [archive-lifecycle.spec.ts](../../test/integration/archive-lifecycle.spec.ts) | 9 | I06–12 |
| Concept CRUD、Resolver、Statement 與關係 | [ontology.spec.ts](../../test/integration/ontology.spec.ts) | 6 | I13–18 |
| PrismaWorkflowStore、Dispatcher、Kernel 重試 | [workflow.spec.ts](../../test/integration/workflow.spec.ts) | 9 | I19–27 |
| Redis Streams、SSE 事件重播 | [redis-stream.spec.ts](../../test/integration/redis-stream.spec.ts) | 2 | I28–29 |
| SearchSyncOutbox 與 Meilisearch 索引查詢 | [search.spec.ts](../../test/integration/search.spec.ts) | 5 | I30–34 |
| 統計聚合 | [statistics.spec.ts](../../test/integration/statistics.spec.ts) | 2 | I35–36 |
| 上傳意圖與 FILE_CONTAINER | [upload.spec.ts](../../test/integration/upload.spec.ts) | 2 | I37–38 |

## 端對端測試（28）

| 業務範圍 | 測試檔 | 案例數 | 說明 |
| --- | --- | ---: | --- |
| Archive HTTP、背景工作及 Graph 實際變更 | [archive.spec.ts](../../test/e2e/archive.spec.ts) | 13 | E01–12 |
| Raw、Download、Range 與錯誤回應 | [files.spec.ts](../../test/e2e/files.spec.ts) | 11 | E13–19 |
| 註冊、刪除、搜尋、Statement 版本與 Resolver API | [ontology.spec.ts](../../test/e2e/ontology.spec.ts) | 4 | E20–22 |

## 如何追查跨層問題

- 清單順序先看 U08–10 與 I01，顯示排序對封面的影響看 I12，提交新順序看 E10。
- 刪除與還原分成三個階段。I07 檢查直接子層，E05–07 檢查 Worker 實際改圖與回傳，I08–11 檢查 SQL 帳本和垃圾桶查詢。
- Workflow 重複投遞看 I19、I26、I27 與 I28，分別覆蓋結果、處理器、併發領取及訊息 ACK。
- 索引問題先看 I30–34 的工作所有權、重試與搜尋結果，再看 E20 的 HTTP 到 Worker 流程。
