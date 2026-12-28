# 舊 Archive 封面遷移

升級前暫停寫入，等既有 Workflow、Outbox 與 Graph Sync 工作完成，並備份 Neo4j。使用新版 backend 與 Python Worker，避免舊版工作缺少圖片資格資訊。這次不需要 PostgreSQL migration。

在已建置的 backend 目錄使用與應用程式相同的環境變數，先預覽數量。

```sh
node dist/maintenance/backfill-archive-cover.js
```

確認目標 PostgreSQL 與 Neo4j 屬於同一環境後執行寫入。

```sh
node dist/maintenance/backfill-archive-cover.js --apply
```

- `preserved` 代表保留原有的整組 COVER 和順序，只標記已初始化。
- `initialized` 代表原本沒有 COVER，依有效位置順序選第一個有圖片的 FileContainer。舊版動態繼承子集合多張封面的父層會改成單張。舊版清空代表恢復自動選擇，資料上無法與未設定區分。
- 沒有可用圖片的 Archive 保持未初始化。已初始化的 Archive 即使後來清空或永久刪除來源也會跳過。

工具逐筆提交，若中斷可重跑。再次預覽確認兩項皆為零後再恢復寫入。無須設定排程。
