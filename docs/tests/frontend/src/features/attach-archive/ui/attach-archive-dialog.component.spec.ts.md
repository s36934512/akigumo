# frontend/src/features/attach-archive/ui/attach-archive-dialog.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 12

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { AttachArchiveDialogComponent } from "./attach-archive-dialog.component"; // frontend/src/features/attach-archive/ui/attach-archive-dialog.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash a9f9abad29bda888c8a22a559c2aafff8f50fcb290be87309a5470aa1bac42d8 -->

<a id="case-7226d92f4133a552d7ccbd5f280662f2927fff6c66b3db465e921de15b38c54c"></a>

## selects multiple %s and waits for completion

待分析 · frontend/src/features/attach-archive/ui/attach-archive-dialog.component.spec.ts#L51 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 51,
    "value": [
      "parents",
      "children"
    ]
  },
  {
    "name": "y",
    "line": 58,
    "value": "11111111-1111-4111-8111-111111111111"
  },
  {
    "name": "parent",
    "line": 59,
    "value": {
      "type": "ARCHIVE",
      "archiveId": "11111111-1111-4111-8111-111111111111"
    }
  },
  {
    "name": "parentIdMap",
    "line": 10,
    "value": {
      "COLLECTION": "00000000-0000-4000-8000-000000000001",
      "SERIES": "00000000-0000-4000-8000-000000000002",
      "WORK": "00000000-0000-4000-8000-000000000003"
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L10、L16

### Mock 設定

```ts
// L61
vi.fn()
// L62
vi.fn().mockResolvedValue({ workflowId: "attach" })
// L62
vi.fn()
// L63
vi
            .fn()
            .mockResolvedValueOnce({ status: "PENDING" })
            .mockResolvedValue({ status: "SUCCESS" })
// L63
vi
            .fn()
            .mockResolvedValueOnce({ status: "PENDING" })
// L63
vi
            .fn()
// L77
vi
                            .fn()
                            .mockResolvedValue(createParentPage(["COLLECTION", "SERIES", "WORK"]))
// L77
vi
                            .fn()
// L80
vi.fn().mockResolvedValue({
                            targetNameList: parents ? ["X", "Y"] : ["Parent"],
                            candidateList: parents
                                ? [
                                      { id: "ROOT", existingCount: 2 },
                                      { id: a, existingCount: 1 },
                                      { id: b, existingCount: 0 },
                                  ]
                                : [
                                      { id: a, existingCount: 0 },
                                      { id: b, existingCount: 0 },
                                      { id: x, existingCount: 1 },
                                  ],
                        })
// L80
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L105
expect(host.querySelectorAll('input[type="checkbox"]:enabled')).toHaveLength(2)
// L107
expect(host.querySelectorAll('input[type="checkbox"]:disabled')).toHaveLength(1)
// L108
expect(host.textContent).toContain(parents ? "選擇上層位置" : "選擇既有子項目")
// L111
expect(host.textContent).toContain("預計新增 " + (parents ? 3 : 2) + " 筆關係")
// L115
expect(status).toHaveBeenCalledWith("attach")
// L116
expect(close).not.toHaveBeenCalled()
// L117
expect(client.getQueryState(key)?.isInvalidated).toBe(false)
// L118
expect(attach).toHaveBeenCalledWith(
            parents
                ? {
                      parentList: [
                          { type: "ARCHIVE", archiveId: a },
                          { type: "ARCHIVE", archiveId: b },
                      ],
                      childArchiveIdList: [x, y],
                  }
                : { parentList: [parent], childArchiveIdList: [a, b] },
        )
// L129
expect(close).toHaveBeenCalled()
// L130
expect(client.getQueryState(key)?.isInvalidated).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L54　無法靜態確認 parents 的值

```ts
direction === "parents"
```

- L55　無法靜態確認 a 的值

```ts
parentIdMap["COLLECTION"]
```

- L56　無法靜態確認 b 的值

```ts
parentIdMap["SERIES"]
```

- L57　無法靜態確認 x 的值

```ts
parentIdMap["WORK"]
```

- L60　無法靜態確認 target 的值

```ts
parents ? { childArchiveIdList: [x, y] } : { parent }
```

- L61　無法靜態確認 close 的值

```ts
vi.fn()
```

- L62　無法靜態確認 attach 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "attach" })
```

- L63　無法靜態確認 status 的值

```ts
vi
            .fn()
            .mockResolvedValueOnce({ status: "PENDING" })
            .mockResolvedValue({ status: "SUCCESS" })
```

- L67　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L68　無法靜態確認 key 的值

```ts
["archive", "parents", x]
```

- L100　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(AttachArchiveDialogComponent)
```

- L102　無法靜態確認 host 的值

```ts
fixture.nativeElement
```
