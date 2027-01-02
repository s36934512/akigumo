from ...core.context import ExecutionContext, OperationResult
from ...core.errors import Code, require
from ...core.operation import BaseOperation
from ...equivalence_projection import update_equivalence
from ..inputs import ids, rows


def _parse_equivalence_pairs(value: object) -> set[tuple[str, str]]:
    pair_set: set[tuple[str, str]] = set()
    for item in rows(value):
        endpoints = ids([item.get("sourceId"), item.get("targetId")])
        require(len(endpoints) == 2, Code.INVALID_OPERATION)
        left_id, right_id = sorted(endpoints)
        pair = (left_id, right_id)
        require(left_id != right_id and pair not in pair_set, Code.INVALID_OPERATION)
        pair_set.add(pair)

    return pair_set


class ConceptEquivalenceOperation(BaseOperation):
    operation = "CONCEPT_EQUIVALENCE"
    version = "1.0.0"

    async def execute(self, context: ExecutionContext) -> OperationResult:
        payload = context.request.payload
        action = payload.get("action")
        require(action in ("add", "remove"), Code.INVALID_OPERATION)

        pair_set = _parse_equivalence_pairs(payload.get("itemList"))
        scope = await update_equivalence(context.graph, pair_set, action == "add")
        return OperationResult(records=[{"equivalence": scope}])
