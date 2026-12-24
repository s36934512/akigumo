# Akigumo 測試入門

在專案根目錄執行 `npm test`，就能跑一次後端單元測試和前端 Angular 測試。這四個 npm 指令都不需要啟動 API、Python worker 或資料庫，也不需要填入開發環境的帳號密碼。

## 第一次執行

已經安裝依賴的工作區可以直接執行 `npm test`。首次取得專案時，在根目錄開啟終端機，依序執行以下指令。

```sh
node --version
npm --version
npm ci
npm test
```

前兩行顯示工具版本。`npm ci` 會按照根目錄的 `package-lock.json` 重建各 workspace 的套件，包含測試用的開發依賴。它會替換現有的 `node_modules`，平常每次跑測試都可以省略。請勿使用 `--omit=dev`。

當終端機先後列出 `backend`、`frontend` 和兩組 `Tests … passed`，並正常結束，就代表兩邊都通過。`Test Files` 是檔案數，`Tests` 是案例數。遇到 `FAIL` 時，先看第一個失敗案例的檔名和行號，再比對 `Expected` 與 `Received`。如果業務規則不清楚，先記錄輸入、預期和實際結果，保留原有斷言等候確認。

## 選擇執行方式

| 在根目錄輸入 | 適合何時使用 | 執行方式 |
| --- | --- | --- |
| `npm test` | 提交前或自動化檢查 | 後端 `vitest run`，前端 `ng test --watch=false`，跑完即結束。 |
| `npm run test:watch` | 正在編輯測試或程式 | 後端 `vitest --watch`，前端 `ng test --watch`，儲存變更後自動重跑受影響的測試。 |
| `npm run test:ui` | 想從瀏覽器挑選案例、看錯誤或重跑 | 開啟兩個 Vitest UI，前後端都持續監看檔案。 |
| `npm run test:coverage` | 找出尚未執行過的程式碼 | 各自加上 `--coverage` 跑一次，輸出終端機摘要與報告。 |

根目錄用 npm workspaces 依序跑一次性指令。監看與 UI 會持續執行，因此用既有的 `concurrently` 同時啟動兩邊，`-n` 幫每行輸出標記來源，`-k` 讓一邊結束時也停止另一邊。按 `Ctrl+C` 可結束監看與 UI。

UI 預設使用前端 `51204`、後端 `51205`。後端以 `--api.port=51205` 避開前端的預設埠，`--open=false` 避免同時開啟多個分頁。請複製終端機中各自印出的完整網址，保留其中的存取權杖。使用 Dev Container 時可在編輯器轉送對應連接埠。不要公開轉送連接埠或分享含權杖的網址。UI 隨程序關閉，離線閱讀請使用 HTML 覆蓋率報告。

### 只跑一邊或一個檔案

```sh
npm test --workspace backend
npm run test:watch --workspace frontend
npm run test:ui --workspace backend
npm run test:coverage --workspace frontend
```

上面是四種獨立用法。若已經切換到 `backend/` 或 `frontend/`，省略 `--workspace …` 即可。要縮小執行範圍，在 `--` 後面加上測試工具的參數。

```sh
npm test --workspace backend -- test/unit/archive-cursor.spec.ts
npm test --workspace frontend -- --include=src/app/app.spec.ts
```

後端接受 Vitest 的檔名篩選，前端由 Angular CLI 解析 `--include`。路徑從各自的 workspace 開始計算。篩選適合除錯，評估整體覆蓋率時請重跑完整的 `npm run test:coverage`。

## 使用哪些工具

以下是這份鎖檔與工作區驗證過的組合。升級前請核對各套件 `package.json` 中的 `engines` 和 `peerDependencies`，這兩欄分別列出執行環境與搭配套件的版本要求。

| 工具 | 驗證版本 | 用途及相容性 |
| --- | --- | --- |
| Node.js 與 npm | 22.23.5、12.0.2 | Node.js 執行測試，npm 管理各 workspace。若使用 Node 22，Angular 22.3.0 要求至少 22.22.3，Vitest 5.1.2 要求至少 22.12.0。 |
| Angular Core、CLI 與 `@angular/build` | 22.3.0 | 既有 `@angular/build:unit-test` Builder 編譯範本、樣式和 TypeScript，初始化 Angular 測試環境並交給 Vitest。此版 Builder 接受 Vitest `^4.0.8` 或 `^5.0.0`。 |
| TypeScript | 前端 6.0.3、後端 7.0.2 | 前端編譯器要求 `>=6.0 <6.1`。保留兩個 workspace 各自的 TypeScript，避免強制前端使用後端版本。 |
| `vitest` | 5.1.2 | 搜尋與執行測試。`test` 或 `it` 定義一個案例，`expect` 檢查結果，`vi` 可控制時間或替換外部依賴。 |
| `@vitest/ui` | 5.1.2 | 提供互動式網頁，能展開案例與查看失敗原因。日常終端機測試不會啟動 UI。 |
| `@vitest/coverage-v8` | 5.1.2 | 收集 Node.js 的 V8 引擎執行紀錄，利用 source map 對回 TypeScript 原始位置，再產生覆蓋率報告。 |
| `jsdom` | 28.1.0 | 在 Node.js 中提供 `document` 和 DOM 事件，讓 Angular 元件能在沒有實體瀏覽器時受測。捲動距離、排版或真實手勢仍需要瀏覽器驗證。 |

