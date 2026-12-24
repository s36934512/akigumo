# frontend/src/entities/archive/ui/archive-item/archive-item-view.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 30

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　component.name

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import {
    OverlayCoordinatorService,
    OverlayPanelDirective,
} from "#app/shared/ui/overlay-panel"; // frontend/src/shared/ui/overlay-panel/index.ts
import { ArchiveApi } from "../../api/archive.api"; // frontend/src/entities/archive/api/archive.api.ts
import { ArchiveCardComponent } from "../archive-card/archive-card.component"; // frontend/src/entities/archive/ui/archive-card/archive-card.component.ts
import { ArchiveListItemComponent } from "../archive-list-item/archive-list-item.component"; // frontend/src/entities/archive/ui/archive-list-item/archive-list-item.component.ts
```

### 共用前置與清理

未靜態辨識

⚠ 間接或動態註冊，執行次數與作用域待確認　frontend/src/entities/archive/ui/archive-item/archive-item-view.spec.ts#L39 列 5

```ts
describe(component.name, () => {
        function renderItem(currentFileId: string | null) {
            const getCover = vi
                .fn()
                .mockResolvedValue({ coverList: [{ fileId: "cover" }] });
            const query = vi
                .fn()
                .mockResolvedValueOnce(createPage("first", "next"))
                .mockResolvedValueOnce(createPage("second"));
            TestBed.configureTestingModule({
                providers: [
                    provideTanStackQuery(() => new QueryClient()),
                    OverlayCoordinatorService,
                    { provide: ArchiveApi, useValue: { query, getCover } },
                ],
            });
            const fixture = TestBed.createComponent(component);
            fixture.componentRef.setInput(
                "item",
                createItem("archive", currentFileId),
            );
            fixture.detectChanges();
            const overlay = fixture.debugElement
                .query(By.directive(OverlayPanelDirective))
                .injector.get(OverlayPanelDirective);
            const article: HTMLElement =
                fixture.nativeElement.querySelector("article");
            return { fixture, query, getCover, overlay, article };
        }

        it("forwards the archive id for clicks, double-clicks and middle clicks only", () => {
            const { fixture, article } = renderItem("file");
            const click = vi.fn();
            const doubleClick = vi.fn();
            const middleClick = vi.fn();
            fixture.componentInstance.archiveClick.subscribe(click);
            fixture.componentInstance.archiveDoubleClick.subscribe(doubleClick);
            fixture.componentInstance.archiveMiddleClick.subscribe(middleClick);

            article.click();
            article.dispatchEvent(
                new MouseEvent("dblclick", { bubbles: true }),
            );
            article.dispatchEvent(
                new MouseEvent("auxclick", { bubbles: true, button: 2 }),
            );
            expect(middleClick).not.toHaveBeenCalled();
            article.dispatchEvent(
                new MouseEvent("auxclick", { bubbles: true, button: 1 }),
            );

            expect(click).toHaveBeenCalledExactlyOnceWith("archive");
            expect(doubleClick).toHaveBeenCalledExactlyOnceWith("archive");
            expect(middleClick).toHaveBeenCalledExactlyOnceWith("archive");
        });

        it("uses the current file directly", () => {
            const { fixture, overlay, query, getCover, article } =
                renderItem("file");
            overlay.opened.emit();
            fixture.detectChanges();
            expect(article.querySelector("img")?.getAttribute("src")).toBe(
                "/api/v1/raw/file",
            );
            expect(query).not.toHaveBeenCalled();
            expect(getCover).not.toHaveBeenCalled();
        });

        it("prefetches only after opening and wraps upward without another request", async () => {
            const { fixture, overlay, query, getCover, article } =
                renderItem(null);
            await vi.waitFor(() => {
                fixture.detectChanges();
                expect(article.querySelector("img")?.getAttribute("src")).toBe(
                    "/api/v1/raw/cover",
                );
            });
            expect(getCover).toHaveBeenCalledExactlyOnceWith("archive", false);
            expect(query).not.toHaveBeenCalled();

            overlay.opened.emit();
            const view = overlay.contentTemplate().createEmbeddedView({});
            try {
                const getPreviewUrl = () => {
                    fixture.detectChanges();
                    view.detectChanges();
                    const host = view.rootNodes.find(
                        (node) => node instanceof HTMLElement,
                    );
                    return host?.querySelector("img")?.getAttribute("src");
                };
                await vi.waitFor(() =>
                    expect(getPreviewUrl()).toBe("/api/v1/raw/first"),
                );
                await vi.waitFor(() => expect(query).toHaveBeenCalledTimes(2));
                article.dispatchEvent(new WheelEvent("wheel", { deltaY: -1 }));
                await vi.waitFor(() =>
                    expect(getPreviewUrl()).toBe("/api/v1/raw/second"),
                );
                article.dispatchEvent(new WheelEvent("wheel", { deltaY: 1 }));
                expect(getPreviewUrl()).toBe("/api/v1/raw/first");
                expect(query).toHaveBeenCalledTimes(2);
                article.dispatchEvent(new WheelEvent("wheel", { deltaY: 1 }));
                await vi.waitFor(() =>
                    expect(getPreviewUrl()).toBe("/api/v1/raw/second"),
                );
                expect(query).toHaveBeenLastCalledWith(
                    expect.objectContaining({
                        pageSize: 30,
                        scope: { type: "PARENT", parentId: "archive" },
                    }),
                    "next",
                );
                expect(
                    query.mock.calls.every(
                        ([filter]) => filter.sort === undefined,
                    ),
                ).toBe(true);
                article.dispatchEvent(new WheelEvent("wheel", { deltaY: -1 }));
                expect(getPreviewUrl()).toBe("/api/v1/raw/first");
            } finally {
                view.destroy();
                overlay.closed.emit();
            }
        });
    })
