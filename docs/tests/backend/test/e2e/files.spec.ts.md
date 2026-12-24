# backend/test/e2e/files.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　8 / 0 / 8 / 0 / 61

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test as base, expect } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { seedArchive, seedPlacement } from "../support/archive.js"; // backend/test/support/archive.ts
import { useBackend } from "../support/http.js"; // backend/test/support/http.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash e223c122f3388b7b7da4c2b7ae18d3d885168a0a55fcb0db8bf87f3e67707473 -->

<a id="case-6f2ca8193807fa10b17e7783532c281fe4650c2e31d5859cdcbd8a5610bd4bf7"></a>

## reports only the DISPLAY_AS format and preserves video range headers

待分析 · backend/test/e2e/files.spec.ts#L35 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "currentFileFormat",
    "line": 42,
    "value": {
      "mimeType": "video/mp4",
      "extensionCode": "mp4"
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L14、L13

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L54
expect(await detail.json()).toMatchObject([expected])
// L59
expect(await list.json()).toMatchObject({
        data: { archiveList: [expected] },
    })
// L63
expect(await omitted.json()).not.toHaveProperty(
        "data.archiveList.0.currentFileFormat",
    )
// L67
expect(response.status).toBe(206)
// L68
expect(response.headers.get("content-type")).toBe("video/mp4")
// L69
expect(response.headers.get("content-range")).toBe("bytes 0-1/6")
// L70
expect(await response.text()).toBe("ab")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L38　無法靜態確認 parentId 的值

```ts
await seedArchive("work")
```

- L39　無法靜態確認 archiveId 的值

```ts
await seedArchive("clip", "FILE_CONTAINER")
```

- L52　無法靜態確認 expected 的值

```ts
{ currentFileId: fileId, currentFileFormat }
```

- L53　無法靜態確認 detail 的值

```ts
await send("/archive/id", { archiveId })
```

- L55　無法靜態確認 query 的值

```ts
{ type: "LIST_ARCHIVE", scope: { type: "PARENT", parentId } }
```

- L56　無法靜態確認 list 的值

```ts
await send("/archive/query", {
        query: { ...query, include: { currentFile: true } },
    })
```

- L62　無法靜態確認 omitted 的值

```ts
await send("/archive/query", { query })
```

- L66　無法靜態確認 response 的值

```ts
await get(`/raw/${fileId}`, { Range: "bytes=0-1" })
```

- L14　無法靜態確認 test 的值

```ts
base.extend<{ fileId: string }>({
    // biome-ignore lint/correctness/noEmptyPattern: Vitest reads fixture dependencies from the destructured parameter.
    fileId: async ({}, use) => {
        const dir = await mkdtemp(join(tmpdir(), "ak-file-"));
        try {
            const physicalPath = join(dir, "original");
            await writeFile(physicalPath, "abcdef");
            await utimes(physicalPath, 1700000000, 1700000000);
            const { id } = await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            });
            await use(id);
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    },
})
```

- L17　無法靜態確認 dir 的值

```ts
await mkdtemp(join(tmpdir(), "ak-file-"))
```

- L19　無法靜態確認 physicalPath 的值

```ts
join(dir, "original")
```

- L22　無法靜態確認 { id } 的值

```ts
await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            })
```

- L13　無法靜態確認 { get, send } 的值

```ts
useBackend()
```

<!-- sourceHash e3a9e5375237c1098f0ab9ffbab8238778a96b3fb0914a72861b8552cec9e9df -->

<a id="case-8823f4dabc021ab30fe187b253e898c39856b50e159b47bf7eb913b95d9b9cf0"></a>

## serves %s with exact content and range headers

待分析 · backend/test/e2e/files.spec.ts#L73 列 1 · for

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 73,
    "value": [
      [
        "bytes=1-3",
        "bcd",
        "1-3"
      ],
      [
        "bytes=-2",
        "ef",
        "4-5"
      ],
      [
        "bytes=4-",
        "ef",
        "4-5"
      ],
      [
        "bytes=5-99",
        "f",
        "5-5"
      ]
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L14、L13

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L82
expect(response.status).toBe(206)
// L83
expect(response.headers.get("content-type")).toBe("text/plain")
// L84
expect(response.headers.get("content-range")).toBe(
            "bytes " + bounds + "/6",
        )
// L87
expect(response.headers.get("content-length")).toBe(
            String(body.length),
        )
// L90
expect(response.headers.get("accept-ranges")).toBe("bytes")
// L91
expect(await response.text()).toBe(body)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L81　無法靜態確認 response 的值

```ts
await get("/raw/" + fileId, { Range: range })
```

- L14　無法靜態確認 test 的值

```ts
base.extend<{ fileId: string }>({
    // biome-ignore lint/correctness/noEmptyPattern: Vitest reads fixture dependencies from the destructured parameter.
    fileId: async ({}, use) => {
        const dir = await mkdtemp(join(tmpdir(), "ak-file-"));
        try {
            const physicalPath = join(dir, "original");
            await writeFile(physicalPath, "abcdef");
            await utimes(physicalPath, 1700000000, 1700000000);
            const { id } = await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            });
            await use(id);
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    },
})
```

- L17　無法靜態確認 dir 的值

```ts
await mkdtemp(join(tmpdir(), "ak-file-"))
```

- L19　無法靜態確認 physicalPath 的值

```ts
join(dir, "original")
```

- L22　無法靜態確認 { id } 的值

```ts
await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            })
```

- L13　無法靜態確認 { get, send } 的值

```ts
useBackend()
```

<!-- sourceHash 35506553d38163bb14fdbdc4ec0e7b7b30135b8a3dc105daea781eec1615c327 -->

<a id="case-98bd98f9ddc1f09eb53dcde5447c21e4365ca28f075c6d05f9049100df800f9e"></a>

## unsatisfiable range returns 416 with size and no content

待分析 · backend/test/e2e/files.spec.ts#L94 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L14、L13

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L98
expect(response.status).toBe(416)
// L99
expect(response.headers.get("content-range")).toBe("bytes */6")
// L100
expect(await response.text()).toBe("")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L97　無法靜態確認 response 的值

```ts
await get("/raw/" + fileId, { Range: "bytes=6-" })
```

- L14　無法靜態確認 test 的值

```ts
base.extend<{ fileId: string }>({
    // biome-ignore lint/correctness/noEmptyPattern: Vitest reads fixture dependencies from the destructured parameter.
    fileId: async ({}, use) => {
        const dir = await mkdtemp(join(tmpdir(), "ak-file-"));
        try {
            const physicalPath = join(dir, "original");
            await writeFile(physicalPath, "abcdef");
            await utimes(physicalPath, 1700000000, 1700000000);
            const { id } = await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            });
            await use(id);
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    },
})
```

- L17　無法靜態確認 dir 的值

```ts
await mkdtemp(join(tmpdir(), "ak-file-"))
```

- L19　無法靜態確認 physicalPath 的值

```ts
join(dir, "original")
```

- L22　無法靜態確認 { id } 的值

```ts
await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            })
```

- L13　無法靜態確認 { get, send } 的值

```ts
useBackend()
```

<!-- sourceHash b9f8eee896728897535c7e5c8b4274e52125e6aa2301dc631c65d9518927eb1c -->

<a id="case-fdc5ce2d2e505f420452fc04fcd07e2be8d10c73e3463d485780a823561c789b"></a>

## stale If-Range returns full file, a matching date resumes download

待分析 · backend/test/e2e/files.spec.ts#L102 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L14、L13

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L109
expect(response.status).toBe(200)
// L110
expect(await response.text()).toBe("abcdef")
// L115
expect(resumed.status).toBe(206)
// L116
expect(await resumed.text()).toBe("cdef")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L105　無法靜態確認 response 的值

```ts
await get("/download/" + fileId, {
        Range: "bytes=2-",
        "If-Range": new Date(0).toUTCString(),
    })
```

- L111　無法靜態確認 resumed 的值

```ts
await get("/download/" + fileId, {
        Range: "bytes=2-",
        "If-Range": response.headers.get("last-modified")!,
    })
```

- L14　無法靜態確認 test 的值

```ts
base.extend<{ fileId: string }>({
    // biome-ignore lint/correctness/noEmptyPattern: Vitest reads fixture dependencies from the destructured parameter.
    fileId: async ({}, use) => {
        const dir = await mkdtemp(join(tmpdir(), "ak-file-"));
        try {
            const physicalPath = join(dir, "original");
            await writeFile(physicalPath, "abcdef");
            await utimes(physicalPath, 1700000000, 1700000000);
            const { id } = await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            });
            await use(id);
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    },
})
```

- L17　無法靜態確認 dir 的值

```ts
await mkdtemp(join(tmpdir(), "ak-file-"))
```

- L19　無法靜態確認 physicalPath 的值

```ts
join(dir, "original")
```

- L22　無法靜態確認 { id } 的值

```ts
await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            })
```

- L13　無法靜態確認 { get, send } 的值

```ts
useBackend()
```

<!-- sourceHash 9aeb06528ccab3a296e667dc087773a9829406c6dcc5f02cd231b4a642c5c80a -->

<a id="case-956592f493f1ce58958dc38d901d9b3d4b8a4c6c22066340bd1077593f464061"></a>

## download follows DERIVED to original while raw reads the derived file

待分析 · backend/test/e2e/files.spec.ts#L118 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L14、L13

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L132
expect(raw.status).toBe(200)
// L133
expect(raw.headers.get("content-type")).toBe("application/octet-stream")
// L134
expect(await raw.text()).toContain("download follows DERIVED")
// L136
expect(response.status).toBe(200)
// L137
expect(response.headers.get("content-disposition")).toBe(
        `attachment; filename="_.txt"; filename*=UTF-8''%E7%A7%8B.txt`,
    )
// L140
expect(await response.text()).toBe("abcdef")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L121　無法靜態確認 derived 的值

```ts
await prisma.file.create({
        data: { physicalPath: import.meta.filename },
    })
```

- L131　無法靜態確認 raw 的值

```ts
await get("/raw/" + derived.id)
```

- L135　無法靜態確認 response 的值

```ts
await get("/download/" + derived.id)
```

- L14　無法靜態確認 test 的值

```ts
base.extend<{ fileId: string }>({
    // biome-ignore lint/correctness/noEmptyPattern: Vitest reads fixture dependencies from the destructured parameter.
    fileId: async ({}, use) => {
        const dir = await mkdtemp(join(tmpdir(), "ak-file-"));
        try {
            const physicalPath = join(dir, "original");
            await writeFile(physicalPath, "abcdef");
            await utimes(physicalPath, 1700000000, 1700000000);
            const { id } = await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            });
            await use(id);
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    },
})
```

- L17　無法靜態確認 dir 的值

```ts
await mkdtemp(join(tmpdir(), "ak-file-"))
```

- L19　無法靜態確認 physicalPath 的值

```ts
join(dir, "original")
```

- L22　無法靜態確認 { id } 的值

```ts
await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            })
```

- L13　無法靜態確認 { get, send } 的值

```ts
useBackend()
```

<!-- sourceHash 633543cc07f3b43f6f2acec35ad256a2412dcfd0354961991beceb4b86f17ddb -->

<a id="case-c7a77a6998c8a0e117213eeb04c81d80128b98edb7d43400ce121043b47f7bf2"></a>

## empty file supports full transfer but has no satisfiable suffix

待分析 · backend/test/e2e/files.spec.ts#L142 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L14、L13

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L148
expect(response.status).toBe(200)
// L149
expect(await response.text()).toBe("")
// L151
expect(suffix.status).toBe(416)
// L152
expect(suffix.headers.get("content-range")).toBe("bytes */0")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L145　無法靜態確認 file 的值

```ts
await prisma.file.findUniqueOrThrow({ where: { id: fileId } })
```

- L147　無法靜態確認 response 的值

```ts
await get("/raw/" + fileId)
```

- L150　無法靜態確認 suffix 的值

```ts
await get("/raw/" + fileId, { Range: "bytes=-1" })
```

- L14　無法靜態確認 test 的值

```ts
base.extend<{ fileId: string }>({
    // biome-ignore lint/correctness/noEmptyPattern: Vitest reads fixture dependencies from the destructured parameter.
    fileId: async ({}, use) => {
        const dir = await mkdtemp(join(tmpdir(), "ak-file-"));
        try {
            const physicalPath = join(dir, "original");
            await writeFile(physicalPath, "abcdef");
            await utimes(physicalPath, 1700000000, 1700000000);
            const { id } = await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            });
            await use(id);
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    },
})
```

- L17　無法靜態確認 dir 的值

```ts
await mkdtemp(join(tmpdir(), "ak-file-"))
```

- L19　無法靜態確認 physicalPath 的值

```ts
join(dir, "original")
```

- L22　無法靜態確認 { id } 的值

```ts
await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            })
```

- L13　無法靜態確認 { get, send } 的值

```ts
useBackend()
```

<!-- sourceHash 4ccda396fc71b9f7cf6e1848cf747b81e1864f40f1048a22fcd655d23c1e31d4 -->

<a id="case-be6afe6f1b051178ebe45ec32e5f85b3831d0e9dce59cf77a2f98c8796e893cc"></a>

## missing physical file returns the documented error

待分析 · backend/test/e2e/files.spec.ts#L154 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L14、L13

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L159
expect(response.status).toBe(404)
// L160
expect(await response.json()).toEqual({ error: "File not accessible" })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L155　無法靜態確認 { id } 的值

```ts
await prisma.file.create({
        data: { physicalPath: "/missing/" + randomUUID() },
    })
```

- L158　無法靜態確認 response 的值

```ts
await get("/raw/" + id)
```

- L14　無法靜態確認 test 的值

```ts
base.extend<{ fileId: string }>({
    // biome-ignore lint/correctness/noEmptyPattern: Vitest reads fixture dependencies from the destructured parameter.
    fileId: async ({}, use) => {
        const dir = await mkdtemp(join(tmpdir(), "ak-file-"));
        try {
            const physicalPath = join(dir, "original");
            await writeFile(physicalPath, "abcdef");
            await utimes(physicalPath, 1700000000, 1700000000);
            const { id } = await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            });
            await use(id);
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    },
})
```

- L17　無法靜態確認 dir 的值

```ts
await mkdtemp(join(tmpdir(), "ak-file-"))
```

- L19　無法靜態確認 physicalPath 的值

```ts
join(dir, "original")
```

- L22　無法靜態確認 { id } 的值

```ts
await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            })
```

- L13　無法靜態確認 { get, send } 的值

```ts
useBackend()
```

<!-- sourceHash 4090f5200ae7c2b13f4c1897ad5a0eecdf69fab3becd2ba8c8e17e9cd652e5ec -->

<a id="case-ee7fc13b73cdaa448530a484307cd1e39b0a95c9b92bb32afd48a8006e0ac858"></a>

## unknown file id on %s returns JSON 404

待分析 · backend/test/e2e/files.spec.ts#L162 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 162,
    "value": [
      "raw",
      "download"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L14、L13

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L166
expect(response.status).toBe(404)
// L167
expect(await response.json()).toEqual({ error: "File not accessible" })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L165　無法靜態確認 response 的值

```ts
await get("/" + path + "/" + randomUUID())
```

- L14　無法靜態確認 test 的值

```ts
base.extend<{ fileId: string }>({
    // biome-ignore lint/correctness/noEmptyPattern: Vitest reads fixture dependencies from the destructured parameter.
    fileId: async ({}, use) => {
        const dir = await mkdtemp(join(tmpdir(), "ak-file-"));
        try {
            const physicalPath = join(dir, "original");
            await writeFile(physicalPath, "abcdef");
            await utimes(physicalPath, 1700000000, 1700000000);
            const { id } = await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            });
            await use(id);
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    },
})
```

- L17　無法靜態確認 dir 的值

```ts
await mkdtemp(join(tmpdir(), "ak-file-"))
```

- L19　無法靜態確認 physicalPath 的值

```ts
join(dir, "original")
```

- L22　無法靜態確認 { id } 的值

```ts
await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            })
```

- L13　無法靜態確認 { get, send } 的值

```ts
useBackend()
```
