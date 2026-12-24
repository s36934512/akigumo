# frontend/src/entities/archive/ui/media-viewer/media-viewer.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 18

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { MediaViewerComponent } from "./media-viewer.component"; // frontend/src/entities/archive/ui/media-viewer/media-viewer.component.ts
```

### 共用前置與清理

```ts
// L20
afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
})
```

<!-- sourceHash ab69fbe1e441f5a4aa4b263421b4eb9f12f7ae3a30d72ae537024296e3a6d617 -->

<a id="case-dcc65c6bd6da7cb3b5438709478549b9a93625c1476cafca800e6a183da1c42e"></a>

## falls back on decode errors and resets the error for the next file

待分析 · frontend/src/entities/archive/ui/media-viewer/media-viewer.component.spec.ts#L44 列 1

靜態擷取（static）　適用 hooks L20

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L26

### Mock 設定

```ts
// L45
vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue(
        "maybe",
    )
// L45
vi.spyOn(HTMLMediaElement.prototype, "canPlayType")
// L48
vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {})
// L48
vi.spyOn(HTMLMediaElement.prototype, "pause")
// L49
vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {})
// L49
vi.spyOn(HTMLMediaElement.prototype, "load")
// L6
vi.mock("@google/model-viewer", () => {
    class ModelElement extends HTMLElement {
        static mapURLs = vi.fn();
        availableAnimations = ["Walk"];
        paused = true;
        pause = vi.fn();
        play = vi.fn();
        resetTurntableRotation = vi.fn();
        jumpCameraToGoal = vi.fn();
    }
    customElements.define("model-viewer", ModelElement);
    return { ModelViewerElement: ModelElement };
})
// L8
vi.fn()
// L11
vi.fn()
// L12
vi.fn()
// L13
vi.fn()
// L14
vi.fn()
// L22
vi.restoreAllMocks()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L55
expect(video.controls).toBe(true)
// L58
expect(video.playbackRate).toBe(1.5)
// L61
expect(host.textContent).toContain("請下載原始檔案")
// L62
expect(video.hasAttribute("src")).toBe(false)
// L64
expect(host.querySelector("img")?.getAttribute("src")).toBe("/photo")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L50　無法靜態確認 { host, fixture, showFile } 的值

```ts
renderViewer()
```

- L52　無法靜態確認 video 的值

```ts
host.querySelector("video")
```

- L53　無法靜態確認 speed 的值

```ts
host.querySelector("select")
```

- L27　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(MediaViewerComponent)
```

- L28　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

<!-- sourceHash 084d2686e697f7b7feff879f65d5de604d100d929befb5e9f322f717b6c9513c -->

<a id="case-5d50d68a7d9972ff90c5b27176779e3166666b5c2963949aae8be79f1def9fcf"></a>

## releases GLB resources on model replacement and aborts a pending download on close

待分析 · frontend/src/entities/archive/ui/media-viewer/media-viewer.component.spec.ts#L81 列 1

靜態擷取（static）　適用 hooks L20

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L67、L26

### Mock 設定

```ts
// L85
vi
        .fn()
        .mockResolvedValueOnce(response)
        .mockImplementationOnce(() => new Promise(() => {}))
// L85
vi
        .fn()
        .mockResolvedValueOnce(response)
// L85
vi
        .fn()
// L89
vi.stubGlobal("fetch", fetchFile)
// L90
vi.fn()
// L91
vi.stubGlobal(
        "URL",
        Object.assign(class extends URL {}, {
            createObjectURL: () => "blob:test",
            revokeObjectURL: revoke,
        }),
    )
// L6
vi.mock("@google/model-viewer", () => {
    class ModelElement extends HTMLElement {
        static mapURLs = vi.fn();
        availableAnimations = ["Walk"];
        paused = true;
        pause = vi.fn();
        play = vi.fn();
        resetTurntableRotation = vi.fn();
        jumpCameraToGoal = vi.fn();
    }
    customElements.define("model-viewer", ModelElement);
    return { ModelViewerElement: ModelElement };
})
// L8
vi.fn()
// L11
vi.fn()
// L12
vi.fn()
// L13
vi.fn()
// L14
vi.fn()
// L22
vi.restoreAllMocks()
// L68
vi.stubGlobal(
        "WebGL2RenderingContext",
        class {
            getExtension() {
                return null;
            }
        },
    )
