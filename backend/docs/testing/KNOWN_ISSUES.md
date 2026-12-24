# 已知問題與待確認規則

以下問題在一次性測試環境重現。案例代號見 [案例表](TEST_CASES.md)，路徑見 [索引](TEST_INDEX.md)。下列案例保留驗收條件並正常執行。重現指令可在根目錄使用 `npm run test:integration --workspace backend -- workflow` 或 `npm run test:e2e --workspace backend -- archive`，再依索引切換檔名。全套預期會回傳非零退出碼。

## 本次驗證摘要

| 測試層級 | 案例 | 通過 | 失敗 | 跳過 |
| --- | ---: | ---: | ---: | ---: |
| Unit | 65 | 65 | 0 | 0 |
| Integration | 40 | 35 | 5 | 0 |
| E2E | 28 | 19 | 9 | 0 |
| 合計 | 133 | 119 | 14 | 0 |

兩份 TypeScript 設定檢查皆通過。完整 V8 覆蓋率為 Statements 70.95%（2314/3261）、Branches 57.91%（655/1131）、Functions 70.89%（553/780）、Lines 70.99%（2252/3172）。這是本次執行結果，並非最低門檻。失敗數以 Vitest 案例為準，同一案例中的多項斷言錯誤只計一次。

## 優先處理資料完整性

| 案例 | 觀察結果及證據 | 影響與建議 |
| --- | --- | --- |
| E06 部分還原 | Neo4j 只恢復指定的 A，排除 B 和另一批均正確。工作留下 ZodError，預期陣列卻收到物件，A 的 resolvedAt 和 resolution 仍空。`graph-result/core/processor/result.ts` 回傳帶有 execution.records 的成功物件，`archive-restore/machine/logic.ts` 直接以陣列解析 event.data | 兩個資料來源已分歧。先確認成功事件的責任邊界，再設計可安全補登已改圖批次的程序。不能直接假定重送會取得相同 records |
| I26 建立工作重送 | 在 `executeKernelTask` 的結果發布介面注入一次失敗並重送相同 Outbox。任務最終 COMPLETED，卻有兩筆 Archive 和兩筆 UPSERT。`archive-create/core/service.ts` 每次執行均建立新 ID | Kernel 的至少一次投遞要求處理器可安全重做。建議先確立穩定的操作識別與結果保存方式，避免把名稱當成唯一鍵 |
| I22、I23 派發錯誤路徑 | 真實 PostgreSQL 報 42883，`bigint = text`。`kernel/dispatch/dispatcher.ts` 的 failInvalidOutboxList、releaseClaimedOutboxList 都以 VALUES 產生 ID 再與 bigint 比較。佇列失敗時原始例外被遮蔽，工作仍為 PROCESSING | 先確認參數型別與兩個 SQL 的一致性。單獨併發領取 I27、租約回收 I24 有通過，不代表釋放失敗分支可用 |
| E03 循環 | A 已含 B，Attach B→A 後工作為 SUCCESS。實際查到一條 A 回到 A 的路徑。`archive-attach` 及 Worker 的 append_contains_batch 目前沒有祖先檢查 | 會污染階層及遞迴範圍。需確認如何拒絕並行相反方向附加。案例採已受理後 FAILED 的預期，若契約決定改為受理前拒絕，需同步確認 HTTP 行為 |

## 查詢與 API 差異

