# frontend/src/widgets/concept-set-editor/lib/association.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 8

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import {
    calculateAssociationDiff,
    calculateIntersections,
    applyAssociationChanges,
    getRegionTarget,
    planAssociationChanges,
} from "./association"; // frontend/src/widgets/concept-set-editor/lib/association.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 7f446edc31bd2608f9a64c58a8cb5fa94f98840ade500325494947472bc3ca71 -->

<a id="case-ff5dc8db72f4cc713d882a234128588a625ba7c629038f0930b313d6b79486ac"></a>

## partitions all exact regions for %i concepts, including empty zones

待分析 · frontend/src/widgets/concept-set-editor/lib/association.spec.ts#L9 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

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
      1,
      2,
      3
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
// L24
expect(regionList).toHaveLength(2 ** count)
// L25
expect(regionList.flatMap((set) => [...set])).toEqual([...draft.keys()])
// L26
expect(regionList.every((set) => set.size === 1)).toBe(true)
// L28
expect(calculateIntersections(draft, idList)[0].size).toBe(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L12　無法靜態確認 idList 的值

```ts
["A", "B", "C"].slice(0, count)
```

- L13　無法靜態確認 draft 的值

```ts
new Map(
            Array.from(
                { length: 2 ** count },
                (_, index) =>
                    [
                        String(index),
                        new Set(["D", ...idList.filter((_, i) => index & (1 << i))]),
                    ] as const,
            ),
        )
```

- L23　無法靜態確認 regionList 的值

```ts
calculateIntersections(draft, idList)
```

<!-- sourceHash 5037a0a9e0b31d9bb5d6401a0c4e5bc7ccc8e22e12448142b8af4ca827d2fdce -->

<a id="case-8e26b7abdae36e2bdf14a4cb1c48566ee9e862ba9297493ed6809a1a0a5e3d31"></a>

## adds, replaces and clears only participating memberships, then derives the final diff

待分析 · frontend/src/widgets/concept-set-editor/lib/association.spec.ts#L32 列 1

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
// L39
expect(added.get("one")).toEqual(new Set(["A", "B", "C", "D"]))
// L40
expect(calculateIntersections(added, ["A", "B", "C"])[7].has("one")).toBe(true)
// L41
expect(drop(0, "add")).toEqual(draft)
// L42
expect(drop(0, "replace").get("one")).toEqual(new Set(["D"]))
// L44
expect(replaced.get("one")).toEqual(new Set(["A", "B", "D"]))
// L46
expect(changeList).toEqual([
        { archiveId: "one", addConceptIdList: ["B"], removeConceptIdList: ["C"] },
    ])
// L49
expect(applyAssociationChanges(replaced, changeList, true)).toEqual(draft)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L33　無法靜態確認 draft 的值

```ts
new Map([["one", new Set(["A", "C", "D"])]])
```

- L35　無法靜態確認 target 的值

```ts
getRegionTarget(["A", "B", "C"], mask, mode)
```

- L38　無法靜態確認 added 的值

```ts
drop(3, "add")
```

- L43　無法靜態確認 replaced 的值

```ts
drop(3, "replace")
```

- L45　無法靜態確認 changeList 的值

```ts
calculateAssociationDiff(draft, replaced)
```
