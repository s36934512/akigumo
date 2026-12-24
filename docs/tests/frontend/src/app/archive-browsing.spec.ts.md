# frontend/src/app/archive-browsing.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　5 / 0 / 5 / 0 / 61

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { OverlayContainer } from "@angular/cdk/overlay";
import { Component, inject, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { archiveQueryKey } from "#app/entities/archive"; // frontend/src/entities/archive/index.ts
import { SortArchiveComponent } from "#app/features/sort-archive"; // frontend/src/features/sort-archive/index.ts
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import type { PostApiV1ArchiveQueryBody } from "#app/shared/api/model"; // frontend/src/shared/api/model/index.ts
import { SelectionStore } from "#app/shared/model/selection-store"; // frontend/src/shared/model/selection-store/index.ts
import { ArchiveCollectionComponent } from "#app/widgets/archive-collection"; // frontend/src/widgets/archive-collection/index.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash b65fa0843cd4f6cfc3f7401acd94628fb97ea0e413fa0c963670ba4b24124167 -->

<a id="case-7885401ef67963a5e309207ffc7942b024969789926bf5b3bfd24d73ba388dfd"></a>

## syncs a live preview with the cover, preserves the selected archive across reorder and falls back after removal

待分析 · frontend/src/app/archive-browsing.spec.ts#L135 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "secondId",
    "line": 16,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "thirdId",
    "line": 17,
    "value": "00000000-0000-4000-8000-000000000003"
  },
  {
    "name": "parentId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000005"
  },
  {
    "name": "replacementId",
    "line": 18,
    "value": "00000000-0000-4000-8000-000000000004"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L21、L15、L16、L17、L85、L46、L19、L18、L68

### Mock 設定

```ts
// L89
vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    )
// L92
vi.fn(async () => {
        const { archive, currentFileId } = coverItem();
        return {
            custom: false,
            coverList: [
                {
                    containerId: archive.id,
                    fileId: currentFileId,
                    name: archive.name,
                },
            ],
        };
    })
// L81
vi.fn()
// L82
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L161
expect(cover()).toBe(`/api/v1/raw/${firstId}`)
// L164
expect(request).toHaveBeenCalledTimes(1)
// L165
expect(getCover).toHaveBeenCalledTimes(1)
// L176
expect(preview()).toBe(`/api/v1/raw/${firstId}`)
// L177
expect(request).toHaveBeenCalledTimes(3)
// L182
expect(event.defaultPrevented).toBe(true)
// L183
expect(preview()).toBe(`/api/v1/raw/${id}`)
// L189
expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
        null,
        null,
        "next",
    ])
// L194
expect(cover()).toBe(`/api/v1/raw/${firstId}`)
// L204
expect(cover()).toBe(`/api/v1/raw/${secondId}`)
// L205
expect(preview()).toBe(`/api/v1/raw/${replacementId}`)
// L206
expect(overlay.textContent).toContain(`Book ${thirdId}`)
// L211
expect(cover()).toBe(`/api/v1/raw/${firstId}`)
// L212
expect(preview()).toBe(cover())
// L215
expect(overlay.querySelector("entity-archive-preview")).toBeNull()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L136　可變測資

```ts
fileList = [
        createItem(firstId),
        createItem(secondId),
        createItem(thirdId),
    ]
```

- L142　無法靜態確認 { fixture, host, overlay, request, getCover, refresh, check } 的值

```ts
renderBrowser(
            ({ query }) => {
                if (query.scope.type === "ROOT")
                    return createPage([createItem(parentId, null)]);
                // 兩頁邊界刻意重疊。預載完成後仍要等使用者滾動才切換，目前項目應以 ID 定位。
                if (query.cursor === "next")
                    return createPage(fileList.slice(1), null, "previous");
                return createPage(
                    fileList.slice(0, 2),
                    fileList.length > 2 ? "next" : null,
                );
            },
            () => fileList[0],
        )
```

- L162　無法靜態確認 article 的值

```ts
host.querySelector("article")
```

- L180　無法靜態確認 event 的值

```ts
new WheelEvent("wheel", { deltaY, cancelable: true })
```

- L89　無法靜態確認 request 的值

```ts
vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    )
```

- L92　無法靜態確認 getCover 的值

```ts
vi.fn(async () => {
        const { archive, currentFileId } = coverItem();
        return {
            custom: false,
            coverList: [
                {
                    containerId: archive.id,
                    fileId: currentFileId,
                    name: archive.name,
                },
            ],
        };
    })