兩個 workspace 都把三個 Vitest 套件列在 `devDependencies`。UI 與 V8 套件要求完全相同版本的 Vitest，因此升級時要一起更新並檢查鎖檔。可在根目錄執行 `npm ls vitest @vitest/ui @vitest/coverage-v8 @angular/build typescript --depth=1` 檢查實際安裝結果。

## 測試放哪裡

### 後端

`backend/vitest.config.ts` 預設只收集 `backend/test/unit/**/*.spec.ts`。以 kebab-case 命名，例如 `archive-cursor.spec.ts`。`environment: "node"` 讓程式使用 Node.js 的 Crypto 等 API，省去建立 DOM 的成本。後端明確從 `vitest` 匯入 `test`、`expect` 等函式。

可以從 [Archive Cursor 測試](../../backend/test/unit/archive-cursor.spec.ts) 了解如何設計案例。

1. 準備含有頁面邊界和 `"9007199254740993"` 版號的輸入。這個數字超過 JavaScript 安全整數範圍，能找出轉型造成的精度損失。
2. 用公開函式將輸入編碼成游標，再以相同的查詢雜湊解碼。
3. 用 `expect(...).toMatchObject(input)` 驗證解碼後仍保有原本的版號、方向和位置。簽章內容與到期時間可以改變，不必把整串游標寫死在測試中。

`backend/tsconfig.test.json` 繼承正式的 `tsconfig.json`，將測試的 `rootDir` 擴到後端目錄，納入 src、Vitest 設定及三類測試。`noEmit` 讓型別檢查不會輸出 JavaScript。原來的正式建置仍只編譯 `src`。

### 前端

在受測檔旁建立同名的 `*.spec.ts`，例如 `app.ts` 旁的 `app.spec.ts`。跨模組情境可放在 `frontend/src/app/`。使用 `TestBed.createComponent` 建立元件，設定輸入後呼叫 `fixture.detectChanges()`，檢查可見文字、DOM 或事件。需要網路的行為可用 Angular 的 HTTP 測試工具或注入測試服務。

`frontend/angular.json` 沿用 `@angular/build:unit-test`。`runner` 指定 Vitest，`tsConfig` 指向既有的 `tsconfig.spec.json`，透過 `vitest/globals` 提供 `describe`、`it`、`expect` 等全域函式的型別。Builder 在這份安裝中使用 jsdom。`isolate: true` 讓每個測試檔有獨立的模組環境，避免前一個檔案載入的第三方元件讓後續 `vi.mock` 失效。逐檔隔離會增加初始化時間。

### 路徑別名與型別檢查

| 匯入別名 | 後端 | 前端 |
| --- | --- | --- |
| `#app/*` | `backend/src/*` | `frontend/src/*` |
| `#generated/*` | `backend/src/generated/*` | `frontend/src/shared/api/*` |

TypeScript 的 `paths` 協助編譯器找到檔案。後端 `package.json` 的正式 `imports` 指向 `dist`，因此 Vitest 的 `resolve.alias` 以設定檔位置計算絕對路徑，直接載入 `src`。測試沿用 NodeNext 的 `.js` 匯入寫法。前端由 Angular Builder 讀取繼承的 `paths`，不需要再維護一份別名。

Vitest 可以轉譯 TypeScript，完整型別檢查另行執行。在專案根目錄執行以下指令會使用各 workspace 的 TypeScript。

```sh
npm exec --workspace backend -- tsc -p tsconfig.test.json
npm exec --workspace frontend -- tsc -p tsconfig.spec.json --noEmit
```

若後端型別檢查或新的測試提示找不到 `#generated/prisma` 或 `#generated/zod`，可在 Dev Container 的 Bash 中用以下指令從本機 schema 產生檔案。`prisma generate` 只負責程式碼產生，這裡提供測試專用網址供設定解析，不需要執行 migration。

```sh
DOTENV_CONFIG_PATH=/dev/null DATABASE_URL=postgresql://test:test@postgres.invalid/akigumo_test npm run prisma:generate --workspace backend
```

## 資料庫與檔案隔離

