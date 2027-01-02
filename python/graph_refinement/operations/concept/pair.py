from ...core.context import ExecutionContext, OperationResult, Row, check_id
from ...core.errors import Code, require
from ...core.operation import BaseOperation
from ...ontology import create_concepts, update_statements
from ..inputs import ids, rows
from .inputs import creation_list


def _parse_pair_list(value: object, target_id: str, target_type: str) -> list[Row]:
    pair_list: list[Row] = []
    key_set: set[str] = set()

    for pair in rows(value, empty=True):
        key_id = check_id(pair.get("keyConceptId"))
        value_id_list = ids(pair.get("valueConceptIdList"))
        require(
            key_id not in key_set
            and key_id not in value_id_list
            and (
                target_type != "CONCEPT"
                or (target_id != key_id and target_id not in value_id_list)
            ),
            Code.INVALID_OPERATION,
        )
        key_set.add(key_id)
        pair_list.append({"key": key_id, "values": value_id_list})

    return pair_list


def _parse_statement_task(task: Row, target_id: str, target_type: str) -> Row:
    retire_id = task.get("retireStatementId")
    remove_id_list = ids(task.get("removeValueIdList", []), empty=True)
    require(
        (retire_id is None and not remove_id_list)
        or (isinstance(retire_id, str) and bool(retire_id)),
        Code.INVALID_OPERATION,
    )

    pair_list = _parse_pair_list(task.get("conceptPairList"), target_id, target_type)
    require(bool(pair_list) or retire_id is not None, Code.INVALID_OPERATION)

    return {
        "id": target_id,
        "kind": target_type.title(),
        "retire": retire_id,
        "remove": remove_id_list,
        "pairs": pair_list,
    }


def _parse_statement_batch(value: object) -> list[Row]:
    batch: list[Row] = []
    subject_set: set[tuple[str, str]] = set()

    for task in rows(value):
        target_id = check_id(task.get("targetId"))
        target_type = task.get("targetType", "ARCHIVE")
        require(target_type in ("CONCEPT", "ARCHIVE"), Code.INVALID_OPERATION)

        subject = (target_type, target_id)
        require(subject not in subject_set, Code.INVALID_OPERATION)
        subject_set.add(subject)
        batch.append(_parse_statement_task(task, target_id, target_type))

    return batch


class ConceptPairOperation(BaseOperation):
    operation = "CONCEPT_PAIR"
    version = "1.0.0"

    async def execute(self, context: ExecutionContext) -> OperationResult:
        payload = context.request.payload
        concept_pool = creation_list(payload.get("conceptPool"))
        batch = _parse_statement_batch(payload.get("taskList"))

        if concept_pool:
            await create_concepts(context.graph, concept_pool)

        statement_list = await update_statements(context.graph, batch)
        return OperationResult(
            records=[{"conceptId": item["conceptId"]} for item in concept_pool]
            + statement_list
        )
