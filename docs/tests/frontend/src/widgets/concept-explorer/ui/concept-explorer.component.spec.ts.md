# frontend/src/widgets/concept-explorer/ui/concept-explorer.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　6 / 0 / 6 / 0 / 48

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { Core, CytoscapeOptions, ElementsDefinition } from "cytoscape";
import { vi } from "vitest";
import type { RelationshipEntityReference } from "#app/entities/concept"; // frontend/src/entities/concept/index.ts
import { ConceptExplorerComponent } from "./concept-explorer.component"; // frontend/src/widgets/concept-explorer/ui/concept-explorer.component.ts
```

### 共用前置與清理

```ts
// L80
afterEach(() => {
    graph.current = undefined;
    vi.useRealTimers();
    vi.restoreAllMocks();
})
```

<!-- sourceHash eb669186f4dbca115370c476fad8e23d0ca9efc24989e7901ddcd2588a2657a8 -->

<a id="case-3c6deffd257c182e4e49ae589a9aa51502f8d55f4e4b1622a630c31c2128a764"></a>

## distinguishes archive taps from concept taps with the same id and ignores invalid nodes

待分析 · frontend/src/widgets/concept-explorer/ui/concept-explorer.component.spec.ts#L86 列 1

靜態擷取（static）　適用 hooks L80

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "concept",
    "line": 34,
    "value": {
      "data": {
        "id": "CONCEPT:x",
        "entityType": "CONCEPT",
        "entityId": "x"
      }
    }
  },
  {
    "name": "archive",
    "line": 37,
    "value": {
      "data": {
        "id": "ARCHIVE:x",
        "entityType": "ARCHIVE",
        "entityId": "x"
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L72、L10、L41、L34、L37

### Mock 設定

```ts
// L11
vi.mock("cytoscape", async (importOriginal) => {
    const { default: cytoscape } = await importOriginal<{
        default: typeof import("cytoscape");
    }>();
    const createGraph = (options: CytoscapeOptions) => {
        const core = cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        });
        const createLayout = core.layout.bind(core);
        vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        );
        graph.current = core;
        return core;
    };
    return { default: Object.assign(createGraph, { use: vi.fn() }) };
})
// L22
vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        )
// L22
vi.spyOn(core, "layout")
// L31
vi.fn()
// L83
vi.restoreAllMocks()
// L10
vi.hoisted(() => ({ current: undefined as Core | undefined }))
// L65
vi.fn<(node: RelationshipEntityReference) => void>()
// L67
vi.fn<(node: RelationshipEntityReference) => void>()
// L69
vi.fn<(node: RelationshipEntityReference) => void>()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L94
expect(host.onSelect.mock.calls).toEqual([
        [{ entityType: "ARCHIVE", id: "x" }],
        [{ entityType: "CONCEPT", id: "x" }],
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L87　無法靜態確認 { core, host } 的值

```ts
renderGraph()
```

- L12　無法靜態確認 { default: cytoscape } 的值

```ts
await importOriginal<{
        default: typeof import("cytoscape");
    }>()
```

- L16　無法靜態確認 core 的值

```ts
cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        })
```

- L21　無法靜態確認 createLayout 的值

```ts
core.layout.bind(core)
```

- L73　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(GraphHost)
```

- L75　無法靜態確認 core 的值

```ts
graph.current
```

- L10　無法靜態確認 graph 的值

```ts
vi.hoisted(() => ({ current: undefined as Core | undefined }))
```

<!-- sourceHash 7955f109404638a69a27df05a3248155ec9b8fce8512ba10c2c01083a06938dc -->

<a id="case-07a742b0a88c565a33ce334263f9b532bd57905972f5cce0635e64c6f9dabbb8"></a>

## only opens a double-tapped Archive, never two different nodes, and cancels pending selection on destroy

待分析 · frontend/src/widgets/concept-explorer/ui/concept-explorer.component.spec.ts#L100 列 1

靜態擷取（static）　適用 hooks L80

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "concept",
    "line": 34,
    "value": {
      "data": {
        "id": "CONCEPT:x",
        "entityType": "CONCEPT",
        "entityId": "x"
      }
    }
  },
  {
    "name": "archive",
    "line": 37,
    "value": {
      "data": {
        "id": "ARCHIVE:x",
        "entityType": "ARCHIVE",
        "entityId": "x"
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L72、L10、L41、L34、L37

### Mock 設定

```ts
// L11
vi.mock("cytoscape", async (importOriginal) => {
    const { default: cytoscape } = await importOriginal<{
        default: typeof import("cytoscape");
    }>();
    const createGraph = (options: CytoscapeOptions) => {
        const core = cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        });
        const createLayout = core.layout.bind(core);
        vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        );
        graph.current = core;
        return core;
    };
    return { default: Object.assign(createGraph, { use: vi.fn() }) };
})
// L22
vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        )
// L22
vi.spyOn(core, "layout")
// L31
vi.fn()
// L83
vi.restoreAllMocks()
// L10
vi.hoisted(() => ({ current: undefined as Core | undefined }))
// L65
vi.fn<(node: RelationshipEntityReference) => void>()
// L67
vi.fn<(node: RelationshipEntityReference) => void>()
// L69
vi.fn<(node: RelationshipEntityReference) => void>()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L109
expect(host.onDoubleClick).toHaveBeenCalledExactlyOnceWith({
        entityType: "ARCHIVE",
        id: "x",
    })
