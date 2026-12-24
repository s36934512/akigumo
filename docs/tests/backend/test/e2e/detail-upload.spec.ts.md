# backend/test/e2e/detail-upload.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　11 / 0 / 11 / 0 / 178

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, unlink } from "node:fs/promises";
import sharp from "sharp";
import { v5 } from "uuid";
import { expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { TMP_TUS } from "#app/infrastructure/storage/paths.js"; // backend/src/infrastructure/storage/paths.ts
import { PlanResponse } from "#app/modules/archive/archive-upload/core/plan/schema.js"; // backend/src/modules/archive/archive-upload/core/plan/schema.ts
import {
    loadPlan,
    planDir,
    stagedPath,
} from "#app/modules/archive/archive-upload/core/plan/store.js"; // backend/src/modules/archive/archive-upload/core/plan/store.ts
import {
    archiveParent,
    seedArchive,
    seedPlacement,
} from "../support/archive.js"; // backend/test/support/archive.ts
import { useBackend } from "../support/http.js"; // backend/test/support/http.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash e89f2b4d00654cafc3eb1115b7e777e7b6e5eb7684d52337481006bff06195c8 -->

<a id="case-0fe6219d040cbca3d02a55c686ee8c492b47087dfe6cd60cc50877a2e243a767"></a>

## imports a work in %s through Tus

待分析 · backend/test/e2e/detail-upload.spec.ts#L162 列 1 · each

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
      "COLLECTION",
      "SERIES"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L123、L45、L26、L29、L24

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L172
expect(records).toHaveLength(1)
// L173
expect(await prisma.archive.count({ where: { type: "WORK" } })).toBe(1)
// L138
expect(plan.itemList[0].action).toBe("CREATE_WORK")
// L140
expect(plan.current?.checksum).toBeTruthy()
// L141
expect(plan.itemList).toHaveLength(1)
// L143
expect(plan.itemList.map((item) => item.path)).toContain(
            "book.zip/sub/a.txt",
        )
// L150
expect(response.status).toBe(200)
// L152
expect((await command(plan.planId, "CONFIRM", selected)).status).toBe(200)
// L153
expect(Buffer.from(await (await get("/raw/" + id)).arrayBuffer())).toEqual(
        data,
    )
// L157
expect(
            (await prisma.archive.findUniqueOrThrow({ where: { id } })).status,
        ).toBe("ACTIVE")
// L98
expect(response.status).toBe(200)
// L114
expect(transfer.status).toBe(201)
// L119
expect(await prisma.file.count()).toBe(before)
// L120
expect(await prisma.archive.count()).toBe(archiveCount)
// L32
expect
        .poll(
            async () => {
                const plan = await read();
                if (plan.status === "FAILED" && status !== "FAILED")
                    console.log(plan.error);
                return plan.status;
            },
            { timeout: 20000, interval: 300 },
        )
        .toBe(status)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L165　無法靜態確認 parent 的值

```ts
await seedArchive("parent", type)
```

- L167　無法靜態確認 id 的值

```ts
await upload(parent, "IMPORT_WORK")
```

- L168　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
            "MATCH (:Archive {id:$parent})-[:CONTAINS]->(w:Work)-[:CONTAINS]->(:FileContainer {id:$id})-[:DISPLAY_AS]->(:File {id:$id}) RETURN w.id",
            { parent, id },
        )
```

- L129　無法靜態確認 { plan, data } 的值

```ts
await prepare(
        archiveId,
        operation,
        name,
        compression,
    )
```

- L136　無法靜態確認 id 的值

```ts
plan.itemList[0].id
```

- L146　無法靜態確認 selected 的值

```ts
plan.itemList
        .filter((item) => !item.sourceOnly)
        .map((item) => item.id)
```

- L149　無法靜態確認 response 的值

```ts
await command(plan.planId, "CONFIRM", selected)
```

- L52　無法靜態確認 token 的值

```ts
randomUUID()
```

- L53　無法靜態確認 before 的值

```ts
await prisma.file.count()
```

- L54　無法靜態確認 archiveCount 的值

```ts
await prisma.archive.count()
```

- L55　無法靜態確認 data 的值

```ts
name.endsWith(".zip")
        ? execFileSync("python3", [
              "-c",
              `
import io, zipfile, sys
data=io.BytesIO()
with zipfile.ZipFile(data,"w") as archive:
    archive.writestr("b.txt","second")
    if sys.argv[2]:
        import base64
        archive.writestr("cover.png",base64.b64decode(sys.argv[2]))
    archive.writestr(sys.argv[1],"first")
sys.stdout.buffer.write(data.getvalue())
`,
              name === "unsafe.zip" ? "../escape.txt" : "sub/a.txt",
              name === "mixed.zip"
                  ? (
                        await sharp({
                            create: {
                                width: 4,
                                height: 4,
                                channels: 3,
                                background: "red",
                            },
                        })
                            .png()
                            .toBuffer()
                    ).toString("base64")
                  : "",
          ])
        : name.endsWith(".png")
          ? await sharp({
                create: { width: 4, height: 4, channels: 3, background: "red" },
            })
                .png()
                .toBuffer()
          : Buffer.from("test content")
```

- L92　無法靜態確認 response 的值

```ts
await send("/archive/intent", {
        parent: archiveId ? archiveParent(archiveId) : { type: "ROOT" },
        operation: operation || undefined,
        compression,
        fileList: [{ id: token, name, size: data.length }],
    })
```

- L99　無法靜態確認 { planId } 的值

```ts
(await response.json()) as { planId: string }
```

- L100　無法靜態確認 transfer 的值

```ts
await fetch(new URL("/api/v1/tus/files", response.url), {
        method: "POST",
        headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(data.length),
            "Upload-Metadata":
                "fileId " +
                Buffer.from(token).toString("base64") +
                ",planId " +
                Buffer.from(planId).toString("base64"),
            "Content-Type": "application/offset+octet-stream",
        },
        body: new Uint8Array(data),
    })
```

- L115　無法靜態確認 plan 的值

```ts
await waitForPlan(
        planId,
        name === "unsafe.zip" ? "FAILED" : "READY",
    )
