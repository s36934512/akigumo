# frontend/src/app/layouts/app-shell/app-shell.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　7 / 0 / 7 / 0 / 59

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService, SearchService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { AppShellComponent } from "./app-shell.component"; // frontend/src/app/layouts/app-shell/app-shell.component.ts
```

### 共用前置與清理

```ts
// L47
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
})
```

<!-- sourceHash e87b4ce4cf6a5237483f7976b21518876e454dacecc15e6d08f7123cdddbd92c -->

<a id="case-4e88fe7b2a51cab701927f8deb6bd3cf0cb47938337df7cf0450c5f6d5dfc27b"></a>

## coordinates rail, hidden, overlay and pinned modes with header and sidebar controls

待分析 · frontend/src/app/layouts/app-shell/app-shell.component.spec.ts#L52 列 1

靜態擷取（static）　適用 hooks L47

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

```ts
// L49
vi.restoreAllMocks()
// L10
vi.fn()
// L24
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
// L24
vi.spyOn(TestBed.inject(Router), "navigate")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L56
expect(shell.sidebarMode()).toBe("rail")
// L58
expect(shell.sidebarMode()).toBe("hidden")
// L62
expect(shell.showSidebarTrigger()).toBe(true)
// L64
expect(shell.showSidebarTrigger()).toBe(false)
// L66
expect(shell.sidebarMode()).toBe("overlay")
// L68
expect(shell.sidebarMode()).toBe("pinned")
// L71
expect(shell.sidebarMode()).toBe("hidden")
// L73
expect(shell.sidebarMode()).toBe("pinned")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L53　無法靜態確認 { fixture, click, host } 的值

```ts
renderShell()
```

- L54　無法靜態確認 shell 的值

```ts
fixture.componentInstance
```

- L60　無法靜態確認 trigger 的值

```ts
host.querySelector('[aria-label="展開導航側欄"] button')
```

- L10　無法靜態確認 search 的值

```ts
vi.fn()
```

- L24　無法靜態確認 navigate 的值

```ts
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
```

- L25　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(AppShellComponent)
```

- L27　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L29　無法靜態確認 button 的值

```ts
host.querySelector<HTMLElement>(selector)
```

- L36　無法靜態確認 input 的值

```ts
host.querySelector("feature-search-panel input")
```

<!-- sourceHash c329771e9cd642b7e2445f2f70597fb10cb7ec4a6917bc7b7c45ece49df5f71c -->

<a id="case-e85994af8f90aad1fd270ed7d939211345aa7032da8186be7ace9a72aead56da"></a>

## debounces search and closes the overlay on %s navigation

待分析 · frontend/src/app/layouts/app-shell/app-shell.component.spec.ts#L103 列 1 · each

靜態擷取（static）　適用 hooks L47

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 103,
    "value": [
      "archive",
      "concept"
    ]
  },
  {
    "name": "group",
    "line": 133,
    "value": "feature-search-panel [role=group]"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L9、L76

### Mock 設定

```ts
// L107
search.mockResolvedValue(getSearchResult("Match"))
// L49
vi.restoreAllMocks()
// L10
vi.fn()
// L24
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
// L24
vi.spyOn(TestBed.inject(Router), "navigate")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L113
expect(search).not.toHaveBeenCalled()
// L119
expect(search).not.toHaveBeenCalled()
// L126
expect(host.textContent).toContain("Match")
// L128
expect(search).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ keyword: "alpha" }),
        )
// L131
expect(host.textContent).toContain("Concept · Tag")
// L132
expect(host.textContent).toContain("僅顯示部分結果")
// L135
expect(host.textContent).not.toContain("Match")
// L137
expect(host.querySelector("feature-search-panel .pi-tag")).toBeNull()
// L145
expect(host.querySelector("widget-search-overlay")).toBeNull()
// L146
expect(navigate.mock.calls).toEqual(
            entityType === "archive"
                ? [[["/archive", "id"]]]
                : [[["/ontology"], { queryParams: { conceptId: "id" } }]],
        )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L106　無法靜態確認 { fixture, host, openSearch, navigate, search, click } 的值

```ts
renderShell()
```

- L109　無法靜態確認 type 的值

```ts
openSearch()
```

- L10　無法靜態確認 search 的值

```ts
vi.fn()
```

- L24　無法靜態確認 navigate 的值