// L113
expect(host.onSelect).not.toHaveBeenCalled()
// L119
expect(host.onSelect).toHaveBeenCalledExactlyOnceWith({
        entityType: "ARCHIVE",
        id: "y",
    })
// L126
expect(host.onSelect).toHaveBeenCalledTimes(3)
// L127
expect(host.onDoubleClick).toHaveBeenCalledOnce()
// L132
expect(host.onSelect).toHaveBeenCalledTimes(3)
// L136
expect(host.onSelect).toHaveBeenCalledTimes(3)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L101　無法靜態確認 { core, fixture, host } 的值

```ts
renderGraph()
```

- L103　無法靜態確認 first 的值

```ts
core.getElementById("ARCHIVE:x")
```

- L104　無法靜態確認 second 的值

```ts
core.getElementById("ARCHIVE:y")
```

- L123　無法靜態確認 conceptNode 的值

```ts
core.getElementById("CONCEPT:x")
```

- L12　無法靜態確認 { default: cytoscape } 的值

```ts
await importOriginal<{
        default: typeof import("cytoscape");
    }>()
```

- L16　無法靜態確認 core 的值

```ts
cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        })
```

- L21　無法靜態確認 createLayout 的值

```ts
core.layout.bind(core)
```

- L73　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(GraphHost)
```

- L75　無法靜態確認 core 的值

```ts
graph.current
```

- L10　無法靜態確認 graph 的值

```ts
vi.hoisted(() => ({ current: undefined as Core | undefined }))
```

<!-- sourceHash 0a3278b863ec4cd6486e0af26fc4f77fdc1acb382d676fa7a5eaf87a0029e338 -->

<a id="case-060ad22da464a7c4c190352354ed889f8d3e431d466888a38de4a5645fd4ef58"></a>

## opens only the Archive under the middle button after zooming and panning

待分析 · frontend/src/widgets/concept-explorer/ui/concept-explorer.component.spec.ts#L139 列 1

靜態擷取（static）　適用 hooks L80

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "concept",
    "line": 34,
    "value": {
      "data": {
        "id": "CONCEPT:x",
        "entityType": "CONCEPT",
        "entityId": "x"
      }
    }
  },
  {
    "name": "archive",
    "line": 37,
    "value": {
      "data": {
        "id": "ARCHIVE:x",
        "entityType": "ARCHIVE",
        "entityId": "x"
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L72、L10、L41、L34、L37

### Mock 設定

```ts
// L144
vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(
        new DOMRect(100, 80, 400, 300),
    )
// L144
vi.spyOn(canvas, "getBoundingClientRect")
// L11
vi.mock("cytoscape", async (importOriginal) => {
    const { default: cytoscape } = await importOriginal<{
        default: typeof import("cytoscape");
    }>();
    const createGraph = (options: CytoscapeOptions) => {
        const core = cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        });
        const createLayout = core.layout.bind(core);
        vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        );
        graph.current = core;
        return core;
    };
    return { default: Object.assign(createGraph, { use: vi.fn() }) };
})
// L22
vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        )
// L22
vi.spyOn(core, "layout")
// L31
vi.fn()
// L83
vi.restoreAllMocks()
// L10
vi.hoisted(() => ({ current: undefined as Core | undefined }))
// L65
vi.fn<(node: RelationshipEntityReference) => void>()
// L67
vi.fn<(node: RelationshipEntityReference) => void>()
// L69
vi.fn<(node: RelationshipEntityReference) => void>()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L159
expect(click(2, 155, 145)).toBe(true)
// L160
expect(click(1, 115, 85)).toBe(true)
// L161
expect(click(1, 300, 200)).toBe(true)
// L162
expect(click(1, 155, 145)).toBe(false)
// L163
expect(host.onMiddleClick).toHaveBeenCalledExactlyOnceWith({
        entityType: "ARCHIVE",
        id: "x",
    })
// L167
expect(host.onSelect).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L140　無法靜態確認 { core, fixture, host } 的值

```ts
renderGraph()
```

- L141　無法靜態確認 canvas 的值