```

- L35　無法靜態確認 plan 的值

```ts
await read()
```

- L24　無法靜態確認 { send, get } 的值

```ts
useBackend()
```

<!-- sourceHash 9579c8269b04faeeef310d9ff4ae9feef24d3cce8080795a8dabcf884247010b -->

<a id="case-c10f7423f5f8455e53b1e177729fd4c685e503b6fa8ac07727c7a01bc5ec4cff"></a>

## append, same name, keep and version preserve originals

待分析 · backend/test/e2e/detail-upload.spec.ts#L176 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L123、L24、L45、L26、L29

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L187
expect(records.map((r) => r.get("id"))).toEqual([a, b, zip])
// L188
expect(await prisma.archive.count()).toBe(4)
// L190
expect(await detail.json()).toMatchObject([
        {
            currentFileId: next,
            versionList: [
                { fileId: next, current: true },
                { fileId: a, current: false },
            ],
        },
    ])
// L199
expect(await (await get("/raw/" + a)).text()).toBe("test content")
// L138
expect(plan.itemList[0].action).toBe("CREATE_WORK")
// L140
expect(plan.current?.checksum).toBeTruthy()
// L141
expect(plan.itemList).toHaveLength(1)
// L143
expect(plan.itemList.map((item) => item.path)).toContain(
            "book.zip/sub/a.txt",
        )
// L150
expect(response.status).toBe(200)
// L152
expect((await command(plan.planId, "CONFIRM", selected)).status).toBe(200)
// L153
expect(Buffer.from(await (await get("/raw/" + id)).arrayBuffer())).toEqual(
        data,
    )
// L157
expect(
            (await prisma.archive.findUniqueOrThrow({ where: { id } })).status,
        ).toBe("ACTIVE")
// L98
expect(response.status).toBe(200)
// L114
expect(transfer.status).toBe(201)
// L119
expect(await prisma.file.count()).toBe(before)
// L120
expect(await prisma.archive.count()).toBe(archiveCount)
// L32
expect
        .poll(
            async () => {
                const plan = await read();
                if (plan.status === "FAILED" && status !== "FAILED")
                    console.log(plan.error);
                return plan.status;
            },
            { timeout: 20000, interval: 300 },
        )
        .toBe(status)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L177　無法靜態確認 work 的值

```ts
await seedArchive("work")
```

- L179　無法靜態確認 a 的值

```ts
await upload(work, "APPEND_FILES")
```

- L180　無法靜態確認 b 的值

```ts
await upload(work, "APPEND_FILES")
```

- L181　無法靜態確認 zip 的值

```ts
await upload(work, "APPEND_FILES", "keep.zip", "KEEP")
```

- L182　無法靜態確認 next 的值

```ts
await upload(a, "NEW_VERSION", "version.zip")
```

- L183　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        "MATCH (:Work {id:$work})-[r:CONTAINS]->(f:FileContainer) RETURN f.id AS id ORDER BY r.position",
        { work },
    )
```

- L189　無法靜態確認 detail 的值

```ts
await send("/archive/id", { archiveId: a })
```

- L129　無法靜態確認 { plan, data } 的值

```ts
await prepare(
        archiveId,
        operation,
        name,
        compression,
    )
```

- L136　無法靜態確認 id 的值

```ts
plan.itemList[0].id
```

- L146　無法靜態確認 selected 的值

```ts
plan.itemList
        .filter((item) => !item.sourceOnly)
        .map((item) => item.id)
```

- L149　無法靜態確認 response 的值

```ts
await command(plan.planId, "CONFIRM", selected)
```

- L24　無法靜態確認 { send, get } 的值

```ts
useBackend()
```

- L52　無法靜態確認 token 的值

```ts
randomUUID()
```

- L53　無法靜態確認 before 的值

```ts
await prisma.file.count()
```

- L54　無法靜態確認 archiveCount 的值

```ts
await prisma.archive.count()
```

- L55　無法靜態確認 data 的值

```ts
name.endsWith(".zip")
        ? execFileSync("python3", [
              "-c",
              `
import io, zipfile, sys
data=io.BytesIO()
with zipfile.ZipFile(data,"w") as archive:
    archive.writestr("b.txt","second")
    if sys.argv[2]:
        import base64
        archive.writestr("cover.png",base64.b64decode(sys.argv[2]))
    archive.writestr(sys.argv[1],"first")
sys.stdout.buffer.write(data.getvalue())
`,
              name === "unsafe.zip" ? "../escape.txt" : "sub/a.txt",
              name === "mixed.zip"
                  ? (
                        await sharp({
                            create: {
                                width: 4,
                                height: 4,
                                channels: 3,
                                background: "red",
                            },
                        })
                            .png()
                            .toBuffer()
                    ).toString("base64")
                  : "",
          ])
        : name.endsWith(".png")
          ? await sharp({
                create: { width: 4, height: 4, channels: 3, background: "red" },
            })
                .png()
                .toBuffer()
          : Buffer.from("test content")
```

- L92　無法靜態確認 response 的值

```ts
await send("/archive/intent", {
        parent: archiveId ? archiveParent(archiveId) : { type: "ROOT" },
        operation: operation || undefined,
        compression,
        fileList: [{ id: token, name, size: data.length }],
    })
```

- L99　無法靜態確認 { planId } 的值

```ts
(await response.json()) as { planId: string }
```

- L100　無法靜態確認 transfer 的值

```ts
await fetch(new URL("/api/v1/tus/files", response.url), {
        method: "POST",
        headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(data.length),
            "Upload-Metadata":
                "fileId " +
                Buffer.from(token).toString("base64") +
                ",planId " +
                Buffer.from(planId).toString("base64"),
            "Content-Type": "application/offset+octet-stream",
        },
        body: new Uint8Array(data),
    })
```

- L115　無法靜態確認 plan 的值

```ts
await waitForPlan(
        planId,
        name === "unsafe.zip" ? "FAILED" : "READY",
    )
```

- L35　無法靜態確認 plan 的值

```ts
await read()
```

<!-- sourceHash 7a82dc2e106c09ea61a8d9525efaea1d39464cdc0f11ddb133f1f2f2fd4ee57e -->

<a id="case-aab649fae84502aa86bd58a470b145f480e8f39f6465e84aab53403e5cf1fd46"></a>

## invalid operations and multiple versions leave no reservations

待分析 · backend/test/e2e/detail-upload.spec.ts#L201 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L24

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L210
expect(
            (
                await send("/archive/intent", {
                    parent: archiveParent(parent),
                    operation,
                    fileList,
                })
            ).status,
        ).toBe(400)
