from dataclasses import dataclass
from typing import Self

from .core.context import GraphContext, Row, check_id
from .core.errors import Code, GraphError, require
from .relationship import new_version, validate_version


@dataclass(frozen=True, slots=True)
class Content:
    file_id: str
    manifest_id: str | None = None
    resource_path: str | None = None

    def __post_init__(self) -> None:
        check_id(self.file_id, Code.FILE_NOT_FOUND)
        if self.manifest_id is None:
            require(self.resource_path is None, Code.CONTENT_VERSION_CONFLICT)
            return

        check_id(self.manifest_id)
        require(
            isinstance(self.resource_path, str) and bool(self.resource_path),
            Code.CONTENT_VERSION_CONFLICT,
        )

    @classmethod
    def from_publish(cls, item: Row) -> Self:
        check_id(item.get("fileId"), Code.FILE_NOT_FOUND)
        resource = item.get("resource")
        if resource is None:
            return cls(file_id=item["fileId"])

        require(
            isinstance(resource, dict)
            and resource.get("manifestId")
            and resource.get("path"),
            Code.CONTENT_VERSION_CONFLICT,
        )
        return cls(
            file_id=item["fileId"],
            manifest_id=resource.get("manifestId"),
            resource_path=resource.get("path"),
        )

    def as_dict(self) -> Row:
        return {
            "fileId": self.file_id,
            "manifestId": self.manifest_id,
            "resourcePath": self.resource_path,
        }


@dataclass(frozen=True, slots=True)
class ContentChange:
    archive_id: str
    content: Content | None = None
    expected_version_id: str | None = None
    restore_version_id: str | None = None

    def __post_init__(self) -> None:
        check_id(self.archive_id)
        if self.expected_version_id is not None:
            check_id(self.expected_version_id, Code.CONTENT_VERSION_CONFLICT)

        if self.restore_version_id is None:
            require(
                isinstance(self.content, Content),
                Code.FILE_NOT_FOUND,
                archiveId=self.archive_id,
            )
            return

        check_id(self.restore_version_id, Code.CONTENT_VERSION_CONFLICT)
        require(
            self.content is None
            and self.restore_version_id != self.expected_version_id,
            Code.CONTENT_VERSION_CONFLICT,
            archiveId=self.archive_id,
        )


@dataclass(frozen=True, slots=True)
class RemoveContentVersion:
    archive_id: str
    version_id: str

    def __post_init__(self) -> None:
        check_id(self.archive_id)
        check_id(self.version_id, Code.CONTENT_VERSION_CONFLICT)


