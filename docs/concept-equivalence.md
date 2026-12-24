# Concept 等價關係的實作與維護

本次以本機 develop 的 03fd577 為基底，已確認包含遠端 develop 的 bd29b01。既有資料無須補上單成員群組。部署時請先啟動新版 Python worker，確認建立約束成功，再開放 API。舊版 worker 不認得新操作。

## 資料模型與責任

使用者指定 A ≡ B、B ≡ C 時，Neo4j 只有兩條直接邊。查詢 A 可得到 B、C，但只能解除 A 與 B 的直接關係。每個 Concept 的 ID、名稱、屬性、Archive 關聯與 Statement 仍各自獨立。PostgreSQL 繼續管理 Concept，Meilisearch 沒有複製推導出的索引文件。

| 圖元素 | 責任與約束 |
| --- | --- |
| Concept | id 唯一。Delete 標籤代表軟刪除，不能新增等價關係 |
| EQUIVALENT_TO | 唯一事實來源。將兩個 ID 按字串升冪排列，小者指向大者。pair 為兩個 ID 以冒號串接的唯一值 |
| EquivalenceGroup | id 為唯一 UUID。createdAt、updatedAt 使用 Neo4j datetime，revision 從 1 起算，更新投影時遞增 |
| MEMBER_OF | Concept 指向群組，conceptId 唯一。沒有直接邊的 Concept 不建立群組 |
| EquivalenceOperation | 唯一 workflow ID 與 affected 成員清單，讓延遲重送可返回原結果 |
| EquivalenceGate | 64 個按需建立的維護鎖，id 唯一，無業務關係 |

Neo4j 的屬性唯一性約束不保證屬性一定存在，也不會驗證端點、群組大小或連通性。Worker 驗證端點與自連、按批次去重、鎖定後更新投影。單一 Concept 的自反性由解析器保留自身 ID，對稱性來自無方向讀取，傳遞性由連通分量表示。內部節點不出現在探索圖。

## 建立、合併、解除及拆分

```mermaid
flowchart TD
  A[Workflow 與 Graph Sync] --> B{已有成功收據}
  B -->|有| C[回傳原結果]
  B -->|無| D[取得分區鎖與受影響的 Concept 鎖]
  D --> E{重讀成員範圍相同}
  E -->|否| F[回滾並重試]
  E -->|是| G{操作}
  G -->|新增| H[驗證兩端並合併直接邊]
  G -->|解除| I[只刪指定直接邊]
  G -->|刪除 Concept| J[移除所有相鄰等價邊]
  H --> K[讀取受影響的直接邊並計算連通分量]
  I --> K
  J --> K
  K --> L{分量大小}
  L -->|孤立| M[清掉舊成員關係]
  L -->|至少兩個| N{可沿用群組}
  N -->|有| O[保留群組或合併至最小可用群組 ID]
  N -->|無| P[新建群組或分拆出新群組]
  M --> Q[清除淘汰群組並提交]
  O --> Q
  P --> Q
```

同一批次只計算一次。直接邊完全沒有變更時可略過投影更新。演算法建立雙向鄰接表，以堆疊走訪，取出已拜訪節點。無邊節點不會產生分量。走訪成本為 O(V + E)，另有成員排序 O(V log V)。以最小成員 ID 的順序處理分量，各分量選擇尚未使用、原成員所屬的最小群組 ID。因此移除非橋接邊保留群組，拆分後第一個非單人成分沿用舊 ID。重建可重配所有群組 ID，外部一律用 Concept ID 導覽。

## 交易與併發

HTTP 202 表示工作已受理。XState 送出 concept-equivalence intent，Graph Sync 透過 Redis Streams 傳給 OperationRegistry 中的 CONCEPT_EQUIVALENCE 1.0.0。Pipeline 交給 Neo4j managed transaction，ResultPublisher 在成功提交後傳回受影響 ID。Concept 刪除沿用原 CONCEPT_DELETE，移除邊、重算群組與設定 Delete 標籤共用一筆圖交易。SQL 與圖之間仍是非同步同步。

1. 等價寫入先以 workflowId 取得收據，再依最小端點 ID 的 CRC32 取餘數取得一個分區鎖。其他工作可並行，分區碰撞只會增加等待。
2. 由端點與其投影取得候選成員，按 ID 排序後暫設並移除鎖屬性。Neo4j 持有寫鎖至交易結束。所有成員變更都必須先鎖住受影響 Concept。
3. 重新查詢範圍。不同時整筆回滾，指數退避，最多六次。Neo4j 暫時性交易錯誤沿用 driver 重試。取得鎖後才讀取直接邊與原群組。不依賴訊息到達順序。
4. 刪除淘汰群組與舊成員關係後才寫入新成員，防止拆分時違反唯一性。直接邊、投影和收據一起提交。相同工作在反向操作後才重送也不會重做。
5. 維護依序取得所有分區鎖後才掃描全圖，避免正常寫入包含掃描期間新建的 Concept。只有維護會鎖定全體 Concept。外部直接執行 Cypher 會繞過此協定。