```

- L93　無法靜態確認 { archive, currentFileId } 的值

```ts
coverItem()
```

- L105　無法靜態確認 client 的值

```ts
new QueryClient({
        defaultOptions: { queries: { retry: false } },
    })
```

- L120　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(BrowserHost)
```

- L121　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L122　無法靜態確認 overlay 的值

```ts
TestBed.inject(OverlayContainer).getContainerElement()
```

<!-- sourceHash 924633d0b8fea67e993b61d208f625abd2e2a363b3e0500e0863faee7254243a -->

<a id="case-6adb4074fbc40076f2e19066f487a67e747dcf4e4fe4793983d4a5902524133f"></a>

## keeps the grid image-only and releases players on overlay navigation and close

待分析 · frontend/src/app/archive-browsing.spec.ts#L218 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "secondId",
    "line": 16,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "thirdId",
    "line": 17,
    "value": "00000000-0000-4000-8000-000000000003"
  },
  {
    "name": "replacementId",
    "line": 18,
    "value": "00000000-0000-4000-8000-000000000004"
  },
  {
    "name": "parentId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000005"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L21、L15、L16、L17、L18、L19、L85、L46、L68

### Mock 設定

```ts
// L236
vi
        .spyOn(HTMLMediaElement.prototype, "canPlayType")
        .mockReturnValue("probably")
// L236
vi
        .spyOn(HTMLMediaElement.prototype, "canPlayType")
// L239
vi
        .spyOn(HTMLMediaElement.prototype, "pause")
        .mockImplementation(() => {})
// L239
vi
        .spyOn(HTMLMediaElement.prototype, "pause")
// L242
vi
        .spyOn(HTMLMediaElement.prototype, "load")
        .mockImplementation(() => {})
// L242
vi
        .spyOn(HTMLMediaElement.prototype, "load")
// L312
vi.restoreAllMocks()
// L89
vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    )
// L92
vi.fn(async () => {
        const { archive, currentFileId } = coverItem();
        return {
            custom: false,
            coverList: [
                {
                    containerId: archive.id,
                    fileId: currentFileId,
                    name: archive.name,
                },
            ],
        };
    })
// L81
vi.fn()
// L82
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L251
expect(host.querySelectorAll("article")).toHaveLength(
                fileList.length,
            )
// L255
expect(host.querySelectorAll("article img")).toHaveLength(1)
// L256
expect(host.querySelector("video, model-viewer")).toBeNull()
// L257
expect(playType).not.toHaveBeenCalled()
// L273
expect(overlay.querySelector("img")).toBeTruthy()
// L275
expect(move(1)).toBe(true)
// L277
expect(video()?.getAttribute("src")).toBe(
                `/api/v1/raw/${secondId}`,
            )
// L284
expect(fixture.componentInstance.store.selectedIdSet().size).toBe(0)
// L287
expect(video()?.getAttribute("src")).toBe(`/api/v1/raw/${thirdId}`)
// L289
expect(firstVideo.hasAttribute("src")).toBe(false)
// L290
expect(pause).toHaveBeenCalledOnce()
// L291
expect(load).toHaveBeenCalledOnce()
// L294
expect(overlay.textContent).toContain("請下載原始檔案")
// L296
expect(overlay.querySelector("img, video, model-viewer")).toBeNull()
// L297
expect(overlay.querySelector("a")?.getAttribute("href")).toBe(
            `/api/v1/download/${replacementId}`,
        )
// L301
expect(video()).toBeTruthy()
// L305
expect(video()).toBeNull()
// L306
expect(lastVideo.hasAttribute("src")).toBe(false)
// L307
expect(pause).toHaveBeenCalledTimes(3)
// L308
expect(load).toHaveBeenCalledTimes(3)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L229　無法靜態確認 fileList 的值

```ts
[
        createMediaItem(firstId, "image/webp", "webp"),
        createMediaItem(secondId, "video/mp4", "mp4"),
        createMediaItem(thirdId, "video/webm", "webm"),
        createMediaItem(replacementId, "application/pdf", "pdf"),
        createMediaItem(parentId, "model/gltf-binary", "glb"),
    ]
```

- L236　無法靜態確認 playType 的值

```ts
vi
        .spyOn(HTMLMediaElement.prototype, "canPlayType")
        .mockReturnValue("probably")
```

- L239　無法靜態確認 pause 的值

```ts
vi
        .spyOn(HTMLMediaElement.prototype, "pause")
        .mockImplementation(() => {})
```

- L242　無法靜態確認 load 的值

```ts
vi
        .spyOn(HTMLMediaElement.prototype, "load")
        .mockImplementation(() => {})
```

- L245　無法靜態確認 { fixture, host, overlay, check } 的值

```ts
renderBrowser(() =>
        createPage(fileList),
    )
```

- L258　無法靜態確認 article 的值

```ts
host.querySelector("article")
```

- L268　無法靜態確認 event 的值

```ts
new WheelEvent("wheel", { deltaY, cancelable: true })
```

- L281　無法靜態確認 firstVideo 的值

```ts
video()
```

- L302　無法靜態確認 lastVideo 的值

```ts
video()
```

- L89　無法靜態確認 request 的值

```ts
vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    )
```

- L92　無法靜態確認 getCover 的值

```ts
vi.fn(async () => {
        const { archive, currentFileId } = coverItem();
        return {
            custom: false,
            coverList: [
                {
                    containerId: archive.id,
                    fileId: currentFileId,
                    name: archive.name,
                },
            ],
        };
    })