```ts
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
```

- L25　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(AppShellComponent)
```

- L27　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L29　無法靜態確認 button 的值

```ts
host.querySelector<HTMLElement>(selector)
```

- L36　無法靜態確認 input 的值

```ts
host.querySelector("feature-search-panel input")
```

- L77　無法靜態確認 archive 的值

```ts
{
        id: "id",
        name,
        type: "FILE_CONTAINER",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
    }
```

<!-- sourceHash 6c847a0b35729dbecf83ace286638b5e4ff8f82c36b163739f46384332c0c685 -->

<a id="case-656292970aad51aaa52810dca31b37e02aaa6ea4e486e19f47df3e251df1076e"></a>

## keeps clicks inside search local and dismisses backdrop clicks without navigation

待分析 · frontend/src/app/layouts/app-shell/app-shell.component.spec.ts#L154 列 1

靜態擷取（static）　適用 hooks L47

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

```ts
// L49
vi.restoreAllMocks()
// L10
vi.fn()
// L24
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
// L24
vi.spyOn(TestBed.inject(Router), "navigate")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L158
expect(host.querySelector("feature-search-panel")).not.toBeNull()
// L160
expect(host.querySelector("feature-search-panel")).toBeNull()
// L161
expect(navigate).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L155　無法靜態確認 { host, openSearch, click, navigate } 的值

```ts
renderShell()
```

- L10　無法靜態確認 search 的值

```ts
vi.fn()
```

- L24　無法靜態確認 navigate 的值

```ts
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
```

