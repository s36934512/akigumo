# frontend/src/features/reorder-archive/ui/move-archive-group.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 2

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { moveArchiveGroup } from "./move-archive-group"; // frontend/src/features/reorder-archive/ui/move-archive-group.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash b4a34bbf2b67bb941054ae16797be058eb066091dfdbcdc1b5da2d480f665e7e -->

<a id="case-c890296210440451c238411d45c76e9c15c6b0a3d733c90c12ad1553f03b01b5"></a>

## moves $selected from $from to $to in placement order

待分析 · frontend/src/features/reorder-archive/ui/move-archive-group.spec.ts#L5 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 5,
    "value": [
      {
        "selected": "",
        "from": 1,
        "to": 4,
        "expected": "acdebf"
      },
      {
        "selected": "db",
        "from": 4,
        "to": 1,
        "expected": "aebcdf"
      },
      {
        "selected": "bc",
        "from": 1,
        "to": 5,
        "expected": "adefbc"
      },
      {
        "selected": "cb",
        "from": 2,
        "to": 0,
        "expected": "bcadef"
      },
      {
        "selected": "db",
        "from": 1,
        "to": 4,
        "expected": "acebdf"
      },
      {
        "selected": "db",
        "from": 3,
        "to": 2,
        "expected": "abdcef"
      },
      {
        "selected": "fca",
        "from": 5,
        "to": 0,
        "expected": "acfbde"
      },
      {
        "selected": "fca",
        "from": 0,
        "to": 5,
        "expected": "bdeacf"
      }
    ]
  },
  {
    "name": "originalList",
    "line": 3,
    "value": [
      "a",
      "b",
      "c",
      "d",
      "e",
      "f"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L3

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L18
expect(moveArchiveGroup(originalList, selectedSet, from, to)).toEqual([
            ...expected,
        ])
// L21
expect(originalList.join("")).toBe("abcdef")
// L22
expect([...selectedSet].join("")).toBe(selected)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L17　無法靜態確認 selectedSet 的值

```ts
new Set(selected)
```

<!-- sourceHash 174558bce5d8c0f27a78612ecbf21dabd3a4b807373f1b3ce295a946fdd4d7ae -->

<a id="case-7fb252ad758f1436069708d6c0bd8e2738e58563866fda469f544a4913b8abb2"></a>

## ignores invalid or unchanged drops %i to %i

待分析 · frontend/src/features/reorder-archive/ui/move-archive-group.spec.ts#L26 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "originalList",
    "line": 3,
    "value": [
      "a",
      "b",
      "c",
      "d",
      "e",
      "f"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L3

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L35
expect(moveArchiveGroup(originalList, new Set(["b", "c"]), from, to)).toBe(
        originalList,
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L26　無法靜態確認 參數表 的值

```ts
[
    [-1, 1],
    [0, 6],
    [1, 1],
    [1, 2],
    [2, 1],
    [1.5, 2],
    [NaN, 0],
]
```

<!-- sourceHash a8f59d4d5e3531c715656e21257dbf94660f55cc32b31fde7b5f3d8870922d56 -->

<a id="case-04d3af751504a225ea0194472242fec405c4913bb76c98b2e914fcf752c64707"></a>

## refuses partial moves if a selected ID is absent

待分析 · frontend/src/features/reorder-archive/ui/move-archive-group.spec.ts#L40 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "originalList",
    "line": 3,
    "value": [
      "a",
      "b",
      "c",
      "d",
      "e",
      "f"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L3

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L41
expect(moveArchiveGroup(originalList, new Set(["a", "gone"]), 0, 4)).toBe(
        originalList,
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告
