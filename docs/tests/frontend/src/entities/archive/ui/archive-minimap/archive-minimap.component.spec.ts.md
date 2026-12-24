# frontend/src/entities/archive/ui/archive-minimap/archive-minimap.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 17

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { PanzoomAction } from "@fancyapps/ui/dist/panzoom";
import { vi } from "vitest";
import { ArchiveMinimapComponent } from "./archive-minimap.component"; // frontend/src/entities/archive/ui/archive-minimap/archive-minimap.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 1de2786991f8b97700b51bdb01b61ca2cf986abdc6a55cf548237ca8c63a4691 -->

<a id="case-8399c70dfce77a3c99bdfe3b1abd9c2d0346e59ff493afa6422a555c1f49ae6c"></a>

## converts thumbnail clicks and captured pointer deltas to inverse content movement

待分析 · frontend/src/entities/archive/ui/archive-minimap/archive-minimap.component.spec.ts#L66 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L21、L7

### Mock 設定

```ts
// L69
vi.spyOn(box, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 25, 40, 20),
    )
// L69
vi.spyOn(box, "getBoundingClientRect")
// L33
vi.fn()
// L35
vi.fn()
// L9
vi.fn()
// L10
vi.fn()
// L11
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L81
expect(release).toHaveBeenCalledExactlyOnceWith(2)
// L82
expect(panzoom.execute.mock.calls).toEqual([
        [PanzoomAction.Move, { deltaX: -100, deltaY: 50 }],
        [PanzoomAction.Move, { deltaX: 20, deltaY: -30 }],
        [PanzoomAction.Move, { deltaX: -10, deltaY: 10 }],
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L67　無法靜態確認 { panzoom, container, box, pointer, release } 的值

```ts
renderMinimap()
```

- L22　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveMinimapComponent)
```

- L23　無法靜態確認 panzoom 的值

```ts
createPanzoom()
```

- L27　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L28　無法靜態確認 image 的值

```ts
host.querySelector("img")
```

- L29　無法靜態確認 container 的值

```ts
image?.parentElement
```

- L30　無法靜態確認 box 的值

```ts
container?.querySelector("div")
```

- L33　無法靜態確認 release 的值

```ts
vi.fn()
```

<!-- sourceHash c09c253a1dbf6ad2883342a169b1d33a841bef648e4d448971693360b49d9243 -->

<a id="case-528b323b31e870ff9ffaf322667654d933c4e463c5b133d5cf752f79fbfc3515"></a>

## unsubscribes from the old viewer on replacement and the current one on destruction

待分析 · frontend/src/entities/archive/ui/archive-minimap/archive-minimap.component.spec.ts#L89 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L21、L7

### Mock 設定

```ts
// L33
vi.fn()
// L35
vi.fn()
// L9
vi.fn()
// L10
vi.fn()
// L11
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L94
expect(panzoom.off).toHaveBeenCalledExactlyOnceWith(
        ["render", "ready"],
        panzoom.on.mock.calls[0][1],
    )
// L98
expect(replacement.off).not.toHaveBeenCalled()
// L100
expect(replacement.off).toHaveBeenCalledExactlyOnceWith(
        ["render", "ready"],
        replacement.on.mock.calls[0][1],
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L90　無法靜態確認 { fixture, panzoom } 的值

```ts
renderMinimap()
```

- L91　無法靜態確認 replacement 的值

```ts
createPanzoom()
```

- L22　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveMinimapComponent)
```

- L23　無法靜態確認 panzoom 的值

```ts
createPanzoom()
```

- L27　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L28　無法靜態確認 image 的值

```ts
host.querySelector("img")
```

- L29　無法靜態確認 container 的值

```ts
image?.parentElement
```

- L30　無法靜態確認 box 的值

```ts
container?.querySelector("div")
```

- L33　無法靜態確認 release 的值

```ts
vi.fn()
```
