# frontend/src/shared/ui/overflow-text/overflow-text.directive.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　7 / 0 / 7 / 0 / 74

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　OverflowTextDirective

### 匯入與環境依賴

```ts
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Tooltip } from "@openng/optimus-ui/tooltip";
import { vi } from "vitest";
import { OverflowTextDirective } from "./overflow-text.directive"; // frontend/src/shared/ui/overflow-text/overflow-text.directive.ts
```

### 共用前置與清理

```ts
// L66
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
})
```

<!-- sourceHash 556183f20cc2fb57a1d2a913fba62717fc6d1a56f4478fbf46d9bc1c1bf175b1 -->

<a id="case-e2f89515df83cb8bd82a9811f19dbd046c4761666d1897a6496b5da382bd75d0"></a>

## OverflowTextDirective › keeps fitting text inactive and reacts to column width changes during hover

待分析 · frontend/src/shared/ui/overflow-text/overflow-text.directive.spec.ts#L72 列 5

靜態擷取（static）　適用 hooks L66

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17、L8

### Mock 設定

```ts
// L67
vi.restoreAllMocks()
// L19
vi.fn()
// L20
vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resize = callback;
            }
            observe() {}
            disconnect = disconnect;
        },
    )
// L31
vi.stubGlobal("matchMedia", () => media)
// L41
vi.fn()
// L42
vi.fn().mockReturnValue({ cancel })
// L42
vi.fn()
// L47
vi.spyOn(tooltip, "show").mockImplementation(() => {})
// L47
vi.spyOn(tooltip, "show")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L75
expect(view.element.hasAttribute("tabindex")).toBe(false)
// L76
expect(view.animate).not.toHaveBeenCalled()
// L77
expect(view.show).not.toHaveBeenCalled()
// L79
expect(view.animate).toHaveBeenCalledWith(
            [
                { transform: "translateX(0px)", overflow: "visible" },
                { transform: "translateX(-40px)", overflow: "visible" },
            ],
            { delay: 400, duration: 500, fill: "forwards" },
        )
// L86
expect(view.element.tabIndex).toBe(0)
// L87
expect(view.show).toHaveBeenCalledOnce()
// L88
expect(view.tooltip.getOption("tooltipLabel")).toBe("Archive")
// L90
expect(view.animate).toHaveBeenCalledOnce()
// L91
expect(view.cancel).not.toHaveBeenCalled()
// L93
expect(view.cancel).toHaveBeenCalledOnce()
// L94
expect(view.element.hasAttribute("tabindex")).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L73　無法靜態確認 view 的值

```ts
renderText(140)
```

- L19　無法靜態確認 disconnect 的值

```ts
vi.fn()
```

- L30　無法靜態確認 media 的值

```ts
Object.assign(new EventTarget(), { matches: reduced })
```

- L32　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(TextHost)
```

- L34　無法靜態確認 element 的值

```ts
fixture.nativeElement.querySelector("p")
```

- L37　無法靜態確認 track 的值

```ts
element.querySelector("span")!
```

- L41　無法靜態確認 cancel 的值

```ts
vi.fn()
```

- L42　無法靜態確認 animate 的值

```ts
vi.fn().mockReturnValue({ cancel })
```

- L46　無法靜態確認 tooltip 的值

```ts
fixture.debugElement.children[0].injector.get(Tooltip)
```

- L47　無法靜態確認 show 的值

```ts
vi.spyOn(tooltip, "show").mockImplementation(() => {})
```

<!-- sourceHash 6e513110eb5892be998c41bedd3eee4115821c6fca065f97a16f51e6b7c15052 -->

<a id="case-2f6359b5b8f9cc0cf96bbe3569d2248a6d5859dac14016033787df02f3d8038c"></a>

## OverflowTextDirective › recalculates on text changes and resets on leave

待分析 · frontend/src/shared/ui/overflow-text/overflow-text.directive.spec.ts#L97 列 5

靜態擷取（static）　適用 hooks L66

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17、L8

### Mock 設定