- L25　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(AppShellComponent)
```

- L27　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L29　無法靜態確認 button 的值

```ts
host.querySelector<HTMLElement>(selector)
```

- L36　無法靜態確認 input 的值

```ts
host.querySelector("feature-search-panel input")
```

<!-- sourceHash f6d7d5a4cd2da127cda737a0f88b790e6533b19b5442589e48339b7fe8da89a1 -->

<a id="case-92ac965f3040edbc76ab3817aa0ad8d266f2794c8a78e63c5504f507f005b6eb"></a>

## opens help, records without executing the previous action, and edits mouse preferences live

待分析 · frontend/src/app/layouts/app-shell/app-shell.component.spec.ts#L164 列 1

靜態擷取（static）　適用 hooks L47

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

```ts
// L49
vi.restoreAllMocks()
// L10
vi.fn()
// L24
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
// L24
vi.spyOn(TestBed.inject(Router), "navigate")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L175
expect(shell.settingsOpen()).toBe(true)
// L182
expect(shell.settingsOpen()).toBe(true)
// L183
expect(document.querySelector("[role=alert]")?.textContent).toContain("衝突")
// L185
expect(record.parentElement?.textContent).toContain("Shift+H")
// L192
expect(document.body.textContent).toContain("意外離開")
// L196
expect(shell.settingsOpen()).toBe(false)
// L199
expect(shell.settingsOpen()).toBe(false)
// L201
expect(shell.settingsOpen()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L165　無法靜態確認 { fixture } 的值

```ts
renderShell()
```

- L166　無法靜態確認 shell 的值

```ts
fixture.componentInstance
```

- L176　無法靜態確認 record 的值

```ts
document.querySelector<HTMLButtonElement>(
            'button[aria-label="修改顯示快捷鍵說明快捷鍵"]',
        )!
```

- L186　無法靜態確認 select 的值

```ts
document.querySelector<HTMLSelectElement>(
            "feature-interaction-settings select",
        )!
```

- L10　無法靜態確認 search 的值

```ts
vi.fn()
```

- L24　無法靜態確認 navigate 的值

```ts
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
```

- L25　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(AppShellComponent)
```

- L27　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L29　無法靜態確認 button 的值

```ts
host.querySelector<HTMLElement>(selector)
```

- L36　無法靜態確認 input 的值

```ts
host.querySelector("feature-search-panel input")
```

<!-- sourceHash 6e546debd1f8e7e784fc9c76058863db5c229987fd1e3c1be34ac0635374b747 -->

<a id="case-708e4a495d8ba513960f64709b76f28e79d849f8b6ea940d04f0a4bc82d96903"></a>

## opens by %s + K and closes from the input with Escape

待分析 · frontend/src/app/layouts/app-shell/app-shell.component.spec.ts#L207 列 1 · each

靜態擷取（static）　適用 hooks L47

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 207,
    "value": [
      "ctrlKey",
      "metaKey"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

```ts
// L49
vi.restoreAllMocks()
// L10
vi.fn()
// L24
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
// L24
vi.spyOn(TestBed.inject(Router), "navigate")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L221
expect(input).toBeTruthy()
// L224
expect(host.querySelector("widget-search-overlay")).toBeNull()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L210　無法靜態確認 { host, fixture } 的值

```ts
renderShell()
```

- L220　無法靜態確認 input 的值

```ts
host.querySelector("feature-search-panel input")
```

- L10　無法靜態確認 search 的值

```ts
vi.fn()
```

- L24　無法靜態確認 navigate 的值

```ts
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
```

- L25　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(AppShellComponent)
```

- L27　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L29　無法靜態確認 button 的值

```ts
host.querySelector<HTMLElement>(selector)
```

- L36　無法靜態確認 input 的值

```ts
host.querySelector("feature-search-panel input")
```

<!-- sourceHash cde4839a89fa66a010f9893e3bb8e2c15aca6f42f9fb314fb593eef2a4666c4a -->

<a id="case-95ed14cc02b74c8e68d204466bf9253d189900eea843e9e350d7a6f0441c32de"></a>

## keeps the current result when a slower previous request finishes

待分析 · frontend/src/app/layouts/app-shell/app-shell.component.spec.ts#L228 列 1

靜態擷取（static）　適用 hooks L47

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L9、L76

### Mock 設定

```ts
// L231
search
        .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
        .mockResolvedValueOnce(getSearchResult("Current"))
// L231
search
        .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
// L49
vi.restoreAllMocks()
// L10
vi.fn()
// L24
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
// L24
vi.spyOn(TestBed.inject(Router), "navigate")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L236
expect(host.textContent).toContain("搜尋中")
// L239
expect(search).toHaveBeenCalledTimes(1)
// L244
expect(host.textContent).toContain("Current")
// L249
expect(host.textContent).toContain("Current")
// L250
expect(host.textContent).not.toContain("Previous")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L229　無法靜態確認 { host, fixture, search, openSearch } 的值

```ts
renderShell()
```

- L234　無法靜態確認 type 的值

```ts
openSearch()
```

- L10　無法靜態確認 search 的值

```ts
vi.fn()
```

- L24　無法靜態確認 navigate 的值

```ts
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
```

- L25　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(AppShellComponent)
```

- L27　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L29　無法靜態確認 button 的值

```ts
host.querySelector<HTMLElement>(selector)
```

- L36　無法靜態確認 input 的值

```ts
host.querySelector("feature-search-panel input")
```

- L77　無法靜態確認 archive 的值

```ts
{
        id: "id",
        name,
        type: "FILE_CONTAINER",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
    }
```

<!-- sourceHash 290c02996a779e73a987cc2f894e5a13858fc6ee24697053e137cab891797c37 -->

<a id="case-1892d0805690af201f83998cc4f24d21b9202593105ade510e094ebc93a126f8"></a>

## shows an error and retries to an empty result

待分析 · frontend/src/app/layouts/app-shell/app-shell.component.spec.ts#L253 列 1

靜態擷取（static）　適用 hooks L47

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "empty",
    "line": 255,
    "value": {
      "returnedCount": 0,
      "truncated": false,
      "resultList": []
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

```ts
// L256
search
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce({ archive: empty, concept: empty })
// L256
search
        .mockRejectedValueOnce(new Error("offline"))
// L49
vi.restoreAllMocks()
// L10
vi.fn()
// L24
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
// L24
vi.spyOn(TestBed.inject(Router), "navigate")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L262
expect(host.textContent).toContain("搜尋失敗")
// L267
expect(host.textContent).toContain("找不到符合的結果")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L254　無法靜態確認 { host, fixture, search, openSearch, click } 的值

```ts
renderShell()
```

- L10　無法靜態確認 search 的值

```ts
vi.fn()
```

- L24　無法靜態確認 navigate 的值

```ts
vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true)
```

- L25　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(AppShellComponent)
```

- L27　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L29　無法靜態確認 button 的值

```ts
host.querySelector<HTMLElement>(selector)
```

- L36　無法靜態確認 input 的值

```ts
host.querySelector("feature-search-panel input")
```