```

<!-- sourceHash bd701462299c62978ab0fe19219b0e9dad6a1470f1af92cbb722c47155b27dd4 -->

<a id="case-18c82422b334338bf21978a9ae56787d4606f1ce3779361eaf353a0ef464a83b"></a>

## component.name › forwards the archive id for clicks, double-clicks and middle clicks only

待分析 · frontend/src/entities/archive/ui/archive-item/archive-item-view.spec.ts#L69 列 9

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L40、L38、L27、L14

### Mock 設定

```ts
// L71
vi.fn()
// L72
vi.fn()
// L73
vi.fn()
// L41
vi
                .fn()
                .mockResolvedValue({ coverList: [{ fileId: "cover" }] })
// L41
vi
                .fn()
// L44
vi
                .fn()
                .mockResolvedValueOnce(createPage("first", "next"))
                .mockResolvedValueOnce(createPage("second"))
// L44
vi
                .fn()
                .mockResolvedValueOnce(createPage("first", "next"))
// L44
vi
                .fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L85
expect(middleClick).not.toHaveBeenCalled()
// L90
expect(click).toHaveBeenCalledExactlyOnceWith("archive")
// L91
expect(doubleClick).toHaveBeenCalledExactlyOnceWith("archive")
// L92
expect(middleClick).toHaveBeenCalledExactlyOnceWith("archive")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L39　間接註冊，執行次數待確認

```ts
describe
```

- L39　動態套件或修飾，名稱與參數需確認

```ts
describe
```

- L70　無法靜態確認 { fixture, article } 的值

```ts
renderItem("file")
```

- L71　無法靜態確認 click 的值

```ts
vi.fn()
```

- L72　無法靜態確認 doubleClick 的值

```ts
vi.fn()
```

- L73　無法靜態確認 middleClick 的值

```ts
vi.fn()
```

- L41　無法靜態確認 getCover 的值

```ts
vi
                .fn()
                .mockResolvedValue({ coverList: [{ fileId: "cover" }] })
```

- L44　無法靜態確認 query 的值

```ts
vi
                .fn()
                .mockResolvedValueOnce(createPage("first", "next"))
                .mockResolvedValueOnce(createPage("second"))
```

- L55　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(component)
```

- L61　無法靜態確認 overlay 的值

```ts
fixture.debugElement
                .query(By.directive(OverlayPanelDirective))
                .injector.get(OverlayPanelDirective)
```

- L65　無法靜態確認 article 的值

```ts
fixture.nativeElement.querySelector("article")
```

<!-- sourceHash 7289c6b64f100d554805c59a7fa9bd6d449662b1b1f57de846ecdc06be51587b -->

<a id="case-19b9cf0147770b925dee6487b8995209439d3bc820452684ce7c2f14399b32e6"></a>

## component.name › uses the current file directly

待分析 · frontend/src/entities/archive/ui/archive-item/archive-item-view.spec.ts#L95 列 9

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L40、L38、L27、L14

### Mock 設定

```ts
// L41
vi
                .fn()
                .mockResolvedValue({ coverList: [{ fileId: "cover" }] })
// L41
vi
                .fn()
// L44
vi
                .fn()
                .mockResolvedValueOnce(createPage("first", "next"))
                .mockResolvedValueOnce(createPage("second"))
