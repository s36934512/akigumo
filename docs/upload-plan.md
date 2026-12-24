# Archive 上傳計畫

詳細頁和根目錄共用上傳計畫。選取檔案後，使用者可以在寫入正式資料之前取消整批上傳，或只確認部分檔案。關閉瀏覽器不會取消已確認的工作。

## 從暫存到正式註冊

```mermaid
sequenceDiagram
    participant UI as Upload Plan Dialog
    participant API as Archive Upload
    participant TMP as Tus 與暫存目錄
    participant DB as PostgreSQL
    participant WF as Workflow 與 Graph Sync
    participant Graph as Neo4j
    UI->>API: intent，指定目標、操作與檔案清單
    API->>DB: 建立 PREPARING 計畫
    API-->>UI: planId
    UI->>TMP: Tus 傳輸，帶入 planId 和 fileId
    TMP->>DB: 綁定傳輸 ID，記錄完成
    API->>TMP: 分析、計算 SHA-256、按需安全解壓
    API->>Graph: 讀取集合修訂值與目前版本
    API->>DB: 保存 READY 計畫與相依資料摘要
    UI->>API: READ
    API-->>UI: 項目、順序、衝突、目前版本
    UI->>API: CONFIRM 和選取的項目 ID 序列
    API->>TMP: 再次比對大小與雜湊
    API->>DB: 鎖定計畫及目標
    API->>Graph: 重新讀取相依資料
    alt 目標或暫存內容變動
        API-->>UI: 409，取消後重新產生計畫
    else 驗證通過
        API->>DB: 同一交易寫入正式資料、工作流程和 Outbox
        API-->>UI: EXECUTING
        DB->>WF: 派送已確認的項目
        WF->>Graph: 鎖定父節點，驗證後建立關係
        WF->>DB: 記錄各項結果及搜尋同步工作
        API-->>UI: SSE 通知，READ 取得個別結果
        API->>TMP: 清除計畫暫存與 Tus 檔案
    end
```

一般匯入和追加先在 Neo4j 建立整批關係，再分派各檔的轉檔和儲存工作。版本更新的順序不同，會先完成儲存，才在 Neo4j 驗證目前的 `DISPLAY_AS` 並更新版本鏈。圖資料庫與 PostgreSQL 各自提交交易。

| 目標 | intent 操作 | 計畫如何解讀 |
| --- | --- | --- |
| COLLECTION、SERIES | IMPORT_WORK | 一般檔各自成為作品。壓縮檔按原有規則分組及遞迴解壓，最多三層。沒有選取任何子項的組別不會建立作品。 |
| WORK | APPEND_FILES | 一般檔及 KEEP 的壓縮檔各自新增容器。EXTRACT 展開一層，原壓縮檔以 SOURCE_OF 保存，選取的內容才進入作品的 CONTAINS 順序。 |
| FILE_CONTAINER | NEW_VERSION | 僅接受一個檔案，壓縮檔也直接作為新版本。保留容器 ID 與歷史版本。 |
| ROOT | 省略 | 沿用根目錄的一般檔和壓縮匯入規則，也需要確認。 |

同名及相同內容都只會顯示提示。計畫的 `itemList` 是有序清單，`workId` 和 `workName` 指出預計建立的作品，`sourceId` 連回直接來源。來源項目標記 `sourceOnly`，由伺服器依選取的子項決定是否保留。略過項目的結果為 `SKIP`。預覽順序不包含可寫回的 position。

## API 範例

以 WORK 解壓追加為例，先呼叫 `POST /api/v1/archive/intent`。

```json
{
  "parent": {"type": "ARCHIVE", "archiveId": "9945acff-4c2c-43db-8ff0-38771b1479b1"},
  "operation": "APPEND_FILES",
  "compression": "EXTRACT",
  "fileList": [
    {"id": "cd44cafc-6a68-44b1-b31b-018403218d2a", "name": "book.zip", "size": 512}
  ]
}
```

