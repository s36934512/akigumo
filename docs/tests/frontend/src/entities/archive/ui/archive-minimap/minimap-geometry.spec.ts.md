# frontend/src/entities/archive/ui/archive-minimap/minimap-geometry.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 0

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { getMinimapGeometry } from "./minimap-geometry"; // frontend/src/entities/archive/ui/archive-minimap/minimap-geometry.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash a04e368bae79d19f5f0c9f2509de01718ce8a110790c7c01d58d5bf96b570559 -->

<a id="case-a109a56d436a198bb5d10031c2d980ab74ff4cf191074b0717b7af16e6fe30cc"></a>

## maps the visible area inside a letterboxed thumbnail

待分析 · frontend/src/entities/archive/ui/archive-minimap/minimap-geometry.spec.ts#L8 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "viewport",
    "line": 3,
    "value": {
      "width": 500,
      "height": 250,
      "left": 20,
      "top": 40
    }
  },
  {
    "name": "content",
    "line": 4,
    "value": {
      "width": 1000,
      "height": 500,
      "left": -230,
      "top": -60
    }
  },
  {
    "name": "thumbnail",
    "line": 5,
    "value": {
      "clientWidth": 160,
      "clientHeight": 110
    }
  },
  {
    "name": "image",
    "line": 6,
    "value": {
      "naturalWidth": 2000,
      "naturalHeight": 1000
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L3、L4、L5、L6

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L9
expect(getMinimapGeometry(viewport, content, thumbnail, image)).toEqual({
        scaleX: 0.16,
        scaleY: 0.16,
        boxWidth: 80,
        boxHeight: 40,
        left: 40,
        top: 31,
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告

<!-- sourceHash 52cd8cfa978385c99dfef38c25beb3fea26417fc0842a6b31c9b451d30fe8ea4 -->

<a id="case-a2b990a00de2ee26dfff3f35942f8c06c45ef7541d7c2001e22898337f73304e"></a>

## clamps a portrait thumbnail and ignores measurements before loading

待分析 · frontend/src/entities/archive/ui/archive-minimap/minimap-geometry.spec.ts#L19 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "viewport",
    "line": 3,
    "value": {
      "width": 500,
      "height": 250,
      "left": 20,
      "top": 40
    }
  },
  {
    "name": "content",
    "line": 4,
    "value": {
      "width": 1000,
      "height": 500,
      "left": -230,
      "top": -60
    }
  },
  {
    "name": "thumbnail",
    "line": 5,
    "value": {
      "clientWidth": 160,
      "clientHeight": 110
    }
  },
  {
    "name": "image",
    "line": 6,
    "value": {
      "naturalWidth": 2000,
      "naturalHeight": 1000
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L3、L4、L5、L6

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L20
expect(
        getMinimapGeometry(
            viewport,
            { ...content, left: -5000, top: 5000 },
            thumbnail,
            { naturalWidth: 500, naturalHeight: 1000 },
        ),
    ).toMatchObject({ left: 80, top: 0, boxWidth: 27.5, boxHeight: 55 })
// L28
expect(
        getMinimapGeometry(viewport, content, thumbnail, {
            ...image,
            naturalWidth: 0,
        }),
    ).toBeNull()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告
