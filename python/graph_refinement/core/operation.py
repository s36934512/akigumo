from abc import ABC, abstractmethod
from typing import ClassVar

from .context import ExecutionContext, OperationResult, Row
from .errors import Code, GraphError


class BaseOperation(ABC):
    """Keep request-specific state local to each execution attempt."""

    operation: ClassVar[str]
    version: ClassVar[str] = "1.0.0"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = ()

    def validate(self, payload: Row) -> None:
        if not isinstance(payload, dict):
            raise GraphError(Code.INVALID_OPERATION, reason="INVALID_PAYLOAD")
        missing = [key for key in self.REQUIRED_FIELDS if payload.get(key) is None]
        if missing:
            raise GraphError(
                Code.INVALID_OPERATION,
                reason="MISSING_REQUIRED_FIELDS",
                missingFieldList=missing,
            )

    @abstractmethod
    async def execute(
        self,
        context: ExecutionContext,
    ) -> OperationResult:
        """Use context.graph.write for counted writes. Mark other domain changes explicitly."""
        ...