```

- L93　無法靜態確認 { archive, currentFileId } 的值

```ts
coverItem()
```

- L105　無法靜態確認 client 的值

```ts
new QueryClient({
        defaultOptions: { queries: { retry: false } },
    })
```

- L120　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(BrowserHost)
```

- L121　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L122　無法靜態確認 overlay 的值

```ts
TestBed.inject(OverlayContainer).getContainerElement()
```

<!-- sourceHash fba2814975a61d088899380622723c6f7ddbe4e985172d36665d5b7d4fdfb74c -->

<a id="case-da67218b5bf8fe0884e0aa942a36ad7119264c3198e4f63e1e7fcb316a2de2a1"></a>

## tracks multi-selection by id through list refresh and blocks double and middle clicks while selecting

待分析 · frontend/src/app/archive-browsing.spec.ts#L316 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "secondId",
    "line": 16,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "thirdId",
    "line": 17,
    "value": "00000000-0000-4000-8000-000000000003"
  },
  {
    "name": "replacementId",
    "line": 18,
    "value": "00000000-0000-4000-8000-000000000004"
  },
  {
    "name": "parentId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000005"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L21、L15、L16、L17、L85、L46、L18、L19、L68

### Mock 設定

```ts
// L89
vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    )
// L92
vi.fn(async () => {
        const { archive, currentFileId } = coverItem();
        return {
            custom: false,
            coverList: [
                {
                    containerId: archive.id,
                    fileId: currentFileId,
                    name: archive.name,
                },
            ],
        };
    })
// L81
vi.fn()
// L82
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L330
expect(cards()).toHaveLength(3)
// L334
expect(store.selectedIdList()).toEqual([firstId, thirdId])
// L335
expect(selected()).toEqual([true, false, true])
// L343
expect(selected()).toEqual([false, true, true])
// L351
expect(navigate).not.toHaveBeenCalled()
// L352
expect(middle).not.toHaveBeenCalled()
// L355
expect(store.singleSelectedId()).toBe(thirdId)
// L359
expect(selected()).toEqual([false, false, false])
// L361
expect(navigate).toHaveBeenCalledExactlyOnceWith(thirdId)
// L362
expect(middle).toHaveBeenCalledExactlyOnceWith(thirdId)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L317　可變測資

```ts
itemList = [
        createItem(firstId),
        createItem(secondId),
        createItem(thirdId),
    ]
```

- L322　無法靜態確認 { fixture, host, check, refresh } 的值

```ts
renderBrowser(() =>
        createPage(itemList),
    )
```

- L325　無法靜態確認 { selecting, store, navigate, middle } 的值

```ts
fixture.componentInstance
```

- L89　無法靜態確認 request 的值

```ts
vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    )
```

- L92　無法靜態確認 getCover 的值

```ts
vi.fn(async () => {
        const { archive, currentFileId } = coverItem();
        return {
            custom: false,
            coverList: [
                {
                    containerId: archive.id,
                    fileId: currentFileId,
                    name: archive.name,
                },
            ],
        };
    })