```ts
fixture.nativeElement.querySelector(
        "widget-concept-explorer > div > div",
    )
```

- L12　無法靜態確認 { default: cytoscape } 的值

```ts
await importOriginal<{
        default: typeof import("cytoscape");
    }>()
```

- L16　無法靜態確認 core 的值

```ts
cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        })
```

- L21　無法靜態確認 createLayout 的值

```ts
core.layout.bind(core)
```

- L73　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(GraphHost)
```

- L75　無法靜態確認 core 的值

```ts
graph.current
```

- L10　無法靜態確認 graph 的值

```ts
vi.hoisted(() => ({ current: undefined as Core | undefined }))
```

<!-- sourceHash 6b3c56190a452ca7b9732a6bd26928f587ec97b275d5c38ef6622fce2a954d3b -->

<a id="case-26e455f896a7efb2a73c1244c4e54c13ce18ec2c2a8e2afbb8e7cfae69d88f71"></a>

## keeps the graph, viewport and dragged positions across panel selections and close

待分析 · frontend/src/widgets/concept-explorer/ui/concept-explorer.component.spec.ts#L170 列 1

靜態擷取（static）　適用 hooks L80

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "concept",
    "line": 34,
    "value": {
      "data": {
        "id": "CONCEPT:x",
        "entityType": "CONCEPT",
        "entityId": "x"
      }
    }
  },
  {
    "name": "archive",
    "line": 37,
    "value": {
      "data": {
        "id": "ARCHIVE:x",
        "entityType": "ARCHIVE",
        "entityId": "x"
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L72、L10、L41、L34、L37

### Mock 設定

```ts
// L11
vi.mock("cytoscape", async (importOriginal) => {
    const { default: cytoscape } = await importOriginal<{
        default: typeof import("cytoscape");
    }>();
    const createGraph = (options: CytoscapeOptions) => {
        const core = cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        });
        const createLayout = core.layout.bind(core);
        vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        );
        graph.current = core;
        return core;
    };
    return { default: Object.assign(createGraph, { use: vi.fn() }) };
})
// L22
vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        )
// L22
vi.spyOn(core, "layout")
// L31
vi.fn()
// L83
vi.restoreAllMocks()
// L10
vi.hoisted(() => ({ current: undefined as Core | undefined }))
// L65
vi.fn<(node: RelationshipEntityReference) => void>()
// L67
vi.fn<(node: RelationshipEntityReference) => void>()
// L69
vi.fn<(node: RelationshipEntityReference) => void>()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L179
expect(graph.current).toBe(core)
// L180
expect(core.layout).not.toHaveBeenCalled()
// L181
expect(core.zoom()).toBe(1.8)
// L182
expect(core.pan()).toEqual({ x: 12, y: -42 })
// L183
expect(core.getElementById("ARCHIVE:x").position()).toEqual({
            x: 124,
            y: 73,
        })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L171　無法靜態確認 { core, fixture, host } 的值

```ts
renderGraph()
```

- L172　無法靜態確認 node 的值

```ts
core.getElementById("ARCHIVE:x")
```

- L12　無法靜態確認 { default: cytoscape } 的值

```ts
await importOriginal<{
        default: typeof import("cytoscape");
    }>()
```

- L16　無法靜態確認 core 的值

```ts
cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        })
```

- L21　無法靜態確認 createLayout 的值

```ts
core.layout.bind(core)
```

