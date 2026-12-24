# Akigumo

**Akigumo** 是一套用來整理漫畫與其他數位檔案的全端內容管理系統。它把「檔案放在哪裡」與「內容之間有什麼關係」分開處理，讓同一份作品能從不同入口被找到。

例如，一本漫畫可以同時收進連載系列與年度選集，各自有不同的排列順序。再把作者與題材連到作品，就能從概念圖回到相關作品，無須為每一種分類複製檔案。

專案仍在開發中。首次執行請從[快速開始](#快速開始)著手，使用重要資料前請先閱讀[開發狀態與限制](#開發狀態與限制)。

## 核心功能

| 入口                               | 可以做什麼                                                             |
| ---------------------------------- | ---------------------------------------------------------------------- |
| Explorer `/explorer`               | 建立與附加 Archive、拖放上傳、篩選與排序、框選多個項目並拖曳調整順序。 |
| Archive 詳情 `/archive/:archiveId` | 瀏覽子項目、查看上層位置、預覽檔案、設定封面，以及管理概念關聯。       |
| Ontology `/ontology`               | 建立、編輯與刪除 Concept，探索概念關係圖，從概念查找相關 Archive。     |
| 回收站 `/trash`                    | 查看刪除批次，選擇整批或部分項目送出還原請求。                         |
| 統計 `/statistics`                 | 查看 Archive 類型與狀態分布、檔案數量與容量、Concept 驗證狀態。        |

全域搜尋可查找 Archive 和 Concept。若要一次整理多部作品，可在清單多選後開啟 **Concept Set Editor**。最多三個概念時可用文氏圖查看交集，加入第四個概念後改用矩陣。可先在草稿中復原、重做與預覽差異，再批次提交直接關聯的增刪。

## 領域模型

### Archive 與 File

Archive 是可命名、排列及建立關聯的內容單位。File 記錄實體檔案的路徑、大小、格式與校驗值，檔案內容存放在檔案系統。兩者的生命週期分開管理。

| Archive 類型     | 典型用途                 | 建立方式                                               |
| ---------------- | ------------------------ | ------------------------------------------------------ |
| `WORK`           | 一部作品或一冊漫畫       | 手動建立，初始狀態為 `DRAFT`                           |
| `SERIES`         | 依連載或出版順序整理作品 | 手動建立，初始狀態為 `DRAFT`                           |
| `COLLECTION`     | 跨系列的主題選集         | 手動建立，初始狀態為 `ACTIVE`                          |
| `FILE_CONTAINER` | 表示檔案的容器           | 由檔案處理流程產生，建立空 Archive 的 API 不接受此類型 |

**階層由 Neo4j 的 `CONTAINS` 關係決定。** 建立時省略父項目或傳入空的 `parentList`，就會放在根節點（Root）下。也可指定多個不同的 Archive 作為父項目。附加既有項目會增加一個位置。順序屬於各父項目下的關係，因此調整一個選集的順序不會改動另一個選集。介面的檢視排序也與拖曳儲存的順序分開。

刪除請求會指定父項目與選取範圍。系統以刪除批次追蹤項目，還原時可排除部分項目。移入回收站不等於永久清除磁碟上的檔案。

### Concept 與 Ontology

Concept 是可重複使用的概念，例如作者、人物或題材。Ontology 管理概念的登錄、查詢與關係。圖中有兩種常用的表達方式。

- **直接關聯**透過 `HAS_CONCEPT` 連接 Archive 或 Concept 與另一個 Concept，例如為作品加上「科幻」。
- **鍵值關聯（Concept Pair）**透過 Statement 記錄主體、鍵概念與值，例如「作品 A 的作者是 B」。集合編輯器只變更直接關聯，會保留這些陳述。

## 系統架構

下圖以開發環境為例。Caddy 將 `/api` 下的請求轉送到後端，其他請求交給 Angular 開發伺服器。

```mermaid
flowchart LR
    Browser[瀏覽器] --> Caddy[Caddy]
    Caddy --> UI[Angular]
    Caddy -->|HTTP / Tus / SSE| API[Hono API]
    API --> PG[(PostgreSQL)]
    API --> Files[檔案系統]
    API -->|查詢關係| Graph[(Neo4j)]
    API <-->|BullMQ / Redis Streams| Redis[(Redis)]
    Redis <-->|圖任務與結果| Worker[Python Worker]
    Worker -->|寫入關係| Graph
    API --> Cache[(Redis Cache)]
    API -->|索引與搜尋| Search[(Meilisearch)]
```

- **PostgreSQL** 保存 Archive、File、Concept 的欄位、刪除紀錄、Workflow 狀態與待處理工作（Outbox）。**Neo4j** 是 Archive 階層、排列與概念關係的權威來源。
- **Redis** 承載 BullMQ 任務佇列與 Redis Streams 訊息。快取使用獨立的 `redis-cache` 服務。
- **Meilisearch** 分別建立 Archive 與 Concept 的搜尋索引。後端透過獨立的 `SearchSyncOutbox` 非同步更新索引，搜尋結果可能稍晚才反映變更。

### 一次概念批次編輯如何完成

1. Angular 比對原始關聯與草稿，將差異送到 `PATCH /api/v1/archive/concept/batch`。後端驗證資料並建立 Workflow。HTTP `202` 表示已受理。
2. 後端從 PostgreSQL 的 Outbox 派發工作，由 BullMQ 處理背景任務。需要更新圖資料時，後端透過 Redis Streams 將請求交給 Python Worker。
3. Worker 在 Neo4j 交易中套用關聯變更，再透過結果串流回報。後端處理結果、推進 Workflow，並透過 SSE 發布圖變更事件。
4. 前端以工作 ID 查詢進度，在成功後關閉編輯器並更新相關查詢。若工作失敗，使用者可以保留草稿繼續修改。

### 上傳與檔案處理

前端透過 Uppy 與 Tus 分段上傳。後端分析檔案、計算校驗值，再依格式分派工作。例如，支援的圖片可透過 Sharp 產生 WebP 衍生檔，ZIP 與 RAR 則由後端呼叫 [Python 解壓腳本](scripts/archive/extract_archive.py) 處理。常駐的 Python Worker 負責圖資料操作。

## 技術棧

| 層級           | 技術                                                                  |
| -------------- | --------------------------------------------------------------------- |
| 前端           | Angular 22、TypeScript、Angular CDK、Optimus UI、Tailwind CSS、SCSS   |
| 資料與互動     | TanStack Angular Query、RxJS、Uppy、Tus、Cytoscape.js、cytoscape-cola |
| API 與契約     | Node.js、Hono、Zod OpenAPI、Orval、Zod                                |
| 後端與背景工作 | Prisma 7、XState 5、BullMQ、Sharp                                     |
| 圖資料處理     | Python 3.13+、uv、Pydantic、Neo4j Driver、redis-py                    |
| 資料服務       | PostgreSQL 18、Neo4j、Redis 8、Meilisearch                            |
| 開發與測試     | npm workspaces、Dev Containers、Docker Compose、Caddy、Vitest、jsdom  |

## 專案結構

```text
.devcontainer/           開發容器、工具安裝與初始化
frontend/src/
  app/                   應用程式外框與路由
  pages/、widgets/       頁面與組合式介面
  features/、entities/   使用者操作、領域資料與查詢同步
  shared/api/            Orval 產物與 Angular HTTP 介接
backend/
  prisma/models/         Prisma schema 與 migrations
  src/app/               啟動流程與模組註冊
  src/modules/           archive、ontology、graph、search、statistics、system
  src/kernel/            Outbox 派發與任務執行
  src/workflow/          工作流程與狀態管理
  src/infrastructure/    資料庫、佇列、快取與 SSE
  test/                  單元、整合與 E2E 測試及隔離環境
python/
  main.py                Worker 入口
  graph_refinement/      圖操作、批次處理與排序
  infrastructure/        Neo4j 與 Redis Streams 介接
scripts/                 開發啟動與壓縮檔處理
compose.yaml             開發服務
compose.prod.yaml        正式部署服務
```

## 快速開始

### 1. 準備主機與環境設定

安裝 Git、Docker Desktop 或搭配 Compose 的 Docker Engine、VS Code 與 Dev Containers 擴充套件。確認 Docker Engine 已啟動。在主機終端機執行以下指令，若已有 `.env`，請保留原檔並對照範例補齊設定。

```bash
git clone https://github.com/s36934512/akigumo.git
cd akigumo
cp .env.example .env
```

依照 [開發環境範例](.env.example) 設定 PostgreSQL、Neo4j、pgAdmin 與 Meilisearch 的連線及認證資料。請自行產生至少 32 個字元的隨機值供 Archive 分頁游標簽章使用。不要提交本機環境檔。

### 2. 建立 Dev Container

在 VS Code 開啟專案根目錄，從命令選擇區執行 **Dev Containers: Reopen in Container**。容器使用 Node.js 22、Python 3.13、uv 與 unrar。[初始化腳本](.devcontainer/setup.sh) 會執行 `npm ci`、產生 Prisma Client 與 Zod schema、套用既有 migrations，再到 `python/` 執行 `uv sync`。

### 3. 啟動並確認服務

在容器內的 `/workspace` 執行以下指令。

```bash
npm run dev
```

[啟動腳本](scripts/dev.sh) 會同時啟動後端、前端與 Python Worker。單獨執行 `docker compose up -d` 只會啟動開發容器與配套服務，仍需在容器內啟動應用程式。

使用範例的 `HTTP_PORT` 時，開啟 [Explorer](http://localhost:8421/explorer) 與 [OpenAPI JSON](http://localhost:8421/api/v1/doc) 即可確認前後端是否可用。試著建立一個 Collection，重新整理後確認它出現在根目錄，以檢查圖資料處理流程。

- 若變更 `HTTP_PORT`，請同步替換網址中的連接埠。未設定時，開發 Compose 預設使用 `8420`。
- [Caddyfile.dev](Caddyfile.dev) 使用容器網路內的 `workspace:4200` 與 `workspace:3000`。開發 Compose 沒有直接將這兩個連接埠映射到主機。
- 其他本機入口包括 [Neo4j Browser](http://localhost:7474)、[Meilisearch](http://localhost:7700)、[pgAdmin](http://localhost:5050) 與 [RedisInsight](http://localhost:5540)。

## 開發流程

以下開發與測試指令都從 Dev Container 的 `/workspace` 執行。可分別用 `npm run dev:backend`、`npm run dev:frontend`、`npm run dev:worker` 啟動單一程序。涉及圖寫入時，請讓 Worker 保持運作。

### 修改 API 與產生前端 Client

1. 從 [後端路由](backend/src/routes.ts) 與 [模組註冊](backend/src/app/register-modules.ts) 找到對應的 API schema 和處理函式。
2. 啟動後端，確認容器內可讀取 `http://localhost:3000/api/v1/doc`。目前工作區另有 Swagger UI 路由 `/api/v1/ui`，尚未提交。
3. 在另一個終端機執行 `npm run api:gen --workspace frontend`。[Orval 設定](frontend/orval.config.ts) 會從執行中的後端讀取 OpenAPI，將 Angular Client、型別與 Zod schema 寫入 [frontend/src/shared/api/](frontend/src/shared/api/)。
4. 檢查產生的差異，更新呼叫端與測試。手寫的 HTTP 介接位於 [angular-http.ts](frontend/src/shared/api/angular-http.ts)。

### 資料庫與建置

容器初次建立時已完成資料庫初始化。若拉取的變更包含 Prisma schema 或新 migration，可使用與初始化相同的指令。[後端入口腳本](backend/entrypoint.js) 會從容器設定組合資料庫連線字串。第二行會將待套用的 migration 寫入目前連線的資料庫。

```bash
node backend/entrypoint.js npm run prisma:generate --workspace backend
node backend/entrypoint.js npm run prisma:migrate --workspace backend
```

分別建置後端與前端可執行以下指令。

```bash
npm run build --workspace backend
npm run build --workspace frontend
```

## 測試

日常開發可先執行 **`npm test`**，依序執行後端單元測試與前端 Angular 測試。根目錄的 `npm run test:watch`、`npm run test:ui`、`npm run test:coverage` 也使用這兩組測試。需要真實資料服務的測試須另外執行。

| 指令                                            | 範圍                                                             |
| ----------------------------------------------- | ---------------------------------------------------------------- |
| `npm test --workspace frontend`                 | Angular CLI、Vitest 與 jsdom，涵蓋元件、查詢、路由與多元件互動。 |
| `npm run test:unit --workspace backend`         | Vitest 單元測試，包含輸入契約、排序、游標與工作流程。            |
| `npm run test:types --workspace backend`        | TypeScript 檢查後端原始碼與測試，無輸出檔。                      |
| `npm run test:integration --workspace backend`  | 使用真實資料服務驗證查詢、交易、串流、索引與工作派發。           |
| `npm run test:e2e --workspace backend`          | 從後端 API 驗證跨服務流程，包含 Python Worker 與圖寫入。         |
| `npm run test:all --workspace backend`          | 執行後端單元、整合與 E2E 三組測試。                              |
| `npm run test:coverage:all --workspace backend` | 執行上述三組測試並匯出後端覆蓋率報告。                           |

[服務測試腳本](backend/test/run-services.sh) 需要可用的 Docker CLI、Compose 與 Docker Engine。它會建立獨立的 [Compose 測試環境](backend/test/compose.yaml)，掛載本機原始碼與已安裝的依賴，套用 migrations，結束時清理該次測試的容器與資料卷。首次執行需能下載測試映像。E2E 使用後端測試程式與服務，目前沒有前端瀏覽器 E2E 設定。

只驗證特定功能時，可用檔名篩選。例如，以下兩行分別檢查概念集合編輯器與後端批次流程。

```bash
npm test --workspace frontend -- --include='**/concept-set-editor/**/*.spec.ts'
npm run test:e2e --workspace backend -- concept-set
```

若工作區含有尚未提交的 `python/tests/`，可另執行 `(cd python && .venv/bin/python -m unittest discover -s tests)`。這些測試未納入 npm 指令，會連線到目前環境指定的 Neo4j，並在測試後回滾交易。請先確認連線指向開發或測試資料庫。

## 正式部署

[正式環境 Compose](compose.prod.yaml) 使用預先建置的後端、Worker 與前端 Caddy 映像。先將 [.env.prod.example](.env.prod.example) 複製為 `.env.prod`，設定可寫入的持久化目錄 `AKIGUMO_DATA_DIR`、映像來源 `DOCKERHUB_USERNAME` 與版本 `AKIGUMO_VERSION`，並為各服務設定獨立的正式環境憑證。

確認映像可用並備份既有資料後，在主機的專案根目錄執行以下指令。後端會等待 migration 服務成功完成才啟動。

```bash
docker compose -f compose.prod.yaml --env-file .env.prod config --quiet
docker compose -f compose.prod.yaml --env-file .env.prod up -d
```

Windows 也可在備妥 Docker 與 `.env.prod` 後執行 [start.bat](start.bat)。它會呼叫 [install.ps1](install.ps1) 驗證設定、拉取映像並等待服務啟動。正式環境的 Caddy 預設只綁定主機的 `127.0.0.1`。

## 開發狀態與限制

- **跨服務一致性**。PostgreSQL、Neo4j 與搜尋索引分階段更新。Outbox 與重試機制仍可能重複投遞任務。若回應中斷，請先確認工作狀態與實際資料，再決定是否重送。
- **階層與還原**。附加既有 Archive 時應避免將祖先放到子孫之下，目前的循環檢查仍有缺口。部分還原可能已改動 Neo4j，但 PostgreSQL 的刪除紀錄仍未更新。相關整合與 E2E 測試有已知失敗案例。
- **檔案處理**。解壓腳本目前只接受 ZIP 與 RAR。後端雖會辨識更多壓縮格式，仍不能保證能解開。回收站尚無完整的永久刪除與實體檔案回收流程。
- **批次編輯**。草稿只保留在開啟的編輯器中。同一條概念關聯若被並行修改，目前以最後執行的變更為準。

## 授權

根目錄的 `package.json` 標示為 ISC，目前未附獨立的 LICENSE 檔案。