```ts
// L67
vi.restoreAllMocks()
// L19
vi.fn()
// L20
vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resize = callback;
            }
            observe() {}
            disconnect = disconnect;
        },
    )
// L31
vi.stubGlobal("matchMedia", () => media)
// L41
vi.fn()
// L42
vi.fn().mockReturnValue({ cancel })
// L42
vi.fn()
// L47
vi.spyOn(tooltip, "show").mockImplementation(() => {})
// L47
vi.spyOn(tooltip, "show")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L103
expect(view.animate).toHaveBeenLastCalledWith(
            expect.anything(),
            expect.objectContaining({ duration: 1000 }),
        )
// L108
expect(view.cancel).toHaveBeenCalledTimes(2)
// L110
expect(view.animate).toHaveBeenCalledTimes(2)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L98　無法靜態確認 view 的值

```ts
renderText()
```

- L19　無法靜態確認 disconnect 的值

```ts
vi.fn()
```

- L30　無法靜態確認 media 的值

```ts
Object.assign(new EventTarget(), { matches: reduced })
```

- L32　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(TextHost)
```

- L34　無法靜態確認 element 的值

```ts
fixture.nativeElement.querySelector("p")
```

- L37　無法靜態確認 track 的值

```ts
element.querySelector("span")!
```

- L41　無法靜態確認 cancel 的值

```ts
vi.fn()
```

- L42　無法靜態確認 animate 的值

```ts
vi.fn().mockReturnValue({ cancel })
```

- L46　無法靜態確認 tooltip 的值

```ts
fixture.debugElement.children[0].injector.get(Tooltip)
```

- L47　無法靜態確認 show 的值

```ts
vi.spyOn(tooltip, "show").mockImplementation(() => {})
```

<!-- sourceHash 3e5ab7bd3ce517f00e1e42f51f2957f1a565fb7dc0b573c729edd60e31a19b3b -->

<a id="case-015663992587a801ada850af694c6bf39ae10a2b3e36e4cbe317a57cf6cbbfe0"></a>

## OverflowTextDirective › applies width and wrapping to the rendered Optimus tooltip

待分析 · frontend/src/shared/ui/overflow-text/overflow-text.directive.spec.ts#L113 列 5

靜態擷取（static）　適用 hooks L66

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17、L8

### Mock 設定

```ts
// L115
view.show.mockRestore()
// L67
vi.restoreAllMocks()
// L19
vi.fn()
// L20
vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resize = callback;
            }
            observe() {}
            disconnect = disconnect;
        },
    )
// L31
vi.stubGlobal("matchMedia", () => media)
// L41
vi.fn()
// L42
vi.fn().mockReturnValue({ cancel })
// L42
vi.fn()
// L47
vi.spyOn(tooltip, "show").mockImplementation(() => {})
// L47
vi.spyOn(tooltip, "show")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L119
expect(panel?.style.width).toBe("max-content")
// L120
expect(panel?.style.maxWidth).toContain("32rem")
// L121
expect(text?.style.whiteSpace).toBe("normal")
// L122
expect(text?.style.overflowWrap).toBe("anywhere")
// L124
expect(panel?.isConnected).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L114　無法靜態確認 view 的值

```ts
renderText(100, "tooltip")
```

- L117　無法靜態確認 panel 的值

```ts
document.querySelector<HTMLElement>('[role="tooltip"]')
```

- L118　無法靜態確認 text 的值

```ts
panel?.querySelector<HTMLElement>('[data-pc-section="text"]')
```

- L19　無法靜態確認 disconnect 的值

```ts
vi.fn()
```

- L30　無法靜態確認 media 的值

```ts
Object.assign(new EventTarget(), { matches: reduced })
```

- L32　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(TextHost)
```

- L34　無法靜態確認 element 的值

```ts
fixture.nativeElement.querySelector("p")
```

- L37　無法靜態確認 track 的值

```ts
element.querySelector("span")!
```

- L41　無法靜態確認 cancel 的值

```ts
vi.fn()
```

- L42　無法靜態確認 animate 的值

```ts
vi.fn().mockReturnValue({ cancel })
```

- L46　無法靜態確認 tooltip 的值

```ts
fixture.debugElement.children[0].injector.get(Tooltip)
```

- L47　無法靜態確認 show 的值

```ts
vi.spyOn(tooltip, "show").mockImplementation(() => {})
```

<!-- sourceHash 09d511d02f3d4bda090b35ab5e8c50f2ef9db1fd42d3dbd3d54257b7ff13e310 -->

<a id="case-d8e7e03a469cd07ff1b76e6248d61ee14e5be70402da5d0c7cb4dd3141518fb6"></a>

## OverflowTextDirective › uses Optimus for tooltip mode, focus and touch

待分析 · frontend/src/shared/ui/overflow-text/overflow-text.directive.spec.ts#L127 列 5

靜態擷取（static）　適用 hooks L66

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17、L8

### Mock 設定

