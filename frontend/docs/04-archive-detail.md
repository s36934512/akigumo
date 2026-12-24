# 04　Archive 詳情、側面板與子檔案

[回導讀索引](README.md) · [上一章　瀏覽與篩選](03-explorer.md) · [單筆資料](#追蹤單筆資料) · [頁籤與投影](#三個頁籤何時建立內容) · [除錯](#維護與除錯) · [自我檢查](#閱讀順序與自我檢查)

你在 Explorer 點選 A，右側顯示名稱和 Concept。接著雙擊 A，完整頁面出現「基本資訊」、「檔案內容」、「子檔案」。如果 Network 又多了兩筆 POST，先看它們要求的是 A 本身還是以 A 為父層的清單。這是兩份不同的資料。

本章以 A、B 代表兩個不同的 Archive ID。閱讀時請把「選到哪筆」、「用哪種容器顯示」、「現在看哪個頁籤」分開，才能判斷切換 ID 時哪些狀態應該跟著變。

## 從哪個入口打開詳情

| 使用情境 | 誰持有目前的 ID | 外層如何關閉或返回 |
| --- | --- | --- |
| [Explorer 單擊](../src/pages/explorer/ui/explorer-page.component.html) | `openedArchiveId` 從 `null` 變成點擊事件送出的 ID | 外框與內容的 `closed` 都設回 `null`，移除面板。沒有導航 |
| [垃圾桶展開紀錄後點 Archive](../src/pages/archive-trash/ui/archive-trash-page.component.html) | `detail` 存 `{ type: 'archive', archiveId }`，同一位置也可改放刪除紀錄 | 清空 `detail`。刪除紀錄的還原是另一個面板的工作 |
| [Concept 頁選中 Archive 節點](../src/pages/concept/ui/concept-page.component.html) | `selectedNode` 的 `entityType` 決定載入 Concept 或 Archive 詳情 | Archive 面板在既有的 `aside` 內，關閉時清掉節點 |
| [完整頁面](../src/pages/archive-detail/ui/archive-detail-page.component.ts) | `/archive/:archiveId` 的路徑參數透過 `toSignal` 提供 | `back` 事件呼叫 `onBack()`，交由[第 01 章的歷史服務](01-app-shell.md#詳情頁的返回按鈕)決定目的地 |

前三種畫面使用 [ArchiveDetailPanelComponent](../src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.ts)，最後一種使用 [ArchiveDetailComponent](../src/widgets/archive-detail/ui/archive-detail/archive-detail.component.ts)。兩者都需要 `archiveId`，也都使用 [ArchiveInfoComponent](../src/widgets/archive-detail/ui/archive-info/archive-info.component.ts)，但操作入口不同。

```mermaid
flowchart TD
    E["Explorer 或垃圾桶"] --> F["DetailPanelComponent 外框"]
    F -->|投影內容| P["ArchiveDetailPanelComponent"]
    C["Concept 頁的 aside"] --> P
    R["ArchiveDetailPageComponent"] --> D["ArchiveDetailComponent"]
    P -->|archiveId| Q["ArchiveQuery.detail"]
    D -->|archiveId| Q
    Q --> K["以 archive、detail、ID 識別單筆資料"]
    K -->|成功資料| I["兩種檢視共用 ArchiveInfoComponent"]
    P --> X["刪除對話框"]
    D -->|檔案內容| V["ViewArchiveFileComponent"]
    R -->|以 archiveId 作為 parentId| L["ArchiveCollectionComponent"]
    L -->|投影到子檔案位置| D
```

### 兩個名字很像的 Panel 各負責什麼

[共用 DetailPanelComponent](../src/shared/ui/detail-panel/detail-panel.component.ts) 知道 `mode` 和 `closed`，沒有 Archive ID 欄位。[它的範本](../src/shared/ui/detail-panel/detail-panel.component.html) 把內容放在 `ng-template #panel`，再用 `NgTemplateOutlet` 選擇由一般 `aside` 或 Optimus UI 的 `p-drawer` 顯示。Drawer 的 `onHide` 會轉成 `closed` 事件。

[ArchiveDetailPanelComponent 的範本](../src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.html) 則顯示載入狀態、名稱、Concept、關閉鍵和刪除操作。它知道目前 Archive 的資料，不決定自己應該固定在右側或覆蓋在內容上方。

試著在 Explorer 依序操作，並觀察 [ExplorerPageComponent](../src/pages/explorer/ui/explorer-page.component.ts) 的兩個 Signal。

| 動作後 | `openedArchiveId()` | `detailPanelMode()` | 可推得的畫面 |
| --- | --- | --- | --- |
| 首次進入 | `null` | `inline` | 清單旁沒有面板 |
| 點 A | A | `inline` | 固定面板讀 A |
| 按「覆蓋模式」 | A | `overlay` | 外框改用 Drawer，選取 ID 不變 |
| 關閉 | `null` | `overlay` | 外框及內容移除，頁面仍保存模式 |
| 同一頁再點 B | B | `overlay` | B 沿用覆蓋模式 |

關閉只改了選取值。若希望每次重新開啟都回到固定模式，可先評估 Explorer 自己的關閉處理。直接修改共用外框會連垃圾桶一起受影響。

## 追蹤單筆資料

### 哪裡讀值，哪裡保留 Signal

兩種詳情元件都有以下程式。

```ts
protected readonly detailQuery = injectQuery(() =>
    this.archiveQuery.detail(this.archiveId()),
);

protected readonly archiveDetail = this.detailQuery.data;
```

- `this.archiveId()` 在查詢設定函式裡讀取輸入 Signal。父元件從 A 改傳 B 時，查詢設定可以改用 B 的 key。
- `this.detailQuery.data` 沒有括號，保留的是可繼續讀取的 Signal。範本執行 `archiveDetail()` 才取得當下的值。若在欄位初始化時直接存 `this.detailQuery.data()`，可能只存到首次載入前的 `undefined`。
- 完整頁面另外有 `archive = computed(() => this.archiveDetail()?.archive)`，只抽出標題要用的 Archive 資料。`currentFileId` 和 `conceptList` 與 `archive` 在同一層，仍須從完整結果取得。

接著從 [ArchiveQuery.detail(archiveId)](../src/entities/archive/query/archive.query.ts) 走到 [archiveDetailQueryKey](../src/entities/archive/query/archive.key.ts) 和 [ArchiveApi.getById()](../src/entities/archive/api/archive.api.ts)。

| 步驟 | A 的具體值 | 應留意的邊界 |
| --- | --- | --- |
| 查詢設定 | `["archive", "detail", "A"]` | 不含頁面來源、面板模式或頁籤。只改模式不會改 key |
| 需要取資料時 | [DefaultService.postApiV1ArchiveId](../src/shared/api/default/default.service.ts) 送 `POST /api/v1/archive/id`，本文為 `{ "archiveId": "A" }` | [請求型別](../src/shared/api/model/postApiV1ArchiveIdBody.ts) 另有可選的 `showDeleted`，目前 `getById()` 沒有帶入 |
| 回應解析 | `PostApiV1ArchiveId200Item.parse(response[0])` | 取回應陣列的第一筆。空陣列會把 `undefined` 送去解析，即使 HTTP 是 200 仍會失敗 |
| 成功寫入 Query | `{ archive, currentFileId, conceptList }` | [Schema](../src/shared/api/generated-zod/model/default/postApiV1ArchiveId200Item.zod.ts) 要求 `currentFileId` 是 UUID 或 `null`，`conceptList` 可為空陣列 |

**為什麼不能直接把卡片資料交給資訊區**　[ArchiveListItem](../src/entities/archive/model/archive.schema.ts) 透過 `Omit` 排除了 `conceptList`。清單查詢可回傳的[簡化關聯](../src/shared/api/generated-zod/model/default/postApiV1ArchiveQuery200.zod.ts)也只有 `conceptId` 和 `type`。資訊區需要完整的 `item.concept.name`、`metadata` 等內容。若打算省掉一次請求，必須先檢查原本資料是否真的滿足詳情契約。

### 兩個畫面同時要 A，會呼叫幾次 API

[第 02 章](02-statistics.md#離開再回來會發生什麼) 介紹過期和回收。單筆詳情沿用 QueryClient 的一般設定，與第 03 章 `infiniteCollection()` 的 `gcTime: 0`、`retry: false` 分開。

- **同一個 A，第一次查詢還在進行**　一般情況下，觀察同一個 key 的元件可以共用進行中的 Promise。要成立，兩者必須使用同一個 QueryClient。
- **A 已有成功結果，接著從側面板進入完整頁面**　新元件可能先取得 A 的快取，再因資料可重新抓取而背景更新。看到第二筆單筆請求，應先核對第一次完成時間。
- **A、B 是兩個不同 ID**　假設切到 B 後，B 比 A 早回來。下圖描述其中一種可能的時序。`getById` 沒有把取消訊號傳入 HTTP，切換觀察對象不保證 A 的傳輸已停止。

```mermaid
sequenceDiagram
    actor U as 使用者
    participant P as Explorer 與側面板
    participant Q as QueryClient
    participant H as 詳情 API
    U->>P: 點 A
    P->>Q: 觀察 detail A
    Q->>H: 讀 A
    U->>P: 改點 B
    P->>Q: 改為觀察 detail B
    Q->>H: 讀 B
    H-->>Q: B 先成功
    Q-->>P: 顯示 B
    H-->>Q: A 較晚成功
    Note over Q: A 的結果屬於 A 的 key
    Note over P: 目前仍觀察 B
```

在這個情境下，關鍵是 `archiveId` 同時用於 key 和 `queryFn`。若日後為了「共用」而把 ID 自 key 移除，兩筆會爭用同一個快取位置。另一個檢查點是伺服器回傳的 `archive.id`。目前 `getById` 驗證了資料形狀，沒有再比對回傳 ID 是否等於請求的那一筆。

## 三個頁籤何時建立內容

[完整詳情 Widget](../src/widgets/archive-detail/ui/archive-detail/archive-detail.component.ts) 以 `"info" | "content" | "children"` 限制 `activeSection` 的值。它是普通的 `signal("info")`，頁籤按鈕呼叫 `set`。範本先判斷資料可用性，成功後才渲染頁籤。返回鍵在這些分支外，即使查詢失敗也能使用。

| 頁籤 | [範本](../src/widgets/archive-detail/ui/archive-detail/archive-detail.component.html) 的分支 | 切換時要追的值 |
| --- | --- | --- |
| 基本資訊 `info` | `activeSection() === "info" && detail` 時建立 `ArchiveInfoComponent` | 傳整筆 `detail`，資訊元件不再發出自己的詳情查詢 |
| 檔案內容 `content` | 條件成立時才建立 [ViewArchiveFileComponent](../src/features/view-archive-file/ui/view-archive-file.component.ts) | 傳 `detail?.currentFileId ?? null` 和名稱。沒有檔案仍可進入頁籤，由[檢視器範本](../src/features/view-archive-file/ui/view-archive-file.component.html)顯示空狀態 |
| 子檔案 `children` | 前兩個條件都不成立時落入 `@else` 的 `<ng-content />` | 顯示由頁面宣告的另一個 `ArchiveCollectionComponent`，以目前 Archive 為父層 |

**修改風險**　第三個分支是兜底的 `@else`。若只新增第四個頁籤的字串和按鈕，卻漏了內容分支，按下新按鈕也會看到子清單。

### 為什麼還沒點子檔案，就可能看到清單請求

Angular 的內容投影（content projection）讓父元件宣告一段內容，指定它要交給哪個子元件，再由子元件用 `ng-content` 決定顯示位置。比較下列兩個位置。

1. [頁面範本](../src/pages/archive-detail/ui/archive-detail-page.component.html) 在 `widget-archive-detail` 標籤內直接宣告 `widget-archive-collection`，傳入 `{ type: 'PARENT', parentId: archiveId() }`。這份宣告沒有包在判斷頁籤的 `@if` 內。
2. [Widget 範本](../src/widgets/archive-detail/ui/archive-detail/archive-detail.component.html) 裡的 `@else` 決定何時顯示投影位置。它沒有控制父頁面何時建立清單實例。

**驗證範圍**　在記憶體中用這兩份原始範本和簡化的 Angular 元件重播，預設 `info` 時清單替身已建立並收到 `PARENT` 和 A，畫面尚未出現清單。切成 `children` 才出現，期間沒有再次建立清單。這個驗證只觀察內容投影，沒有連到後端。

把結果對回 [ArchiveCollectionComponent](../src/widgets/archive-collection/ui/archive-collection.component.ts)，主查詢沒有讀取 `activeSection`，也沒有依頁籤設定 `enabled`。因此不要把「第一次按子檔案」當成第一筆子清單請求的必要條件。若要改成首次點擊才載入，必須一併考慮建立時機、Query 啟用條件、切回頁籤時是否保留篩選與捲動位置。

### 從 A 換到 B 後要不要重設頁籤

同一條 `archive/:archiveId` 路由只換 ID 時，Angular 預設可重用現有頁面。`toSignal(paramMap...)` 保持參數更新，詳情 Query 與子清單範圍都會跟著改變。`activeSection` 沒有依賴 `archiveId`，也沒有在 ID 改變時主動重設。若 Widget 實例沿用，原先所在的頁籤就會保留。

例如你正在 A 的檔案內容頁籤，從頂欄搜尋結果導向 B。若仍使用同一個 Widget，即使 B 尚未取得資料，`activeSection()` 仍可為 `"content"`。載入期間範本先顯示等待訊息，成功後才恢復所選頁籤。此時若 B 沒檔案，看到的是空狀態。請先確認是否重用元件，再判斷保留頁籤是否符合需求。

## 共用資訊與寫入入口

### Concept 顯示、移除與新增

[ArchiveInfoComponent](../src/widgets/archive-detail/ui/archive-info/archive-info.component.ts) 接受必要輸入 `PostApiV1ArchiveId200ItemOutput`，以 `computed` 取 `conceptList`。看[資訊範本](../src/widgets/archive-detail/ui/archive-info/archive-info.component.html)時可追三個判斷。

- `track item.concept.id + ":" + item.type` 同時使用 Concept ID 和關聯類型。同一個 Concept 若以不同角色出現，可保有不同的列。若兩者都相同，應檢查來源是否傳回重複關聯。
- `item.type ?? "直接關聯"` 決定標籤文字。只有 `item.type === null` 才插入 [RemoveArchiveConceptComponent](../src/features/remove-archive-concept/ui/remove-archive-concept.component.ts)。沒有移除鍵時先看關聯類型。
- `metadata != null` 才顯示可展開的 JSON。`false`、`0` 都是合法且可顯示的值，改成一般真假判斷會把它們隱藏。

兩個詳情 Widget 都把 `this.archiveId` 交給 [injectArchiveConceptDialogs(archiveId: Signal<string>)](../src/widgets/archive-detail/lib/archive-concept-dialogs.ts)。這個函式取得 `DialogService`，回傳 `openConcept()` 與 `openPair()`。當使用者按下按鈕，內部的 `options(header)` 才讀取 `archiveId()`，把當時的字串放進 `inputValues`。

**設計推論**　保留 Signal 可以讓同一個 Widget 從 A 改顯示 B 後，下一次開窗讀到 B。已開啟的對話框收到的是當下的字串，不能假設它會跟著頁面換 ID。[直接關聯對話框](../src/features/add-archive-concept/ui/add-archive-concept-dialog.component.ts) 與 [Pair 對話框](../src/features/add-archive-concept-pair/ui/add-archive-concept-pair-dialog.component.ts) 都會用收到的 ID 觀察詳情。儲存後若資料尚未變更，還要追 [ArchiveSync](../src/entities/archive/sync/archive.sync.ts) 的失效通知。

### 刪除需要父層資訊

[面板的 onDelete()](../src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.ts) 傳 `archiveIdList: [this.archiveId()]` 和 `parent: this.parent()` 給 [DeleteArchiveDialogComponent](../src/features/delete-archive/ui/delete-archive-dialog.component.ts)。單筆讀取只靠 ID，刪除契約還要求 [parent](../src/shared/api/model/deleteApiV1ArchiveBodyParent.ts)，值可以是 `ROOT` 或帶有 `archiveId` 的 `ARCHIVE`。子清單查詢的 `PARENT` 是另一種型別，不能直接互換。

**待驗證的問題**　面板的 `parent` 為可選輸入，Explorer 有提供 `ROOT`，垃圾桶與 Concept 頁面沒有提供。對話框的 `canSubmit` 檢查 ID 數量和請求中狀態，未檢查父層。可在 `onDelete()` 和 `onConfirm()` 設中斷點核對值，停在 `mutate` 之前即可。僅憑這些檔案無法斷言後端如何處理缺少父層的請求，也不能直接替所有入口補上 `ROOT`。

## 維護與除錯

| 症狀 | 先看哪裡 | 如何追查 |
| --- | --- | --- |
| A 有卡片，側面板卻失敗 | [getById()](../src/entities/archive/api/archive.api.ts) 和 [單筆 Schema](../src/shared/api/generated-zod/model/default/postApiV1ArchiveId200Item.zod.ts) | 對照請求 ID、HTTP 狀態、`response[0]` 和 `detailQuery.error()`。空陣列、無效的檔案 UUID、缺少關聯清單分別確認 |
| 載入後沒有面板關閉鍵 | [面板範本](../src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.html) | 標題和關閉鍵都在成功分支。錯誤分支只有重試，另查外框是否提供關閉途徑 |
| 換頁籤時出現重複請求 | [詳情 Query](../src/entities/archive/query/archive.query.ts)、[子清單](../src/pages/archive-detail/ui/archive-detail-page.component.html)、[封面 Query](../src/entities/archive/query/archive-preview.query.ts) | 分開查 `/archive/id` 和 `/archive/query`，後者再依 `scope.parentId`、`pageSize` 與 `archiveType` 區分 |
| 子清單雙擊沒有開啟另一筆 | [完整頁面範本](../src/pages/archive-detail/ui/archive-detail-page.component.html) | 此處只傳 `scope`，沒有像 Explorer 一樣綁定 `archiveDoubleClick`。先確認頁面是否需要承接事件 |
| 更新失敗時還看得到舊標題 | [完整 Widget 範本](../src/widgets/archive-detail/ui/archive-detail/archive-detail.component.html) | 標題和頁尾依 `archive()` 決定，內容區先判斷 `detailQuery.isError()`。舊資料仍在時三處可能走不同分支 |
| 關閉刪除對話框後面板仍在 | [面板的 onDelete()](../src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.ts) | 對話框的 `dialogRef.close(...)` 和面板的 `closed.emit()` 分屬不同元件。此處沒有監聽對話框結果來清空頁面選取 |

### 測試與手動驗證如何分工

在專案根目錄執行以下指令。

```sh
npm test --workspace frontend -- --include=src/app/app.routes.spec.ts --include=src/pages/archive-trash/ui/archive-trash-page.component.spec.ts --include=src/features/view-archive-file/ui/view-archive-file.component.spec.ts
```

- [路由測試](../src/app/app.routes.spec.ts) 讓 `getArchive` 按請求 ID 回傳符合 API 型別的詳情。切換 A、B 時，除了檢查兩次請求的 ID 與順序，也檢查詳情標題是否從 Book A 更新為 Book B。
- [垃圾桶頁面測試](../src/pages/archive-trash/ui/archive-trash-page.component.spec.ts) 檢查兩種面板互斥。切換固定與覆蓋模式的案例用的是刪除紀錄，只能作為共用外框的參考。
- [檔案檢視器測試](../src/features/view-archive-file/ui/view-archive-file.component.spec.ts) 檢查更換檔案後的 URL、預覽錯誤與縮放實例重設。它沒有測試路由重用時要留在哪個頁籤。

在實際環境另試一次無寫入的流程。開啟 Network 並保留紀錄，從 Explorer 點一筆 Archive，再雙擊進入完整頁面。先留在基本資訊觀察請求，然後切到子檔案。把單筆 ID、子清單的 `parentId` 和封面查詢的 `parentId` 分別記下來，便能判斷看到的多筆請求是否真的在查相同資料。

## 閱讀順序與自我檢查

**建議順序**　先對照 [Explorer](../src/pages/explorer/ui/explorer-page.component.html) 和 [完整頁面](../src/pages/archive-detail/ui/archive-detail-page.component.html) 的範本，再看 [面板](../src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.ts) 與 [完整 Widget](../src/widgets/archive-detail/ui/archive-detail/archive-detail.component.ts) 的共同查詢。接著讀 [ArchiveApi](../src/entities/archive/api/archive.api.ts) → [資訊範本](../src/widgets/archive-detail/ui/archive-info/archive-info.component.html) → [完整 Widget 範本](../src/widgets/archive-detail/ui/archive-detail/archive-detail.component.html)，最後確認 [對話框入口](../src/widgets/archive-detail/lib/archive-concept-dialogs.ts) 何時取得 ID。

1. 關掉 Explorer 覆蓋面板再點另一筆，為什麼又是覆蓋模式？
2. `archiveDetail = this.detailQuery.data` 如果加上一對括號，可能出現什麼問題？
3. 200 回應是 `[]`，為什麼沒有顯示「尚未關聯 Concept」？
4. 為什麼沒點「子檔案」就可能看到 `PARENT` 的清單查詢？
5. 假設 B 的關聯對話框裡出現 A 的資料，你會依序檢查哪三個 ID？

<details>
<summary>展開參考答案與程式位置</summary>

1. [Explorer 範本](../src/pages/explorer/ui/explorer-page.component.html) 只清除 `openedArchiveId`。模式存在 [頁面自己的 detailPanelMode](../src/pages/explorer/ui/explorer-page.component.ts)，頁面仍在就能保留。
2. [詳情元件](../src/widgets/archive-detail/ui/archive-detail/archive-detail.component.ts) 需要持續讀到更新。直接呼叫會取得欄位初始化當下的值，可能是 `undefined`，原本範本呼叫 `archiveDetail()` 的方式也不再成立。
3. [ArchiveApi.getById()](../src/entities/archive/api/archive.api.ts) 必須先成功解析第一筆。只有合法詳情內的 `conceptList: []` 才會走進[資訊區的空清單分支](../src/widgets/archive-detail/ui/archive-info/archive-info.component.html)。
4. [父頁面](../src/pages/archive-detail/ui/archive-detail-page.component.html) 已建立清單。[子元件的 ng-content](../src/widgets/archive-detail/ui/archive-detail/archive-detail.component.html) 決定顯示位置，沒有延後父層的宣告。
5. 先查[父層傳給 Widget 的 archiveId](../src/pages/archive-detail/ui/archive-detail-page.component.html)，再看 [options() 產生的 inputValues.archiveId](../src/widgets/archive-detail/lib/archive-concept-dialogs.ts)，最後核對[對話框的查詢 ID](../src/features/add-archive-concept/ui/add-archive-concept-dialog.component.ts)及 [archiveDetailQueryKey](../src/entities/archive/query/archive.key.ts)。

</details>

### 小型練習

假設希望使用者在 A 選了「子檔案」後，切到 B 一律從「基本資訊」開始，但 A 因 SSE 重新取得資料時要保留原頁籤。試著把 `activeSection` 設計成可手動選擇、只在 Archive ID 改變時重設的狀態。可參考第 03 章清單頁碼的 `linkedSignal`。

驗收時，依序在同一筆資料切換頁籤、重新查詢該筆資料，再從 A 換成 B。先寫下每次操作後應保留的頁籤，確認重設來源應選 ID 還是整份詳情資料。