## API 與查詢語意

`POST /api/v1/ontology/equivalence` 單筆與批量共用格式。每批 1 至 1000 條，解除時改用 `"action":"remove"`。

```json
{"action":"add","itemList":[{"sourceId":"00000000-0000-4000-8000-000000000001","targetId":"00000000-0000-4000-8000-000000000002"}]}
```

受理回應範例為 `{"workflowId":"00000000-0000-4000-8000-000000000003"}`。格式錯誤及自連會在受理前拒絕。端點不存在或已刪除由 worker 在交易中拒絕整批。

`GET /api/v1/ontology/equivalence?conceptId=00000000-0000-4000-8000-000000000001` 將查詢者放在 conceptId，其餘成員按 ID 排序。沒有群組時回傳 null 和空清單。direct 為 false 的成員只能透過調整原始直接邊解除。

```json
{"conceptId":"00000000-0000-4000-8000-000000000001","groupId":"00000000-0000-4000-8000-000000000004","memberList":[{"id":"00000000-0000-4000-8000-000000000002","name":"雲","direct":true}]}
```

所有展開選項預設關閉。解析器以 MEMBER_OF 查詢同組成員，每個輸入 ID 都先加入自己的集合。以 A、B、C 的 UUID 代入下列條件即可重現篩選。

| API（省略 /api/v1） | includeEquivalent 啟用時 |
| --- | --- |
| POST /archive/query | query 內帶 conceptFilter，例如 `{"and":[A,B],"not":[C]}`。每個 ID 分別展開，and 全部命中、or 至少一個命中或空、not 全部未命中。三區塊同時成立才列入。以 EXISTS 判斷 HAS_CONCEPT 或 Statement 的值與鍵，計數與頁面使用同一條件。原始 conceptList 不變 |
| POST /archive/reference | 以 conceptId 對應的集合尋找 Archive，取聯集後以 Archive 去重 |
| POST /ontology/query | 先找符合名稱的所有 ID，再展開並交給 Prisma 套用排序、總數及分頁 |
| POST /ontology/relationship | 合併多個成員的查詢結果，依 Statement、關係和 Archive 各自的 ID 去重，保留原始來源 |
| POST /ontology/resolver | NEIGHBORS 取得全組的 Statement，先 DISTINCT 再依既有數值游標分頁。SUBJECT、KEY、VALUE 各自依實際方向與關係回填。ROOT 沒有指定概念，沿用原查詢 |

Archive 將每個條件排序後的成員清單加入既有 queryHash，保留原 revision 與簽章機制。NEIGHBORS 的展開模式在原游標前加入查詢 ID、刪除選項和成員清單的摘要。成員改變時回傳 409 CURSOR_STALE，從首頁重取。新增同組直接邊而成員不變時，不影響上述分頁結果。

## 前端與事件

Concept 清單勾選多筆，以排序最小的 ID 接至其餘成員，共 n−1 條直接邊。詳情搜尋則以目前 Concept 為中心。確認前讀取涉及的既有集合並依群組去重。詳情可跳轉至成員，只有直接邊有解除按鈕。Cytoscape 以無箭頭虛線與 ≡ 表示實際直接邊。Concept 頁面與 Archive 引用清單各有獨立的展開開關。

GRAPH_CHANGED 的 equivalence 欄位包含變更前後涉及的 Concept ID。TanStack Query 依此更新等價清單、詳細關係、鄰居、展開模式的搜尋和 Archive 引用或集合。精確與展開查詢分開快取。Concept 刪除仍走既有通用圖更新事件。

## 維護與檔案索引

在 python 目錄設定 NEO4J_URL、NEO4J_USERNAME、NEO4J_PASSWORD，使用與 worker 相同的環境執行。

```sh
.venv/bin/python -m graph_refinement.equivalence
.venv/bin/python -m graph_refinement.equivalence --rebuild
```

第一行檢查投影與直接邊是否一致，異常以非零狀態結束。第二行在單筆交易刪除投影、單獨從直接邊重算並複查。若原始直接邊有自連、反向、重複或已刪除端點，先調查資料來源，重建不會擅自改寫事實。維護不是一般使用者 API。

