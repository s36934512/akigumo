from ...core.context import ExecutionContext, OperationResult
from ...structure import StructureMutation, StructureMutationPlan
from .inputs import policy


async def apply_structure(
    context: ExecutionContext,
    plan: StructureMutationPlan,
    *,
    mutation: StructureMutation | None = None,
) -> OperationResult:
    """Apply the completed plan and expose the archive IDs for search sync."""
    plan.cover_policy = policy(context.request.payload)
    if mutation is None:
        mutation = StructureMutation(context.graph)

    result = await mutation.apply(plan)
    return OperationResult(
        records=[
            {
                **result,
                "archiveIdList": result["affectedSearchArchiveIdList"],
            }
        ]
    )
