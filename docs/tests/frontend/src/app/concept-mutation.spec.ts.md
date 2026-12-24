# frontend/src/app/concept-mutation.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 10

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { provideHttpClient } from "@angular/common/http";
import {
    HttpTestingController,
    provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { injectAddArchiveConceptMutation } from "#app/features/add-archive-concept"; // frontend/src/features/add-archive-concept/index.ts
import { injectAddArchiveConceptPairMutation } from "#app/features/add-archive-concept-pair"; // frontend/src/features/add-archive-concept-pair/index.ts
import { injectCreateConceptMutation } from "#app/features/create-concept"; // frontend/src/features/create-concept/index.ts
import { injectDeleteConceptMutation } from "#app/features/delete-concept"; // frontend/src/features/delete-concept/index.ts
import { injectEditConceptMutation } from "#app/features/edit-concept"; // frontend/src/features/edit-concept/index.ts
import { injectRemoveArchiveConceptMutation } from "#app/features/remove-archive-concept"; // frontend/src/features/remove-archive-concept/index.ts
```

### 共用前置與清理

```ts
// L20
beforeEach(() => {
    TestBed.configureTestingModule({
        providers: [
            provideHttpClient(),
            provideHttpClientTesting(),
            provideTanStackQuery(() => new QueryClient()),
        ],
    });
})
// L29
afterEach(() => TestBed.inject(HttpTestingController).verify())
```

<!-- sourceHash 2d0595e0daa96a98fff9c7c4a7980236f7f6f2892e5778f862f70b11f1188327 -->

<a id="case-c0721117b9c838913cecbe4bdc6179503ea325f0b58ab24b4a0b030ec7fc4968"></a>

## submits registry metadata without marking the cache complete at acceptance

待分析 · frontend/src/app/concept-mutation.spec.ts#L40 列 1

靜態擷取（static）　適用 hooks L20、L29

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "draft",
    "line": 18,
    "value": {
      "name": "title",
      "metadata": {
        "items": [
          false,
          null,
          0
        ]
      }
    }
  },
  {
    "name": "workflowId",
    "line": 17,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L18、L31、L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L47
expect(result).resolves.toEqual({ workflowId })
// L48
expect(client.getQueryState(["concept", "list"])?.isInvalidated).toBe(
        false,
    )
// L36
expect(request.request.body).toEqual(body)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L41　無法靜態確認 client 的值

```ts
TestBed.inject(QueryClient)
```

- L43　無法靜態確認 mutation 的值

```ts
TestBed.runInInjectionContext(injectCreateConceptMutation)
```

- L44　無法靜態確認 result 的值

```ts
mutation.mutateAsync([draft])
```

- L32　無法靜態確認 request 的值

```ts
TestBed.inject(HttpTestingController).expectOne({
        url: `/api/v1/${path}`,
        method,
    })
```

<!-- sourceHash 28971db6fcdfe8271d7ca3999b2c7755189119b77531622ffdb444f78763e0dd -->

<a id="case-76ae0d93dd8c90bb00a6348d48fa77e04abee3d5ab4ff69069f53ee26864ad53"></a>

## sends editor, delete and archive association bodies to their own endpoints

待分析 · frontend/src/app/concept-mutation.spec.ts#L53 列 1

靜態擷取（static）　適用 hooks L20、L29

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "input",
    "line": 62,
    "value": [
      {
        "archiveId": "00000000-0000-4000-8000-000000000001",
        "conceptIdList": [
          "00000000-0000-4000-8000-000000000002"
        ],
        "newConceptList": [
          {
            "name": "title",
            "metadata": {
              "items": [
                false,
                null,
                0
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "name": "pairList",
    "line": 66,
    "value": [
      {
        "targetId": "00000000-0000-4000-8000-000000000001",
        "pairList": [
          {
            "statement": {
              "name": "key"
            },
            "value": [
              {
                "id": "00000000-0000-4000-8000-000000000002"
              },
              {
                "name": "title",
                "metadata": {
                  "items": [
                    false,
                    null,
                    0
                  ]
                }
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "name": "draft",
    "line": 18,
    "value": {
      "name": "title",
      "metadata": {
        "items": [
          false,
          null,
          0
        ]
      }
    }
  },
  {
    "name": "id",
    "line": 16,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "archiveId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "workflowId",
    "line": 17,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L18、L16、L15、L31、L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L88
expect(response).resolves.toEqual({ workflowId })
// L36
expect(request.request.body).toEqual(body)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L54　無法靜態確認 edit 的值

```ts
TestBed.runInInjectionContext(
        injectEditConceptMutation,
    ).mutateAsync({ ...draft, id })
```

- L57　無法靜態確認 deletion 的值

```ts
TestBed.runInInjectionContext(
        injectDeleteConceptMutation,
    ).mutateAsync({
        conceptIdList: [id],
    })
```

- L63　無法靜態確認 add 的值

```ts
TestBed.runInInjectionContext(
        injectAddArchiveConceptMutation,
    ).mutateAsync(input)
```

- L72　無法靜態確認 pair 的值

```ts
TestBed.runInInjectionContext(
        injectAddArchiveConceptPairMutation,
    ).mutateAsync(pairList)
```

- L75　無法靜態確認 remove 的值

```ts
TestBed.runInInjectionContext(
        injectRemoveArchiveConceptMutation,
    ).mutateAsync({
        archiveId,
        conceptIdList: [id],
    })
```

- L32　無法靜態確認 request 的值

```ts
TestBed.inject(HttpTestingController).expectOne({
        url: `/api/v1/${path}`,
        method,
    })
```