四個 npm 測試指令共用相同的測試範圍。平常請用這些指令，避免在根目錄直接執行 `npx vitest`、`node --test` 或其他遞迴探索工具，因為它們可能找到需要真實資料庫的檔案。

- `envDir: false` 關閉 Vite 自動讀取環境檔。後端 `src/config/env.ts` 也會載入 `dotenv/config`，所以 `test.env.DOTENV_CONFIG_PATH` 另指向 Node.js 的 `devNull` 空裝置，防止讀取本機 `.env`。
- `test.env` 將 `NODE_ENV` 設為 `test`，覆寫 PostgreSQL、Neo4j、兩個 Redis 及 Meilisearch 位址為保留的 `.invalid` 網域，並為憑證和游標簽章提供測試專用假值。即使從開發終端機啟動，應用程式仍會讀到測試設定。[環境測試](../../backend/test/unit/test-environment.spec.ts) 會核對模式和各服務的主機名稱。
- `STORAGE_PATH` 和 `TMP_PATH` 指向 `backend/test-results/` 下的獨立子目錄。需要寫檔的案例應使用自己的暫存目錄，結束時只清理該案例建立的檔案。
- 這些設定保護經由應用程式設定取得的連線。它們不會封鎖任意網路流量。請勿在單元測試中硬編碼服務位址、啟動整套應用程式、匯入會啟動 worker 的入口或使用真實金鑰。發現連線錯誤時，先追查是哪個匯入或操作需要外部服務。

### 整合與端對端測試

後端的 Neo4j 案例已遷移到 `backend/test/integration/*.spec.ts`。在根目錄執行 `npm run test:integration --workspace backend` 或 `npm run test:e2e --workspace backend` 會建立一次性的隔離服務。合併三類後端覆蓋率請使用 `npm run test:coverage:all --workspace backend`。環境、測試範圍及已知失敗見[後端測試說明](../../backend/docs/testing/README.md)。

`python/tests/test_*.py` 使用 Python `unittest`，仍需獨立執行，不納入 Vitest 報告。

需要驗證這些案例時，請建立一次性的空白 Neo4j，使用專屬帳密與全新儲存空間。可讓 Neo4j 容器使用 `--network none --hostname localhost`，唯讀掛載程式碼的測試容器透過 `--network container:<臨時容器 ID>` 共用其本機網路。僅在該容器內把 Neo4j 連到 `bolt://127.0.0.1:7687`，並停用 dotenv。禁止掛載開發資料卷、`.env` 或 Docker socket。測完只移除本次建立的容器與資料卷。如果無法確認連線與儲存位置的歸屬，請停在單元測試。

## 閱讀覆蓋率

執行 `npm run test:coverage` 後，用瀏覽器開啟對應的 `index.html`。從目錄點進檔案，即可看到哪些行或條件尚未執行。每次重跑都會更新報告。

| 範圍 | HTML 報告 | 機器可讀摘要 |
| --- | --- | --- |
| 後端 | `backend/coverage/index.html` | `backend/coverage/coverage-summary.json` |
| 前端 | `frontend/coverage/frontend/index.html` | `frontend/coverage/frontend/coverage-summary.json` |

`text-summary` 在終端機列出整體數字，`html` 產生可逐檔檢查的靜態網頁，`json-summary` 方便日後比較或自動化檢查。後端指定 `provider: "v8"` 及 `reportsDirectory: "coverage"`，前端沿用 Angular Builder 的 V8 與依專案名稱分層的輸出路徑。

| 指標 | 如何解讀 |
| --- | --- |
| Statements | 有多少可執行的敘述執行過。 |
| Branches | 條件判斷有多少分支走過，例如成功和失敗路徑。 |
| Functions | 有多少函式被呼叫過。 |
| Lines | 有多少含可執行程式碼的原始碼行執行過。 |

後端 `coverage.include` 與前端 `coverageInclude` 都從 `src/**/*.ts` 開始統計，尚未被任何測試匯入的檔案也會出現在分母。這個範圍自然排除 `dist`、`node_modules`、快取與測試報告。

兩邊排除 `*.d.ts`、`*.spec.ts`、`*.test.ts` 和 `generated/`。前端另排除 Orval 產生的 `src/shared/api/` 下的 `generated.ts`、`index.ts`、`default/`、`model/` 與 `generated-zod/`，保留手寫的 `angular-http.ts`。若變更 Orval 輸出位置，請一起檢查 `coverageExclude`。根目錄 `.gitignore` 忽略 `coverage/`、`.vitest/`、`.vite/`、`test-results/` 與 `html-report/`，測試原始碼可正常加入 Git。

目前沒有強制覆蓋率門檻。覆蓋率只能顯示執行過哪些程式碼。補測試時，優先找資料可能遺失、重複或順序錯誤的分支，為它們寫出能檢查結果的斷言。
