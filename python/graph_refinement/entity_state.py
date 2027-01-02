from dataclasses import dataclass
from datetime import UTC, datetime
from operator import attrgetter
from typing import Literal

from .core.context import GraphContext, Row, check_id
from .core.errors import Code, GraphError, require
from .relationship import Relation, close_versions, new_version, validate_version


@dataclass(frozen=True, slots=True)
class Entity:
    id: str
    kind: Literal["Archive", "Concept"] = "Archive"

    def __post_init__(self) -> None:
        check_id(self.id)
        require(self.kind in ("Archive", "Concept"), Code.ENTITY_STATE_CONFLICT)

    def as_dict(self) -> Row:
        return {"id": self.id, "kind": self.kind}


@dataclass(frozen=True, slots=True)
class StateChange:
    entity: Entity
    state_id: str
    name: str
    created_at: str
    expected_state_id: str | None = None
    expected_version_id: str | None = None

    def __post_init__(self) -> None:
        check_id(self.state_id)
        require(
            isinstance(self.entity, Entity) and isinstance(self.name, str),
            Code.ENTITY_STATE_CONFLICT,
            stateId=self.state_id,
        )
        if self.expected_state_id is None:
            require(
                self.expected_version_id is None,
                Code.ENTITY_STATE_CONFLICT,
                entityId=self.entity.id,
            )
            return

        check_id(self.expected_state_id, Code.ENTITY_STATE_CONFLICT)
        require(
            self.expected_state_id != self.state_id,
            Code.ENTITY_STATE_CONFLICT,
            entityId=self.entity.id,
        )
        if self.expected_version_id is not None:
            check_id(self.expected_version_id, Code.ENTITY_STATE_CONFLICT)

    def projection(self) -> Row:
        try:
            timestamp = datetime.fromisoformat(self.created_at)
            if timestamp.utcoffset() is None:
                raise ValueError
            created_at = timestamp.astimezone(UTC).isoformat()
        except (TypeError, ValueError, OverflowError):
            raise GraphError(
                Code.ENTITY_STATE_CONFLICT, stateId=self.state_id
            ) from None

        return {"stateId": self.state_id, "name": self.name, "createdAt": created_at}


class StateRepository:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx

    @staticmethod
    def _entity_batch(entity_set: set[Entity]) -> list[Row]:
        return [
            entity.as_dict()
            for entity in sorted(entity_set, key=attrgetter("kind", "id"))
        ]

    @staticmethod
    def _require_entities(entity_set: set[Entity], found_set: set[Entity]) -> None:
        missing_set = entity_set - found_set
        if missing_set:
            entity = min(missing_set, key=attrgetter("kind", "id"))
            code = (
                Code.ARCHIVE_NOT_FOUND
                if entity.kind == "Archive"
                else Code.ENTITY_STATE_CONFLICT
            )
            raise GraphError(code, entityId=entity.id)

    async def read(
        self, entity_set: set[Entity], history: bool = False
    ) -> dict[Entity, list[Row]]:
        """Read current states and optionally include closed versions."""
        if not entity_set:
            return {}

        row_list = await self.ctx.read(
            """
            UNWIND $batch AS item
            MATCH (e:Archive|Concept {id: item.id})
            WHERE item.kind IN labels(e)
            OPTIONAL MATCH (e)-[r:HAS_STATE]->(s:EntityState)
            WHERE $history OR r.validToRevision IS NULL
            WITH item, e, r, s
            ORDER BY r.validFromRevision DESC, r.versionId
            RETURN item, elementId(e) AS nodeId, collect(
                CASE WHEN r IS NOT NULL THEN {
                    stateId: s.id,
                    name: s.name,
                    createdAt: toString(s.createdAt),
                    versionId: r.versionId,
                    validFromRevision: r.validFromRevision,
                    validToRevision: r.validToRevision
                } END
            ) AS stateList
            """,
            batch=self._entity_batch(entity_set),
            history=history,
        )

        state_map: dict[Entity, list[Row]] = {}
        for row in row_list:
            entity = Entity(**row["item"])
            require(
                entity not in state_map, Code.ENTITY_STATE_CONFLICT, entityId=entity.id
            )
            state_list = row["stateList"]
            require(
                sum(state["validToRevision"] is None for state in state_list) <= 1,
                Code.MULTIPLE_CURRENT_STATES,
                entityId=entity.id,
            )
            state_map[entity] = state_list

        self._require_entities(entity_set, set(state_map))
        return state_map

    async def references(self, entity_set: set[Entity]) -> set[str]:
        """Collect current and historical IDs without loading state metadata."""
        if not entity_set:
            return set()

        row_list = await self.ctx.read(
            """
            UNWIND $batch AS item
            MATCH (e:Archive|Concept {id: item.id})
            WHERE item.kind IN labels(e)
            OPTIONAL MATCH (e)-[:HAS_STATE]->(s:EntityState)
            RETURN item, elementId(e) AS nodeId, collect(DISTINCT s.id) AS stateIdList,
                   count(s) AS stateCount, count(s.id) AS idCount
            """,
            batch=self._entity_batch(entity_set),
        )
        found_set: set[Entity] = set()
        state_id_set: set[str] = set()
        for row in row_list:
            entity = Entity(**row["item"])
            require(
                entity not in found_set and row["stateCount"] == row["idCount"],
                Code.ENTITY_STATE_CONFLICT,
                entityId=entity.id,
            )
            found_set.add(entity)
            state_id_set.update(row["stateIdList"])

        self._require_entities(entity_set, found_set)
        return state_id_set

    async def publish(self, batch: list[Row]) -> None:
        if not batch:
            return

        await self.ctx.write(
            """
            UNWIND $batch AS item
            MATCH (e:Archive|Concept {id: item.id})
            WHERE item.kind IN labels(e)
                AND NOT EXISTS {
                    MATCH (e)-[current:HAS_STATE]->()
                    WHERE current.validToRevision IS NULL
                }

            MERGE (s:EntityState {id: item.stateId})
            ON CREATE SET s.name = item.name, s.createdAt = datetime(item.createdAt)
            WITH e, item, s
            WHERE s.name = item.name AND s.createdAt = datetime(item.createdAt)

            CREATE (e)-[r:HAS_STATE]->(s)
            SET r = item.version
            RETURN count(r)
            """,
            batch,
            Code.ENTITY_STATE_CONFLICT,
        )


