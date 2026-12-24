# frontend/src/shared/ui/overlay-panel/overlay-panel.directive.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 16

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { OverlayContainer } from "@angular/cdk/overlay";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { OverlayCoordinatorService } from "./overlay-coordinator.service"; // frontend/src/shared/ui/overlay-panel/overlay-coordinator.service.ts
import { OverlayPanelDirective } from "./overlay-panel.directive"; // frontend/src/shared/ui/overlay-panel/overlay-panel.directive.ts
```

### 共用前置與清理

```ts
// L52
afterEach(() => vi.useRealTimers())
```

<!-- sourceHash 3b9660b2d895215eb19059d800a22e98707f7b65a1a9ebe47a141856f46eb29a -->

<a id="case-85b4d90f881100ea4abb5d563a88e16738adf21be06fe41df0e3683df22a3ffe"></a>

## cancels brief hovers and keeps the portal open when the pointer enters it during the close delay

待分析 · frontend/src/shared/ui/overlay-panel/overlay-panel.directive.spec.ts#L54 列 1

靜態擷取（static）　適用 hooks L52

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L27、L48、L9

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L60
expect(eventList).toEqual([])
// L64
expect(container.textContent?.trim()).toBe("A")
// L72
expect(eventList).toEqual(["open A"])
// L76
expect(eventList).toEqual(["open A", "close A"])
// L77
expect(container.textContent).toBe("")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L55　無法靜態確認 { first, advance, container, eventList } 的值

```ts
renderOverlay()
```

- L68　無法靜態確認 pane 的值

```ts
container.querySelector("shared-overlay-panel")?.parentElement
```

- L29　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(OverlayHost)
```

- L31　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L32　無法靜態確認 container 的值

```ts
TestBed.inject(OverlayContainer).getContainerElement()
```

- L33　無法靜態確認 [first, second] 的值

```ts
host.querySelectorAll("button")
```

<!-- sourceHash 31a13c6e9ea92d791b7a1460c475e1daf613eb8ac3e52b9e63683afdfef2db6e -->

<a id="case-1e0cca3fc503f43c3924b0c080300795366b2d49af67f950d762cda762093e61"></a>

## keeps only one active panel and cancels pending or open panels when disabled

待分析 · frontend/src/shared/ui/overlay-panel/overlay-panel.directive.spec.ts#L80 列 1

靜態擷取（static）　適用 hooks L52

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L27、L48、L9

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L87
expect(eventList).toEqual(["open A", "close A", "open B"])
// L88
expect(container.textContent?.trim()).toBe("B")
// L95
expect(eventList).toEqual(["open A", "close A", "open B", "close B"])
// L96
expect(container.textContent).toBe("")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L82　無法靜態確認 { fixture, first, second, container, advance, eventList } 的值

```ts
renderOverlay()
```

- L29　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(OverlayHost)
```

- L31　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L32　無法靜態確認 container 的值

```ts
TestBed.inject(OverlayContainer).getContainerElement()
```

- L33　無法靜態確認 [first, second] 的值

```ts
host.querySelectorAll("button")
```

<!-- sourceHash 3ec8c7c2a664e2e1a756a78764f0d236436aefd33298e070cc1ab50f14cee75b -->

<a id="case-a6822325d02e488a98d5c09b5545d884d77030604a9f60ff98b453c3bcb6b127"></a>

## disposes an open portal and stops a pending hover when its host is destroyed

待分析 · frontend/src/shared/ui/overlay-panel/overlay-panel.directive.spec.ts#L99 列 1

靜態擷取（static）　適用 hooks L52

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L27、L48、L9

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L107
expect(container.textContent).toBe("")
// L108
expect(eventList).toEqual(["open A"])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L101　無法靜態確認 { fixture, first, second, container, advance, eventList } 的值

```ts
renderOverlay()
```

- L29　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(OverlayHost)
```

- L31　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L32　無法靜態確認 container 的值

```ts
TestBed.inject(OverlayContainer).getContainerElement()
```

- L33　無法靜態確認 [first, second] 的值

```ts
host.querySelectorAll("button")
```
