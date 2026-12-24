# Vitest 測試手冊維護

沿用根目錄 AGENTS.md。以下命令在 tools/test-docs 執行，第一次使用先執行 npm ci。

1. 新增或修改測試後執行 `npm run docs -- extract --file 路徑片段`。變更共用 helper、fixture、hook 或移除測試後，執行完整的 `npm run docs -- update`。
2. 先用 `npm run docs -- validate` 找出無效、孤立和過期資料。僅對 `npm run --silent docs -- pending --file 路徑片段 --name 名稱片段` 回傳的案例進行分析。檔案警告另行審查。不要重新分析 complete 案例。
3. 讀取 objective、原始 spec、適用 hooks、fixture、helper 和必要的被測實作。逐項核對測資、操作及實際 assertions，辨明 Mock 與真實依賴。不可只靠名稱推論，不可虛構測資、業務規則、服務或預期行為。
4. 依 analysisPath 在本目錄建立或更新單案 JSON。複製 template，保留 schemaVersion、testId、sourceHash 與有效的既有補充。以繁體中文填入可證實的缺欄，移除尚無法確認的空字串。evidence 寫入可定位的原始碼片段、函式與 assertion 名稱或檔案行號。origin 依實際作者填 codex 或 manual。保留人工內容，混合來源在 evidence 註明。不要改 .cache 或直接修改生成的 Markdown。
5. stale 必須重新核對新舊程式及依賴，使用最新 template 重寫受影響的分析。不得只換 hash。刪除或改名造成的孤立資料，先確認歷史與用途，經允許再移除或遷移。
6. 執行 `npm run docs -- validate`、`npm run docs -- generate`、`npm run docs -- check`。再執行同範圍 pending，確認完成的案例不再出現。合併前執行一次全量 update 與 check。工具本身改動另跑 npm run typecheck 與 npm test。

