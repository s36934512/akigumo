# frontend/src/shared/model/interaction/interaction.service.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　8 / 0 / 8 / 0 / 34

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { parseShortcut } from "./bindings"; // frontend/src/shared/model/interaction/bindings.ts
import { injectInteraction, InteractionService } from "./interaction.service"; // frontend/src/shared/model/interaction/interaction.service.ts
import { InteractionStore } from "./interaction.store"; // frontend/src/shared/model/interaction/interaction.store.ts
```

### 共用前置與清理

```ts
// L20
afterEach(() => localStorage.removeItem("akigumo.interaction"))
```

<!-- sourceHash af30f77c4aa7cb233bf8a39bf177bb8c6f3fb2fe9ee48ff6c5fe8b9f54577c85 -->

<a id="case-ab37553312508d6528a3bab8e1b26b2b37ba49e4c6c295edc6b6c3b1ed1af985"></a>

## normalizes modifier order, Ctrl/Command, Space and question mark, reserving browser keys

待分析 · frontend/src/shared/model/interaction/interaction.service.spec.ts#L22 列 1

靜態擷取（static）　適用 hooks L20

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
// L23
expect(parseShortcut(press("a", { ctrlKey: true }))).toBe("Mod+A")
// L24
expect(parseShortcut(press("A", { metaKey: true }))).toBe("Mod+A")
// L25
expect(parseShortcut(press("ArrowRight", { altKey: true }))).toBe("Alt+ArrowRight")
// L26
expect(parseShortcut(press("?", { shiftKey: true }))).toBe("?")
// L27
expect(parseShortcut(press("/", { shiftKey: true }))).toBe("?")
// L28
expect(parseShortcut(press(" "))).toBe("Space")
// L30
expect(parseShortcut(press(key, { ctrlKey: true }))).toBeNull()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L9　無法靜態確認 event 的值

```ts
new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
```

<!-- sourceHash d689576e5577cf9153184674d844aa3696680be8ae89a5febc78b3c162386608 -->

<a id="case-bcf789c46e96d156ea440135d84797cd87d2e616bd4214de55c612ec137fe17a"></a>

## cancels exactly one active layer by priority and opening order, without history fallback

待分析 · frontend/src/shared/model/interaction/interaction.service.spec.ts#L34 列 1

靜態擷取（static）　適用 hooks L20

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "log",
    "line": 36,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L8

### Mock 設定

```ts
// L37
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L52
expect(log).toEqual(["dragging"])
// L54
expect(log).toEqual(["dragging", "modal", "preview", "selection", "panel"])
// L55
expect(press("Escape").defaultPrevented).toBe(false)
// L56
expect(navigate).not.toHaveBeenCalled()
// L59
expect(navigate).toHaveBeenCalledTimes(1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L35　無法靜態確認 service 的值

```ts
TestBed.inject(InteractionService)
```

- L37　無法靜態確認 navigate 的值

```ts
vi.fn()
```

- L40　無法靜態確認 release 的值

```ts
service.register({
            kind,
            handlers: {
                CANCEL_CURRENT_ACTION: () => {
                    log.push(kind);
                    release();
                },
            },
        })
```

- L50　無法靜態確認 event 的值

```ts
press("Escape")
```

- L53　可變測資

```ts
i = 0
```

- L9　無法靜態確認 event 的值

```ts
new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
```

<!-- sourceHash a14fc1f6857ea57a3751441d18cecda2d0045170de97ac869daacf2bae5b9ecf -->

<a id="case-dce4ba9a55d7a6f6c399b03762c0aebe65c07d3ec125ef209fe6dde3cfa87f0e"></a>

## only consumes handled right clicks or explicit NONE, and respects changed bindings immediately

待分析 · frontend/src/shared/model/interaction/interaction.service.spec.ts#L62 列 1

靜態擷取（static）　適用 hooks L20

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L14

### Mock 設定

```ts
// L65
vi.fn()
// L66
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L74
expect(rightClick(item)).toBe(false)
// L76
expect(rightClick(item)).toBe(true)
// L79
expect(rightClick(item)).toBe(true)
// L80
expect(back).toHaveBeenCalledTimes(1)
// L81
expect(cancel).not.toHaveBeenCalled()
// L83
expect(rightClick(item)).toBe(true)
// L84
expect(cancel).toHaveBeenCalledTimes(1)
// L86
expect(rightClick(item)).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L63　無法靜態確認 service 的值

```ts
TestBed.inject(InteractionService)
```

- L64　無法靜態確認 store 的值

```ts
TestBed.inject(InteractionStore)
```

- L65　無法靜態確認 back 的值

```ts
vi.fn()
```

- L66　無法靜態確認 cancel 的值

```ts
vi.fn()
```

- L71　無法靜態確認 item 的值

```ts
document.body.appendChild(document.createElement("div"))
```

- L15　無法靜態確認 event 的值

```ts
new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 })
```

<!-- sourceHash 6ed2e7cdc08c2fea32689aaaec2d796285bc6abc3afa6d34b3db2c8e76eada33 -->

<a id="case-de44113792871a7c64d886c82609b6058759a1bab29eceb42596ba0358c52092"></a>

## leaves editing, composing, player, graph and shadow DOM controls alone

待分析 · frontend/src/shared/model/interaction/interaction.service.spec.ts#L92 列 1

靜態擷取（static）　適用 hooks L20

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L8、L14

### Mock 設定

```ts
// L93
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L117
expect(press("Delete", { composed: true }, target).defaultPrevented).toBe(false)
// L118
expect(rightClick(host)).toBe(false)
// L127
expect(handler).not.toHaveBeenCalled()
// L129
expect(handler).toHaveBeenCalledTimes(1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L93　無法靜態確認 handler 的值

```ts
vi.fn()
```

- L109　無法靜態確認 host 的值

```ts
document.body.appendChild(document.createElement(tag))
```

- L113　無法靜態確認 target 的值

```ts
tag === "model-viewer"
                ? host.attachShadow({ mode: "open" }).appendChild(document.createElement("canvas"))
                : host
```

- L9　無法靜態確認 event 的值

```ts
new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
```

- L15　無法靜態確認 event 的值

```ts
new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 })
```

<!-- sourceHash d4631060ed7a59e0b7aa1fcf46a8321f0dcec41e7d331058562039b3b52e8d9b -->

<a id="case-8d8fb45ff3ad8792ba29cec76a1e70a4be45418e44b414971cd48c59ad37cedb"></a>

## permits disjoint bindings, rejects overlapping ones and resolves the active scope

待分析 · frontend/src/shared/model/interaction/interaction.service.spec.ts#L132 列 1

靜態擷取（static）　適用 hooks L20

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L8

### Mock 設定

```ts
// L138
vi.fn()
// L139
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L135
expect(store.setShortcut("DELETE_SELECTION", "ArrowLeft")).toBeNull()
// L136
expect(store.setShortcut("SHOW_SHORTCUTS", "ArrowLeft")).toContain("衝突")
// L137
expect(store.setShortcut("TOGGLE_PREVIEW", "ArrowLeft")).toContain("衝突")
// L145
expect(remove).toHaveBeenCalledTimes(1)
// L146
expect(previous).toHaveBeenCalledTimes(1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L133　無法靜態確認 store 的值

```ts
TestBed.inject(InteractionStore)
```

- L134　無法靜態確認 service 的值

```ts
TestBed.inject(InteractionService)
```

- L138　無法靜態確認 remove 的值

```ts
vi.fn()
```

- L139　無法靜態確認 previous 的值

```ts
vi.fn()
```

- L141　無法靜態確認 close 的值

```ts
service.register({ kind: "preview", handlers: { PREVIOUS_FILE: previous } })
```

- L9　無法靜態確認 event 的值

```ts
new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
```

<!-- sourceHash f8c4f6436ab35056394cce9ffdefbab929010143e46c12966a917f5c41bef07c -->

<a id="case-3528de7e9628420624fb56ec5de5781ce5da98b82f6e0807c3d7d70c75241d0c"></a>

## validates versioned settings, merges defaults and persists clearing and reset

待分析 · frontend/src/shared/model/interaction/interaction.service.spec.ts#L149 列 1

靜態擷取（static）　適用 hooks L20

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "key",
    "line": 150,
    "value": "akigumo.interaction"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L153
expect(new InteractionStore().config().keyboard.DELETE_SELECTION).toBe("Delete")
// L164
expect(store.config().keyboard.DELETE_SELECTION).toBe("Delete")
// L165
expect(store.config().keyboard.SELECT_ALL).toBe("Shift+A")
// L166
expect(store.config().mouse.media).toBe("NATIVE")
// L169
expect(new InteractionStore().config()).toEqual(store.config())
// L172
expect(config.keyboard.CANCEL_CURRENT_ACTION).toBe("Escape")
// L173
expect(config.mouse.other).toBe("NATIVE")
// L174
expect(config.mouse.item).toBe("CONTEXT_MENU")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L163　無法靜態確認 store 的值

```ts
new InteractionStore()
```

- L171　無法靜態確認 config 的值

```ts
new InteractionStore().config()
```

<!-- sourceHash 05053eb999d2071b91aba10cc3d06348b75596fbed15d86946b214e2ea0a2748 -->

<a id="case-7fc10eaf9869dd4fd645ac830e458fc855bd174fc493974e254e3f66a8bd3e46"></a>

## removes component registrations on destruction and isolates non-dismissible dialogs

待分析 · frontend/src/shared/model/interaction/interaction.service.spec.ts#L185 列 1

靜態擷取（static）　適用 hooks L20

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L177、L8

### Mock 設定

```ts
// L187
vi.fn()
// L179
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L192
expect(remove).not.toHaveBeenCalled()
// L196
expect(fixture.componentInstance.cancel).toHaveBeenCalledTimes(1)
// L197
expect(remove).toHaveBeenCalledTimes(1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L186　無法靜態確認 service 的值

```ts
TestBed.inject(InteractionService)
```

- L187　無法靜態確認 remove 的值

```ts
vi.fn()
```

- L189　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(TestLayer)
```

- L9　無法靜態確認 event 的值

```ts
new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
```

<!-- sourceHash 253ff6404a53b073d5f074267e0f823e9e53929285639003c4c410cb3f2ead2c -->

<a id="case-8fcf3e642e87ef3028fb548e26a49c1b59bcaa080164d2f3d066cbab42e6c7bf"></a>

## keeps dirty layers protected on route changes and beforeunload until released

待分析 · frontend/src/shared/model/interaction/interaction.service.spec.ts#L200 列 1

靜態擷取（static）　適用 hooks L20

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L202
vi.fn(() => false)
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L204
expect(service.canLeave()).toBe(false)
// L207
expect(unload.defaultPrevented).toBe(true)
// L208
expect(canLeave).toHaveBeenCalledOnce()
// L210
expect(service.canLeave()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L201　無法靜態確認 service 的值

```ts
TestBed.inject(InteractionService)
```

- L202　無法靜態確認 canLeave 的值

```ts
vi.fn(() => false)
```

- L203　無法靜態確認 release 的值

```ts
service.register({ kind: "panel", handlers: {}, dirty: () => true, canLeave })
```

- L205　無法靜態確認 unload 的值

```ts
new Event("beforeunload", { cancelable: true })
```