// L44
vi
                .fn()
                .mockResolvedValueOnce(createPage("first", "next"))
// L44
vi
                .fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L100
expect(article.querySelector("img")?.getAttribute("src")).toBe(
                "/api/v1/raw/file",
            )
// L103
expect(query).not.toHaveBeenCalled()
// L104
expect(getCover).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L39　間接註冊，執行次數待確認

```ts
describe
```

- L39　動態套件或修飾，名稱與參數需確認

```ts
describe
```

- L97　無法靜態確認 { fixture, overlay, query, getCover, article } 的值

```ts
renderItem("file")
```

- L41　無法靜態確認 getCover 的值

```ts
vi
                .fn()
                .mockResolvedValue({ coverList: [{ fileId: "cover" }] })
```

- L44　無法靜態確認 query 的值

```ts
vi
                .fn()
                .mockResolvedValueOnce(createPage("first", "next"))
                .mockResolvedValueOnce(createPage("second"))
```

- L55　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(component)
```

- L61　無法靜態確認 overlay 的值

```ts
fixture.debugElement
                .query(By.directive(OverlayPanelDirective))
                .injector.get(OverlayPanelDirective)
```

- L65　無法靜態確認 article 的值

```ts
fixture.nativeElement.querySelector("article")
```

<!-- sourceHash 2d2f8f63a27b0ea5d9cfbf75c7316c52311e0cb31bb2e1a24532f48045d57a80 -->

<a id="case-351fa39eb744e117c8691ed61fb63235a5db915a5693538442980515f0f28308"></a>

## component.name › prefetches only after opening and wraps upward without another request

待分析 · frontend/src/entities/archive/ui/archive-item/archive-item-view.spec.ts#L107 列 9

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L40、L38、L27、L14

### Mock 設定

```ts
// L41
vi
                .fn()
                .mockResolvedValue({ coverList: [{ fileId: "cover" }] })
// L41
vi
                .fn()
// L44
vi
                .fn()
                .mockResolvedValueOnce(createPage("first", "next"))
                .mockResolvedValueOnce(createPage("second"))
// L44
vi
                .fn()
                .mockResolvedValueOnce(createPage("first", "next"))
// L44
vi
                .fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L112
expect(article.querySelector("img")?.getAttribute("src")).toBe(
                    "/api/v1/raw/cover",
                )
// L116
expect(getCover).toHaveBeenCalledExactlyOnceWith("archive", false)
// L117
expect(query).not.toHaveBeenCalled()
// L131
expect(getPreviewUrl()).toBe("/api/v1/raw/first")
// L133
expect(query).toHaveBeenCalledTimes(2)
// L136
expect(getPreviewUrl()).toBe("/api/v1/raw/second")
// L139
expect(getPreviewUrl()).toBe("/api/v1/raw/first")
// L140
expect(query).toHaveBeenCalledTimes(2)
// L143
expect(getPreviewUrl()).toBe("/api/v1/raw/second")
// L145
expect(query).toHaveBeenLastCalledWith(
                    expect.objectContaining({
                        pageSize: 30,
                        scope: { type: "PARENT", parentId: "archive" },
                    }),
                    "next",
                )
// L152
expect(
                    query.mock.calls.every(
                        ([filter]) => filter.sort === undefined,
                    ),
                ).toBe(true)
// L158
expect(getPreviewUrl()).toBe("/api/v1/raw/first")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L39　間接註冊，執行次數待確認

```ts
describe
```

- L39　動態套件或修飾，名稱與參數需確認

```ts
describe
```

- L109　無法靜態確認 { fixture, overlay, query, getCover, article } 的值

```ts
renderItem(null)
```

- L120　無法靜態確認 view 的值

```ts
overlay.contentTemplate().createEmbeddedView({})
```

- L125　無法靜態確認 host 的值

```ts
view.rootNodes.find(
                        (node) => node instanceof HTMLElement,
                    )
```

- L41　無法靜態確認 getCover 的值

```ts
vi
                .fn()
                .mockResolvedValue({ coverList: [{ fileId: "cover" }] })
```

- L44　無法靜態確認 query 的值

```ts
vi
                .fn()
                .mockResolvedValueOnce(createPage("first", "next"))
                .mockResolvedValueOnce(createPage("second"))
```

- L55　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(component)
```

- L61　無法靜態確認 overlay 的值

```ts
fixture.debugElement
                .query(By.directive(OverlayPanelDirective))
                .injector.get(OverlayPanelDirective)
```

- L65　無法靜態確認 article 的值

```ts
fixture.nativeElement.querySelector("article")
```