// L76
vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
        new WebGL2RenderingContext(),
    )
// L76
vi.spyOn(HTMLCanvasElement.prototype, "getContext")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L102
expect(model.src).toBe("blob:test")
// L107
expect(model.play).toHaveBeenCalledOnce()
// L110
expect(model.autoRotate).toBe(true)
// L112
expect(model.jumpCameraToGoal).toHaveBeenCalledOnce()
// L115
expect(host.querySelector("model-viewer")).not.toBe(model)
// L116
expect(model.pause).toHaveBeenCalledOnce()
// L117
expect(model.src).toBeNull()
// L118
expect(model.autoRotate).toBe(false)
// L119
expect(revoke).toHaveBeenCalledWith("blob:test")
// L121
expect(signal.aborted).toBe(false)
// L123
expect(signal.aborted).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L83　無法靜態確認 header 的值

```ts
new Uint32Array([0x46546c67, 2, 12])
```

- L84　無法靜態確認 response 的值

```ts
{ ok: true, blob: async () => new Blob([header]) }
```

- L85　無法靜態確認 fetchFile 的值

```ts
vi
        .fn()
        .mockResolvedValueOnce(response)
        .mockImplementationOnce(() => new Promise(() => {}))
```

- L90　無法靜態確認 revoke 的值

```ts
vi.fn()
```

- L98　無法靜態確認 { fixture, showFile, host } 的值

```ts
renderViewer()
```

- L100　無法靜態確認 model 的值

```ts
host.querySelector("model-viewer")
```

- L105　無法靜態確認 buttonList 的值

```ts
host.querySelectorAll("button")
```

- L120　無法靜態確認 signal 的值

```ts
fetchFile.mock.calls[1][1].signal
```

- L27　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(MediaViewerComponent)
```

- L28　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

<!-- sourceHash 56b5ada1a190c75271b895961b8ab6615b2074db758dba8d76626e575a6b300b -->

<a id="case-128ce416fe8b0be59825340d37ccc9fbe7b6e1c1413983bfd126d0aaec56f40f"></a>

## rejects invalid GLB content without handing it to the renderer

待分析 · frontend/src/entities/archive/ui/media-viewer/media-viewer.component.spec.ts#L126 列 1

靜態擷取（static）　適用 hooks L20

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L67、L26

### Mock 設定

```ts
// L128
vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
            ok: true,
            blob: async () => new Blob(["invalid"]),
        }),
    )
// L130
vi.fn().mockResolvedValue({
            ok: true,
            blob: async () => new Blob(["invalid"]),
        })
// L130
vi.fn()
// L6
vi.mock("@google/model-viewer", () => {
    class ModelElement extends HTMLElement {
        static mapURLs = vi.fn();
        availableAnimations = ["Walk"];
        paused = true;
        pause = vi.fn();
        play = vi.fn();
        resetTurntableRotation = vi.fn();
        jumpCameraToGoal = vi.fn();
    }
    customElements.define("model-viewer", ModelElement);
    return { ModelViewerElement: ModelElement };
})
// L8
vi.fn()
// L11
vi.fn()
// L12
vi.fn()
// L13
vi.fn()
// L14
vi.fn()
// L22
vi.restoreAllMocks()
// L68
vi.stubGlobal(
        "WebGL2RenderingContext",
        class {
            getExtension() {
                return null;
            }
        },
    )
// L76
vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
        new WebGL2RenderingContext(),
    )
// L76
vi.spyOn(HTMLCanvasElement.prototype, "getContext")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L139
expect(host.textContent).toContain("請下載原始檔案")
// L140
expect(host.querySelector("model-viewer")).toBeNull()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L135　無法靜態確認 { fixture, host, showFile } 的值

```ts
renderViewer()
```

- L27　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(MediaViewerComponent)
```

- L28　無法靜態確認 host 的值

```ts
fixture.nativeElement
```