// L220
expect(await prisma.file.count()).toBe(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L202　無法靜態確認 parent 的值

```ts
await seedArchive("file", "FILE_CONTAINER")
```

- L204　無法靜態確認 fileList 的值

```ts
[1, 2].map(() => ({
        id: randomUUID(),
        name: "file",
        size: 5,
    }))
```

- L24　無法靜態確認 { send, get } 的值

```ts
useBackend()
```

<!-- sourceHash 2ad4105ec83ddf4648f97af85ffe6dd671b4a18fd01321b65d51360e5ce716a0 -->

<a id="case-d98fedc3ac7de1ec60f3838d18491944ec78aab862a723418d734e0f7338c0c7"></a>

## extract appends sorted files to the work, rejects traversal and keeps the source outside the list

待分析 · backend/test/e2e/detail-upload.spec.ts#L223 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L123、L24、L45、L26、L29

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L235
expect(
        await Promise.all(
            records.map(async (record) =>
                (await get("/raw/" + record.get("id"))).text(),
            ),
        ),
    ).toEqual(["first", "second"])
// L242
expect(await prisma.archive.count({ where: { type: "WORK" } })).toBe(1)
// L138
expect(plan.itemList[0].action).toBe("CREATE_WORK")
// L140
expect(plan.current?.checksum).toBeTruthy()
// L141
expect(plan.itemList).toHaveLength(1)
// L143
expect(plan.itemList.map((item) => item.path)).toContain(
            "book.zip/sub/a.txt",
        )
// L150
expect(response.status).toBe(200)
// L152
expect((await command(plan.planId, "CONFIRM", selected)).status).toBe(200)
// L153
expect(Buffer.from(await (await get("/raw/" + id)).arrayBuffer())).toEqual(
        data,
    )
// L157
expect(
            (await prisma.archive.findUniqueOrThrow({ where: { id } })).status,
        ).toBe("ACTIVE")
// L98
expect(response.status).toBe(200)
// L114
expect(transfer.status).toBe(201)
// L119
expect(await prisma.file.count()).toBe(before)
// L120
expect(await prisma.archive.count()).toBe(archiveCount)
// L32
expect
        .poll(
            async () => {
                const plan = await read();
                if (plan.status === "FAILED" && status !== "FAILED")
                    console.log(plan.error);
                return plan.status;
            },
            { timeout: 20000, interval: 300 },
        )
        .toBe(status)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L224　無法靜態確認 work 的值

```ts
await seedArchive("work")
```

- L226　無法靜態確認 source 的值

```ts
await upload(work, "APPEND_FILES", "book.zip", "EXTRACT")
```

- L228　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        `
 MATCH (w:Work {id:$work})-[:SOURCE_OF]->(:FileContainer {id:$source}),
 (w)-[r:CONTAINS]->(child:FileContainer)-[:DISPLAY_AS]->(f:File)
 RETURN f.id AS id ORDER BY r.position`,
        { work, source },
    )
```

- L129　無法靜態確認 { plan, data } 的值

```ts
await prepare(
        archiveId,
        operation,
        name,
        compression,
    )
```

- L136　無法靜態確認 id 的值

```ts
plan.itemList[0].id
```

- L146　無法靜態確認 selected 的值

```ts
plan.itemList
        .filter((item) => !item.sourceOnly)
        .map((item) => item.id)
```

- L149　無法靜態確認 response 的值

```ts
await command(plan.planId, "CONFIRM", selected)
```

- L24　無法靜態確認 { send, get } 的值

```ts
useBackend()
```

- L52　無法靜態確認 token 的值

```ts
randomUUID()
```

- L53　無法靜態確認 before 的值

```ts
await prisma.file.count()
```

- L54　無法靜態確認 archiveCount 的值

```ts
await prisma.archive.count()
```

- L55　無法靜態確認 data 的值

```ts
name.endsWith(".zip")
        ? execFileSync("python3", [
              "-c",
              `
import io, zipfile, sys
data=io.BytesIO()
with zipfile.ZipFile(data,"w") as archive:
    archive.writestr("b.txt","second")
    if sys.argv[2]:
        import base64
        archive.writestr("cover.png",base64.b64decode(sys.argv[2]))
    archive.writestr(sys.argv[1],"first")
sys.stdout.buffer.write(data.getvalue())
`,
              name === "unsafe.zip" ? "../escape.txt" : "sub/a.txt",
              name === "mixed.zip"
                  ? (
                        await sharp({
                            create: {
                                width: 4,
                                height: 4,
                                channels: 3,
                                background: "red",
                            },
                        })
                            .png()
                            .toBuffer()
                    ).toString("base64")
                  : "",
          ])
        : name.endsWith(".png")
          ? await sharp({
                create: { width: 4, height: 4, channels: 3, background: "red" },
            })
                .png()
                .toBuffer()
          : Buffer.from("test content")
```

- L92　無法靜態確認 response 的值

```ts
await send("/archive/intent", {
        parent: archiveId ? archiveParent(archiveId) : { type: "ROOT" },
        operation: operation || undefined,
        compression,
        fileList: [{ id: token, name, size: data.length }],
    })
```

- L99　無法靜態確認 { planId } 的值

```ts
(await response.json()) as { planId: string }
```

- L100　無法靜態確認 transfer 的值

```ts
await fetch(new URL("/api/v1/tus/files", response.url), {
        method: "POST",
        headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(data.length),
            "Upload-Metadata":
                "fileId " +
                Buffer.from(token).toString("base64") +
                ",planId " +
                Buffer.from(planId).toString("base64"),
            "Content-Type": "application/offset+octet-stream",
        },
        body: new Uint8Array(data),
    })
```

- L115　無法靜態確認 plan 的值

```ts
await waitForPlan(
        planId,
        name === "unsafe.zip" ? "FAILED" : "READY",
    )
```

- L35　無法靜態確認 plan 的值

```ts
await read()
```

<!-- sourceHash 08cc1164f7e8e83e88cd65c2205892cd1a95cde829731566ea5cccf348ab6f95 -->

<a id="case-5a1b6a50bdb9c164b748808384d95145fa417b016d794b40ee4f7ca2a44839fc"></a>

## compressed imports create one work with a source and extracted containers

待分析 · backend/test/e2e/detail-upload.spec.ts#L245 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L123、L45、L26、L29、L24

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L256
expect(records).toHaveLength(2)
// L257
expect(await prisma.archive.count({ where: { type: "WORK" } })).toBe(1)
// L138
expect(plan.itemList[0].action).toBe("CREATE_WORK")
// L140
expect(plan.current?.checksum).toBeTruthy()
// L141
expect(plan.itemList).toHaveLength(1)
// L143
expect(plan.itemList.map((item) => item.path)).toContain(
            "book.zip/sub/a.txt",
        )
// L150
expect(response.status).toBe(200)
// L152
expect((await command(plan.planId, "CONFIRM", selected)).status).toBe(200)
// L153
expect(Buffer.from(await (await get("/raw/" + id)).arrayBuffer())).toEqual(
        data,
    )
// L157
expect(
            (await prisma.archive.findUniqueOrThrow({ where: { id } })).status,
        ).toBe("ACTIVE")
// L98
expect(response.status).toBe(200)
// L114
expect(transfer.status).toBe(201)
// L119
expect(await prisma.file.count()).toBe(before)
// L120
expect(await prisma.archive.count()).toBe(archiveCount)
// L32
expect
        .poll(
            async () => {
                const plan = await read();
                if (plan.status === "FAILED" && status !== "FAILED")
                    console.log(plan.error);
                return plan.status;
            },
            { timeout: 20000, interval: 300 },
        )
        .toBe(status)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L246　無法靜態確認 parent 的值

```ts
await seedArchive("Series", "SERIES")
```

- L248　無法靜態確認 source 的值

```ts
await upload(parent, "IMPORT_WORK", "book.zip")
```

- L249　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        `
 MATCH (:Series {id:$parent})-[:CONTAINS]->(w:Work)-[:SOURCE_OF]->(:FileContainer {id:$source}),
 (w)-[:CONTAINS]->(child:FileContainer)
 RETURN child.id`,
        { parent, source },
    )
```