回應保留原來的 `workflowId` 欄位。此時兩個 ID 都指向計畫，正式執行的 `runId` 會在確認交易中另外產生。

```json
{
  "workflowId": "73d4dc64-ce47-4bb0-a566-01f6110498fc",
  "planId": "73d4dc64-ce47-4bb0-a566-01f6110498fc"
}
```

Uppy 將 `planId` 和該筆 `fileList.id` 分別放在 Tus 的 `planId`、`fileId` metadata。該檔案識別碼只用來比對傳輸。所有後續命令都呼叫 `POST /api/v1/archive/upload-plan`。

```json
{"command":"READ","planId":"73d4dc64-ce47-4bb0-a566-01f6110498fc"}
```

下方節錄 READY 回應，省略檔案屬性與來源項目。

```json
{
  "status": "READY",
  "uploaded": 1,
  "total": 1,
  "parsed": 3,
  "itemList": [
    {"id":"7e31554e-79b3-4107-b967-9674d6534c21","path":"book.zip/sub/a.txt","action":"CREATE_FILE_CONTAINER","sameName":true,"sameContent":false},
    {"id":"bfe363d2-a2ed-41ef-b927-9f3c356532ba","path":"book.zip/b.txt","action":"CREATE_FILE_CONTAINER","sameName":false,"sameContent":false}
  ]
}
```

只追加第二個檔案時，確認命令如下。若要先追加第二個、再追加第一個，就依該順序列出兩個項目 ID。

```json
{
  "command":"CONFIRM",
  "planId":"73d4dc64-ce47-4bb0-a566-01f6110498fc",
  "selectedIdList":["bfe363d2-a2ed-41ef-b927-9f3c356532ba"]
}
```

確認至少要選一個項目。要放棄整批請送 `CANCEL`。重試用 `RETRY`，只在 `retryable` 為真時提供。兩者都只帶 `planId` 和 `command`。不接受自行指定來源路徑、執行操作或版本目標。

## 生命週期與復原

```mermaid
stateDiagram-v2
    [*] --> PREPARING
    PREPARING --> READY: 傳輸與分析完成
    PREPARING --> FAILED: 檔案驗證失敗
    PREPARING --> CANCELLED
    PREPARING --> EXPIRED
    READY --> CANCELLED
    READY --> EXPIRED
    READY --> EXECUTING: 確認成功
    EXECUTING --> COMPLETED
    EXECUTING --> FAILED: 部分或全部失敗
    FAILED --> EXECUTING: 重試已確認且仍有效的工作
```

- 計畫存於 PostgreSQL 的 `workflow_state`，類型為 `ARCHIVE_UPLOAD_PLAN_V1`。內部 `ANALYZING` 對外仍是 `PREPARING`。服務啟動後及每兩秒檢查待處理計畫，可重新接手停滯超過 15 分鐘的解析。
- 從建立起 24 小時內可確認。過期回收僅適用於尚未確認的計畫。計畫最多 10,000 項，輸入和解壓總量各限 10 GiB，單一解壓檔最多 2 GiB。可用磁碟空間可能進一步降低上限。
- Tus、計畫目錄和處理目錄使用同一暫存檔案系統的硬連結。正式儲存沿用原流程。取消、過期及終止後清除計畫暫存。已正式註冊但處理失敗的檔案會保留，供原工作流程重試。
- 計畫鎖與 `runId` 防止重複確認。圖同步使用已確認的識別碼、父節點鎖及既有排序分配。重試沿用工作流程 ID，成功的子項不重新註冊。若關係已提交，圖同步會辨識已套用的批次或版本，避免追加第二次或將顯示版本倒退。
- 同一分頁以 `sessionStorage` 保存目標與計畫 ID。重新整理可恢復伺服器端進度。尚未送完的本機檔案可能仍需取消後重新選取。每頁最多顯示 40 項，READ 仍會回傳整份項目清單。