```ts
// L67
vi.restoreAllMocks()
// L19
vi.fn()
// L20
vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resize = callback;
            }
            observe() {}
            disconnect = disconnect;
        },
    )
// L31
vi.stubGlobal("matchMedia", () => media)
// L41
vi.fn()
// L42
vi.fn().mockReturnValue({ cancel })
// L42
vi.fn()
// L47
vi.spyOn(tooltip, "show").mockImplementation(() => {})
// L47
vi.spyOn(tooltip, "show")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L135
expect(view.show).toHaveBeenCalledTimes(3)
// L136
expect(view.animate).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L128　無法靜態確認 view 的值

```ts
renderText(100, "tooltip")
```

- L19　無法靜態確認 disconnect 的值

```ts
vi.fn()
```

- L30　無法靜態確認 media 的值

```ts
Object.assign(new EventTarget(), { matches: reduced })
```

- L32　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(TextHost)
```

- L34　無法靜態確認 element 的值

```ts
fixture.nativeElement.querySelector("p")
```

- L37　無法靜態確認 track 的值

```ts
element.querySelector("span")!
```

- L41　無法靜態確認 cancel 的值

```ts
vi.fn()
```

- L42　無法靜態確認 animate 的值

```ts
vi.fn().mockReturnValue({ cancel })
```

- L46　無法靜態確認 tooltip 的值

```ts
fixture.debugElement.children[0].injector.get(Tooltip)
```

- L47　無法靜態確認 show 的值

```ts
vi.spyOn(tooltip, "show").mockImplementation(() => {})
```

<!-- sourceHash 00e391467d1ab5756f0e539861b67024d5d99a66f766d191210a99428c9cd4c4 -->

<a id="case-365a2cfa7ac1611bcf1e9b13e0b55be8224dee8ad8bd4e73eb737de9f380821d"></a>

## OverflowTextDirective › updates a focused tooltip on rename and keeps Escape dismissed on resize

待分析 · frontend/src/shared/ui/overflow-text/overflow-text.directive.spec.ts#L139 列 5

靜態擷取（static）　適用 hooks L66

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17、L8

### Mock 設定

```ts
// L67
vi.restoreAllMocks()
// L19
vi.fn()
// L20
vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resize = callback;
            }
            observe() {}
            disconnect = disconnect;
        },
    )
// L31
vi.stubGlobal("matchMedia", () => media)
// L41
vi.fn()
// L42
vi.fn().mockReturnValue({ cancel })
// L42
vi.fn()
// L47
vi.spyOn(tooltip, "show").mockImplementation(() => {})
// L47
vi.spyOn(tooltip, "show")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L143
expect(view.cancel).toHaveBeenCalledOnce()
// L144
expect(view.tooltip.active).toBe(true)
// L148
expect(view.tooltip.getOption("tooltipLabel")).toBe("Renamed archive")
// L149
expect(view.show).toHaveBeenCalledTimes(3)
// L152
expect(view.tooltip.active).toBe(false)
// L154
expect(view.animate).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L140　無法靜態確認 view 的值

```ts
renderText()
```

- L19　無法靜態確認 disconnect 的值

```ts
vi.fn()
```

- L30　無法靜態確認 media 的值

```ts
Object.assign(new EventTarget(), { matches: reduced })
```

- L32　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(TextHost)
```

- L34　無法靜態確認 element 的值

```ts
fixture.nativeElement.querySelector("p")
```

- L37　無法靜態確認 track 的值

```ts
element.querySelector("span")!
```

- L41　無法靜態確認 cancel 的值

```ts
vi.fn()
```

- L42　無法靜態確認 animate 的值

```ts
vi.fn().mockReturnValue({ cancel })
```

- L46　無法靜態確認 tooltip 的值

```ts
fixture.debugElement.children[0].injector.get(Tooltip)
```

- L47　無法靜態確認 show 的值

```ts
vi.spyOn(tooltip, "show").mockImplementation(() => {})
```

<!-- sourceHash e3e77e0a0b9db16bcf61e18acb4bfed5f1d90bac01e1fb49969e077543c2d8d3 -->

<a id="case-b936c33eb99a0236d0b1ac810f7fa20a865fd9e8cf50354e135fb5cf80f8c1ef"></a>

## OverflowTextDirective › cancels a pending animation on leave and shows a static touch alternative

待分析 · frontend/src/shared/ui/overflow-text/overflow-text.directive.spec.ts#L157 列 5

靜態擷取（static）　適用 hooks L66

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17、L8

### Mock 設定

