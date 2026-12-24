# frontend/src/shared/model/selection-store/selection.store.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 4

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　SelectionStore

### 匯入與環境依賴

```ts
import { SelectionStore } from "./selection.store"; // frontend/src/shared/model/selection-store/selection.store.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash d455a5029561553b23f9c3cd4daf59a24d195106b76005232a37d590a889068e -->

<a id="case-0da48168a0dda4f1678b3b0bec2c809bcca9965f6b516502c42e6dce12193d72"></a>

## SelectionStore › keeps the single target in sync when toggling between zero, one and multiple selections

待分析 · frontend/src/shared/model/selection-store/selection.store.spec.ts#L4 列 5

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
// L6
expect(store.hasSelection()).toBe(false)
// L7
expect(store.singleSelectedId()).toBeNull()
// L11
expect(store.selectedCount()).toBe(1)
// L12
expect(store.singleSelectedId()).toBe("first")
// L15
expect(store.hasSelection()).toBe(true)
// L16
expect(store.hasExactlyOneSelected()).toBe(false)
// L17
expect(store.singleSelectedId()).toBeNull()
// L18
expect(store.selectedIdList()).toEqual(["first", "second"])
// L22
expect(store.isSelected("first")).toBe(false)
// L23
expect(store.singleSelectedId()).toBe("second")
// L26
expect(store.selectedCount()).toBe(0)
// L27
expect(store.hasSelection()).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L5　無法靜態確認 store 的值

```ts
new SelectionStore()
```

<!-- sourceHash 0b8761bd032d29801bc82dc140fa3e1cd67ff4f12519d7b578ec6c0de03844ba -->

<a id="case-3e540e88b686f4e76593d953ccb66a59585d95b3766088a34917fdb21b0c36c4"></a>

## SelectionStore › replaces a batch in insertion order without mutating prior snapshots or the caller's list

待分析 · frontend/src/shared/model/selection-store/selection.store.spec.ts#L30 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "idList",
    "line": 34,
    "value": [
      "b",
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
// L39
expect(store.selectedIdList()).toEqual(["b", "a"])
// L40
expect(previousSet).toEqual(new Set(["old"]))
// L43
expect(batchSet).toEqual(new Set(["b", "a"]))
// L44
expect(store.selectedIdList()).toEqual([])
// L45
expect(store.singleSelectedId()).toBeNull()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L31　無法靜態確認 store 的值

```ts
new SelectionStore()
```

- L33　無法靜態確認 previousSet 的值

```ts
store.selectedIdSet()
```

- L38　無法靜態確認 batchSet 的值

```ts
store.selectedIdSet()
```
