# Archive 共用契約與檔案格式

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

統一父節點、批次 ID、上傳目標和檔案格式的表示。

## 2. 設計目標與原因

**設計依據**　ROOT 無一般 Archive ID，辨別聯集可讓寫入端明確選擇父節點匹配方式。

## 3. 職責與邊界

處理形狀與格式補值。父子合法性及顯示版本仍由各操作決定。

## 4. 程式碼結構

入口與實作見 [archive/schema](../../../../backend/src/modules/archive/schema)。

- 模組根目錄　[archive-id-list.ts](../../../../backend/src/modules/archive/schema/archive-id-list.ts)、[file-format.ts](../../../../backend/src/modules/archive/schema/file-format.ts)、[index.ts](../../../../backend/src/modules/archive/schema/index.ts)、[parent.ts](../../../../backend/src/modules/archive/schema/parent.ts)、[upload.ts](../../../../backend/src/modules/archive/schema/upload.ts)

跨目錄追蹤見 [file-format.ts](../../../../backend/src/modules/archive/file-format.ts)。

## 5. API 契約

內部 ArchiveParentSchema、ArchiveIdListSchema、UploadTargetSchema 及 ArchiveFileFormatSchema 由 index 匯出。

## 6. 資料模型

ROOT 僅含 type，ARCHIVE 另帶 archiveId。目標有 archiveId、operation，可帶 compression 及可空 expectedDisplayId。

## 7. 執行流程

請求解析後由各模組縮窄聯集。讀取時 findCurrentFileFormatMap 去重非空 currentFileId，批次取未刪 File 並以 id 建 Map。

## 8. 核心邏輯與演算法

沒有 ID 跳過 SQL。只投影 mimeType 和 extensionCode，兩欄皆可空。以 DISPLAY_AS 選定檔案，可能指向衍生圖。

## 9. 業務規則與不變條件

共用 ID 清單至少一個 UUID，Set 大小須等於輸入長度。KEEP 與 EXTRACT 是否可用另由操作驗證。

## 10. Workflow 與事件

不啟動工作。上傳目標可隨流程傳遞。

## 11. 一致性、併發與冪等性

純解析可重做，格式查詢與圖版本讀取未共享快照。

## 12. 錯誤處理與復原

非法 ID 在呼叫端解析失敗。缺 File 時 Map 無該鍵，消費端決定是否省略格式。

## 13. 模組依賴與互動

掛接、刪除與還原共用父表示，清單和詳情共用格式補值。

相關設計見 [將歸屬移入垃圾桶](archive-delete.md)、[上傳計畫、確認與回復](archive-upload.md)、[單筆與批次詳情](archive-by-id.md)。

## 14. 測試規格與覆蓋

契約及端對端測試涵蓋不合法寫入在建立工作前遭拒。各操作仍須查自己的 refine。

驗證依據見 [單元 · archive-contract](../../../../backend/test/unit/archive-contract.spec.ts)、[端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　資料形狀本身不保證版本或父節點存在。
