from abc import ABC, abstractmethod
from typing import ClassVar

from neo4j import AsyncManagedTransaction

from .context import ExecutionContext, OperationResult, Row
from .errors import Code, GraphError


class BaseOperation(ABC):
    """Keep request-specific state local to each execution attempt."""

    operation: ClassVar[str]
    version: ClassVar[str] = "1.0.0"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = ()

    def _validate_fields(self, item: Row, *, index: int | None = None) -> None:
        missing_field_list = [
            field for field in self.REQUIRED_FIELDS if item.get(field) is None
        ]
        if missing_field_list:
            details: Row = {
                "reason": "MISSING_REQUIRED_FIELDS",
                "missingFieldList": missing_field_list,
            }
            if index is not None:
                details["itemIndex"] = index
            raise GraphError(Code.INVALID_OPERATION, **details)

    @staticmethod
    def _validate_payload(payload: object) -> None:
        if not isinstance(payload, dict):
            raise GraphError(Code.INVALID_OPERATION, reason="INVALID_PAYLOAD")

    def validate(self, payload: Row) -> None:
        self._validate_payload(payload)
        self._validate_fields(payload)

    def validate_batch(self, payload: Row) -> None:
        """Apply REQUIRED_FIELDS to each item, without re-entering validate()."""
        self._validate_payload(payload)
        item_list = payload.get("itemList")
        if not isinstance(item_list, list):
            raise GraphError(Code.INVALID_OPERATION, reason="INVALID_ITEM_LIST")
        if not item_list:
            raise GraphError(Code.INVALID_OPERATION, reason="EMPTY_ITEM_LIST")

        for index, item in enumerate(item_list):
            if not isinstance(item, dict):
                raise GraphError(
                    Code.INVALID_OPERATION, reason="INVALID_ITEM", itemIndex=index
                )
            self._validate_fields(item, index=index)

    @abstractmethod
    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        """Use context.graph.write for counted writes. Mark other domain changes explicitly."""
        ...
