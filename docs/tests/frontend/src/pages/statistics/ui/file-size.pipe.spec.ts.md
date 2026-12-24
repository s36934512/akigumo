# frontend/src/pages/statistics/ui/file-size.pipe.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 1

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { FileSizePipe } from "./file-size.pipe"; // frontend/src/pages/statistics/ui/file-size.pipe.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 1287a1ee01ccc9b499c02e7fc87367b72fb4ce5a41f8377c9d94c613a12d7359 -->

<a id="case-23d80e29ea6da449ada4d33eadd1cc1e8c3ac27842e91c4d4f1703257236f19c"></a>

## formats %s bytes as %s without rounding up

待分析 · frontend/src/pages/statistics/ui/file-size.pipe.spec.ts#L3 列 1 · each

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
// L13
expect(new FileSizePipe().transform(bytes)).toBe(label)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L3　無法靜態確認 參數表 的值

```ts
[
    ["0", "0 B"],
    ["1023", "1023 B"],
    ["1024", "1.0 KB"],
    ["2047", "1.9 KB"],
    [String(1024n ** 2n), "1.0 MB"],
    // 超過 Number 安全整數範圍，先轉成浮點數會誤進位。
    [String(9n * 1024n ** 5n - 1n), "8.9 PB"],
    [String(1024n ** 6n), "1024.0 PB"],
]
```