```

- L93　無法靜態確認 { archive, currentFileId } 的值

```ts
coverItem()
```

- L105　無法靜態確認 client 的值

```ts
new QueryClient({
        defaultOptions: { queries: { retry: false } },
    })
```

- L120　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(BrowserHost)
```

- L121　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L122　無法靜態確認 overlay 的值

```ts
TestBed.inject(OverlayContainer).getContainerElement()
```

<!-- sourceHash c5ff55a6baa0b2e7ef766484c957a336fb62894aa25fea130c90bfbee21af06d -->

<a id="case-415a7b724e09898227258970cd19ce805712e51138cd6a344e2daad8cc9dd7c8"></a>

## reorders only the view while preserving the cover, open preview and structural cursors

待分析 · frontend/src/app/archive-browsing.spec.ts#L365 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "parentId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000005"
  },
  {
    "name": "thirdId",
    "line": 17,
    "value": "00000000-0000-4000-8000-000000000003"
  },
  {
    "name": "secondId",
    "line": 16,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "firstId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000001"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L21、L19、L17、L85、L46、L16、L15、L68

### Mock 設定

```ts
// L89
vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    )
// L92
vi.fn(async () => {
        const { archive, currentFileId } = coverItem();
        return {
            custom: false,
            coverList: [
                {
                    containerId: archive.id,
                    fileId: currentFileId,
                    name: archive.name,
                },
            ],
        };
    })
// L81
vi.fn()
// L82
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L392
expect(host.querySelector("article img")?.getAttribute("src")).toBe(
            `/api/v1/raw/${firstId}`,
        )
// L399
expect(preview()).toBe(`/api/v1/raw/${firstId}`)
// L401
expect(preview()).toBe(`/api/v1/raw/${secondId}`)
// L411
expect(request.mock.calls.at(-1)?.[0].query.sort).toEqual(sort)
// L412
expect(
                    host.querySelectorAll("article")[
                        sort[0].field === "name" ? 1 : 0
                    ],
                ).toBe(article)
// L417
expect(article.querySelector("img")?.getAttribute("src")).toBe(
                    `/api/v1/raw/${firstId}`,
                )
// L420
expect(preview()).toBe(`/api/v1/raw/${secondId}`)
// L425
expect(preview()).toBe(`/api/v1/raw/${firstId}`)
// L426
expect(getCover).toHaveBeenCalledTimes(1)
// L427
expect(
        request.mock.calls
            .filter(([{ query }]) => query.scope.type === "PARENT")
            .map(([{ query }]) => [query.sort, query.cursor]),
    ).toEqual([
        [undefined, null],
        [undefined, "structural"],
    ])
// L435
expect(
        request.mock.calls
            .filter(([{ query }]) => query.scope.type === "ROOT")
            .every(([{ query }]) => query.cursor === null),
    ).toBe(true)
// L440
expect([parent.placement.position, file.placement.position]).toEqual([
        "1",
        "2",
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L366　無法靜態確認 parent 的值

```ts
createItem(parentId, null)
```

- L367　無法靜態確認 file 的值

```ts
createItem(thirdId)
```

- L369　無法靜態確認 { fixture, host, overlay, request, getCover, check } 的值

```ts
renderBrowser(
        ({ query }) => {
            if (query.scope.type === "ROOT") {
                return createPage(
                    query.sort?.[0].field === "name"
                        ? [file, parent]
                        : [parent, file],
                );
            }
            if (query.cursor === "structural")
                return createPage([createItem(secondId)], null, "back");
            return createPage([createItem(firstId)], "structural");
        },
    )
```

- L384　無法靜態確認 sortControl 的值

```ts
fixture.debugElement
        .query(By.directive(SortArchiveComponent))
        .injector.get(SortArchiveComponent)
```

- L396　無法靜態確認 article 的值

```ts
host.querySelector("article")
```

- L404　無法靜態確認 sortList 的值

```ts
[
            { field: "name", direction },
            { field: "updatedAt", direction: "asc" },
        ] as const
```

- L89　無法靜態確認 request 的值

```ts
vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    )
```

- L92　無法靜態確認 getCover 的值

```ts
vi.fn(async () => {
        const { archive, currentFileId } = coverItem();
        return {
            custom: false,
            coverList: [
                {
                    containerId: archive.id,
                    fileId: currentFileId,
                    name: archive.name,
                },
            ],
        };
    })