- L73　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(GraphHost)
```

- L75　無法靜態確認 core 的值

```ts
graph.current
```

- L10　無法靜態確認 graph 的值

```ts
vi.hoisted(() => ({ current: undefined as Core | undefined }))
```

<!-- sourceHash 721763dd2accf7b99230bed1f812cc7d611fe0c15a171cb9c113e3a66fa5826d -->

<a id="case-7bf5d585367d6d13c860064ea996a8f36f360bf6ed8dcac4d417f0988c36f699"></a>

## reapplies the selected node as graph data changes and releases the graph on destroy

待分析 · frontend/src/widgets/concept-explorer/ui/concept-explorer.component.spec.ts#L190 列 1

靜態擷取（static）　適用 hooks L80

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "concept",
    "line": 34,
    "value": {
      "data": {
        "id": "CONCEPT:x",
        "entityType": "CONCEPT",
        "entityId": "x"
      }
    }
  },
  {
    "name": "archive",
    "line": 37,
    "value": {
      "data": {
        "id": "ARCHIVE:x",
        "entityType": "ARCHIVE",
        "entityId": "x"
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L72、L34、L37、L10、L41

### Mock 設定

```ts
// L11
vi.mock("cytoscape", async (importOriginal) => {
    const { default: cytoscape } = await importOriginal<{
        default: typeof import("cytoscape");
    }>();
    const createGraph = (options: CytoscapeOptions) => {
        const core = cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        });
        const createLayout = core.layout.bind(core);
        vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        );
        graph.current = core;
        return core;
    };
    return { default: Object.assign(createGraph, { use: vi.fn() }) };
})
// L22
vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        )
// L22
vi.spyOn(core, "layout")
// L31
vi.fn()
// L83
vi.restoreAllMocks()
// L10
vi.hoisted(() => ({ current: undefined as Core | undefined }))
// L65
vi.fn<(node: RelationshipEntityReference) => void>()
// L67
vi.fn<(node: RelationshipEntityReference) => void>()
// L69
vi.fn<(node: RelationshipEntityReference) => void>()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L193
expect(selected()).toEqual(["CONCEPT:x"])
// L196
expect(selected()).toEqual(["ARCHIVE:x"])
// L200
expect(selected()).toEqual([])
// L203
expect(selected()).toEqual(["ARCHIVE:x"])
// L206
expect(selected()).toEqual([])
// L209
expect(core.destroyed()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L191　無法靜態確認 { fixture, core, host } 的值

```ts
renderGraph()
```

- L12　無法靜態確認 { default: cytoscape } 的值

```ts
await importOriginal<{
        default: typeof import("cytoscape");
    }>()
```

- L16　無法靜態確認 core 的值

```ts
cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        })
```

- L21　無法靜態確認 createLayout 的值

```ts
core.layout.bind(core)
```

- L73　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(GraphHost)
```

- L75　無法靜態確認 core 的值

```ts
graph.current
```

- L10　無法靜態確認 graph 的值

```ts
vi.hoisted(() => ({ current: undefined as Core | undefined }))
```

<!-- sourceHash 06893853c5cc6eff34c8f1b8b15af0721ff5d91c82c05941618462481eeabf92 -->

<a id="case-fa2e16d8784d2090d21fadd84acee7f9ca91bd91b245cfb481ebf07d85570a06"></a>

## retains common nodes and the viewport while loading and adding graph data

待分析 · frontend/src/widgets/concept-explorer/ui/concept-explorer.component.spec.ts#L212 列 1

靜態擷取（static）　適用 hooks L80

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archive",
    "line": 37,
    "value": {
      "data": {
        "id": "ARCHIVE:x",
        "entityType": "ARCHIVE",
        "entityId": "x"
      }
    }
  },
  {
    "name": "concept",
    "line": 34,
    "value": {
      "data": {
        "id": "CONCEPT:x",
        "entityType": "CONCEPT",
        "entityId": "x"
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L72、L37、L34、L10、L41

### Mock 設定

```ts
// L11
vi.mock("cytoscape", async (importOriginal) => {
    const { default: cytoscape } = await importOriginal<{
        default: typeof import("cytoscape");
    }>();
    const createGraph = (options: CytoscapeOptions) => {
        const core = cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        });
        const createLayout = core.layout.bind(core);
        vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        );
        graph.current = core;
        return core;
    };
    return { default: Object.assign(createGraph, { use: vi.fn() }) };
})
// L22
vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        )
// L22
vi.spyOn(core, "layout")
// L31
vi.fn()
// L83
vi.restoreAllMocks()
// L10
vi.hoisted(() => ({ current: undefined as Core | undefined }))
// L65
vi.fn<(node: RelationshipEntityReference) => void>()
// L67
vi.fn<(node: RelationshipEntityReference) => void>()
// L69
vi.fn<(node: RelationshipEntityReference) => void>()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L220
expect(existing.removed()).toBe(false)
// L236
expect(existing.removed()).toBe(false)
// L237
expect(existing.locked()).toBe(false)
// L238
expect(existing.position()).toEqual({ x: 12, y: 40 })
// L239
expect(core.getElementById("CONCEPT:new").length).toBe(1)
// L240
expect(core.getElementById("ARCHIVE:y").length).toBe(0)
// L241
expect(core.layout).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ fit: false }),
    )
// L244
expect(core.zoom()).toBe(2)
// L245
expect(core.pan()).toEqual({ x: 30, y: -23 })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L213　無法靜態確認 { fixture, core, host } 的值

```ts
renderGraph()
```

- L214　無法靜態確認 existing 的值

```ts
core.getElementById("ARCHIVE:x")
```

- L12　無法靜態確認 { default: cytoscape } 的值

```ts
await importOriginal<{
        default: typeof import("cytoscape");
    }>()
```

- L16　無法靜態確認 core 的值

```ts
cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        })
```

- L21　無法靜態確認 createLayout 的值

```ts
core.layout.bind(core)
```

- L73　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(GraphHost)
```

- L75　無法靜態確認 core 的值

```ts
graph.current
```

- L10　無法靜態確認 graph 的值

```ts
vi.hoisted(() => ({ current: undefined as Core | undefined }))
```
