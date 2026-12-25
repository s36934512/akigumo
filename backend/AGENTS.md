# Backend 資料模型一致性

- 以 `prisma/models/` 的 schema 為 PostgreSQL 基準。變更後核對 migration、欄位映射、enum、預設值、可空性、索引、唯一性、外鍵與刪除行為。另檢查 SQL trigger 等 Prisma 未描述的物件。
- 執行 `npm run prisma:check` 驗證 schema 並生成 Prisma Client 和 Zod。不要手改 `src/generated/`。優先使用生成的型別，對批次寫入及 fixture 的物件常值使用 `satisfies` 檢查。不要用型別斷言、any 或忽略型別錯誤來掩蓋差異。
- 同步檢查整個 `src/`、原生 SQL、初始化、seed、維護與清理腳本，以及所有 unit、integration、E2E 測試、fixture、factory、mock、請求與回應斷言和 workflow context。
- 逐一核對 Zod、OpenAPI、前端生成型別、Neo4j 節點與關係、Cypher、Graph Sync、Python Worker、Redis、Outbox、Workflow 快照、Meilisearch、Search Sync 及 SSE 的輸入輸出。驗證各系統的資料轉換。Archive 的父子關係與位置刪除狀態以 Neo4j 為準。
- 執行 `npm run test:types`、`npm run lint` 和 `npm run test:all`。服務測試只使用 `test/run-services.sh` 建立的隔離環境。不得對開發或使用者資料庫執行重設或清理。