```

- L93　無法靜態確認 { archive, currentFileId } 的值

```ts
coverItem()
```

- L105　無法靜態確認 client 的值

```ts
new QueryClient({
        defaultOptions: { queries: { retry: false } },
    })
```

- L120　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(BrowserHost)
```

- L121　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L122　無法靜態確認 overlay 的值

```ts
TestBed.inject(OverlayContainer).getContainerElement()
```

<!-- sourceHash 01d4d7b86d6ba5d0d54b8c3ce3bde1692dabd4b13a16222055d285423b49a47e -->

<a id="case-bddc56cab4d6a0756519f637a794a5bf52693830435353e36c69edab4279e1ba"></a>

## shares collection selection, Space, arrows and right-click with the existing preview

待分析 · frontend/src/app/archive-browsing.spec.ts#L446 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "idList",
    "line": 447,
    "value": [
      "00000000-0000-4000-8000-000000000001",
      "00000000-0000-4000-8000-000000000002",
      "00000000-0000-4000-8000-000000000003"
    ]
  },
  {
    "name": "firstId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "secondId",
    "line": 16,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "thirdId",
    "line": 17,
    "value": "00000000-0000-4000-8000-000000000003"
  },
  {
    "name": "parentId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000005"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L15、L16、L17、L85、L46、L21、L68、L19

### Mock 設定

```ts
// L89
vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    )
// L92
vi.fn(async () => {
        const { archive, currentFileId } = coverItem();
        return {
            custom: false,
            coverList: [
                {
                    containerId: archive.id,
                    fileId: currentFileId,
                    name: archive.name,
                },
            ],
        };
    })
// L81
vi.fn()
// L82
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L451
expect(host.querySelectorAll("article")).toHaveLength(3)
// L466
expect(store.selectedIdList()).toEqual([firstId])
// L468
expect(store.selectedIdList()).toEqual(idList)
// L470
expect(store.selectedIdList()).toEqual([firstId, thirdId])
// L472
expect(store.selectedIdList()).toEqual(idList)
// L474
expect(store.hasSelection()).toBe(false)
// L477
expect(overlay.textContent).toContain(firstId)
// L479
expect(press("ArrowRight")).toBe(true)
// L480
expect(overlay.textContent).toContain(secondId)
// L482
expect(overlay.textContent).toContain(firstId)
// L486
expect(right.defaultPrevented).toBe(true)
// L487
expect(overlay.querySelector("entity-archive-preview")).toBeNull()
// L488
expect(store.selectedIdList()).toEqual([firstId])
// L491
expect(overlay.querySelector("entity-archive-preview")).toBeNull()
// L493
expect(store.hasSelection()).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L448　無法靜態確認 { fixture, host, overlay, check } 的值

```ts
renderBrowser(() =>
        createPage(idList.map((id) => createItem(id))),
    )
```

- L452　無法靜態確認 store 的值

```ts
fixture.componentInstance.store
```

- L460　無法靜態確認 event 的值

```ts
new KeyboardEvent("keydown", { key, ...init, cancelable: true })
```

- L483　無法靜態確認 right 的值

```ts
new MouseEvent("contextmenu", { button: 2, bubbles: true, cancelable: true })
```

- L89　無法靜態確認 request 的值

```ts
vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    )
```

- L92　無法靜態確認 getCover 的值

```ts
vi.fn(async () => {
        const { archive, currentFileId } = coverItem();
        return {
            custom: false,
            coverList: [
                {
                    containerId: archive.id,
                    fileId: currentFileId,
                    name: archive.name,
                },
            ],
        };
    })
```

- L93　無法靜態確認 { archive, currentFileId } 的值

```ts
coverItem()
```

- L105　無法靜態確認 client 的值

```ts
new QueryClient({
        defaultOptions: { queries: { retry: false } },
    })
```

- L120　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(BrowserHost)
```

- L121　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L122　無法靜態確認 overlay 的值

```ts
TestBed.inject(OverlayContainer).getContainerElement()
```