| 檔案或目錄 | 職責 |
| --- | --- |
| python/graph_refinement/bootstrap.py、core/pipeline.py | 約束、操作註冊、範圍變動重試 |
| python/graph_refinement/operations/equivalence.py、concept.py | 批次寫入、鎖、連通分量、投影與刪除整合 |
| python/graph_refinement/equivalence.py | 維護指令入口 |
| backend/src/modules/ontology/schema/equivalence.ts、ontology-equivalence/{api,core,machine}、兩層 index.ts | 驗證、路由、讀取服務與工作流註冊 |
| backend/src/modules/graph/graph-sync/{contracts/operation.ts,task/concept-equivalence.ts,index.ts} | 任務契約與送出 |
| backend/src/modules/graph/graph-result/core/processor/result.ts、backend/src/infrastructure/sse/event.ts | 成功事件與 SSE 格式 |
| backend/src/modules/archive/archive-by-concept、archive-query | API、查詢條件、Cypher、游標與分頁 |
| backend/src/modules/ontology/ontology-query、ontology-relationship、ontology-resolver | 查詢契約、名稱展開、詳細關係與圖查詢 |
| frontend/src/shared/api/{default,model,generated-zod} | 由 OpenAPI 和 npm run api:gen 產生 |
| frontend/src/entities/{concept,archive}/{api,query,sync} | 讀取、快取鍵與事件同步 |
| frontend/src/features/edit-equivalence、view-concept-archive | 建立與解除、合併預覽及引用選項 |
| frontend/src/pages/concept/{ui,model}、widgets/concept-explorer/ui/concept-graph.style.ts | 清單、詳情、圖元素轉換與呈現 |

## 成本與限制

- 正常寫入讀取受影響整組，即使只新增一條組內直接邊，也會重寫該組成員。巨型連通分量會提高鎖等待與記憶體用量。重建會暫停等價寫入，請安排維護時段並於結束後刷新開啟中的頁面。
- 操作收據隨工作數增加。清理前必須先界定訊息可重送的最長期間。刪除過早會讓舊操作重新生效。
- 合併預覽每個選取項各發一次讀取，預覽完成至實際提交之間可能有其他操作。搜尋展開會先取出所有符合的 ID。尚未量測超大集合及高併發吞吐量。
- PostgreSQL、Neo4j、SSE 之間沒有跨系統快照。展開查詢與資料補齊期間有併發變更時，畫面依賴後續事件或重新查詢收斂。維護指令不發布 SSE。

## 2026-12-21 驗證結果

| 範圍 | 實際結果 |
| --- | --- |
| Python unittest discover tests | 6 項通過。使用獨立 Neo4j 容器。tests/test_equivalence.py 涵蓋反向與重複、三角形移除非橋接邊、合併、一次拆成三組、中間節點刪除、單例清理、無效端點、重播、回滾、併發及損壞投影重建 |
| 後端單元測試 | 67 項通過。test/unit/equivalence.spec.ts 驗證兩種操作的工作流、Graph Sync 契約與自連拒絕 |
| 後端整合測試 | 36 項通過、5 項失敗。test/integration/equivalence.spec.ts 亦獨立執行通過，驗證對稱與自反展開、直接及間接成員、Archive 去重、組合篩選、分頁、角色及兩類過期游標。archive-by-concept.spec.ts 已配合多 ID 參數調整 |
| 後端跨服務測試 | npm run test:e2e -w backend -- equivalence 通過 1 項。test/e2e/equivalence.spec.ts 透過 HTTP、工作流、Redis、Python 與真實資料庫驗證批次新增、查詢、解除、再加入和刪除中間 Concept |
| Angular | 首輪完整 48 檔 210 項通過。加入新測試及修正測試用 QueryClient 設定後，重跑相關 11 檔 30 項通過，含 edit-equivalence.component.spec.ts、concept.sync.spec.ts、archive.sync.spec.ts。兩輪有重疊 |
| 靜態檢查與建置 | 後端 tsc、test:types、前端 app 和 spec tsc、Angular production build、Orval 及變更的 53 個非生成 TypeScript 檔案 Biome check 均通過。Angular 提示 cytoscape-cola 等相依套件使用 CommonJS |

完整整合測試的五項失敗均可對照[既有問題紀錄](../backend/docs/testing/KNOWN_ISSUES.md)。I09 是垃圾桶已結案批次仍被列出，I11 是 Neo4j LIMIT 收到浮點數，I22 與 I23 是派發錯誤路徑的 PostgreSQL bigint 與 text 比較，I26 是 Archive 建立重送時重複建立。這些流程未在本功能中修改。未執行全專案 E2E、人工瀏覽器操作或 SSE 斷線壓力測試。

重跑 Python 測試前務必使用一次性資料庫。測試會清空指定資料庫的 Concept 與群組，只有明確設定 EQUIVALENCE_DISPOSABLE_DB=1 才會執行。先將上述 Neo4j 環境變數指向隔離容器，再於 python 目錄執行下列指令。

```sh
EQUIVALENCE_DISPOSABLE_DB=1 .venv/bin/python -m unittest discover tests
```
