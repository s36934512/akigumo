# frontend/src/shared/ui/marquee-selection/marquee-selection.directive.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　5 / 0 / 5 / 0 / 47

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { SelectionStore } from "#app/shared/model/selection-store"; // frontend/src/shared/model/selection-store/index.ts
import { MarqueeSelectionDirective } from "./marquee-selection.directive"; // frontend/src/shared/ui/marquee-selection/marquee-selection.directive.ts
```

### 共用前置與清理

```ts
// L76
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
})
```

<!-- sourceHash fac379744d127e0d4d842c516a807c324aabd5204f530aa6a0e8014c0f674a9e -->

<a id="case-c1e8df5a7c4c2c764cb3cdaafdc7401ce339066588c9661ac05e0f93cd473ba7"></a>

## coalesces pointer movement, reverses across the origin and commits the final position before the next frame

待分析 · frontend/src/shared/ui/marquee-selection/marquee-selection.directive.spec.ts#L81 列 1

靜態擷取（static）　適用 hooks L76

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L27、L8

### Mock 設定

```ts
// L104
vi.fn()
// L78
vi.restoreAllMocks()
// L33
vi.fn()
// L34
vi.fn()
// L48
vi
        .spyOn(first, "getBoundingClientRect")
        .mockImplementation(() => new DOMRect(40, 60 - host.scrollTop, 50, 50))
// L48
vi
        .spyOn(first, "getBoundingClientRect")
// L24
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L85
expect(box()).toBeNull()
// L88
expect(measure).not.toHaveBeenCalled()
// L90
expect(measure).toHaveBeenCalledTimes(1)
// L91
expect(store.selectedIdList()).toEqual(["a"])
// L92
expect(box()?.style.left).toBe("45px")
// L93
expect(box()?.style.height).toBe("50px")
// L97
expect(store.selectedIdSet()).toBe(selectedSet)
// L98
expect(measure).toHaveBeenCalledTimes(1)
// L100
expect(store.selectedIdList()).toEqual(["b"])
// L101
expect(release).toHaveBeenCalledWith(1)
// L102
expect(box()).toBeNull()
// L107
expect(click).not.toHaveBeenCalled()
// L109
expect(click).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L82　無法靜態確認 { send, store, tick, box, measure, host, release, first } 的值

```ts
renderMarquee()
```

- L94　無法靜態確認 selectedSet 的值

```ts
store.selectedIdSet()
```

- L104　無法靜態確認 click 的值

```ts
vi.fn()
```

- L29　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(MarqueeHost)
```

- L31　無法靜態確認 store 的值

```ts
TestBed.inject(SelectionStore)
```

- L32　無法靜態確認 host 的值

```ts
fixture.nativeElement.querySelector("div")
```

- L33　無法靜態確認 release 的值

```ts
vi.fn()
```

- L34　無法靜態確認 capture 的值

```ts
vi.fn()
```

- L47　無法靜態確認 [first, second] 的值

```ts
host.querySelectorAll("section")
```

- L48　無法靜態確認 measure 的值

```ts
vi
        .spyOn(first, "getBoundingClientRect")
        .mockImplementation(() => new DOMRect(40, 60 - host.scrollTop, 50, 50))
```

<!-- sourceHash 8b932070ee0fdba64804d16d884d2625a754e77dc31925922acd7e4ba8fdef30 -->

<a id="case-5414e25c0c3576f951a391d10c5e7fdbc366b1f5c7f2eface55f05d58af7dc27"></a>

## ignores items, controls, non-primary buttons, touch, scrollbar, unrelated pointers and disabled gestures

待分析 · frontend/src/shared/ui/marquee-selection/marquee-selection.directive.spec.ts#L112 列 1

靜態擷取（static）　適用 hooks L76

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L27、L8

### Mock 設定

```ts
// L131
vi.fn()
// L78
vi.restoreAllMocks()
// L33
vi.fn()
// L34
vi.fn()
// L48
vi
        .spyOn(first, "getBoundingClientRect")
        .mockImplementation(() => new DOMRect(40, 60 - host.scrollTop, 50, 50))