- L129　無法靜態確認 { plan, data } 的值

```ts
await prepare(
        archiveId,
        operation,
        name,
        compression,
    )
```

- L136　無法靜態確認 id 的值

```ts
plan.itemList[0].id
```

- L146　無法靜態確認 selected 的值

```ts
plan.itemList
        .filter((item) => !item.sourceOnly)
        .map((item) => item.id)
```

- L149　無法靜態確認 response 的值

```ts
await command(plan.planId, "CONFIRM", selected)
```

- L52　無法靜態確認 token 的值

```ts
randomUUID()
```

- L53　無法靜態確認 before 的值

```ts
await prisma.file.count()
```

- L54　無法靜態確認 archiveCount 的值

```ts
await prisma.archive.count()
```

- L55　無法靜態確認 data 的值

```ts
name.endsWith(".zip")
        ? execFileSync("python3", [
              "-c",
              `
import io, zipfile, sys
data=io.BytesIO()
with zipfile.ZipFile(data,"w") as archive:
    archive.writestr("b.txt","second")
    if sys.argv[2]:
        import base64
        archive.writestr("cover.png",base64.b64decode(sys.argv[2]))
    archive.writestr(sys.argv[1],"first")
sys.stdout.buffer.write(data.getvalue())
`,
              name === "unsafe.zip" ? "../escape.txt" : "sub/a.txt",
              name === "mixed.zip"
                  ? (
                        await sharp({
                            create: {
                                width: 4,
                                height: 4,
                                channels: 3,
                                background: "red",
                            },
                        })
                            .png()
                            .toBuffer()
                    ).toString("base64")
                  : "",
          ])
        : name.endsWith(".png")
          ? await sharp({
                create: { width: 4, height: 4, channels: 3, background: "red" },
            })
                .png()
                .toBuffer()
          : Buffer.from("test content")
```

- L92　無法靜態確認 response 的值

```ts
await send("/archive/intent", {
        parent: archiveId ? archiveParent(archiveId) : { type: "ROOT" },
        operation: operation || undefined,
        compression,
        fileList: [{ id: token, name, size: data.length }],
    })
```

- L99　無法靜態確認 { planId } 的值

```ts
(await response.json()) as { planId: string }
```

- L100　無法靜態確認 transfer 的值

```ts
await fetch(new URL("/api/v1/tus/files", response.url), {
        method: "POST",
        headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(data.length),
            "Upload-Metadata":
                "fileId " +
                Buffer.from(token).toString("base64") +
                ",planId " +
                Buffer.from(planId).toString("base64"),
            "Content-Type": "application/offset+octet-stream",
        },
        body: new Uint8Array(data),
    })
```

- L115　無法靜態確認 plan 的值

```ts
await waitForPlan(
        planId,
        name === "unsafe.zip" ? "FAILED" : "READY",
    )
```

- L35　無法靜態確認 plan 的值

```ts
await read()
```

- L24　無法靜態確認 { send, get } 的值

```ts
useBackend()
```

<!-- sourceHash 1cb65848a44aba991117398de12081eda136723ede4ab94ee82687af0119f902 -->

<a id="case-6143abc3b8aa66cc55a2f1c5886e5d880a87d0e59dade8d70af5ab4f55cc798e"></a>

## image versions expose one original per upload and a single current WebP preview

待分析 · backend/test/e2e/detail-upload.spec.ts#L260 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L123、L24、L45、L26、L29

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L272
expect(records).toHaveLength(1)
// L274
expect(await detail.json()).toMatchObject([
        {
            currentFileId: records[0]?.get("id"),
            versionList: [
                { fileId: second, current: true },
                { fileId: first, current: false },
            ],
        },
    ])
// L138
expect(plan.itemList[0].action).toBe("CREATE_WORK")
// L140
expect(plan.current?.checksum).toBeTruthy()
// L141
expect(plan.itemList).toHaveLength(1)
// L143
expect(plan.itemList.map((item) => item.path)).toContain(
            "book.zip/sub/a.txt",
        )
// L150
expect(response.status).toBe(200)
// L152
expect((await command(plan.planId, "CONFIRM", selected)).status).toBe(200)
// L153
expect(Buffer.from(await (await get("/raw/" + id)).arrayBuffer())).toEqual(
        data,
    )
// L157
expect(
            (await prisma.archive.findUniqueOrThrow({ where: { id } })).status,
        ).toBe("ACTIVE")
// L98
expect(response.status).toBe(200)
// L114
expect(transfer.status).toBe(201)
// L119
expect(await prisma.file.count()).toBe(before)
// L120
expect(await prisma.archive.count()).toBe(archiveCount)
// L32
expect
        .poll(
            async () => {
                const plan = await read();
                if (plan.status === "FAILED" && status !== "FAILED")
                    console.log(plan.error);
                return plan.status;
            },
            { timeout: 20000, interval: 300 },
        )
        .toBe(status)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L261　無法靜態確認 work 的值

```ts
await seedArchive("Work")
```

- L263　無法靜態確認 first 的值

```ts
await upload(work, "APPEND_FILES", "image.png")
```

- L264　無法靜態確認 second 的值

```ts
await upload(first, "NEW_VERSION", "image.png")
```

- L265　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        `
 MATCH (a:FileContainer {id:$first})-[:DISPLAY_AS]->(current:File),
 (:File {id:$first})-[:DERIVED]->(:File)-[:NEXT]->(:File {id:$second})-[:DERIVED]->(current)
 RETURN current.id AS id`,
        { first, second },
    )
```

- L273　無法靜態確認 detail 的值

```ts
await send("/archive/id", { archiveId: first })
```

- L129　無法靜態確認 { plan, data } 的值

```ts
await prepare(
        archiveId,
        operation,
        name,
        compression,
    )
```

- L136　無法靜態確認 id 的值

```ts
plan.itemList[0].id
```

- L146　無法靜態確認 selected 的值

```ts
plan.itemList
        .filter((item) => !item.sourceOnly)
        .map((item) => item.id)
