from graph_refinement.operations.equivalence import delete_equivalence
from typing import Any, ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation
from graph_refinement.cypher import merge_concept


class ConceptCreateOperation(BaseOperation):
    operation: ClassVar[str] = "CONCEPT_CREATE"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = ("conceptId",)

    def validate(self, payload):
        self.validate_batch(payload)

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        query = f"""
        UNWIND $itemList AS data

        {merge_concept()}

        RETURN c.id AS conceptId
        """

        result = await tx.run(
            query,
            itemList=context.request.payload["itemList"],
        )
        records = await result.data()

        return OperationResult(
            records=records,
        )


class ConceptDeleteOperation(BaseOperation):
    operation: ClassVar[str] = "CONCEPT_DELETE"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = ("conceptId",)

    def validate(self, payload: dict[str, Any]) -> None:
        self.validate_batch(payload)

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        await delete_equivalence(tx, [row["conceptId"] for row in context.request.payload["itemList"]])
        query = """
        UNWIND $itemList AS data

        MATCH (concept:Concept {id: data.conceptId})
        SET concept:Delete

        RETURN concept.id AS conceptId
        """

        result = await tx.run(
            query,
            itemList=context.request.payload["itemList"],
        )

        records = await result.data()

        return OperationResult(records=records)


class ConceptAssociationOperation(BaseOperation):
    operation: ClassVar[str] = "CONCEPT_ASSOCIATION"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = (
        "conceptPool",
        "taskList",
    )

    def validate(self, payload: dict[str, Any]) -> None:
        if "changeList" not in payload:
            return super().validate(payload)
        if not payload["changeList"]:
            raise ValueError("Empty changeList")
        archive_set = set()
        for change in payload["changeList"]:
            add_set = set(change["addConceptIdList"])
            remove_set = set(change["removeConceptIdList"])
            if (
                change["archiveId"] in archive_set
                or not (add_set or remove_set)
                or add_set & remove_set
            ):
                raise ValueError("Invalid association change")
            archive_set.add(change["archiveId"])

    async def apply_changes(
        self, tx: AsyncManagedTransaction, change_list: list[dict[str, Any]]
    ) -> OperationResult:
        # The pipeline holds the root revision lock throughout this transaction.
        # A missing endpoint must roll back *all* writes, including the revision.
        result = await tx.run(
            """
            UNWIND $changeList AS change
            MATCH (a:Archive {id: change.archiveId})
            WHERE EXISTS {
                MATCH (p)-[r:CONTAINS]->(a)
                WHERE (p:Archive OR (p:Root AND p.singletonKey = 'ROOT'))
                    AND r.deletedAt IS NULL
            }
            UNWIND [id IN change.addConceptIdList | {id: id, add: true}]
                 + [id IN change.removeConceptIdList | {id: id, add: false}] AS edit
            MATCH (c:Concept {id: edit.id})
            WHERE NOT c:Delete
            OPTIONAL MATCH (a)-[rel:HAS_CONCEPT]->(c)
            WITH a, c, edit, collect(rel) AS existingList
            FOREACH (_ IN CASE WHEN edit.add THEN [1] ELSE [] END |
                MERGE (a)-[:HAS_CONCEPT]->(c))
            FOREACH (rel IN CASE WHEN edit.add THEN [] ELSE existingList END |
                DELETE rel)
            RETURN count(*) AS matched
            """,
            changeList=change_list,
        )
        record = await result.single(strict=True)
        concept_list = [
            concept_id
            for change in change_list
            for concept_id in change["addConceptIdList"] + change["removeConceptIdList"]
        ]
        if record["matched"] != len(concept_list):
            raise ValueError("Archive or Concept unavailable")
        association = {
            "archiveIdList": [change["archiveId"] for change in change_list],
            "conceptIdList": list(dict.fromkeys(concept_list)),
        }
        return OperationResult(records=[{"association": association}])

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        if "changeList" in context.request.payload:
            return await self.apply_changes(tx, context.request.payload["changeList"])

        query = f"""
        WITH $payload AS group

        FOREACH (data IN coalesce(group.conceptPool, []) |
            {merge_concept()}
        )

        WITH group

        UNWIND coalesce(group.taskList, []) AS association

        MATCH (target)
        WHERE (target:Archive OR target:Concept)
            AND target.id = association.targetId

        UNWIND coalesce(association.conceptIdList, []) AS conceptId

        MATCH (concept:Concept {{id: conceptId}})
        MERGE (target)-[:HAS_CONCEPT]->(concept)

        RETURN count(*) AS associationCount
        """

        result = await tx.run(
            query,
            payload=context.request.payload,
        )
        record = await result.single()

        return OperationResult(
            records=[record.data()] if record else [],
        )


