# Vitest 測試手冊

在儲存庫根目錄使用 Node.js 22.18+ 與 npm。工具有自己的 lockfile，無須啟動前後端、資料庫或 AI 服務。

```sh
cd tools/test-docs
npm ci
npm run docs -- scan
npm run docs -- extract
npm run --silent docs -- pending --file unit/global-search --name 'rejects invalid'
npm run docs -- validate
npm run docs -- generate
npm run docs -- check
npm run docs -- update
npm run typecheck
npm test
```

[總索引](../../docs/tests/index.md) 連至每份手冊。可從 [搜尋參數驗證](../../docs/tests/backend/test/unit/global-search.spec.ts.md) 及 [垃圾桶查詢](../../docs/tests/frontend/src/entities/archive/query/archive-trash.query.spec.ts.md) 查看完成範例。這兩案在目前版本的 pending 應回傳空陣列。要查看待辦範例可將名稱改為 `empty results`。

## 指令與檔案

| 指令 | 行為 |
| --- | --- |
| scan | 列出 frontend、backend 下的 spec / test 檔。帶名稱時會解析並篩選檔案 |
| extract | 按 spec 更新 .cache 內的靜態 IR 與依賴摘要，列出相對上次快取的新增、修改、相同、刪除數量 |
| pending | 輸出 JSON 陣列，包含檔案警告和未完成案例的客觀資訊、缺欄、錯誤與補充範本 |
| validate | 以目前原始碼驗證 analysis 內的持久化補充，拒絕無效、過期及孤立資料 |
| generate | 產生 docs/tests 下的 Markdown、索引及案例錨點，清除不再存在的手冊 |
| check | 唯讀驗證補充及手冊內容差異，包含缺檔、多餘檔與索引 |
| update | 一次更新靜態快取、驗證狀態及文件。錯誤補充會列在 errorList，其他案例照常生成 |

可組合 `--project frontend` 或 `--project backend`、`--file archive-trash.query`、`--name 'child pages'`。路徑使用 /，名稱含套件階層，兩者皆區分大小寫並以子字串比對。名稱篩選限定待辦與統計，快取與手冊以整份匹配的 spec 更新，避免截掉相鄰案例。篩選執行會保留其他索引列。刪除或改名後請執行無名稱限制的 update 與 check。

成功回傳 0。validate、check 有驗證錯誤回傳 1，參數或執行錯誤回傳 2。待補欄位與解析警告本身不阻擋 CI。機器讀取 JSON 時使用 npm run --silent docs。所有檔案僅在內容不同時寫入。請提交 analysis 與生成的手冊，.cache 可刪除重建。孤立語意只回報，避免自動刪除人工成果。

## 語意補充

依 [AGENTS.md](AGENTS.md) 操作。從 pending 取出 template，存到相對本工具的 analysisPath，每案一檔。格式可參考 [搜尋案例](analysis/backend/test/unit/global-search.spec.ts/c520231a06ed2ebab37ea9ae833aa0dd04ea3dd1ba7a394fa1e11819145f6276.json)。根物件只接受 schemaVersion、testId、sourceHash 與 semantic。semantic 需要 origin、非空 evidence 陣列與至少一個非空語意欄位。purpose、preconditions、dataExplanation、steps、expectedResults、businessRules、limitations 均為字串。刪掉未填欄位，部分完成會保留有效內容並繼續列出缺欄。

靜態事實繼承 IR 的 static 來源，語意繼承 semantic.origin，無法確定的值以 unresolved 保留表達式、原因和行列。手冊分開列出預期行為與實際斷言。complete 表示語意欄位齊全，仍可有靜態警告。工具不會驗證自然語言的正確性。stale 或 invalid 的語意一律不進入手冊，原檔保留供對照。工具不呼叫模型。

## 解析與增量範圍

- 使用 TypeScript Compiler API 建立單檔 AST 與本地符號綁定，透過 Zod 驗證 IR 和補充。只讀取程式碼，無需載入專案設定或執行測試。掃描 .spec 和 .test 的 TS、JS、JSX、TSX 等檔案，略過建置與依賴目錄。涵蓋後端 unit、integration、e2e，數量不等於預設 Vitest 執行清單。
- 支援全域與具名匯入的 test、it、describe、suite、巢狀 hooks、常見修飾、each / for、直接 expect 鏈、vi Mock、區域 helper 和註解。按宣告計數。僅解析字面值、負數、簡單陣列物件與可追溯 const 初始值，無法保證後續無突變。方法呼叫、展開與動態資料保留原文。靜態斷言可能在分支或未呼叫的 helper 內，不能視為執行報告。
- testId 是路徑、套件、名稱與同名順序的 SHA-256，改名、搬移或同名重排可能改變對應。sourceHash 涵蓋 AST 結構、相關本地宣告、共用呼叫、適用 hooks、直接使用的匯入與後端服務 setup。忽略一般空白、註解與部分標點，格式調整仍會更新手冊位置。只改註解不會使語意過期。
- spec 文字、解析器程式與直接依賴摘要一致時重用快取。相對路徑、#app、#generated 依本專案映射，支援常見 .js 到 .ts 和 index.ts。直接依賴按整檔雜湊，可能保守地影響多案。未遞迴追蹤轉匯出、套件、環境變數、設定檔、動態匯入或服務狀態。unchanged 僅限追蹤範圍。
- 迴圈、條件註冊、間接 callback 或自訂修飾可能只產生警告，無法展開所有執行期案例。任意別名、命名空間、自訂註冊器與 assertion 包裝器可能無法識別。手冊會包含原始片段，分享前請檢查測資是否適合公開。