```

- L149　無法靜態確認 response 的值

```ts
await command(plan.planId, "CONFIRM", selected)
```

- L24　無法靜態確認 { send, get } 的值

```ts
useBackend()
```

- L52　無法靜態確認 token 的值

```ts
randomUUID()
```

- L53　無法靜態確認 before 的值

```ts
await prisma.file.count()
```

- L54　無法靜態確認 archiveCount 的值

```ts
await prisma.archive.count()
```

- L55　無法靜態確認 data 的值

```ts
name.endsWith(".zip")
        ? execFileSync("python3", [
              "-c",
              `
import io, zipfile, sys
data=io.BytesIO()
with zipfile.ZipFile(data,"w") as archive:
    archive.writestr("b.txt","second")
    if sys.argv[2]:
        import base64
        archive.writestr("cover.png",base64.b64decode(sys.argv[2]))
    archive.writestr(sys.argv[1],"first")
sys.stdout.buffer.write(data.getvalue())
`,
              name === "unsafe.zip" ? "../escape.txt" : "sub/a.txt",
              name === "mixed.zip"
                  ? (
                        await sharp({
                            create: {
                                width: 4,
                                height: 4,
                                channels: 3,
                                background: "red",
                            },
                        })
                            .png()
                            .toBuffer()
                    ).toString("base64")
                  : "",
          ])
        : name.endsWith(".png")
          ? await sharp({
                create: { width: 4, height: 4, channels: 3, background: "red" },
            })
                .png()
                .toBuffer()
          : Buffer.from("test content")
```

- L92　無法靜態確認 response 的值

```ts
await send("/archive/intent", {
        parent: archiveId ? archiveParent(archiveId) : { type: "ROOT" },
        operation: operation || undefined,
        compression,
        fileList: [{ id: token, name, size: data.length }],
    })
```

- L99　無法靜態確認 { planId } 的值

```ts
(await response.json()) as { planId: string }
```

- L100　無法靜態確認 transfer 的值

```ts
await fetch(new URL("/api/v1/tus/files", response.url), {
        method: "POST",
        headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(data.length),
            "Upload-Metadata":
                "fileId " +
                Buffer.from(token).toString("base64") +
                ",planId " +
                Buffer.from(planId).toString("base64"),
            "Content-Type": "application/offset+octet-stream",
        },
        body: new Uint8Array(data),
    })
```

- L115　無法靜態確認 plan 的值

```ts
await waitForPlan(
        planId,
        name === "unsafe.zip" ? "FAILED" : "READY",
    )
```

- L35　無法靜態確認 plan 的值

```ts
await read()
```

<!-- sourceHash 219cff6e29dd5379937f1e520d5d0b090fa8984db3dad468fbe929a49328ffcd -->

<a id="case-1a229517dde6d9c0e51ea98520a453dff08740e6984e6cb81b27fac5c656d7f2"></a>

## skip, re-order, conflict hints, cancellation and expiry

待分析 · backend/test/e2e/detail-upload.spec.ts#L285 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L123、L45、L26、L29、L24

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L290
expect(duplicate.itemList[0]).toMatchObject({
        sameName: true,
        sameContent: true,
    })
// L294
expect((await command(duplicate.planId, "CANCEL")).status).toBe(200)
// L295
expect(existsSync(planDir(duplicate.planId))).toBe(false)
// L298
expect((await command(plan.planId, "CONFIRM", [randomUUID()])).status).toBe(
        400,
    )
// L301
expect((await command(plan.planId, "CONFIRM", [b.id, a.id])).status).toBe(
        200,
    )
// L309
expect(records.map((r) => r.get("id")).slice(1)).toEqual([b.id, a.id])
// L316
expect(
        (await command(skip.planId, "CONFIRM", [skip.itemList[1].id])).status,
    ).toBe(200)
// L320
expect(
        await prisma.archive.findUnique({ where: { id: skip.itemList[2].id } }),
    ).toBeNull()
// L331
expect(
        (await command(expired.planId, "CONFIRM", [expired.itemList[0].id]))
            .status,
    ).toBe(409)
// L335
expect((await loadPlan(expired.planId)).status).toBe("EXPIRED")
// L138
expect(plan.itemList[0].action).toBe("CREATE_WORK")
// L140
expect(plan.current?.checksum).toBeTruthy()
// L141
expect(plan.itemList).toHaveLength(1)
// L143
expect(plan.itemList.map((item) => item.path)).toContain(
            "book.zip/sub/a.txt",
        )
// L150
expect(response.status).toBe(200)
// L152
expect((await command(plan.planId, "CONFIRM", selected)).status).toBe(200)
// L153
expect(Buffer.from(await (await get("/raw/" + id)).arrayBuffer())).toEqual(
        data,
    )
// L157
expect(
            (await prisma.archive.findUniqueOrThrow({ where: { id } })).status,
        ).toBe("ACTIVE")
// L98
expect(response.status).toBe(200)
// L114
expect(transfer.status).toBe(201)
// L119
expect(await prisma.file.count()).toBe(before)
// L120
expect(await prisma.archive.count()).toBe(archiveCount)
// L32
expect
        .poll(
            async () => {
                const plan = await read();
                if (plan.status === "FAILED" && status !== "FAILED")
                    console.log(plan.error);
                return plan.status;
            },
            { timeout: 20000, interval: 300 },
        )
        .toBe(status)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L286　無法靜態確認 work 的值

```ts
await seedArchive("work")
```

- L289　無法靜態確認 { plan: duplicate } 的值

```ts
await prepare(work, "APPEND_FILES")
```

- L296　無法靜態確認 { plan } 的值

```ts
await prepare(work, "APPEND_FILES", "book.zip", "EXTRACT")
```

- L297　無法靜態確認 [, a, b] 的值

```ts
plan.itemList
```

- L305　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        "MATCH (:Work {id:$work})-[r:CONTAINS]->(a:Archive) RETURN a.id AS id ORDER BY r.position",
        { work },
    )
```

- L310　無法靜態確認 { plan: skip } 的值

```ts
await prepare(
        work,
        "APPEND_FILES",
        "next.zip",
        "EXTRACT",
    )
```

- L323　無法靜態確認 { plan: expired } 的值

```ts
await prepare(work, "APPEND_FILES")
```

- L324　無法靜態確認 row 的值

```ts
await loadPlan(expired.planId)
```

- L129　無法靜態確認 { plan, data } 的值

```ts
await prepare(
        archiveId,
        operation,
        name,
        compression,
    )
```

- L136　無法靜態確認 id 的值

```ts
plan.itemList[0].id
```

- L146　無法靜態確認 selected 的值

```ts
plan.itemList
        .filter((item) => !item.sourceOnly)
        .map((item) => item.id)
```

- L149　無法靜態確認 response 的值

```ts
await command(plan.planId, "CONFIRM", selected)
```

- L52　無法靜態確認 token 的值

```ts
randomUUID()
```

- L53　無法靜態確認 before 的值

```ts
await prisma.file.count()
```

- L54　無法靜態確認 archiveCount 的值

