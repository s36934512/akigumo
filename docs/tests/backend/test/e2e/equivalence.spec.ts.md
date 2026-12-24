# backend/test/e2e/equivalence.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 3

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { expect, test } from "vitest";
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { useBackend } from "../support/http.js"; // backend/test/support/http.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 0bd47f4d37280635003c7744374a4abfb927c6911eee4cfe8ae882a06c00da62 -->

<a id="case-d8dd408c74b32f6c75c424ff59379f4afa7c28b933984ab06cdcb3544341db05"></a>

## equivalence workflow maintains the projection across edge removal and Concept deletion

待分析 · backend/test/e2e/equivalence.spec.ts#L7 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "nameList",
    "line": 8,
    "value": [
      "Alpha",
      "Beta",
      "Gamma"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L5

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L9
expect(
        (
            await submit(
                "/ontology/registry",
                nameList.map((name) => ({ name })),
            )
        ).status,
    ).toBe("SUCCESS")
// L25
expect(result.status).toBe(200)
// L29
expect(
            (
                await submit("/ontology/equivalence", {
                    action,
                    itemList: targetIdList.map((targetId) => ({
                        sourceId: b,
                        targetId,
                    })),
                })
            ).status,
        ).toBe("SUCCESS")
// L42
expect(await read()).toMatchObject({
        memberList: expect.arrayContaining([
            expect.objectContaining({ id: b, direct: true }),
            expect.objectContaining({ id: c, direct: false }),
        ]),
    })
// L49
expect(await read()).toMatchObject({ groupId: null, memberList: [] })
// L51
expect(
        (await submit("/ontology", { conceptIdList: [b] }, "DELETE")).status,
    ).toBe("SUCCESS")
// L54
expect(await read()).toMatchObject({ groupId: null, memberList: [] })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L17　無法靜態確認 [a, b, c] 的值

```ts
(
        await prisma.concept.findMany({
            where: { name: { in: nameList } },
            orderBy: { name: "asc" },
        })
    ).map((row) => row.id)
```

- L24　無法靜態確認 result 的值

```ts
await get(`/ontology/equivalence?conceptId=${a}`)
```

- L5　無法靜態確認 { get, submit } 的值

```ts
useBackend()
```
