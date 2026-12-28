
# Akigumo Coding Standards

## General Rules

- Follow the existing project architecture.
- Avoid unnecessary abstractions.
- Do not modify unrelated modules.
- Preserve existing functionality unless explicitly requested.
- Explain architectural decisions before major refactoring.

## Naming Conventions

- Functions: Verb + Object + Context.
- Variables: Modifier + Noun.
- Collections: use semantic suffixes such as List, Map, Set.
- Avoid plural suffixes for collection variable names.

Examples:

- getArchiveDetail
- mapArchiveToResponse
- selectedArchive
- archiveList
- conceptMap
- fileSet

## Architecture

- PostgreSQL stores relational application data.
- Neo4j is the source of truth for Archive relationships.
- Redis Streams handles asynchronous processing.
- Meilisearch provides search indexing.
- Python handles graph refinement operations.

## Development Workflow

- Inspect existing implementations before modifying code.
- Prefer incremental changes.
- Run relevant type checks and tests after changes.
- Do not commit or push without explicit permission.
- Report unresolved issues and architectural concerns.

## 後端技術文件維護

- 修改後端重要行為時，須依 [後端文件規範](docs/backend/DOCUMENTATION_STANDARD.md) 同步檢查及更新[模組文件與索引](docs/backend/README.md)。範圍包含 API、資料模型、業務規則、查詢與排序、Workflow、Intent、Outbox、事件契約、跨服務一致性、錯誤及復原策略。
- 變更 Python Worker、儲存腳本或其他後端依賴時，也要追蹤至受影響的後端呼叫端及實際執行端。新增、移除或變更註冊時核對模組覆蓋與掛載狀態。跨模組變更應同步核對架構、資料模型及差異紀錄。
- 保留重要設計歷史，明確標示已實作、已知限制及待確認資訊。驗收時檢查原始碼路徑、交叉引用及相關測試。單純格式化、改名或不影響設計的重構無須重寫整套文件，仍須修復失效的引用或識別名稱。
