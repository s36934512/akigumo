# frontend/src/shared/services/navigation-history.service.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　5 / 0 / 5 / 0 / 12

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { Location } from "@angular/common";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { vi } from "vitest";
import { NavigationHistoryService } from "./navigation-history.service"; // frontend/src/shared/services/navigation-history.service.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 4398b21184097107dcae14eee9a62fadedeb301934a608dc1885ed2a6627dd64 -->

<a id="case-d4821a1ddc729793b75a752f2ceb93b0139bef462510d6f300758a5180c23c1c"></a>

## uses the supplied fallback on direct entry even with prior browser history

待分析 · frontend/src/shared/services/navigation-history.service.spec.ts#L27 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L8

### Mock 設定

```ts
// L29
vi.spyOn(location, "back")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L32
expect(history.hasPreviousPage()).toBe(false)
// L35
expect(router.url).toBe("/trash")
// L36
expect(back).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L28　無法靜態確認 { router, location, history } 的值

```ts
setupNavigation()
```

- L29　無法靜態確認 back 的值

```ts
vi.spyOn(location, "back")
```

- L18　無法靜態確認 router 的值

```ts
TestBed.inject(Router)
```

<!-- sourceHash 317e125c7ae35635bdc1739e3a9430f3129e98f143c05c83e4ff980c9866b452 -->

<a id="case-2231b1f1bd3200429194091ebec9e004bc4a02447faca9f3e1b88a9d07be808d"></a>

## resets history when the browser restores an untracked entry

待分析 · frontend/src/shared/services/navigation-history.service.spec.ts#L39 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L8

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L46
expect(router.url).toBe("/before-startup")
// L47
expect(history.hasPreviousPage()).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L40　無法靜態確認 { router, location, history } 的值

```ts
setupNavigation()
```

- L18　無法靜態確認 router 的值

```ts
TestBed.inject(Router)
```

<!-- sourceHash 1c47fa03cdd6c973a45167c35c01134b31f648401c7ff8e8ef2ca11afa36abad -->

<a id="case-02cd59150b70d8d611ba75744e553d71d3a9aed9fc2e5d796cb9e9448289a6d1"></a>

## restores the previous URL and tracks browser forward and back across repeated URLs

待分析 · frontend/src/shared/services/navigation-history.service.spec.ts#L50 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "origin",
    "line": 53,
    "value": "/ontology?concept=42#selection"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L8

### Mock 設定

```ts
// L52
vi.spyOn(location, "back")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L57
expect(history.hasPreviousPage()).toBe(true)
// L60
expect(back).toHaveBeenCalledOnce()
// L61
expect(router.url).toBe("/archive/a")
// L63
expect(router.url).toBe(origin)
// L64
expect(history.hasPreviousPage()).toBe(false)
// L67
expect(router.url).toBe("/archive/a")
// L68
expect(history.hasPreviousPage()).toBe(true)
// L70
expect(router.url).toBe(origin)
// L71
expect(history.hasPreviousPage()).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L51　無法靜態確認 { router, location, history } 的值

```ts
setupNavigation()
```

- L52　無法靜態確認 back 的值

```ts
vi.spyOn(location, "back")
```

- L18　無法靜態確認 router 的值

```ts
TestBed.inject(Router)
```

<!-- sourceHash 2c825b80606a752248ab834eab1c9d65eaf4f894bfe5eba625826aecfbeded12 -->

<a id="case-f98b14ac7d2d1c1682f8119c226661ab38fa1a62a4b2d4a67a14c687c846196d"></a>

## counts only successful navigations that add a browser entry

待分析 · frontend/src/shared/services/navigation-history.service.spec.ts#L74 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L8

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L81
expect(history.hasPreviousPage()).toBe(false)
// L85
expect(router.url).toBe("/archive/a")
// L86
expect(history.hasPreviousPage()).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L75　無法靜態確認 { router, history } 的值

```ts
setupNavigation()
```

- L18　無法靜態確認 router 的值

```ts
TestBed.inject(Router)
```

<!-- sourceHash dc3eab9d4d8b9c95187169a79ee63d4caca97738222372c501dd840566ec466c -->

<a id="case-7c101f9dc9e50777ed27f7a2b0530cd690cc1513138c183ef6ab262b01feaa95"></a>

## only dispatches shortcut navigation within known back and forward history

待分析 · frontend/src/shared/services/navigation-history.service.spec.ts#L89 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L8

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L92
expect(history.navigateHistory(-1)).toBe(false)
// L94
expect(history.navigateHistory(1)).toBe(false)
// L95
expect(history.navigateHistory(-1)).toBe(true)
// L96
expect(router.url).toBe("/explorer")
// L97
expect(history.navigateHistory(1)).toBe(true)
// L98
expect(router.url).toBe("/trash")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L90　無法靜態確認 { router, history } 的值

```ts
setupNavigation()
```

- L18　無法靜態確認 router 的值

```ts
TestBed.inject(Router)
```
