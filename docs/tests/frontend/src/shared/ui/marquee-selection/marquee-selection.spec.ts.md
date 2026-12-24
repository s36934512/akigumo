# frontend/src/shared/ui/marquee-selection/marquee-selection.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 1

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import {
    getEdgeVelocity,
    getMarqueeBounds,
    intersectsMarquee,
    mergeMarqueeSelection,
} from "./marquee-selection"; // frontend/src/shared/ui/marquee-selection/marquee-selection.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 55bacd6a185bdc82e80807f7b2f72b84056d51dbab29b07b32035ca36a217928 -->

<a id="case-4eebc91bc16db80eade01bb2e690c580a3785792c23b72bc79ec0dcadfddb04d"></a>

## normalizes every drag direction and intersects partial items and touching edges

待分析 · frontend/src/shared/ui/marquee-selection/marquee-selection.spec.ts#L8 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "bounds",
    "line": 9,
    "value": {
      "left": 10,
      "right": 40,
      "top": 15,
      "bottom": 60
    }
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
// L12
expect(getMarqueeBounds({ x, y }, { x: 50 - x, y: 75 - y })).toEqual(bounds)
// L15
expect(intersectsMarquee(bounds, new DOMRect(20, 20, 3, 3))).toBe(true)
// L16
expect(intersectsMarquee(bounds, new DOMRect(0, 0, 11, 17))).toBe(true)
// L17
expect(intersectsMarquee(bounds, new DOMRect(40, 60, 10, 20))).toBe(true)
// L18
expect(intersectsMarquee(bounds, new DOMRect(41, 20, 10, 20))).toBe(false)
// L19
expect(intersectsMarquee(bounds, new DOMRect(0, 61, 90, 1))).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告

<!-- sourceHash 5ca1ec3ce81bbf930f7cebaabe07106f4288dfc9c20b7094528eb5808632bf57 -->

<a id="case-a9cd7a1fb11743d461c124aa8850db2495d098f7a8145f442607acb08d4c77bc"></a>

## recomputes toggles and additions from the original IDs including off-page selections

待分析 · frontend/src/shared/ui/marquee-selection/marquee-selection.spec.ts#L22 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "hitList",
    "line": 24,
    "value": [
      "a",
      "b"
    ]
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
// L25
expect([...mergeMarqueeSelection(initialSet, hitList, "replace")]).toEqual(["a", "b"])
// L26
expect([...mergeMarqueeSelection(initialSet, hitList, "add")]).toEqual(["elsewhere", "a", "b"])
// L27
expect([...mergeMarqueeSelection(initialSet, hitList, "toggle")]).toEqual(["elsewhere", "b"])
// L28
expect([...mergeMarqueeSelection(initialSet, ["b"], "toggle")]).toEqual([
        "elsewhere",
        "a",
        "b",
    ])
// L33
expect([...initialSet]).toEqual(["elsewhere", "a"])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L23　無法靜態確認 initialSet 的值

```ts
new Set(["elsewhere", "a"])
```

<!-- sourceHash 3b178d9fa85232f05cef5c34ad5ea045238d8adea5846edc1d3af785185e7701 -->

<a id="case-def3b34c5d2d936a834d7ac4bc836d1d40ca6984bbddd38b076bb793fd712751"></a>

## accelerates towards either edge, with a neutral center even on small viewports

待分析 · frontend/src/shared/ui/marquee-selection/marquee-selection.spec.ts#L36 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L37
expect(getEdgeVelocity(30, 60)).toBe(0)
// L38
expect(getEdgeVelocity(0, 200)).toBeLessThan(getEdgeVelocity(20, 200))
// L39
expect(getEdgeVelocity(20, 200)).toBeLessThan(0)
// L40
expect(getEdgeVelocity(200, 200)).toBeGreaterThan(getEdgeVelocity(180, 200))
// L41
expect(getEdgeVelocity(180, 200)).toBeGreaterThan(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告