class ContentRepository:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx

    async def read(
        self, id_set: set[str], history_set: set[str] | None = None
    ) -> dict[str, list[Row]]:
        """Always include current content. None includes all history, an empty set skips it."""
        if not id_set:
            return {}

        row_list = await self.ctx.read(
            """
            UNWIND $ids AS id
            MATCH (a:Archive {id: id})
            OPTIONAL MATCH (a)-[r:DISPLAY_AS|DISPLAY_AS_HISTORY]->(f:File)
            WHERE type(r) = 'DISPLAY_AS'
                OR $history IS NULL
                OR r.versionId IN $history
            WITH a, r, f
            ORDER BY r.validFromRevision DESC, r.versionId
            RETURN
                a.id AS id,
                a:FileContainer AS container,
                collect(CASE WHEN r IS NOT NULL THEN r {
                    .*,
                    fileId: f.id,
                    current: type(r) = 'DISPLAY_AS'
                } END) AS versionList
            """,
            ids=sorted(id_set),
            history=None if history_set is None else sorted(history_set),
        )

        version_map: dict[str, list[Row]] = {}
        for row in row_list:
            archive_id = row["id"]
            require(row["container"], Code.INVALID_CONTENT_TARGET, archiveId=archive_id)
            require(
                archive_id not in version_map,
                Code.CONTENT_VERSION_CONFLICT,
                archiveId=archive_id,
            )
            version_list = row["versionList"]
            self._validate_versions(archive_id, version_list)
            version_map[archive_id] = version_list

        missing_set = id_set - version_map.keys()
        require(
            not missing_set,
            Code.ARCHIVE_NOT_FOUND,
            archiveId=min(missing_set, default=None),
        )
        return version_map

    @staticmethod
    def _validate_versions(archive_id: str, version_list: list[Row]) -> None:
        seen_set: set[str] = set()
        has_current = False
        for version in version_list:
            current = version["current"]
            validate_version(
                version,
                code=Code.CONTENT_VERSION_CONFLICT,
                historical=not current,
            )
            version_id = version["versionId"]
            require(
                version_id not in seen_set and not (current and has_current),
                Code.CONTENT_VERSION_CONFLICT,
                archiveId=archive_id,
                versionId=version_id,
            )
            seen_set.add(version_id)
            has_current = has_current or current

    async def publish(self, batch: list[Row]) -> None:
        """Archive the previous versions and publish replacements in one transaction."""
        if not batch:
            return

        previous_list = [item for item in batch if item["previous"] is not None]
        await self.archive_current(previous_list)
        await self.ctx.write(
            """
            UNWIND $batch AS item
            MATCH (a:Archive:FileContainer {id: item.archiveId})
            WHERE NOT EXISTS { MATCH (a)-[:DISPLAY_AS]->() }
            MERGE (f:File {id: item.fileId})
            CREATE (a)-[r:DISPLAY_AS]->(f)
            SET r = item.version
            SET r.manifestId = item.manifestId,
                r.resourcePath = item.resourcePath
            RETURN count(r)
            """,
            batch,
            Code.CONTENT_VERSION_CONFLICT,
        )

    async def archive_current(self, previous_list: list[Row]) -> None:
        if previous_list:
            await self.ctx.write(
                """
                UNWIND $batch AS item
                MATCH (a:Archive:FileContainer {id: item.archiveId})
                    -[old:DISPLAY_AS {versionId: item.previous}]->(f:File)
                WHERE old.validToRevision IS NULL
                    AND old.validFromRevision < $revision
                CREATE (a)-[h:DISPLAY_AS_HISTORY]->(f)
                SET h = properties(old)
                SET h.validToRevision = $revision
                DELETE old
                RETURN count(h)
                """,
                previous_list,
                Code.CONTENT_VERSION_CONFLICT,
            )

    async def remove_history(self, batch: list[Row]) -> None:
        if not batch:
            return

        await self.ctx.write(
            """
            UNWIND $batch AS item
            MATCH (:Archive:FileContainer {id: item.archiveId})
                -[h:DISPLAY_AS_HISTORY {versionId: item.versionId}]->(:File)
            WHERE h.validToRevision IS NOT NULL
                AND h.validToRevision < $revision
            DELETE h
            RETURN count(*)
            """,
            batch,
            Code.CONTENT_VERSION_CONFLICT,
        )

    async def references(self, id_set: set[str]) -> tuple[set[str], set[str]]:
        if not id_set:
            return set(), set()

        row_list = await self.ctx.read(
            """
            UNWIND $ids AS id
            MATCH (:Archive {id: id})-[r:DISPLAY_AS|DISPLAY_AS_HISTORY]->(f:File)
            RETURN DISTINCT f.id AS fileId, r.manifestId AS manifestId
            """,
            ids=sorted(id_set),
        )
        return (
            {row["fileId"] for row in row_list},
            {row["manifestId"] for row in row_list if row["manifestId"]},
        )


