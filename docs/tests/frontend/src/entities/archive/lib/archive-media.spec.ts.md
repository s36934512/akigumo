# frontend/src/entities/archive/lib/archive-media.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　4 / 0 / 4 / 0 / 2

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { vi } from "vitest";
import { getArchiveMediaType, selectMediaViewer } from "./archive-media"; // frontend/src/entities/archive/lib/archive-media.ts
```

### 共用前置與清理

```ts
// L4
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
})
```

<!-- sourceHash 4d853cb321c0e9312c2a7f8b9ccd57fc5c78230f9ed5b0342f602e4a969b3523 -->

<a id="case-01bbae05037f055e662c41ecbf2f933f6981c81ed9a5a13bec4c3c4230fa54a8"></a>

## detects %s / %s without creating a player

待分析 · frontend/src/entities/archive/lib/archive-media.spec.ts#L9 列 1 · each

靜態擷取（static）　適用 hooks L4

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 9,
    "value": [
      [
        "image/png",
        "mp4",
        "image"
      ],
      [
        null,
        "WEBP",
        "image"
      ],
      [
        "application/octet-stream",
        ".glb",
        "model"
      ],
      [
        "model/gltf-binary",
        null,
        "model"
      ],
      [
        "model/gltf+json",
        "gltf",
        "unsupported"
      ],
      [
        "application/pdf",
        "glb",
        "unsupported"
      ],
      [
        "video/quicktime",
        "mov",
        "unsupported"
      ],
      [
        "audio/mp4",
        "mp4",
        "unsupported"
      ],
      [
        null,
        "mp4",
        "video/mp4"
      ],
      [
        " VIDEO/WEBM ",
        null,
        "video/webm"
      ],
      [
        null,
        null,
        "unsupported"
      ]
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L24
vi.spyOn(document, "createElement")
// L5
vi.restoreAllMocks()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L25
expect(getArchiveMediaType({ mimeType, extensionCode })).toBe(expected)
// L26
expect(create).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L24　無法靜態確認 create 的值

```ts
vi.spyOn(document, "createElement")
```

<!-- sourceHash cd71c4b54b820d7c5630037700d48d53313b127798037a307a1bd2baf33a2c8b -->

<a id="case-9285aa5cef29547ef640c715bc70c01b89f8dac4c2ba3ae1e13ee970e76cc145"></a>

## checks video support with codec parameters before selecting a player

待分析 · frontend/src/entities/archive/lib/archive-media.spec.ts#L30 列 1

靜態擷取（static）　適用 hooks L4

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "mimeType",
    "line": 36,
    "value": "video/mp4; codecs=\"avc1.42E01E\""
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L31
vi
        .spyOn(HTMLMediaElement.prototype, "canPlayType")
        .mockReturnValueOnce("maybe")
        .mockReturnValueOnce("probably")
        .mockReturnValue("")
// L31
vi
        .spyOn(HTMLMediaElement.prototype, "canPlayType")
        .mockReturnValueOnce("maybe")
        .mockReturnValueOnce("probably")
// L31
vi
        .spyOn(HTMLMediaElement.prototype, "canPlayType")
        .mockReturnValueOnce("maybe")
// L31
vi
        .spyOn(HTMLMediaElement.prototype, "canPlayType")
// L5
vi.restoreAllMocks()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L37
expect(selectMediaViewer({ mimeType, extensionCode: null })).toBe("video")
// L38
expect(canPlay).toHaveBeenCalledWith(mimeType)
// L39
expect(selectMediaViewer({ mimeType: null, extensionCode: ".WEBM" })).toBe(
        "video",
    )
// L42
expect(canPlay).toHaveBeenLastCalledWith("video/webm")
// L43
expect(selectMediaViewer({ mimeType, extensionCode: "mp4" })).toBe(
        "unsupported",
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L31　無法靜態確認 canPlay 的值

```ts
vi
        .spyOn(HTMLMediaElement.prototype, "canPlayType")
        .mockReturnValueOnce("maybe")
        .mockReturnValueOnce("probably")
        .mockReturnValue("")
```

<!-- sourceHash 473439228417b0befd86ee9dc8b6d5ccbbe136297d140e5a966c0781a0ee7298 -->

<a id="case-4cbda1a00cc2c5249e827002a584ba3b4f12fb9f0a7291989f92acc99f967797"></a>

## requires WebGL 2 for GLB and preserves image decoding for older responses

待分析 · frontend/src/entities/archive/lib/archive-media.spec.ts#L48 列 1

靜態擷取（static）　適用 hooks L4

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L49
vi.stubGlobal("WebGL2RenderingContext", undefined)
// L5
vi.restoreAllMocks()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L50
expect(selectMediaViewer({ mimeType: null, extensionCode: "glb" })).toBe(
        "unsupported",
    )
// L53
expect(selectMediaViewer()).toBe("image")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告

<!-- sourceHash 8395993aca7f2a9a1c05ad787ee5ac6ef2ace12daeec99e9eee6b743c6270a10 -->

<a id="case-58e2adc42b5d393c51e89eb6877494866e902f8fe5989dc2db986418e2562cd7"></a>

## falls back when the browser exposes WebGL but refuses to create a context

待分析 · frontend/src/entities/archive/lib/archive-media.spec.ts#L56 列 1

靜態擷取（static）　適用 hooks L4

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L57
vi.stubGlobal("WebGL2RenderingContext", class {})
// L58
vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
// L58
vi.spyOn(HTMLCanvasElement.prototype, "getContext")
// L5
vi.restoreAllMocks()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L59
expect(
        selectMediaViewer({
            mimeType: "model/gltf-binary",
            extensionCode: "glb",
        }),
    ).toBe("unsupported")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告
