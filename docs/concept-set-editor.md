# Concept Set Editor

入口位於 Archive Collection 的多選工具列。開啟時複製選取 ID，延遲載入 `widgets/concept-set-editor`。對話框提供自己的 `SelectionStore` 和 `ConceptSetEditorStore`，不會改變外層選取、排序或預覽順序。

## 載入與草稿

1. `ArchiveQuery.detailBatch` 以 `POST /api/v1/archive/id/batch` 讀取所有選取項目。依輸入 ID 重排，少一筆就停止編輯並提供重試。只納入回應中 `type === null` 的直接關聯，保留 Statement 與 Concept Pair。
2. `original` 和 `draft` 都是 Archive ID 到 Concept ID Set 的對照表。初始化時共用相同資料，變更時只複製受影響的 Set。草稿不跟隨背景重新查詢，以免覆寫編輯。
3. 加入欄位時沿用完整初始資料。移出欄位只改變參與清單，重置區域篩選。預覽仍列出隱藏欄位的變更，可逐一撤銷。
4. `lib/association.ts` 的 `planAssociationChanges` 排除無效操作，`applyAssociationChanges` 一次套用整批差異。復原交換新增和移除方向，重做沿用原批次。重設還原初始關聯並清空歷史。

## 兩個視圖

- 文氏圖按參與概念的順序暫時計算遮罩。第 i 位代表是否屬於第 i 個集合，0 指這些集合以外。SVG 用圓與補集裁切出精確區域。拖曳多選項目或按下套用按鈕，皆由 Store 轉成目標關聯。新增只設為有，取代同時設定有和無，完成後重新分區。
- 矩陣直接設定儲存格的布林值。欄位批次操作預設套用到選取 ID，也能明確切換為全部。篩選與虛擬捲動只決定顯示列，固定列高需與佔位列計算一致。
- 第四個概念觸發矩陣模式。少於四個後可手動切回，強制切換不覆寫使用者的 localStorage 偏好。

## 提交、同步與併發

`calculateAssociationDiff` 比對完整原始與草稿資料。預覽與提交共用這份結果。確認後送出 `PATCH /api/v1/archive/concept/batch`，內容為 `{ changeList: [{ archiveId, addConceptIdList, removeConceptIdList }] }`。同方向的重複概念會去重，重複 Archive、空變更、同時增刪相同概念都會被拒絕。

後端先批次檢查 PostgreSQL 實體，再沿用 `ARCHIVE_CONCEPT_FLOW_V1`、outbox、Redis Streams 與 Python `ConceptAssociationOperation`。Worker 在同一筆 Neo4j 交易用 UNWIND 和 MERGE／DELETE 寫入，若有效端點不足，拋錯回滾。部署時請先更新 worker，舊版無法處理 changeList。

HTTP 202 只代表接受。前端以 `GET /api/v1/archive/concept/batch/{workflowId}` 追蹤，SUCCESS 才關閉。FAILED 保留草稿供修改和重送。已取得工作 ID 但狀態不明時只重新查詢，避免重送。若首次請求回應遺失，工作可能已執行，重送會產生另一筆工作。

圖寫入成功後發出一筆帶有 workflowId、Archive 和 Concept ID 清單的 GRAPH_CHANGED。ArchiveSync 和 ConceptSync 對 SSE 與輪詢結果去重，更新相關詳情、參照、關聯、集合與圖查詢。Concept 清單與 Meilisearch 文件不含這些邊，無需重建索引。

目前沒有關聯版本。排序用的 collectionRevision 不能保護關聯。只提交差異能保留其他邊的並行修改，同一條邊以最後執行的設定為準。PostgreSQL、Neo4j 和事件投遞沒有跨服務交易，圖交易提交後若結果傳輸失敗，應先確認工作和資料現況。草稿只存在開啟的編輯器內。

## 驗證

- 前端執行 `npm run test --workspace frontend -- --include='**/concept-set-editor/**/*.spec.ts'`。
- 服務整合執行 `npm run test:e2e --workspace backend -- concept-set`。測試會使用隔離的 Docker Compose 服務及本機 Python worker 原始碼。
