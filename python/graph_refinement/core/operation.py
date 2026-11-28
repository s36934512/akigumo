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

    def validate_batch(
        self,
        payload: dict[str, Any],
    ) -> None:
        item_list = payload.get("itemList")

        if not isinstance(item_list, list):
            raise TypeError("itemList must be a list")

        if not item_list:
            raise ValueError("itemList cannot be empty")

        for index, item in enumerate(item_list):
            if not isinstance(item, dict):
                raise TypeError(f"itemList[{index}] must be a dict")

            missing_field_list = [
                field for field in self.REQUIRED_FIELDS if item.get(field) is None
            ]

            if missing_field_list:
                raise ValueError(
                    f"itemList[{index}] missing required fields: {missing_field_list}"
                )

    @abstractmethod
    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult: ...
