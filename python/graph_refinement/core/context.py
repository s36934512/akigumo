from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, LiteralString
from uuid import UUID, uuid4

from neo4j import AsyncManagedTransaction
from neo4j.exceptions import ResultNotSingleError

from .errors import Code, GraphError, require

type Row = dict[str, Any]


def new_id() -> str:
    return str(uuid4())


def check_id(value: object, code: Code = Code.INVALID_OPERATION) -> str:
    """Accept only canonical lowercase UUID strings."""
    if not isinstance(value, str):
        raise GraphError(code)

    try:
        parsed_id = UUID(value)
    except ValueError:
        raise GraphError(code) from None

    require(str(parsed_id) == value, code)
    return value


@dataclass(frozen=True)
class GraphOperation:
    operation_id: str
    operation_type: str
    payload: Row
    expected_revision: int | str | None = None


@dataclass
class GraphContext:
    transaction: AsyncManagedTransaction
    operation_id: str
    operation_type: str
    payload_hash: str
    current_revision: int
    revision: int
    timestamp: datetime
    changed: bool = False

    async def read(self, query: LiteralString, **params: Any) -> list[Row]:
        result = await self.transaction.run(query, params)
        return await result.data()

    async def write(
        self,
        query: LiteralString,
        batch: list[Row],
        code: Code = Code.GRAPH_INVARIANT_VIOLATION,
    ) -> None:
        """Require one integer count for the entire batch in the current transaction."""
        if not batch:
            return

        expected_count = len(batch)
        result = await self.transaction.run(
            query,
            batch=batch,
            revision=self.revision,
            timestamp=self.timestamp,
        )

        try:
            record = await result.single(strict=True)
        except ResultNotSingleError as exc:
            raise GraphError(code, expectedCount=expected_count) from exc

        if record is None or len(record) != 1:
            raise GraphError(code, expectedCount=expected_count)

        actual_count = record[0]
        if type(actual_count) is not int:
            raise GraphError(code, expectedCount=expected_count)

        require(
            actual_count == expected_count,
            code,
            expectedCount=expected_count,
            actualCount=actual_count,
        )
        self.changed = True


@dataclass(frozen=True)
class OperationRequest:
    operation: str
    version: str
    workflow_id: str
    intent_outbox_id: str
    payload: Row
    operation_id: str | None = None
    expected_revision: str | None = None


@dataclass
class ExecutionContext:
    request: OperationRequest
    graph: GraphContext


@dataclass
class OperationResult:
    records: list[Row] = field(default_factory=list)
    metadata: Row = field(default_factory=dict)