class EntityStateManager:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx
        self.repo = StateRepository(ctx)

    async def get_current_state(self, entity: Entity) -> Row:
        state_map = await self.repo.read({entity})
        state_list = state_map[entity]
        require(bool(state_list), Code.CURRENT_STATE_NOT_FOUND, entityId=entity.id)
        current = state_list[0]
        validate_version(current, code=Code.ENTITY_STATE_CONFLICT)
        return current

    async def get_state_history(self, entity: Entity) -> list[Row]:
        state_map = await self.repo.read({entity}, history=True)
        history_list = [
            state for state in state_map[entity] if state["validToRevision"] is not None
        ]
        for state in history_list:
            validate_version(state, code=Code.ENTITY_STATE_CONFLICT, historical=True)
        return history_list

    async def collect_state_references(self, entity_set: set[Entity]) -> set[str]:
        return await self.repo.references(entity_set)

    async def create_initial_state(self, change: StateChange) -> Row:
        require(change.expected_state_id is None, Code.ENTITY_STATE_CONFLICT)
        return (await self.apply([change]))[0]

    async def replace_state(self, change: StateChange) -> Row:
        require(change.expected_state_id is not None, Code.ENTITY_STATE_CONFLICT)
        return (await self.apply([change]))[0]

    @staticmethod
    def _resolve_previous(change: StateChange, state_list: list[Row]) -> Row | None:
        entity_id = change.entity.id
        if change.expected_state_id is None:
            require(not state_list, Code.ENTITY_STATE_CONFLICT, entityId=entity_id)
            return None

        require(bool(state_list), Code.CURRENT_STATE_NOT_FOUND, entityId=entity_id)
        previous = state_list[0]
        require(
            previous["stateId"] == change.expected_state_id,
            Code.ENTITY_STATE_CONFLICT,
            entityId=entity_id,
        )
        validate_version(
            previous, change.expected_version_id, Code.ENTITY_STATE_CONFLICT
        )
        return previous

    async def apply(self, change_list: list[StateChange]) -> list[Row]:
        """Close and publish within the same GraphTransaction."""
        if not change_list:
            return []

        entity_set = {change.entity for change in change_list}
        require(len(entity_set) == len(change_list), Code.ENTITY_STATE_CONFLICT)
        current_map = await self.repo.read(entity_set)

        close_list: list[Row] = []
        batch: list[Row] = []
        result_list: list[Row] = []

        for change in change_list:
            entity = change.entity
            previous = self._resolve_previous(change, current_map[entity])
            if previous is not None:
                close_list.append(previous)

            projection = change.projection()
            version = new_version(self.ctx)
            batch.append({**entity.as_dict(), **projection, "version": version})
            result_list.append(
                {
                    "entityId": entity.id,
                    "entityType": entity.kind,
                    "stateId": change.state_id,
                    "versionId": version["versionId"],
                }
            )

        if close_list:
            await close_versions(
                self.ctx, Relation.HAS_STATE, close_list, Code.ENTITY_STATE_CONFLICT
            )
        await self.repo.publish(batch)
        return result_list