```ts
await prisma.archive.count()
```

- L55　無法靜態確認 data 的值

```ts
name.endsWith(".zip")
        ? execFileSync("python3", [
              "-c",
              `
import io, zipfile, sys
data=io.BytesIO()
with zipfile.ZipFile(data,"w") as archive:
    archive.writestr("b.txt","second")
    if sys.argv[2]:
        import base64
        archive.writestr("cover.png",base64.b64decode(sys.argv[2]))
    archive.writestr(sys.argv[1],"first")
sys.stdout.buffer.write(data.getvalue())
`,
              name === "unsafe.zip" ? "../escape.txt" : "sub/a.txt",
              name === "mixed.zip"
                  ? (
                        await sharp({
                            create: {
                                width: 4,
                                height: 4,
                                channels: 3,
                                background: "red",
                            },
                        })
                            .png()
                            .toBuffer()
                    ).toString("base64")
                  : "",
          ])
        : name.endsWith(".png")
          ? await sharp({
                create: { width: 4, height: 4, channels: 3, background: "red" },
            })
                .png()
                .toBuffer()
          : Buffer.from("test content")
```

- L92　無法靜態確認 response 的值

```ts
await send("/archive/intent", {
        parent: archiveId ? archiveParent(archiveId) : { type: "ROOT" },
        operation: operation || undefined,
        compression,
        fileList: [{ id: token, name, size: data.length }],
    })
```

- L99　無法靜態確認 { planId } 的值

```ts
(await response.json()) as { planId: string }
```

- L100　無法靜態確認 transfer 的值

```ts
await fetch(new URL("/api/v1/tus/files", response.url), {
        method: "POST",
        headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(data.length),
            "Upload-Metadata":
                "fileId " +
                Buffer.from(token).toString("base64") +
                ",planId " +
                Buffer.from(planId).toString("base64"),
            "Content-Type": "application/offset+octet-stream",
        },
        body: new Uint8Array(data),
    })
```

- L115　無法靜態確認 plan 的值

```ts
await waitForPlan(
        planId,
        name === "unsafe.zip" ? "FAILED" : "READY",
    )
```

- L35　無法靜態確認 plan 的值

```ts
await read()
```

- L24　無法靜態確認 { send, get } 的值

```ts
useBackend()
```

<!-- sourceHash 284d231bfd9fda12508e0c85a9de3c52e562d2f7f84d37761823200013dff0ea -->

<a id="case-1e2c1f06a074f0f128caa89889763592c5f2fd5020e35ee7371686a58778ad09"></a>

## rejects stale target and stale version before registering

待分析 · backend/test/e2e/detail-upload.spec.ts#L337 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L123、L45、L26、L29、L24

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L348
expect(
            (await command(plan.planId, "CONFIRM", [plan.itemList[0].id]))
                .status,
        ).toBe(409)
// L352
expect(await prisma.file.count()).toBe(count)
// L138
expect(plan.itemList[0].action).toBe("CREATE_WORK")
// L140
expect(plan.current?.checksum).toBeTruthy()
// L141
expect(plan.itemList).toHaveLength(1)
// L143
expect(plan.itemList.map((item) => item.path)).toContain(
            "book.zip/sub/a.txt",
        )
// L150
expect(response.status).toBe(200)
// L152
expect((await command(plan.planId, "CONFIRM", selected)).status).toBe(200)
// L153
expect(Buffer.from(await (await get("/raw/" + id)).arrayBuffer())).toEqual(
        data,
    )
// L157
expect(
            (await prisma.archive.findUniqueOrThrow({ where: { id } })).status,
        ).toBe("ACTIVE")
// L98
expect(response.status).toBe(200)
// L114
expect(transfer.status).toBe(201)
// L119
expect(await prisma.file.count()).toBe(before)
// L120
expect(await prisma.archive.count()).toBe(archiveCount)
// L32
expect
        .poll(
            async () => {
                const plan = await read();
                if (plan.status === "FAILED" && status !== "FAILED")
                    console.log(plan.error);
                return plan.status;
            },
            { timeout: 20000, interval: 300 },
        )
        .toBe(status)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L338　無法靜態確認 work 的值

```ts
await seedArchive("work")
```

- L340　無法靜態確認 first 的值

```ts
await upload(work, "APPEND_FILES")
```

- L345　無法靜態確認 { plan } 的值

```ts
await prepare(id, operation)
```

- L347　無法靜態確認 count 的值

```ts
await prisma.file.count()
```

- L129　無法靜態確認 { plan, data } 的值

```ts
await prepare(
        archiveId,
        operation,
        name,
        compression,
    )
```

- L136　無法靜態確認 id 的值

```ts
plan.itemList[0].id
```

- L146　無法靜態確認 selected 的值

```ts
plan.itemList
        .filter((item) => !item.sourceOnly)
        .map((item) => item.id)
```

- L149　無法靜態確認 response 的值

```ts
await command(plan.planId, "CONFIRM", selected)
```

- L52　無法靜態確認 token 的值

```ts
randomUUID()
```

- L53　無法靜態確認 before 的值

```ts
await prisma.file.count()
```

- L54　無法靜態確認 archiveCount 的值

```ts
await prisma.archive.count()
```

- L55　無法靜態確認 data 的值

```ts
name.endsWith(".zip")
        ? execFileSync("python3", [
              "-c",
              `
import io, zipfile, sys
data=io.BytesIO()
with zipfile.ZipFile(data,"w") as archive:
    archive.writestr("b.txt","second")
    if sys.argv[2]:
        import base64
        archive.writestr("cover.png",base64.b64decode(sys.argv[2]))
    archive.writestr(sys.argv[1],"first")
sys.stdout.buffer.write(data.getvalue())
`,
              name === "unsafe.zip" ? "../escape.txt" : "sub/a.txt",
              name === "mixed.zip"
                  ? (
                        await sharp({
                            create: {
                                width: 4,
                                height: 4,
                                channels: 3,
                                background: "red",
                            },
                        })
                            .png()
                            .toBuffer()
                    ).toString("base64")
                  : "",
          ])
        : name.endsWith(".png")
          ? await sharp({
                create: { width: 4, height: 4, channels: 3, background: "red" },
            })
                .png()
                .toBuffer()
          : Buffer.from("test content")
```

- L92　無法靜態確認 response 的值

```ts
await send("/archive/intent", {
        parent: archiveId ? archiveParent(archiveId) : { type: "ROOT" },
        operation: operation || undefined,
        compression,
        fileList: [{ id: token, name, size: data.length }],
    })
```

- L99　無法靜態確認 { planId } 的值

```ts
(await response.json()) as { planId: string }
```

- L100　無法靜態確認 transfer 的值