class ContentVersionManager:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx
        self.repo = ContentRepository(ctx)

    async def get_current_content(self, archive_id: str) -> Row | None:
        version_map = await self.repo.read({archive_id}, set())
        version_list = version_map[archive_id]
        return version_list[0] if version_list else None

    async def list_content_versions(self, archive_id: str) -> list[Row]:
        version_map = await self.repo.read({archive_id})
        return version_map[archive_id]

    async def collect_file_references(self, id_set: set[str]) -> set[str]:
        file_set, _ = await self.repo.references(id_set)
        return file_set

    async def collect_manifest_references(self, id_set: set[str]) -> set[str]:
        _, manifest_set = await self.repo.references(id_set)
        return manifest_set

    async def set_initial_content(self, archive_id: str, content: Content) -> Row:
        change = ContentChange(archive_id=archive_id, content=content)
        return (await self.apply([change]))[0]

    async def replace_content(
        self, archive_id: str, content: Content, expected_version_id: str
    ) -> Row:
        change = ContentChange(
            archive_id=archive_id,
            content=content,
            expected_version_id=check_id(expected_version_id),
        )
        return (await self.apply([change]))[0]

    async def restore_content_version(
        self, archive_id: str, version_id: str, expected_version_id: str
    ) -> Row:
        change = ContentChange(
            archive_id=archive_id,
            expected_version_id=expected_version_id,
            restore_version_id=version_id,
        )
        return (await self.apply([change]))[0]

    @staticmethod
    def _resolve_content(change: ContentChange, version_list: list[Row]) -> Content:
        current = next((row for row in version_list if row["current"]), None)
        current_id = current["versionId"] if current is not None else None
        require(
            current_id == change.expected_version_id,
            Code.CONTENT_VERSION_CONFLICT,
            archiveId=change.archive_id,
            expectedVersionId=change.expected_version_id,
        )

        if change.content is not None:
            return change.content

        for row in version_list:
            if not row["current"] and row["versionId"] == change.restore_version_id:
                return Content(
                    file_id=row["fileId"],
                    manifest_id=row.get("manifestId"),
                    resource_path=row.get("resourcePath"),
                )

        raise GraphError(
            Code.CONTENT_VERSION_CONFLICT,
            archiveId=change.archive_id,
            versionId=change.restore_version_id,
        )

    async def apply(self, change_list: list[ContentChange]) -> list[Row]:
        if not change_list:
            return []

        id_set = {change.archive_id for change in change_list}
        require(len(id_set) == len(change_list), Code.CONTENT_VERSION_CONFLICT)
        history_set = {
            change.restore_version_id
            for change in change_list
            if change.restore_version_id is not None
        }
        version_map = await self.repo.read(id_set, history_set)

        batch: list[Row] = []
        result_list: list[Row] = []
        for change in change_list:
            content = self._resolve_content(change, version_map[change.archive_id])
            version = new_version(self.ctx)
            payload = {**content.as_dict(), "archiveId": change.archive_id}
            batch.append(
                {
                    **payload,
                    "version": version,
                    "previous": change.expected_version_id,
                }
            )
            result_list.append(
                {
                    **payload,
                    "versionId": version["versionId"],
                    "validFromRevision": str(self.ctx.revision),
                }
            )

        await self.repo.publish(batch)
        return result_list

    async def clear_current(
        self, removal_list: list[RemoveContentVersion]
    ) -> list[Row]:
        id_set = {item.archive_id for item in removal_list}
        require(len(id_set) == len(removal_list), Code.CONTENT_VERSION_CONFLICT)
        current_map = await self.repo.read(id_set, set())
        batch = []
        for item in removal_list:
            current = current_map[item.archive_id]
            require(
                current and current[0]["versionId"] == item.version_id,
                Code.CONTENT_VERSION_CONFLICT,
                archiveId=item.archive_id,
            )
            batch.append({"archiveId": item.archive_id, "previous": item.version_id})
        await self.repo.archive_current(batch)
        return [
            {
                "archiveId": r["archiveId"],
                "previousVersionId": r["previous"],
                "versionId": None,
            }
            for r in batch
        ]

    async def remove_versions(
        self, removal_list: list[RemoveContentVersion]
    ) -> list[Row]:
        """Delete historical edges only and return resource cleanup candidates."""
        if not removal_list:
            return []

        version_set = {item.version_id for item in removal_list}
        require(len(version_set) == len(removal_list), Code.CONTENT_VERSION_CONFLICT)
        id_set = {item.archive_id for item in removal_list}
        version_map = await self.repo.read(id_set, version_set)
        history_map = {
            (archive_id, row["versionId"]): row
            for archive_id, version_list in version_map.items()
            for row in version_list
            if not row["current"]
        }

        batch: list[Row] = []
        for item in removal_list:
            key = (item.archive_id, item.version_id)
            require(
                key in history_map,
                Code.CONTENT_VERSION_CONFLICT,
                archiveId=item.archive_id,
                versionId=item.version_id,
            )
            prior = history_map[key]
            batch.append(
                {
                    "archiveId": item.archive_id,
                    "versionId": item.version_id,
                    "fileId": prior["fileId"],
                    "manifestId": prior.get("manifestId"),
                }
            )

        await self.repo.remove_history(batch)
        return batch
