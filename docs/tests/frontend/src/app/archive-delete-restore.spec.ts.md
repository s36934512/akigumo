# frontend/src/app/archive-delete-restore.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 12

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { MessageService } from "@openng/optimus-ui/api";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { ArchiveQuery } from "#app/entities/archive"; // frontend/src/entities/archive/index.ts
import { DeleteArchiveDialogComponent } from "#app/features/delete-archive"; // frontend/src/features/delete-archive/index.ts
import { ArchiveTrashPageComponent } from "#app/pages/archive-trash"; // frontend/src/pages/archive-trash/index.ts
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { ArchiveCollectionComponent } from "#app/widgets/archive-collection"; // frontend/src/widgets/archive-collection/index.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 4ea14e2fab39b1c943ce835ab913d63243e4838133eb52e65903f8b2f30768e5 -->

<a id="case-29464b69d7fd2fb9949d45c522e8011ec54421820630cc807ab1503d967cd867"></a>

## moves a deleted item to trash, keeps failed restore visible and refreshes both views after retry

待分析 · frontend/src/app/archive-delete-restore.spec.ts#L90 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "panel",
    "line": 153,
    "value": "widget-archive-deletion-detail-panel"
  },
  {
    "name": "item",
    "line": 20,
    "value": {
      "archive": {
        "id": "11111111-1111-4111-8111-111111111111",
        "name": "Book",
        "type": "FILE_CONTAINER",
        "status": "ACTIVE",
        "createdAt": "2026-01-01T00:00:00Z",
        "updatedAt": "2026-01-01T00:00:00Z",
        "publishedDate": null,
        "deletedAt": null,
        "description": null
      },
      "currentFileId": "11111111-1111-4111-8111-111111111111",
      "conceptList": []
    }
  },
  {
    "name": "deletion",
    "line": 35,
    "value": {
      "id": "22222222-2222-4222-8222-222222222222",
      "parent": {
        "type": "ROOT"
      },
      "deletedAt": "2026-01-02T00:00:00Z",
      "selectedArchiveList": [
        {
          "archive": {
            "id": "11111111-1111-4111-8111-111111111111",
            "name": "Book",
            "type": "FILE_CONTAINER",
            "status": "ACTIVE",
            "createdAt": "2026-01-01T00:00:00Z",
            "updatedAt": "2026-01-01T00:00:00Z",
            "publishedDate": null,
            "deletedAt": null,
            "description": null
          },
          "currentFileId": "11111111-1111-4111-8111-111111111111",
          "conceptList": []
        }
      ],
      "affectedArchiveCount": 1
    }
  },
  {
    "name": "archiveId",
    "line": 14,
    "value": "11111111-1111-4111-8111-111111111111"
  },
  {
    "name": "parent",
    "line": 16,
    "value": {
      "type": "ROOT"
    }
  },
  {
    "name": "deletionId",
    "line": 15,
    "value": "22222222-2222-4222-8222-222222222222"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L18、L14、L16、L15

### Mock 設定

```ts
// L95
vi.fn()
// L150
api.postApiV1ArchiveRestore.mockRejectedValueOnce(new Error("offline"))
// L43
vi.fn(async () => [item])
// L44
vi.fn(async () => ({
            type: "LIST_ARCHIVE",
            data: {
                archiveList: deleted
                    ? []
                    : [
                          {
                              ...item,
                              placement: {
                                  parent,
                                  position: "1",
                                  deletionId: null,
                                  deletedAt: null,
                              },
                          },
                      ],
                pagination: {
                    total: deleted ? 0 : 1,
                    pageSize: 30,
                    nextCursor: null,
                    previousCursor: null,
                    hasNextPage: false,
                    hasPreviousPage: false,
                },
            },
        }))
// L70
vi.fn(async () => ({
            type: "TRASH",
            deletionList: deleted ? [deletion] : [],
            pagination: {
                page: 1,
                pageSize: 30,
                total: deleted ? 1 : 0,
                totalPage: deleted ? 1 : 0,
                hasNextPage: false,
            },
        }))
// L81
vi.fn(async () => {
            deleted = true;
        })
// L84
vi.fn(async () => {
            deleted = false;
        })
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L121
expect(listHost.querySelector("article img")?.getAttribute("alt")).toBe(
            "Book",
        )
// L124
expect(trashHost.textContent).toContain("回收桶是空的")
// L136
expect(close).toHaveBeenCalledExactlyOnceWith({ deleted: true })
// L137
expect(listHost.textContent).toContain("目前沒有 Archive")
// L138
expect(trashHost.querySelector("article")?.textContent).toContain(
            "Book",
        )
// L142
expect(api.deleteApiV1Archive).toHaveBeenCalledExactlyOnceWith({
        parent,
        archiveIdList: [archiveId],
    })
// L146
expect(client.getQueryState(detail.queryKey)?.isInvalidated).toBe(true)
// L147
expect(api.postApiV1ArchiveId).toHaveBeenCalledOnce()
// L158
expect(trashHost.querySelector(panel)?.textContent).toContain(deletionId)
// L161
expect(api.postApiV1ArchiveRestore).toHaveBeenCalledExactlyOnceWith([
            { deletionId },
        ])
// L164
expect(client.isMutating()).toBe(0)
// L165
expect(restore.disabled).toBe(false)
// L166
expect(trashHost.querySelector(panel)).not.toBeNull()
// L168
expect(api.postApiV1ArchiveTrashQuery).toHaveBeenCalledTimes(2)
// L169
expect(api.postApiV1ArchiveQuery).toHaveBeenCalledTimes(2)
// L173
expect(trashHost.querySelector(panel)).toBeNull()
// L174
expect(trashHost.textContent).toContain("回收桶是空的")
// L175
expect(listHost.querySelector("article img")?.getAttribute("alt")).toBe(
            "Book",
        )
// L179
expect(api.postApiV1ArchiveRestore).toHaveBeenCalledTimes(2)
// L180
expect(api.postApiV1ArchiveTrashQuery).toHaveBeenCalledTimes(3)
// L181
expect(api.postApiV1ArchiveQuery).toHaveBeenCalledTimes(3)
// L182
expect(client.getQueryState(["statistics"])?.isInvalidated).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L91　無法靜態確認 api 的值

```ts
createArchiveServer()
```

- L92　無法靜態確認 client 的值

```ts
new QueryClient({
        defaultOptions: { queries: { retry: false } },
    })
```

- L95　無法靜態確認 close 的值

```ts
vi.fn()
```

- L106　無法靜態確認 detail 的值

```ts
TestBed.inject(ArchiveQuery).detail(archiveId)
```

- L109　無法靜態確認 collection 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L111　無法靜態確認 trash 的值

```ts
TestBed.createComponent(ArchiveTrashPageComponent)
```

- L112　無法靜態確認 listHost 的值

```ts
collection.nativeElement
```

- L113　無法靜態確認 trashHost 的值

```ts
trash.nativeElement
```

- L127　無法靜態確認 dialog 的值

```ts
TestBed.createComponent(DeleteArchiveDialogComponent)
```

- L131　無法靜態確認 dialogHost 的值

```ts
dialog.nativeElement
```

- L154　無法靜態確認 restore 的值

```ts
trashHost.querySelector<HTMLButtonElement>(
        `${panel} footer button:last-child`,
    )
```

- L19　可變測資

```ts
deleted = false
```