```ts
// L67
vi.restoreAllMocks()
// L19
vi.fn()
// L20
vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resize = callback;
            }
            observe() {}
            disconnect = disconnect;
        },
    )
// L31
vi.stubGlobal("matchMedia", () => media)
// L41
vi.fn()
// L42
vi.fn().mockReturnValue({ cancel })
// L42
vi.fn()
// L47
vi.spyOn(tooltip, "show").mockImplementation(() => {})
// L47
vi.spyOn(tooltip, "show")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L161
expect(view.cancel).toHaveBeenCalledOnce()
// L163
expect(view.tooltip.active).toBe(true)
// L165
expect(view.tooltip.active).toBe(false)
// L168
expect(view.animate).toHaveBeenCalledOnce()
// L169
expect(view.show).toHaveBeenCalledTimes(2)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L158　無法靜態確認 view 的值

```ts
renderText()
```

- L19　無法靜態確認 disconnect 的值

```ts
vi.fn()
```

- L30　無法靜態確認 media 的值

```ts
Object.assign(new EventTarget(), { matches: reduced })
```

- L32　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(TextHost)
```

- L34　無法靜態確認 element 的值

```ts
fixture.nativeElement.querySelector("p")
```

- L37　無法靜態確認 track 的值

```ts
element.querySelector("span")!
```

- L41　無法靜態確認 cancel 的值

```ts
vi.fn()
```

- L42　無法靜態確認 animate 的值

```ts
vi.fn().mockReturnValue({ cancel })
```

- L46　無法靜態確認 tooltip 的值

```ts
fixture.debugElement.children[0].injector.get(Tooltip)
```

- L47　無法靜態確認 show 的值

```ts
vi.spyOn(tooltip, "show").mockImplementation(() => {})
```

<!-- sourceHash ce11a900be821315a437db8298715e9405a9eb1a8d609c7a2a9bd44aeb35ef2a -->

<a id="case-89a3cbf4fe4c7d1e36ba41649635deb971ed0e37f3240505309ddcd5a47767c8"></a>

## OverflowTextDirective › stops motion when the preference changes and releases resources

待分析 · frontend/src/shared/ui/overflow-text/overflow-text.directive.spec.ts#L172 列 5

靜態擷取（static）　適用 hooks L66

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17、L8

### Mock 設定

```ts
// L174
vi.spyOn(view.media, "removeEventListener")
// L175
vi.spyOn(MutationObserver.prototype, "disconnect")
// L67
vi.restoreAllMocks()
// L19
vi.fn()
// L20
vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resize = callback;
            }
            observe() {}
            disconnect = disconnect;
        },
    )
// L31
vi.stubGlobal("matchMedia", () => media)
// L41
vi.fn()
// L42
vi.fn().mockReturnValue({ cancel })
// L42
vi.fn()
// L47
vi.spyOn(tooltip, "show").mockImplementation(() => {})
// L47
vi.spyOn(tooltip, "show")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L179
expect(view.cancel).toHaveBeenCalledOnce()
// L180
expect(view.show).toHaveBeenCalledTimes(2)
// L184
expect(view.cancel).toHaveBeenCalledTimes(2)
// L185
expect(view.disconnect).toHaveBeenCalledOnce()
// L186
expect(disconnect).toHaveBeenCalled()
// L187
expect(remove).toHaveBeenCalled()
// L189
expect(view.animate).toHaveBeenCalledTimes(2)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L173　無法靜態確認 view 的值

```ts
renderText()
```

- L174　無法靜態確認 remove 的值

```ts
vi.spyOn(view.media, "removeEventListener")
```

- L175　無法靜態確認 disconnect 的值

```ts
vi.spyOn(MutationObserver.prototype, "disconnect")
```

- L19　無法靜態確認 disconnect 的值

```ts
vi.fn()
```

- L30　無法靜態確認 media 的值

```ts
Object.assign(new EventTarget(), { matches: reduced })
```

- L32　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(TextHost)
```

- L34　無法靜態確認 element 的值

```ts
fixture.nativeElement.querySelector("p")
```

- L37　無法靜態確認 track 的值

```ts
element.querySelector("span")!
```

- L41　無法靜態確認 cancel 的值

```ts
vi.fn()
```

- L42　無法靜態確認 animate 的值

```ts
vi.fn().mockReturnValue({ cancel })
```

- L46　無法靜態確認 tooltip 的值

```ts
fixture.debugElement.children[0].injector.get(Tooltip)
```

- L47　無法靜態確認 show 的值

```ts
vi.spyOn(tooltip, "show").mockImplementation(() => {})
```
