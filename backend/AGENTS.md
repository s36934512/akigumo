# Backend 資料模型一致性

- 以 `prisma/models/` 的 schema 為 PostgreSQL 基準。變更後核對 migration、欄位映射、enum、預設值、可空性、索引、唯一性、外鍵與刪除行為。另檢查 SQL trigger 等 Prisma 未描述的物件。
- 執行 `npm run prisma:check` 驗證 schema 並生成 Prisma Client 和 Zod。不要手改 `src/generated/`。優先使用生成的型別，對批次寫入及 fixture 的物件常值使用 `satisfies` 檢查。不要用型別斷言、any 或忽略型別錯誤來掩蓋差異。
- 同步檢查整個 `src/`、原生 SQL、初始化、seed、維護與清理腳本，以及所有 unit、integration、E2E 測試、fixture、factory、mock、請求與回應斷言和 workflow context。
- 逐一核對 Zod、OpenAPI、前端生成型別、Neo4j 節點與關係、Cypher、Graph Sync、Python Worker、Redis、Outbox、Workflow 快照、Meilisearch、Search Sync 及 SSE 的輸入輸出。驗證各系統的資料轉換。Archive 的父子關係與位置刪除狀態以 Neo4j 為準。
- 執行 `npm run test:types`、`npm run lint` 和 `npm run test:all`。服務測試只使用 `test/run-services.sh` 建立的隔離環境。不得對開發或使用者資料庫執行重設或清理。

## Backend 模組編排

### 邊界與公開介面

- 保留 `src/modules/<領域>/<子模組>/` 的既有業務邊界。先辨識操作與依賴，再決定目錄深度。單一操作優先扁平化，多個獨立操作各有自己的目錄。
- 使用 `index.ts` 公開模組能力、必要的型別或工廠函式。保留既有匯出名稱、註冊範圍及順序。一般子模組匯出 `capability`，由領域的 `capabilityList` 彙整。Search 直接匯出 `capability`。實際掛載以 `src/app/register-modules.ts` 和 `src/app/bootstrap.ts` 為準。
- 跨模組使用既有的公開介面。只需要特定 Schema、型別或查詢函式時，可直接引用其具名檔案，避免經由註冊入口引入循環依賴。搬移時同步更新呼叫端、測試及 mock 路徑。

### Operation-first 與檔名

- 以業務操作為第一層，使用小寫連字號和 `<operation>.<responsibility>.ts`。將同一操作的 route、handler、schema、service、repository、cypher、preparation、workflow-input 等放在一起。依實際職責建立檔案，避免通用的 `api/`、`core/`、`processor/` 和只做轉出的中間層。
- 多個操作確實共用的邏輯才放入 `shared/`，例如 `system/archive/shared/file.stream.ts`。僅一個操作使用的輔助程式放回該操作，例如 `download/download.content-disposition.ts`。
- 保留領域既有的 `schema/`、常數、具名型別及工具。跨操作共用同一個工作流或寫入服務時，可在子模組根目錄以子模組名稱命名。

### HTTP 與 Workflow

- 參考 `archive-attach/attach`。在 route 檔用 `createRoute` 宣告 HTTP 方法、路徑、請求與回應契約。在 handler 檔明確匯入 route，以 `createRouter().openapi(route, handler)` 建立並匯出具名 router，從 `c.req.valid(...)` 取得已驗證的輸入。由模組 `index.ts` 明確匯入並列入 `capability.routes`。
- 獨立 API 各自定義 handler。既有 Workflow 狀態端點優先沿用 `createWorkflowStatusHandler(WORKFLOW_TYPE)`。保留 OpenAPI、HTTP 狀態碼、中介軟體和錯誤處理，讓 Hono 與 Zod 推導型別。
- 將 XState 的 `*.machine.ts`、`*.logic.ts`、`*.workflow-schema.ts` 放在所屬操作的 `workflow/`。多個操作共用同一台狀態機時放在子模組的 `workflow/`。輸入整理與入口 processor 分別使用 `*.preparation.ts`、`*.workflow-input.ts`，有對應職責時才拆分。
- 維持 `capability.workflows` 與 `capability.processors` 的對應關係。保留 Workflow Type、事件、狀態轉移、持久化格式、重試、復原、交易與 Outbox 行為。

### 實例

單一操作沿用 `archive/archive-create/` 的結構。

```text
archive-create/
├── index.ts
├── archive-create.route.ts
├── archive-create.handler.ts
├── archive-create.schema.ts
├── archive-create.service.ts
├── archive-create.workflow-input.ts
└── workflow/
    ├── archive-create.machine.ts
    ├── archive-create.logic.ts
    └── archive-create.workflow-schema.ts
```

多操作沿用 `system/archive/` 的結構。

```text
archive/
├── index.ts
├── raw/
│   ├── raw.route.ts
│   ├── raw.handler.ts
│   └── raw.processor.ts
├── download/
│   ├── download.route.ts
│   ├── download.handler.ts
│   ├── download.processor.ts
│   └── download.content-disposition.ts
└── shared/
    ├── file.schema.ts
    ├── file.service.ts
    └── file.stream.ts
```

### 特殊模組

- 複雜查詢可共用 HTTP 入口，按子操作集中查詢細節，例如 `archive-query/list-archive/` 與 `ontology-resolver/root/`、`ontology-resolver/neighbors/`。保留原有 API 契約。
- Graph Sync 按任務集中 `*.task.ts` 與對應的 `*.factory.ts`。保留模組層的契約、佇列 port 和任務清單，由 bootstrap 注入 publisher 建立 processor。Graph Result 僅需 processor 與公開入口。
- Search 將 HTTP 查詢放在 `global-search/`，保留 `index/archive/`、`index/ontology/` 的索引邊界和 `sync/` 的 worker 生命週期。背景任務不必補 HTTP 或 XState 檔案。

## 技術設計文件

- 沿用[根目錄維護規則](../AGENTS.md)與[文件規範](../docs/backend/DOCUMENTATION_STANDARD.md)。以 `src/modules/<領域>/<子模組>/` 對應 `docs/backend/modules/<領域>/<子模組>.md`。重要行為變更須在同一變更中更新相關頁面，包含未掛載實作與實際註冊的差別。
- 核對 route、handler、schema、processor、機器、資料儲存、Python 操作、結果消費與測試斷言。修改圖任務或搜尋投影時同步核對讀取端的可見性及重送語意。若實作與契約、測試或歷史文件不符，更新[差異紀錄](../docs/backend/REVIEW.md)，未確認的設計原因不得寫成既定事實。
