# Akigumo 後端測試

從專案根目錄執行。日常改動先跑 `test:unit` 與 `test:types`。涉及查詢或交易時加跑 `test:integration`，改動 API、工作流程或訊息契約時加跑 `test:e2e`。完整報告用 `test:coverage:all`。目前保留能重現既有問題的失敗案例，請對照 [已知問題](KNOWN_ISSUES.md)。

## 準備環境

使用 npm workspaces、Node.js 22 與既有鎖檔。本次驗證用 Node.js 22.23.5、npm 12.0.2、Vitest 5.1.2。首次安裝可在專案的 Linux Dev Container 執行下列指令。`npm ci` 會重建依賴，已安裝時可省略。產生 Prisma 與 Zod 程式碼只需設定占位網址。

```sh
npm ci
DOTENV_CONFIG_PATH=/dev/null DATABASE_URL=postgresql://test:test@postgres.invalid/akigumo_test npm run prisma:generate --workspace backend
npm run test:types --workspace backend
npm run test:unit --workspace backend
```

服務測試需要 Bash、Docker Engine、支援 `up --wait` 的 Compose 以及能讀取專案目錄的 Docker 主機。請用 Linux 版 npm 依賴，runner 會載入 Linux 原生套件。Dev Container 由 `/workspace` 掛載點反查主機路徑。不同掛載點或遠端 Docker 主機需要另行處理目錄對應。映像版本見 [compose.yaml](../../test/compose.yaml)。E2E 使用 `s36934512/akigumo-worker:0.1.2` 的 Python 執行環境，唯讀掛載目前工作區的 `main.py`、`graph_refinement` 及 `infrastructure`。首次執行須能取得映像。

| 根目錄指令 | 範圍及輸出 |
| --- | --- |
| `npm test --workspace backend` 或 `npm run test:unit --workspace backend` | 單元測試。可離線執行，不需要 Docker |
| `npm run test:watch --workspace backend`、`npm run test:ui --workspace backend` | 同一單元範圍，UI 使用 51205 |
| `npm run test:types --workspace backend` | 以 `tsconfig.test.json` 檢查 src、宣告檔、Vitest 設定與所有測試，無輸出檔 |
| `npm run test:integration --workspace backend` | 真實 PostgreSQL、Neo4j、Redis Streams、Redis 快取與 Meilisearch。由測試直接呼叫受測服務或處理器 |
| `npm run test:e2e --workspace backend` | 另啟動 Python Worker，透過本機隨機埠呼叫 Hono、BullMQ 與背景處理流程 |
| `npm run test:all --workspace backend` | 同一個隔離專案，循序跑三類測試 |
| `npm run test:coverage --workspace backend` | 單元測試覆蓋率，沿用根目錄離線工作流程 |
| `npm run test:coverage:all --workspace backend` | 三類合併計算，測試失敗仍產生報告並傳回非零狀態 |

### 縮小重現範圍

```sh
npm run test:unit --workspace backend -- archive-contract
npm run test:integration --workspace backend -- test/integration/list-archive.spec.ts
npm run test:integration --workspace backend -- workflow -t 'queue outage'
npm run test:e2e --workspace backend -- archive -t 'partial restore'
```

使用 backend 指令可避免啟動 frontend。兩個覆蓋率指令共用 `backend/coverage/index.html` 與 `backend/coverage/coverage-summary.json`，請以最近一次完整執行的摘要為準。V8 分母涵蓋 `src/**/*.ts`，排除生成檔、宣告及測試，包含未載入的業務模組。指標限於 TypeScript 後端，不代表 Python 或 Cypher 的原始碼覆蓋率。

## 隔離與生命週期

- [Vitest 設定](../../vitest.config.ts) 關閉 Vite 環境檔載入，dotenv 讀空裝置。ESM 以 NodeNext 的 `.js` 路徑匯入，`#app`、`#generated` 直接解析至 TypeScript 原始碼。單元服務位址一律使用 `.invalid`。勿在單元檔案匯入會啟動常駐連線的入口。
- [執行腳本](../../test/run-services.sh) 每次產生 UUID 作為獨立 Compose 專案名稱的一部分與臨時憑證。專案只用 internal 網路、不發布連接埠、不掛載開發資料卷、`.env` 或 Docker socket。測試目錄、程式及套件唯讀掛載，暫存與實體檔案只寫入 runner 內部。勿傳入開發或正式連線。
- 健康檢查通過後，runner 僅在 `test-pg/akigumo_test` 套用現有 Prisma migrations。服務專案限在 `/suite/backend` 執行。[服務設定](../../test/support/services.ts) 先核對模式、服務位址與本次憑證，才會清理測試表、非 Root 節點及初始化版本。E2E 在啟動背景工作前再清一次。只在同一個測試內安排受控併發。不要開啟檔案平行執行或套用 `test.concurrent`。
- Redis 測試使用獨立 stream 名稱或指定游標，快取使用新 UUID，索引搜尋使用唯一詞。每次測試指令都使用新服務。E2E 的 BigInt JSON 行為與 `src/index.ts` 相同。伺服器由 `bootstrap()` 建立並在檔案結束時關閉。
- 正常、失敗或中斷時，腳本清理該次 runner、容器、網路與匿名卷。Docker 失聯或強制終止時，先以 `docker compose ls -a` 及日誌中的 `ak-test-<UUID>` 確認殘留資源歸屬。請勿對專案根目錄的開發 Compose 執行清庫指令。
- 若沒有 Docker 或 Worker 映像，仍可執行單元與型別檢查。服務啟動失敗、無測試及 assertion 失敗皆應追查，不能計為通過。負向測試可能主動產生 Prisma、Redis 或 Worker 錯誤日誌，請以 Vitest 的案例結果及失敗堆疊判斷。

## 驗證邊界

```mermaid
flowchart LR
    HTTP[HTTP 請求] --> API[Hono 與 Zod]
    API -->|交易| PG[(PostgreSQL WorkflowState 與 Outbox)]
    PG -->|通知或輪詢| K[Dispatcher 與 BullMQ]
    K --> P[Processor]
    P -->|WorkflowResult| R[Redis Streams]
    R --> X[XState 與 PrismaWorkflowStore]
    X -->|快照及後續任務| PG
    P -->|Graph intent| W[Redis Streams 與 Python Worker]
    W --> N[(Neo4j)]
    W -->|Graph result| PG
    P --> S[(SearchSyncOutbox)]
    S --> M[SearchSyncWorker 與 Meilisearch]
    API -->|讀取結構與版本| N
```

HTTP 202 只表示受理。`useBackend().submit` 會驗證 workflowId，輪詢至終態或 lastError，再由案例核對指定狀態、關係和資料列。圖形操作的回傳由 backend consumer 寫回 Outbox。整合測試中的預置 Graph 僅是前置條件，只有 E2E 驗證真正的跨服務改圖。

## 增加案例

1. 從 [測試索引](TEST_INDEX.md) 找到同一層的 `*.spec.ts`，優先使用 [Archive 資料工廠](../../test/support/archive.ts) 和 [HTTP 輔助函式](../../test/support/http.ts)。依 API 契約或產品規則寫下預期狀態，若有疑義請記錄依據。
2. 以固定的相對順序及獨立識別碼建立資料。外部發送失敗可在 queue 或 publisher 介面注入，交易、鎖、Cypher、索引與檔案讀取保留真實行為。
3. 每個階段執行型別與個別案例，再跑全套。同步更新 [案例說明](TEST_CASES.md) 和索引。保留失敗重現，不使用 skip、todo 或預期失敗標記掩蓋錯誤。
