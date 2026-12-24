# frontend/src/app/app.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 5

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　App

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { SseBrokerService } from "#app/shared/services/sse-broker.service"; // frontend/src/shared/services/sse-broker.service.ts
import { App } from "./app"; // frontend/src/app/app.ts
```

### 共用前置與清理

```ts
// L10
beforeEach(async () => {
        registerHandler.mockClear();
        await TestBed.configureTestingModule({
            imports: [App],
            providers: [
                provideRouter([]),
                { provide: QueryClient, useFactory: () => new QueryClient() },
                {
                    provide: SseBrokerService,
                    useValue: { registerHandler, listen: vi.fn() },
                },
            ],
        }).compileComponents();
    })
```

<!-- sourceHash a56fd71b1adf7e2ba89000515b247e7810e262d54f17a8cc3fffb42a8b6bba10 -->

<a id="case-b3ac92ac141f20d6fc8483745a3b6a2afd4ca6896b61a1cb1e57269e4baa4ee6"></a>

## App › starts archive and concept synchronization and releases handlers

待分析 · frontend/src/app/app.spec.ts#L25 列 5

靜態擷取（static）　適用 hooks L10

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

```ts
// L11
registerHandler.mockClear()
// L19
vi.fn()
// L9
vi.fn(() => vi.fn())
// L9
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L33
expect(registerHandler).toHaveBeenCalledWith(
                "/api/v1/stream",
                type,
                expect.any(Function),
            )
// L42
expect(unregister.value).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L26　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(App)
```

- L9　無法靜態確認 registerHandler 的值

```ts
vi.fn(() => vi.fn())
```

<!-- sourceHash 9afdee7023c3e6b7996e77d882ac440ad241c3911ef6868ca4144e460054a9ee -->

<a id="case-4a7cf71accf6015906c454567394081ccf3d07562faa1dca6c3dc4d55f418f49"></a>

## App › renders the application router outlet

待分析 · frontend/src/app/app.spec.ts#L45 列 5

靜態擷取（static）　適用 hooks L10

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

```ts
// L11
registerHandler.mockClear()
// L19
vi.fn()
// L9
vi.fn(() => vi.fn())
// L9
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L49
expect(compiled.querySelector("router-outlet")).toBeTruthy()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L46　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(App)
```

- L48　無法靜態確認 compiled 的值

```ts
fixture.nativeElement
```

- L9　無法靜態確認 registerHandler 的值

```ts
vi.fn(() => vi.fn())
```
