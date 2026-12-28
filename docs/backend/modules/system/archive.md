# 原始串流與下載

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

依 File ID 提供直接串流及原始來源下載，支援單一位元組範圍。

## 2. 設計目標與原因

**設計依據**　預覽可直接取衍生檔，下載則優先找原檔。共用 Range 處理讓兩條路徑以相同規則支援續傳。

## 3. 職責與邊界

只讀檔案與中繼資料，未經由 Archive 清單或父節點驗證。

## 4. 程式碼結構

入口與實作見 [system/archive](../../../../backend/src/modules/system/archive)。

- 模組根目錄　[index.ts](../../../../backend/src/modules/system/archive/index.ts)
- `download`　[download.content-disposition.ts](../../../../backend/src/modules/system/archive/download/download.content-disposition.ts)、[download.handler.ts](../../../../backend/src/modules/system/archive/download/download.handler.ts)、[download.processor.ts](../../../../backend/src/modules/system/archive/download/download.processor.ts)、[download.route.ts](../../../../backend/src/modules/system/archive/download/download.route.ts)
- `raw`　[raw.handler.ts](../../../../backend/src/modules/system/archive/raw/raw.handler.ts)、[raw.processor.ts](../../../../backend/src/modules/system/archive/raw/raw.processor.ts)、[raw.route.ts](../../../../backend/src/modules/system/archive/raw/raw.route.ts)
- `shared`　[file.schema.ts](../../../../backend/src/modules/system/archive/shared/file.schema.ts)、[file.service.ts](../../../../backend/src/modules/system/archive/shared/file.service.ts)、[file.stream.ts](../../../../backend/src/modules/system/archive/shared/file.stream.ts)

跨目錄追蹤見 [cache.ts](../../../../backend/src/infrastructure/cache/cache.ts)、[file.prisma](../../../../backend/prisma/models/file.prisma)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### GET /download/{fileId}

- 輸入為 `{fileId: uuid}`。
- `200` 回傳完整二進位內容。
- `206` 回傳指定區段，並附 `Content-Range`、`Accept-Ranges` 與 `Content-Length`。
- `404` 回應為 `{error: string}`。
- `416` 以 `Content-Range` 回報實際檔案大小。

### GET /raw/{fileId}

- 輸入為 `{fileId: uuid}`。
- `200` 回傳完整二進位內容。
- `206` 回傳指定區段，並附 `Content-Range`、`Accept-Ranges` 與 `Content-Length`。
- `404` 回應為 `{error: string}`。
- `416` 以 `Content-Range` 回報實際檔案大小。

兩者均以路徑 UUID 及可選 Range、If-Range 標頭輸入。兩種成功回應在 OpenAPI 宣告為 `application/octet-stream`，執行時依檔案決定 MIME。raw 設 max-age=86400, immutable。下載設定 attachment，預設檔名 download。

## 6. 資料模型

File 中繼資料按 File 模組及 ID 快取一小時。MIME 為 null 使用 application/octet-stream，路徑直接取 physicalPath。

## 7. 執行流程

raw 查指定 ID，download 沿 DERIVED 反向一跳取第一個來源，無來源沿用輸入。檢查路徑存在，stat 取大小與修改時間，寫 Accept-Ranges 及 Last-Modified 後串流。

## 8. 核心邏輯與演算法

只解析單一 bytes 起訖、開放尾端或後綴長度。後綴超長從零開始，尾端超界裁至最後位元組。區間含兩端，Content-Length 等於 end 減 start 加一。If-Range 僅接受可解析日期，按秒比較，檔案較新或日期非法改送完整內容。

檔名先去除 CR 和 LF，ASCII 備用名稱替換非列印字元、引號和反斜線，filename* 另保留 UTF-8 百分比編碼。

## 9. 業務規則與不變條件

無法辨識的格式含多段範圍會回完整內容。符合語法但空檔、逆序、起點越界、零長後綴或非安全整數等回 416，附 `bytes */大小`。

## 10. Workflow 與事件

不適用。中止連線會 destroy 檔案串流。

## 11. 一致性、併發與冪等性

快取與實體檔案沒有共同版本。檔案存在檢查與開啟之間仍可發生變更。

## 12. 錯誤處理與復原

找不到路徑或實體檔回 404 File not accessible。空檔完整傳輸長度零。串流開始後不提供應用層自動重送。

## 13. 模組依賴與互動

依賴檔案整合寫入的 physicalPath、圖中的 DERIVED 與共用快取。

相關設計見 [單筆與批次詳情](../archive/archive-by-id.md)、[逐檔分派、轉檔與正式儲存](../archive/archive-integration.md)。

## 14. 測試規格與覆蓋

單元驗證路由和檔名編碼，端對端涵蓋原檔與衍生檔、範圍、If-Range、空檔及缺檔。

驗證依據見 [單元 · system-archive](../../../../backend/test/unit/system-archive.spec.ts)、[單元 · shared](../../../../backend/test/unit/shared.spec.ts)、[端對端 · files](../../../../backend/test/e2e/files.spec.ts)。

## 15. 已知限制與技術債

**待確認**　getFileMetadata 只按 ID 查詢，未過濾 File.deletedAt 或圖上的已刪歸屬。需確認下載可見性與快取失效政策。
