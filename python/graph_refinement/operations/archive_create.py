from typing import Any, ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation
from graph_refinement.services.contains_position import append_contains
from graph_refinement.services.entity_state import create_state_projection


class ArchiveCreateOperation(BaseOperation):
    operation: ClassVar[str] = "ARCHIVE_CREATE"
    REQUIRED_FIELDS = ("archiveId", "stateId", "name", "parentList")

    def validate(self, payload: dict[str, Any]) -> None:
        super().validate(payload)

        if set(payload) != set(self.REQUIRED_FIELDS):
            raise ValueError("Unexpected Archive creation fields")

        parent_list = payload["parentList"]

        if not isinstance(parent_list, list):
            raise TypeError("parentList must be a list")

        if not parent_list:
            raise ValueError("parentList cannot be empty")

        parent_key_set = set()
        for parent in parent_list:
            match parent:
                case {"type": "ROOT"}:
                    parent_key = "ROOT"
                case {"type": "ARCHIVE", "archiveId": str(parent_id)} if parent_id:
                    if parent_id == payload["archiveId"]:
                        raise ValueError("Archive cannot be its own parent")
                    parent_key = parent_id
                case _:
                    raise ValueError("Expected a ROOT or ARCHIVE parent")

            if parent_key in parent_key_set:
                raise ValueError("Duplicate parent")
            parent_key_set.add(parent_key)

    async def execute(
        self, context: ExecutionContext, tx: AsyncManagedTransaction
    ) -> OperationResult:
        payload = context.request.payload
        revision = context.metadata["revision"]

        await create_state_projection(tx, "Archive", [payload], revision)

        for parent in payload["parentList"]:
            await append_contains(
                tx,
                parent["type"],
                parent["archiveId"] if parent["type"] == "ARCHIVE" else None,
                payload["archiveId"],
                revision=revision,
            )
        return OperationResult(
            records=[{"archiveId": payload["archiveId"], "revision": revision}]
        )