| 案例 | 實測偏差 | 依據、待確認事項 |
| --- | --- | --- |
| I11 垃圾桶子頁 | 第一頁每頁 1 筆時 Neo4j 回報 LIMIT 收到 1.0，需要 INTEGER | `archive-trash/core/graph-repository.ts` 直接傳 JS number，應和 Resolver 的整數參數做法核對。此查詢尚無法驗證成功頁面的批次篩選，I10 與 E05–07 另有驗證批次邊界 |
| E10 含已刪項目的重排 | order-list 回傳 A、C，提交 C、A 後工作 FAILED，原順序不變 | backend 用 `r.deletedAt` 過濾。Worker 的 `operations/contains_position.py` 以子節點 Delete 標籤決定可見清單，和刪除標記所在位置不同 |
| E04 缺少 Archive | 單筆 `/archive/id` 查無資料回 200 空陣列 | 路由列出 404。service 回陣列，handler 的空值判斷無法攔截空陣列。批次全缺和部分缺失的策略也需確認 |
| E19 檔案不存在 | 未知 fileId 的 Raw、Download 皆 500，已知 File 缺磁碟檔則 404 | 兩條 route 都宣告 JSON 404。`system/archive/core/service.ts` 拋出 FileNotFoundError，handler 只處理空結果。應區別正常查無與儲存服務異常 |
| E22 Resolver ROOT | POST `/ontology/resolver` 回 200，但回應無法通過 ResponseSchema 的 operation 判別 | `ontology-resolver/api/schema.ts` 宣告 operation 和 data，handler 直接回傳 processor 的 isolated、keyOnly。請先確認消費端依賴的形狀，再決定調整哪一層。NEIGHBORS HTTP 回應仍待單獨驗證 |

## 需產品或架構確認

- **E08 的兩個父子組合。** `frontend/src/features/create-archive/ui/create-archive-dialog.component.ts` 的 canSelectParent 允許 Collection 下的建立類型，Series 只允許 Work，Work 不能當建立父層。後端與 Worker 卻接受 WORK→WORK、SERIES→COLLECTION。案例以現行建立視窗為驗收依據。此限制是否應涵蓋 Create、Attach、Restore 三者？是否另有檔案容器例外？
- **I09 的垃圾桶結案。** 所有項目已 RESTORED 後，批次 restoredAt 仍為 null，垃圾桶 total 為 1 且 selectedArchiveList 為空。案例假設有效垃圾桶只列未完成項目。是否需要保留已解決的空批次供稽核？若需要，請確認歷史與有效清單的區分方式。
- Create 的 parentList 省略或空陣列表示 ROOT。後端 schema 也拒絕只指定一個 ROOT，Worker 則接受單獨 ROOT。是否要在 API 說明明示差異？
- 刪除邊界的 Worker 查詢使用外部 Archive 父層。當同一節點直接掛在 ROOT，又掛在待刪子樹時，ROOT 是否應同樣保護完整下游？現有 I10 驗證計數，E05 驗證外部 Archive 的保護，兩者無法回答這項改圖規則。
- E06 測試選中項目排除。若排除的是更深層後代，下一次還原如何再次從已恢復的入口定位未解決關係？需確認追蹤方式及分批重試契約。

## 未涵蓋與限制

- 測試只覆蓋所列工作流程。Python 使用真實 Worker 執行部分跨服務案例，未建置全面 Python 單元測試，也未核對映像內所有依賴與目前 uv.lock 逐項相符。
- 已驗證上傳意圖及檔案策略。完整 TUS 上傳、斷點續傳上傳、解壓、轉碼、巢狀工作失敗及最終儲存仍需二進位樣本、解壓執行環境與故障情境。Download 的續傳測試不涵蓋 TUS。
- 尚未全面驗證 Concept Pair 的多目標同時改寫、解除關聯、所有 Statement 刪除可見性、重複 Graph 回傳、SSE 即時網路斷線、跨程序崩潰恢復、超大圖及高併發死鎖。I29 限於 Redis 上的事件驗證與重播。
- 佇列與索引的傳輸故障使用介面注入，驗證真實資料庫的租約和排程。未執行外部服務實體斷電、網路分割或正式環境演練。測試 HTTP 僅含 backend，未經 Caddy 或瀏覽器。
- 覆蓋率用於辨認未走到的程式路徑。修復上述問題後應先全量重跑、核對業務預期，再決定持續整合的門檻。
