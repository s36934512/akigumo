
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