// L48
vi
        .spyOn(first, "getBoundingClientRect")
// L24
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L115
expect(send("pointerdown", 50, 60, {}, target)).toBe(true)
// L118
expect(send("pointerdown", 120, 120, init)).toBe(true)
// L120
expect(send("pointerdown", 215, 120)).toBe(true)
// L123
expect(send("pointerdown", 120, 120)).toBe(true)
// L129
expect(capture).not.toHaveBeenCalled()
// L130
expect(box()).toBeNull()
// L134
expect(click).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L113　無法靜態確認 { fixture, host, send, box, capture, first } 的值

```ts
renderMarquee()
```

- L131　無法靜態確認 click 的值

```ts
vi.fn()
```

- L29　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(MarqueeHost)
```

- L31　無法靜態確認 store 的值

```ts
TestBed.inject(SelectionStore)
```

- L32　無法靜態確認 host 的值

```ts
fixture.nativeElement.querySelector("div")
```

- L33　無法靜態確認 release 的值

```ts
vi.fn()
```

- L34　無法靜態確認 capture 的值

```ts
vi.fn()
```

- L47　無法靜態確認 [first, second] 的值

```ts
host.querySelectorAll("section")
```

- L48　無法靜態確認 measure 的值

```ts
vi
        .spyOn(first, "getBoundingClientRect")
        .mockImplementation(() => new DOMRect(40, 60 - host.scrollTop, 50, 50))
```

<!-- sourceHash 22c6ec2f6e871b691ff0f00db4b66a88e1f1329c05a34590760ed191908e1c75 -->

<a id="case-61584633b356243be74595ec1244d13c63f19709383a0bcaae83e18068419b1d"></a>

## restores the snapshot and stops pending work on %s

待分析 · frontend/src/shared/ui/marquee-selection/marquee-selection.directive.spec.ts#L137 列 1 · each

靜態擷取（static）　適用 hooks L76

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 137,
    "value": [
      "escape",
      "contextmenu",
      "pointercancel",
      "lostpointercapture",
      "blur",
      "disabled",
      "destroy"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L27、L8

### Mock 設定

```ts
// L78
vi.restoreAllMocks()
// L33
vi.fn()
// L34
vi.fn()
// L48
vi
        .spyOn(first, "getBoundingClientRect")
        .mockImplementation(() => new DOMRect(40, 60 - host.scrollTop, 50, 50))
// L48
vi
        .spyOn(first, "getBoundingClientRect")
// L24
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L145
expect(store.selectedIdList()).toEqual(["off-page"])
// L159
expect(release).toHaveBeenCalledOnce()
// L160
expect(box()).toBeNull()
// L161
expect(host.scrollTop).toBe(0)
// L162
expect(store.selectedIdList()).toEqual(["off-page", "a"])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L140　無法靜態確認 { host, fixture, send, box, store, tick, release } 的值

```ts
renderMarquee()
```

- L29　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(MarqueeHost)
```

- L31　無法靜態確認 store 的值

```ts
TestBed.inject(SelectionStore)
```

- L32　無法靜態確認 host 的值

```ts
fixture.nativeElement.querySelector("div")
```

- L33　無法靜態確認 release 的值

```ts
vi.fn()
```

- L34　無法靜態確認 capture 的值

```ts
vi.fn()
```

- L47　無法靜態確認 [first, second] 的值

```ts
host.querySelectorAll("section")
```

- L48　無法靜態確認 measure 的值

```ts
vi
        .spyOn(first, "getBoundingClientRect")
        .mockImplementation(() => new DOMRect(40, 60 - host.scrollTop, 50, 50))
```

<!-- sourceHash 8c2ba58eec2b3b307da3be8c732635a71fe31d38cb68c36ff55e3caa05d1a2d3 -->

<a id="case-e2c1341749d7da2bd0563342790ba5cc0440d6cc7ec956ddd924ecf70427d081"></a>

## keeps scrolling at a stationary pointer and reverses without losing the content origin

待分析 · frontend/src/shared/ui/marquee-selection/marquee-selection.directive.spec.ts#L166 列 1

靜態擷取（static）　適用 hooks L76

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L27、L8

### Mock 設定

```ts
// L78
vi.restoreAllMocks()
// L33
vi.fn()
// L34
vi.fn()
// L48
vi
        .spyOn(first, "getBoundingClientRect")
        .mockImplementation(() => new DOMRect(40, 60 - host.scrollTop, 50, 50))
