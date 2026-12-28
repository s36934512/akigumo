# 直接歸屬查詢

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

依 Archive ID 列出有效的直接上層，供使用端辨識同一實體的多個位置。

## 2. 設計目標與原因

**設計依據**　歸屬由圖決定，名稱與類型由 PostgreSQL 補齊。一次批次查詢即可取得所有一般父節點，也能辨認圖與實體投影的落差。

## 3. 職責與邊界

只取一跳，不展開祖先、不決定主要路徑，也不負責恢復已刪除位置。

## 4. 程式碼結構

入口與實作見 [archive/archive-parents](../../../../backend/src/modules/archive/archive-parents)。

- 模組根目錄　[archive-parents.cypher.ts](../../../../backend/src/modules/archive/archive-parents/archive-parents.cypher.ts)、[archive-parents.handler.ts](../../../../backend/src/modules/archive/archive-parents/archive-parents.handler.ts)、[archive-parents.route.ts](../../../../backend/src/modules/archive/archive-parents/archive-parents.route.ts)、[archive-parents.schema.ts](../../../../backend/src/modules/archive/archive-parents/archive-parents.schema.ts)、[archive-parents.service.ts](../../../../backend/src/modules/archive/archive-parents/archive-parents.service.ts)、[index.ts](../../../../backend/src/modules/archive/archive-parents/index.ts)

跨目錄追蹤見 [archive.prisma](../../../../backend/prisma/models/archive.prisma)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/parents

- 輸入為 `{archiveId: uuid}`。
- `200` 回應為 `{parentList: [{type: ROOT} 或 {type: ARCHIVE, archiveId: uuid, name: string, archiveType: WORK/SERIES/COLLECTION/FILE_CONTAINER}]}`。
- 另列狀態碼 400、503。

ROOT 只回傳辨別欄位。無符合關係時回傳空陣列，呼叫端無法據此區分不存在的子節點與無有效父節點。

## 6. 資料模型

`ArchiveParentSchema` 區分 ROOT 與帶 UUID 的 ARCHIVE。一般父節點以 `parent.id` 對應 `Archive.id`，把 `type` 映射成 `archiveType`，避免覆蓋辨別欄位。

## 7. 執行流程

1. handler 驗證 JSON，將 UUID 交給 `getArchiveParentList`。
2. `getArchiveParentsCypher` 反向匹配進入 child 的 CONTAINS，過濾後投影並 DISTINCT。
3. 解析結果，分離 ROOT 與其餘 ID。沒有一般父節點時立即返回。
4. Prisma 一次取回 id、name、type。確認數量相等後，將 ROOT 置前並串接一般父節點。

## 8. 核心邏輯與演算法

`isActivePlacement` 同時檢查父標籤與邊的 `deletedAt IS NULL`。只有 singletonKey 為 ROOT 的 Root 符合根節點條件。DISTINCT 作用於映射結果，平行邊不會增加相同父項。一般父節點依資料庫的 name、id 升冪排列，與子項 position 無關。

## 9. 業務規則與不變條件

父節點本身不必另有從 Root 可達的路徑。一般父節點若只有部分可以補齊，整份結果失敗。

## 10. Workflow 與事件

不適用。查詢直接回應，不建立工作或發布事件。

## 11. 一致性、併發與冪等性

Neo4j 與 Prisma 分次讀取。數量檢查能發現缺列，不能排除兩次讀取間發生改名或移除歸屬。重查無寫入副作用。

## 12. 錯誤處理與復原

UUID 格式錯誤在查圖前拒絕。缺列拋出 503 `ARCHIVE_PROJECTION_STALE`，可在投影一致後重查。未對底層連線錯誤另訂回應。

## 13. 模組依賴與互動

共用 Cypher 決定有效位置。掛接能增加此清單的成員，順序查詢提供逆向的父到子視角。

相關設計見 [共用圖查詢片段](../graph/cypher.md)、[完整子項順序](archive-order.md)、[多父掛接與候選預覽](archive-attach.md)。

## 14. 測試規格與覆蓋

單元測試驗證無效 ID、空集合、僅 ROOT、單次批次補值與缺列。整合測試在可回滾的圖交易中驗證只取有效直接父節點。

驗證依據見 [單元 · archive-parents](../../../../backend/test/unit/archive-parents.spec.ts)、[整合 · archive-parents](../../../../backend/test/integration/archive-parents.spec.ts)。

## 15. 已知限制與技術債

**已知限制**　無分頁，父節點很多時需要一次載入所有 ID 和結果。