```ts
await fetch(new URL("/api/v1/tus/files", response.url), {
        method: "POST",
        headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(data.length),
            "Upload-Metadata":
                "fileId " +
                Buffer.from(token).toString("base64") +
                ",planId " +
                Buffer.from(planId).toString("base64"),
            "Content-Type": "application/offset+octet-stream",
        },
        body: new Uint8Array(data),
    })
```

- L115　無法靜態確認 plan 的值

```ts
await waitForPlan(
        planId,
        name === "unsafe.zip" ? "FAILED" : "READY",
    )
```

- L35　無法靜態確認 plan 的值

```ts
await read()
```

- L24　無法靜態確認 { send, get } 的值

```ts
useBackend()
```

<!-- sourceHash ab3a12ecf89fbc5c51166a1f2bdc242913c8cc333b7be76a290ef8e826cd11e6 -->

<a id="case-f687e74d86b3485d72ccc30939429e26bba8ad55fbc69d5d477bdb57928677cc"></a>

## parallel confirmations at root register one container

待分析 · backend/test/e2e/detail-upload.spec.ts#L356 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L45、L26、L29、L24

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L363
expect(resultList.map((r) => r.status)).toEqual([200, 200])
// L365
expect(await prisma.archive.count()).toBe(1)
// L370
expect(records).toHaveLength(1)
// L98
expect(response.status).toBe(200)
// L114
expect(transfer.status).toBe(201)
// L119
expect(await prisma.file.count()).toBe(before)
// L120
expect(await prisma.archive.count()).toBe(archiveCount)
// L32
expect
        .poll(
            async () => {
                const plan = await read();
                if (plan.status === "FAILED" && status !== "FAILED")
                    console.log(plan.error);
                return plan.status;
            },
            { timeout: 20000, interval: 300 },
        )
        .toBe(status)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L357　無法靜態確認 { plan } 的值

```ts
await prepare("", "")
```

- L358　無法靜態確認 id 的值

```ts
plan.itemList[0].id
```

- L359　無法靜態確認 resultList 的值

```ts
await Promise.all([
        command(plan.planId, "CONFIRM", [id]),
        command(plan.planId, "CONFIRM", [id]),
    ])
```

- L366　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        "MATCH (:Root)-[:CONTAINS]->(:FileContainer {id:$id}) RETURN 1",
        { id },
    )
```

- L52　無法靜態確認 token 的值

```ts
randomUUID()
```

- L53　無法靜態確認 before 的值

```ts
await prisma.file.count()
```

- L54　無法靜態確認 archiveCount 的值

```ts
await prisma.archive.count()
```

- L55　無法靜態確認 data 的值

```ts
name.endsWith(".zip")
        ? execFileSync("python3", [
              "-c",
              `
import io, zipfile, sys
data=io.BytesIO()
with zipfile.ZipFile(data,"w") as archive:
    archive.writestr("b.txt","second")
    if sys.argv[2]:
        import base64
        archive.writestr("cover.png",base64.b64decode(sys.argv[2]))
    archive.writestr(sys.argv[1],"first")
sys.stdout.buffer.write(data.getvalue())
`,
              name === "unsafe.zip" ? "../escape.txt" : "sub/a.txt",
              name === "mixed.zip"
                  ? (
                        await sharp({
                            create: {
                                width: 4,
                                height: 4,
                                channels: 3,
                                background: "red",
                            },
                        })
                            .png()
                            .toBuffer()
                    ).toString("base64")
                  : "",
          ])
        : name.endsWith(".png")
          ? await sharp({
                create: { width: 4, height: 4, channels: 3, background: "red" },
            })
                .png()
                .toBuffer()
          : Buffer.from("test content")
```

- L92　無法靜態確認 response 的值

```ts
await send("/archive/intent", {
        parent: archiveId ? archiveParent(archiveId) : { type: "ROOT" },
        operation: operation || undefined,
        compression,
        fileList: [{ id: token, name, size: data.length }],
    })
```

- L99　無法靜態確認 { planId } 的值

```ts
(await response.json()) as { planId: string }
```

- L100　無法靜態確認 transfer 的值

```ts
await fetch(new URL("/api/v1/tus/files", response.url), {
        method: "POST",
        headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(data.length),
            "Upload-Metadata":
                "fileId " +
                Buffer.from(token).toString("base64") +
                ",planId " +
                Buffer.from(planId).toString("base64"),
            "Content-Type": "application/offset+octet-stream",
        },
        body: new Uint8Array(data),
    })
```

- L115　無法靜態確認 plan 的值

```ts
await waitForPlan(
        planId,
        name === "unsafe.zip" ? "FAILED" : "READY",
    )
```

- L35　無法靜態確認 plan 的值

```ts
await read()
```

- L24　無法靜態確認 { send, get } 的值

```ts
useBackend()
```

<!-- sourceHash 99fe7c37a9aa417ab050c9b1e8c1b89285b767164be650cc8be9279a6922058e -->

<a id="case-7c90e0a5cf9092c452900346e78c2975c0d58c638264ce1cf21c5b41f075b3d6"></a>

## partial failure preserves successful containers and retries only the failed image

待分析 · backend/test/e2e/detail-upload.spec.ts#L372 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L45、L26、L29、L24

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L387
expect((await command(plan.planId, "CONFIRM", selected)).status).toBe(200)
// L389
expect(
        failed.itemList.filter((i) => i.result === "FAILED").map((i) => i.id),
    ).toEqual([image.id])
// L392
expect(failed.itemList.filter((i) => i.result === "SUCCESS")).toHaveLength(
        3,
    )
// L397
expect((await command(plan.planId, "RETRY")).status).toBe(200)
// L399
expect(await prisma.archive.count()).toBe(count)
// L404
expect(records).toHaveLength(3)
// L405
expect(records.map((r) => r.get("id"))).toContain(id)
// L98
expect(response.status).toBe(200)
// L114
expect(transfer.status).toBe(201)
// L119
expect(await prisma.file.count()).toBe(before)
// L120
expect(await prisma.archive.count()).toBe(archiveCount)
// L32
expect
        .poll(
            async () => {
                const plan = await read();
                if (plan.status === "FAILED" && status !== "FAILED")
                    console.log(plan.error);
                return plan.status;
            },
            { timeout: 20000, interval: 300 },
        )
        .toBe(status)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L373　無法靜態確認 work 的值

```ts
await seedArchive("work")
```

- L375　無法靜態確認 { plan } 的值

```ts
await prepare(
        work,
        "APPEND_FILES",
        "mixed.zip",
        "EXTRACT",
    )
```

- L381　無法靜態確認 image 的值

```ts
plan.itemList.find((i) => i.name === "cover.png")!
```

- L382　無法靜態確認 id 的值

```ts
v5("webp", image.id)
```

- L384　無法靜態確認 selected 的值

```ts
plan.itemList
        .filter((i) => !i.sourceOnly)
        .map((i) => i.id)
