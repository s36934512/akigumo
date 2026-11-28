from abc import ABC, abstractmethod
from typing import Any, ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult


class BaseOperation(ABC):
    operation: ClassVar[str]
    version: ClassVar[str] = "1.0.0"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = ()

    def validate(
        self,
        payload: dict[str, Any],
    ) -> None:
        missing_field_list = [
            field for field in self.REQUIRED_FIELDS if payload.get(field) is None
        ]

        if missing_field_list:
            raise ValueError(f"Missing required fields: {missing_field_list}")

    @abstractmethod
    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult: ...