// L48
vi
        .spyOn(first, "getBoundingClientRect")
// L24
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L173
expect(firstTop).toBeGreaterThan(0)
// L175
expect(host.scrollTop).toBeGreaterThan(firstTop)
// L177
expect(host.scrollTop).toBe(200)
// L178
expect(fixture.componentInstance.edge).toHaveBeenCalledExactlyOnceWith("bottom")
// L179
expect(store.selectedIdList()).toEqual(["off-page", "a", "b"])
// L182
expect(host.scrollTop).toBeLessThan(200)
// L184
expect(store.selectedIdList()).toEqual(["off-page"])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L167　無法靜態確認 { host, send, tick, store, fixture } 的值

```ts
renderMarquee()
```

- L172　無法靜態確認 firstTop 的值

```ts
host.scrollTop
```

- L176　可變測資

```ts
index = 0
```

- L183　可變測資

```ts
index = 0
```

- L29　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(MarqueeHost)
```

- L31　無法靜態確認 store 的值

```ts
TestBed.inject(SelectionStore)
```

- L32　無法靜態確認 host 的值

```ts
fixture.nativeElement.querySelector("div")
```

- L33　無法靜態確認 release 的值

```ts
vi.fn()
```

- L34　無法靜態確認 capture 的值

```ts
vi.fn()
```

- L47　無法靜態確認 [first, second] 的值

```ts
host.querySelectorAll("section")
```

- L48　無法靜態確認 measure 的值

```ts
vi
        .spyOn(first, "getBoundingClientRect")
        .mockImplementation(() => new DOMRect(40, 60 - host.scrollTop, 50, 50))
```

<!-- sourceHash 084542d2134f1e793e2149d96ec77c4928bbad234a201515a45d3b98a3415f0a -->

<a id="case-808cbcbd2c27fba34cdce7eb516b53a5d45a4a4b1cd28204bd480a1b3d162487"></a>

## remeasures new DOM while retaining evicted bounds and allows shrinking back across pages

待分析 · frontend/src/shared/ui/marquee-selection/marquee-selection.directive.spec.ts#L188 列 1

靜態擷取（static）　適用 hooks L76

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L27、L8

### Mock 設定

```ts
// L78
vi.restoreAllMocks()
// L33
vi.fn()
// L34
vi.fn()
// L48
vi
        .spyOn(first, "getBoundingClientRect")
        .mockImplementation(() => new DOMRect(40, 60 - host.scrollTop, 50, 50))
// L48
vi
        .spyOn(first, "getBoundingClientRect")
// L24
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L193
expect(store.selectedIdList()).toEqual(["a", "b"])
// L202
expect(store.selectedIdList()).toEqual(["a", "b", "c"])
// L205
expect(store.selectedIdList()).toEqual(["a", "b"])
// L207
expect(store.selectedIdList()).toEqual([])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L189　無法靜態確認 { host, send, tick, store, first, second } 的值

```ts
renderMarquee()
```

- L196　無法靜態確認 third 的值

```ts
document.createElement("section")
```

- L29　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(MarqueeHost)
```

- L31　無法靜態確認 store 的值

```ts
TestBed.inject(SelectionStore)
```

- L32　無法靜態確認 host 的值

```ts
fixture.nativeElement.querySelector("div")
```

- L33　無法靜態確認 release 的值

```ts
vi.fn()
```

- L34　無法靜態確認 capture 的值

```ts
vi.fn()
```

- L47　無法靜態確認 [first, second] 的值

```ts
host.querySelectorAll("section")
```

- L48　無法靜態確認 measure 的值

```ts
vi
        .spyOn(first, "getBoundingClientRect")
        .mockImplementation(() => new DOMRect(40, 60 - host.scrollTop, 50, 50))
```