```

- L388　無法靜態確認 failed 的值

```ts
await waitForPlan(plan.planId, "FAILED")
```

- L395　無法靜態確認 count 的值

```ts
await prisma.archive.count()
```

- L400　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        "MATCH (:Work {id:$work})-[:CONTAINS]->(a:Archive)-[:DISPLAY_AS]->(f:File) RETURN f.id AS id",
        { work },
    )
```

- L52　無法靜態確認 token 的值

```ts
randomUUID()
```

- L53　無法靜態確認 before 的值

```ts
await prisma.file.count()
```

- L54　無法靜態確認 archiveCount 的值

```ts
await prisma.archive.count()
```

- L55　無法靜態確認 data 的值

```ts
name.endsWith(".zip")
        ? execFileSync("python3", [
              "-c",
              `
import io, zipfile, sys
data=io.BytesIO()
with zipfile.ZipFile(data,"w") as archive:
    archive.writestr("b.txt","second")
    if sys.argv[2]:
        import base64
        archive.writestr("cover.png",base64.b64decode(sys.argv[2]))
    archive.writestr(sys.argv[1],"first")
sys.stdout.buffer.write(data.getvalue())
`,
              name === "unsafe.zip" ? "../escape.txt" : "sub/a.txt",
              name === "mixed.zip"
                  ? (
                        await sharp({
                            create: {
                                width: 4,
                                height: 4,
                                channels: 3,
                                background: "red",
                            },
                        })
                            .png()
                            .toBuffer()
                    ).toString("base64")
                  : "",
          ])
        : name.endsWith(".png")
          ? await sharp({
                create: { width: 4, height: 4, channels: 3, background: "red" },
            })
                .png()
                .toBuffer()
          : Buffer.from("test content")
```

- L92　無法靜態確認 response 的值

```ts
await send("/archive/intent", {
        parent: archiveId ? archiveParent(archiveId) : { type: "ROOT" },
        operation: operation || undefined,
        compression,
        fileList: [{ id: token, name, size: data.length }],
    })
```

- L99　無法靜態確認 { planId } 的值

```ts
(await response.json()) as { planId: string }
```

- L100　無法靜態確認 transfer 的值

```ts
await fetch(new URL("/api/v1/tus/files", response.url), {
        method: "POST",
        headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(data.length),
            "Upload-Metadata":
                "fileId " +
                Buffer.from(token).toString("base64") +
                ",planId " +
                Buffer.from(planId).toString("base64"),
            "Content-Type": "application/offset+octet-stream",
        },
        body: new Uint8Array(data),
    })
```

- L115　無法靜態確認 plan 的值

```ts
await waitForPlan(
        planId,
        name === "unsafe.zip" ? "FAILED" : "READY",
    )
```

- L35　無法靜態確認 plan 的值

```ts
await read()
```

- L24　無法靜態確認 { send, get } 的值

```ts
useBackend()
```

<!-- sourceHash 9926bfce2d2027ae1f4a88e0d74aaf73dc78182b8fcc3f5341ebe7cd0ea79ffc -->

<a id="case-58eb849ede51fa892ad6a547387131a74cee6ca01d79f02ea9d269bfa59dd605"></a>

## rejects missing staged data and cancels without registering an archive

待分析 · backend/test/e2e/detail-upload.spec.ts#L408 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L45、L26、L24、L29

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L412
expect((await command(plan.planId, "CONFIRM", [id])).status).toBe(409)
// L414
expect(await prisma.file.count()).toBe(0)
// L415
expect(await prisma.archive.count()).toBe(0)
// L416
expect(existsSync(planDir(plan.planId))).toBe(false)
// L98
expect(response.status).toBe(200)
// L114
expect(transfer.status).toBe(201)
// L119
expect(await prisma.file.count()).toBe(before)
// L120
expect(await prisma.archive.count()).toBe(archiveCount)
// L32
expect
        .poll(
            async () => {
                const plan = await read();
                if (plan.status === "FAILED" && status !== "FAILED")
                    console.log(plan.error);
                return plan.status;
            },
            { timeout: 20000, interval: 300 },
        )
        .toBe(status)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L409　無法靜態確認 { plan } 的值

```ts
await prepare("", "")
```

- L410　無法靜態確認 id 的值

```ts
plan.itemList[0].id
```

- L52　無法靜態確認 token 的值

```ts
randomUUID()
```

- L53　無法靜態確認 before 的值

```ts
await prisma.file.count()
```

- L54　無法靜態確認 archiveCount 的值

```ts
await prisma.archive.count()
```

- L55　無法靜態確認 data 的值

```ts
name.endsWith(".zip")
        ? execFileSync("python3", [
              "-c",
              `
import io, zipfile, sys
data=io.BytesIO()
with zipfile.ZipFile(data,"w") as archive:
    archive.writestr("b.txt","second")
    if sys.argv[2]:
        import base64
        archive.writestr("cover.png",base64.b64decode(sys.argv[2]))
    archive.writestr(sys.argv[1],"first")
sys.stdout.buffer.write(data.getvalue())
`,
              name === "unsafe.zip" ? "../escape.txt" : "sub/a.txt",
              name === "mixed.zip"
                  ? (
                        await sharp({
                            create: {
                                width: 4,
                                height: 4,
                                channels: 3,
                                background: "red",
                            },
                        })
                            .png()
                            .toBuffer()
                    ).toString("base64")
                  : "",
          ])
        : name.endsWith(".png")
          ? await sharp({
                create: { width: 4, height: 4, channels: 3, background: "red" },
            })
                .png()
                .toBuffer()
          : Buffer.from("test content")
```

- L92　無法靜態確認 response 的值

```ts
await send("/archive/intent", {
        parent: archiveId ? archiveParent(archiveId) : { type: "ROOT" },
        operation: operation || undefined,
        compression,
        fileList: [{ id: token, name, size: data.length }],
    })
```

- L99　無法靜態確認 { planId } 的值

```ts
(await response.json()) as { planId: string }
```

- L100　無法靜態確認 transfer 的值

```ts
await fetch(new URL("/api/v1/tus/files", response.url), {
        method: "POST",
        headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(data.length),
            "Upload-Metadata":
                "fileId " +
                Buffer.from(token).toString("base64") +
                ",planId " +
                Buffer.from(planId).toString("base64"),
            "Content-Type": "application/offset+octet-stream",
        },
        body: new Uint8Array(data),
    })
```

- L115　無法靜態確認 plan 的值

```ts
await waitForPlan(
        planId,
        name === "unsafe.zip" ? "FAILED" : "READY",
    )
```

- L24　無法靜態確認 { send, get } 的值

```ts
useBackend()
```

- L35　無法靜態確認 plan 的值

```ts
await read()
```
