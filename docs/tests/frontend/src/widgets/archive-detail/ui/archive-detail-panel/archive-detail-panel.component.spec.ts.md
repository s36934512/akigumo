# frontend/src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　6 / 0 / 6 / 0 / 52

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { MessageService } from "@openng/optimus-ui/api";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { getArchiveIconPath } from "#app/entities/archive"; // frontend/src/entities/archive/index.ts
import { AddArchiveConceptDialogComponent } from "#app/features/add-archive-concept"; // frontend/src/features/add-archive-concept/index.ts
import { AddArchiveConceptPairDialogComponent } from "#app/features/add-archive-concept-pair"; // frontend/src/features/add-archive-concept-pair/index.ts
import { DeleteArchiveDialogComponent } from "#app/features/delete-archive"; // frontend/src/features/delete-archive/index.ts
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { ArchiveDetailPanelComponent } from "./archive-detail-panel.component"; // frontend/src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash c7842e2365ecd0fb90646f7a1650fbe7e46903496ca6bcab9d26c421ff02dfb0 -->

<a id="case-794a965d2347b97f084f9d6cbad30f0797b6946deb9516b98fe0f41213b819c3"></a>

## requires an explicit placement even when the parents query finds ROOT and an Archive

待分析 · frontend/src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.spec.ts#L108 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "date",
    "line": 16,
    "value": "2026-01-01T00:00:00Z"
  },
  {
    "name": "concept",
    "line": 17,
    "value": {
      "id": "tag",
      "name": "Genre",
      "description": null,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  },
  {
    "name": "series",
    "line": 101,
    "value": {
      "type": "ARCHIVE",
      "archiveId": "11111111-1111-4111-8111-111111111111",
      "name": "Series A",
      "archiveType": "SERIES"
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L51、L15、L101

### Mock 設定

```ts
// L111
request.mockResolvedValue([createDetail("a")])
// L112
requestParents.mockResolvedValue({
        parentList: [{ type: "ROOT" }, series],
    })
// L52
vi.fn()
// L53
vi.fn().mockResolvedValue({ parentList: [] })
// L53
vi.fn()
// L54
vi.fn()
// L55
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L117
expect(host.querySelectorAll("nav a")).toHaveLength(2)
// L119
expect(host.textContent).not.toContain("刪除")
// L120
expect(host.querySelector("feature-reorder-archive")).toBeNull()
// L122
expect(open).toHaveBeenCalledExactlyOnceWith(
        AddArchiveConceptDialogComponent,
        expect.objectContaining({ inputValues: { archiveId: "a" } }),
    )
// L130
expect(open).toHaveBeenLastCalledWith(
        DeleteArchiveDialogComponent,
        expect.objectContaining({
            inputValues: { parent: { type: "ROOT" }, archiveIdList: ["a"] },
        }),
    )
// L138
expect(host.textContent).not.toContain("刪除")
// L139
expect(request).toHaveBeenCalledExactlyOnceWith({ archiveId: "a" })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L110　無法靜態確認 { fixture, host, request, requestParents, click, open } 的值

```ts
renderPanel()
```

- L52　無法靜態確認 request 的值

```ts
vi.fn()
```

- L53　無法靜態確認 requestParents 的值

```ts
vi.fn().mockResolvedValue({ parentList: [] })
```

- L54　無法靜態確認 open 的值

```ts
vi.fn()
```

- L55　無法靜態確認 closed 的值

```ts
vi.fn()
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveDetailPanelComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim() === label ||
                item.getAttribute("aria-label") === label,
        )
```

<!-- sourceHash 9159c649b5938bdde110f6bb155bdcd6793b07f216f49f708e3e034bcff11d82 -->

<a id="case-6e230ec24cf9935acffdaf40237b482fff6e43c1c1410f05e838d49d34ca67e8"></a>

## shows ROOT and direct Archive links with their own icons and navigates to each parent

待分析 · frontend/src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.spec.ts#L142 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "date",
    "line": 16,
    "value": "2026-01-01T00:00:00Z"
  },
  {
    "name": "concept",
    "line": 17,
    "value": {
      "id": "tag",
      "name": "Genre",
      "description": null,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  },
  {
    "name": "series",
    "line": 101,
    "value": {
      "type": "ARCHIVE",
      "archiveId": "11111111-1111-4111-8111-111111111111",
      "name": "Series A",
      "archiveType": "SERIES"
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L51、L15、L101

### Mock 設定

```ts
// L144
request.mockResolvedValue([createDetail("a")])
// L145
requestParents.mockResolvedValue({
        parentList: [{ type: "ROOT" }, series],
    })
// L52
vi.fn()
// L53
vi.fn().mockResolvedValue({ parentList: [] })
// L53
vi.fn()
// L54
vi.fn()
// L55
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L153
expect(links()).toHaveLength(2)
// L155
expect(requestParents).toHaveBeenCalledExactlyOnceWith({ archiveId: "a" })
// L157
expect(rootLink.textContent?.trim()).toBe("ROOT")
// L158
expect(rootLink.querySelector(".pi-home")).not.toBeNull()
// L159
expect(seriesLink.textContent).toContain(series.name)
// L160
expect(seriesLink.textContent).toContain(series.archiveType)
// L161
expect(seriesLink.querySelector("path")?.getAttribute("d")).toBe(
        getArchiveIconPath("SERIES"),
    )
// L166
expect(router.url).toBe(`/archive/${series.archiveId}`)
// L169
expect(router.url).toBe("/explorer")
// L170
expect(closed).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L143　無法靜態確認 { fixture, host, request, requestParents, closed } 的值

```ts
renderPanel()
```

- L148　無法靜態確認 router 的值

```ts
TestBed.inject(Router)
```

- L156　無法靜態確認 [rootLink, seriesLink] 的值

```ts
links()
```

- L52　無法靜態確認 request 的值

```ts
vi.fn()
```

- L53　無法靜態確認 requestParents 的值

```ts
vi.fn().mockResolvedValue({ parentList: [] })
```

- L54　無法靜態確認 open 的值

```ts
vi.fn()
```

- L55　無法靜態確認 closed 的值

```ts
vi.fn()
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveDetailPanelComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim() === label ||
                item.getAttribute("aria-label") === label,
        )
```

<!-- sourceHash 75dbf5ea111626c32913ae39281ed79c26d89ffe98695faaa2f6bbc67a6612dd -->

<a id="case-c61ac2e4530825737e0390e817f45561d907515f0c9e22f018cc1d032797e7ea"></a>

## keeps details visible while parents load, fail and retry to an empty list

待分析 · frontend/src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.spec.ts#L173 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "date",
    "line": 16,
    "value": "2026-01-01T00:00:00Z"
  },
  {
    "name": "concept",
    "line": 17,
    "value": {
      "id": "tag",
      "name": "Genre",
      "description": null,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L51、L15

### Mock 設定

```ts
// L175
request.mockResolvedValue([createDetail("a")])
// L177
requestParents.mockReturnValueOnce(
        new Promise((_, reject) => {
            rejectRequest = reject;
        }),
    )
// L52
vi.fn()
// L53
vi.fn().mockResolvedValue({ parentList: [] })
// L53
vi.fn()
// L54
vi.fn()
// L55
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L185
expect(host.querySelector("h2")?.textContent).toContain("Book a")
// L186
expect(host.querySelector("nav")?.textContent).toContain(message)
// L194
expect(requestParents).toHaveBeenCalledTimes(2)
// L195
expect(request).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L174　無法靜態確認 { fixture, host, request, requestParents, click } 的值

```ts
renderPanel()
```

- L52　無法靜態確認 request 的值

```ts
vi.fn()
```

- L53　無法靜態確認 requestParents 的值

```ts
vi.fn().mockResolvedValue({ parentList: [] })
```

- L54　無法靜態確認 open 的值

```ts
vi.fn()
```

- L55　無法靜態確認 closed 的值

```ts
vi.fn()
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveDetailPanelComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim() === label ||
                item.getAttribute("aria-label") === label,
        )
```

<!-- sourceHash 7a2b2d869b76ab245d23a46db68810cf61880c348667e308bfa34c6ccf4c6ca3 -->

<a id="case-5d4f9e8dff355c4031ce12338a96e683b98264b484f69aaba326170775eae42e"></a>

## recovers from a detail failure, permits removing only direct associations and emits close

待分析 · frontend/src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.spec.ts#L198 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "date",
    "line": 16,
    "value": "2026-01-01T00:00:00Z"
  },
  {
    "name": "concept",
    "line": 17,
    "value": {
      "id": "tag",
      "name": "Genre",
      "description": null,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L51、L15

### Mock 設定

```ts
// L200
request
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce([createDetail("a")])
// L200
request
        .mockRejectedValueOnce(new Error("offline"))
// L52
vi.fn()
// L53
vi.fn().mockResolvedValue({ parentList: [] })
// L53
vi.fn()
// L54
vi.fn()
// L55
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L206
expect(host.textContent).toContain("無法載入 Archive 詳細資料")
// L212
expect(host.querySelector("h2[sharedOverflowText]")?.textContent?.trim()).toBe("Book a")
// L214
expect(request.mock.calls).toEqual([
        [{ archiveId: "a" }],
        [{ archiveId: "a" }],
    ])
// L219
expect(rowList).toHaveLength(2)
// L220
expect(
        rowList[0].querySelector("feature-remove-archive-concept"),
    ).not.toBeNull()
// L223
expect(
        rowList[1].querySelector("feature-remove-archive-concept"),
    ).toBeNull()
// L227
expect(closed).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L199　無法靜態確認 { fixture, request, host, closed, click } 的值

```ts
renderPanel()
```

- L218　無法靜態確認 rowList 的值

```ts
host.querySelectorAll("li")
```

- L52　無法靜態確認 request 的值

```ts
vi.fn()
```

- L53　無法靜態確認 requestParents 的值

```ts
vi.fn().mockResolvedValue({ parentList: [] })
```

- L54　無法靜態確認 open 的值

```ts
vi.fn()
```

- L55　無法靜態確認 closed 的值

```ts
vi.fn()
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveDetailPanelComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim() === label ||
                item.getAttribute("aria-label") === label,
        )
```

<!-- sourceHash 706ab705e2a45b0166a835b3ab77947338a8e7db4f026fb7b31230d338c33c2f -->

<a id="case-30e13c297d8a9f74744126012e17ed69ce522a57b3a2315a0cee31c97ba99910"></a>

## keeps the latest archive and parent in every dialog when a prior response arrives late

待分析 · frontend/src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.spec.ts#L230 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "parent",
    "line": 251,
    "value": {
      "type": "ARCHIVE",
      "archiveId": "parent"
    }
  },
  {
    "name": "series",
    "line": 101,
    "value": {
      "type": "ARCHIVE",
      "archiveId": "11111111-1111-4111-8111-111111111111",
      "name": "Series A",
      "archiveType": "SERIES"
    }
  },
  {
    "name": "date",
    "line": 16,
    "value": "2026-01-01T00:00:00Z"
  },
  {
    "name": "concept",
    "line": 17,
    "value": {
      "id": "tag",
      "name": "Genre",
      "description": null,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L51、L101、L15

### Mock 設定

```ts
// L234
requestParents
        .mockReturnValueOnce(
            new Promise((resolve) => {
                resolveParents = resolve;
            }),
        )
        .mockResolvedValueOnce({ parentList: [series] })
// L234
requestParents
        .mockReturnValueOnce(
            new Promise((resolve) => {
                resolveParents = resolve;
            }),
        )
// L242
request
        .mockReturnValueOnce(
            new Promise((resolve) => {
                resolveFirst = resolve;
            }),
        )
        .mockResolvedValueOnce([createDetail("b")])
// L242
request
        .mockReturnValueOnce(
            new Promise((resolve) => {
                resolveFirst = resolve;
            }),
        )
// L52
vi.fn()
// L53
vi.fn().mockResolvedValue({ parentList: [] })
// L53
vi.fn()
// L54
vi.fn()
// L55
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L250
expect(request).toHaveBeenCalledWith({ archiveId: "a" })
// L256
expect(host.querySelector("h2")?.textContent).toContain("Book b")
// L261
expect(TestBed.inject(QueryClient).isFetching()).toBe(0)
// L264
expect(host.querySelector("h2")?.textContent).toContain("Book b")
// L265
expect(requestParents.mock.calls).toEqual([
        [{ archiveId: "a" }],
        [{ archiveId: "b" }],
    ])
// L269
expect(host.querySelector("nav")?.textContent).toContain(series.name)
// L270
expect(host.querySelector("nav")?.textContent).not.toContain("ROOT")
// L275
expect(
        open.mock.calls.map(([component, options]) => [
            component,
            options.inputValues,
        ]),
    ).toEqual([
        [AddArchiveConceptDialogComponent, { archiveId: "b" }],
        [AddArchiveConceptPairDialogComponent, { archiveId: "b" }],
        [DeleteArchiveDialogComponent, { parent, archiveIdList: ["b"] }],
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L232　無法靜態確認 { fixture, request, requestParents, host, click, open } 的值

```ts
renderPanel()
```

- L52　無法靜態確認 request 的值

```ts
vi.fn()
```

- L53　無法靜態確認 requestParents 的值

```ts
vi.fn().mockResolvedValue({ parentList: [] })
```

- L54　無法靜態確認 open 的值

```ts
vi.fn()
```

- L55　無法靜態確認 closed 的值

```ts
vi.fn()
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveDetailPanelComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim() === label ||
                item.getAttribute("aria-label") === label,
        )
```

<!-- sourceHash a3fc3a8808183238deef616e21ce784c5bd0523486603ca50fa976b90642bb78 -->

<a id="case-0a2e806021d4f26d3a1a3e6271077e789b35c44272672ac5302e053a561a8472"></a>

## keeps deleted archives visible when opened from Trash

待分析 · frontend/src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.spec.ts#L287 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "date",
    "line": 16,
    "value": "2026-01-01T00:00:00Z"
  },
  {
    "name": "concept",
    "line": 17,
    "value": {
      "id": "tag",
      "name": "Genre",
      "description": null,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L51、L15

### Mock 設定

```ts
// L290
request.mockResolvedValue([{
        ...detail,
        archive: { ...detail.archive, status: "DELETED", deletedAt: detail.archive.updatedAt },
    }])
// L52
vi.fn()
// L53
vi.fn().mockResolvedValue({ parentList: [] })
// L53
vi.fn()
// L54
vi.fn()
// L55
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L297
expect(host.querySelector("h2")?.textContent).toContain("Book a")
// L299
expect(closed).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L288　無法靜態確認 { fixture, request, host, closed } 的值

```ts
renderPanel()
```

- L289　無法靜態確認 detail 的值

```ts
createDetail("a")
```

- L52　無法靜態確認 request 的值

```ts
vi.fn()
```

- L53　無法靜態確認 requestParents 的值

```ts
vi.fn().mockResolvedValue({ parentList: [] })
```

- L54　無法靜態確認 open 的值

```ts
vi.fn()
```

- L55　無法靜態確認 closed 的值

```ts
vi.fn()
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveDetailPanelComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim() === label ||
                item.getAttribute("aria-label") === label,
        )
```