class ConceptAssociationRemoveOperation(BaseOperation):
    operation: ClassVar[str] = "CONCEPT_ASSOCIATION_REMOVE"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = (
        "targetId",
        "conceptIdList",
    )

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        query = """
        UNWIND $itemList AS data

        MATCH (target:Archive {id: data.targetId})
        
        UNWIND data.conceptIdList AS conceptId
        MATCH (concept:Concept {id: conceptId})
        MATCH (target)-[relationship:HAS_CONCEPT]->(concept)
        DELETE relationship

        RETURN count(relationship) AS removedCount
        """

        result = await tx.run(
            query,
            itemList=context.request.payload["itemList"],
        )

        records = await result.data()

        return OperationResult(records=records)


class ConceptPairOperation(BaseOperation):
    operation: ClassVar[str] = "CONCEPT_PAIR"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = (
        "conceptPool",
        "taskList",
    )

    def validate(self, payload: dict[str, Any]) -> None:
        super().validate(payload)

        for target_task in payload["taskList"]:
            if target_task.get("targetId") is None:
                raise ValueError("Missing targetId")

            if target_task.get("conceptPairList") is None:
                raise ValueError("Missing conceptPairList")

            if "removeValueIdList" in target_task and (
                not target_task.get("retireStatementId") or not target_task["removeValueIdList"]
            ):
                raise ValueError("Missing Statement version or VALUE list")

            for pair in target_task["conceptPairList"]:
                required_fields = (
                    "keyConceptId",
                    "valueConceptIdList",
                )

                missing_field_list = [
                    field for field in required_fields if pair.get(field) is None
                ]

                if missing_field_list:
                    raise ValueError(
                        f"Missing ConceptPair fields: {missing_field_list}"
                    )

    async def prepare_concept_pairs(
        self, tx: AsyncManagedTransaction, task: dict[str, Any]
    ) -> list[dict[str, Any]]:
        # Pipeline holds the root revision lock until all changes commit. Always
        # merge against the current graph, including earlier tasks in this batch.
        add_map: dict[str, set[str]] = {}
        for pair in task["conceptPairList"]:
            add_map.setdefault(pair["keyConceptId"], set()).update(pair["valueConceptIdList"])

        previous_id = task.get("retireStatementId")
        result = await tx.run(
            """
            MATCH (subject:Concept {id: $targetId})-[:WITH]->(s:Statement)-[:ABOUT_KEY]->(k:Concept)
            WHERE NOT subject:Delete AND NOT s:Delete AND s.validTo IS NULL
                AND (k.id IN $keyIdList OR s.id = $previousId)
            MATCH (s)-[:WITH]->(v:Concept)
            RETURN s.id AS statementId, k.id AS keyId, collect(DISTINCT v.id) AS valueIdList
            """,
            targetId=task["targetId"],
            keyIdList=list(add_map),
            previousId=previous_id,
        )
        current_map: dict[str, set[str]] = {}
        remove_key = None
        remove_set: set[str] = set()
        for row in await result.data():
            key_id = row["keyId"]
            value_set = set(row["valueIdList"])
            current_map.setdefault(key_id, set()).update(value_set)
            if previous_id is not None and row["statementId"] == previous_id:
                remove_key = key_id
                # Older clients only supplied a version for a single VALUE.
                if "removeValueIdList" not in task and len(value_set) != 1:
                    raise ValueError("Specify which Statement values to remove")
                remove_set = set(task.get("removeValueIdList", value_set))
                if not remove_set <= value_set:
                    raise ValueError("VALUE not in selected Statement")
                add_map.setdefault(key_id, set())
        if previous_id is not None and remove_key is None:
            raise ValueError("Statement unavailable or already superseded")

        pair_list = []
        for key_id, add_set in add_map.items():
            current_set = current_map.get(key_id, set())
            retained_set = current_set - remove_set if key_id == remove_key else current_set
            next_set = retained_set | add_set
            if next_set != current_set:
                pair_list.append({"keyConceptId": key_id, "valueConceptIdList": sorted(next_set)})
        return pair_list

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        payload = context.request.payload
        intent_outbox_id = context.request.intent_outbox_id

        # A retry must not reapply a delta to a newer version or reuse its IDs.
        concept_id_list = [
            task["targetId"] for task in payload["taskList"] if task.get("targetType") == "CONCEPT"
        ]
        if concept_id_list:
            result = await tx.run(
                """
                MATCH (c:Concept)-[:WITH]->(s:Statement)
                WHERE c.id IN $conceptIdList AND
                    (s.createdByOperationId = $operationId OR s.supersededByOperationId = $operationId)
                RETURN s.id AS statementId LIMIT 1
                """,
                conceptIdList=concept_id_list,
                operationId=intent_outbox_id,
            )
            if record := await result.single():
                return OperationResult(records=[record.data()])

        # Create or update Concepts
        concept_query = f"""
        UNWIND $conceptPool AS data

        {merge_concept()}
        """

        await tx.run(
            concept_query,
            conceptPool=payload["conceptPool"],
        )

        statement_query = """
        MATCH (target)
        WHERE ((target:Archive AND $targetType IS NULL)
                OR (target:Concept AND $targetType = 'CONCEPT' AND NOT target:Delete))
            AND target.id = $targetId

        MATCH (keyConcept:Concept {id: $keyConceptId})
        WHERE NOT keyConcept:Delete

        OPTIONAL MATCH (valueConcept:Concept)
        WHERE valueConcept.id IN $valueConceptIdList AND NOT valueConcept:Delete

        WITH
            target,
            keyConcept,
            collect(valueConcept) AS valueList

        WHERE size(valueList) = size($valueConceptIdList)

        OPTIONAL MATCH
            (target)-[:WITH]->(previous:Statement)
            -[:ABOUT_KEY]->(keyConcept)

        WHERE previous.id <> $statementId
            AND previous.validTo IS NULL
            AND NOT previous:Delete
            AND NOT EXISTS { (:Statement {id: $statementId}) }

        WITH
            target,
            keyConcept,
            valueList,
            collect(previous) AS previousList

        FOREACH (previous IN previousList |
            SET
                previous.validTo = datetime(),
                previous.supersededByOperationId = $intentOutboxId
        )

        // Removing the last VALUE only expires the prior version.
        FOREACH (_ IN CASE WHEN size(valueList) > 0 THEN [1] ELSE [] END |
            MERGE (statement:Statement {id: $statementId})
            ON CREATE SET
                statement.createdTime = datetime(),
                statement.validFrom = datetime(),
                statement.createdByOperationId = $intentOutboxId,
                statement.type = keyConcept.name

            MERGE (target)-[:WITH]->(statement)
            MERGE (statement)-[:ABOUT_KEY]->(keyConcept)
            FOREACH (value IN valueList |
                MERGE (statement)-[:WITH]->(value)
            )
        )

        RETURN CASE WHEN size(valueList) > 0 THEN $statementId ELSE previousList[0].id END AS statementId
        """

        records: list[dict[str, Any]] = []

        for target_index, target_task in enumerate(payload["taskList"]):
            target_id = target_task["targetId"]
            pair_list = target_task["conceptPairList"]
            if target_task.get("targetType") == "CONCEPT":
                pair_list = await self.prepare_concept_pairs(tx, target_task)

            for pair_index, pair in enumerate(pair_list):
                statement_id = f"{intent_outbox_id}-{target_index}-{pair_index}"

                result = await tx.run(
                    statement_query,
                    targetId=target_id,
                    targetType=target_task.get("targetType"),
                    keyConceptId=pair["keyConceptId"],
                    valueConceptIdList=list(dict.fromkeys(pair["valueConceptIdList"])),
                    statementId=statement_id,
                    intentOutboxId=intent_outbox_id,
                )

                record = await result.single()

                if record is None:
                    raise ValueError(
                        f"Unable to create Statement: {statement_id}. "
                        "Target or Concept may not exist."
                    )

                records.append(record.data())

        return OperationResult(records=records)
