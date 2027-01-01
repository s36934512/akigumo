import { HTTPException } from "hono/http-exception";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { findFileFormatMap } from "#app/modules/archive/file-format.js";
import { ArchiveStructureSchema } from "../archive-query/list-archive/list-archive.graph-repository.js";
import { findEntityStateByIdList } from "../archive-query/list-archive/list-archive.repository.js";
import { query } from "./archive-by-id.cypher.js";
import {
    type ArchiveById,
    ArchiveByIdResponseSchema,
    ResponseSchema,
} from "./archive-by-id.schema.js";

const DetailSchema = ArchiveStructureSchema.omit({
    placementId: true,
    position: true,
}).extend({
    versionList: ArchiveByIdResponseSchema.shape.versionList.unwrap(),
});

export async function getArchiveListById(archiveList: ArchiveById[]) {
    const archiveIdList = archiveList.map(({ archiveId }) => archiveId);
    const { records } = await driver.executeQuery(
        query,
        { archiveIdList },
        { database: "neo4j" },
    );
    const parsed = DetailSchema.array().safeParse(
        records.map((record) => record.toObject()),
    );
    if (
        !parsed.success ||
        new Set(parsed.data.map((item) => item.archiveId)).size !==
            records.length
    ) {
        throw new HTTPException(503, { message: "ARCHIVE_PROJECTION_STALE" });
    }
    const structureList = parsed.data;
    const [stateList, formatMap] = await Promise.all([
        findEntityStateByIdList(structureList.map((item) => item.stateId)),
        findFileFormatMap(
            structureList.flatMap((item) =>
                item.currentFileId ? [item.currentFileId] : [],
            ),
        ),
    ]);
    const stateMap = new Map(stateList.map((state) => [state.id, state]));
    return ResponseSchema.parse(
        structureList.map((item) => {
            const state = stateMap.get(item.stateId);
            const currentFileFormat = item.currentFileId
                ? formatMap.get(item.currentFileId)
                : null;
            if (!state || currentFileFormat === undefined) {
                throw new HTTPException(503, {
                    message: "ARCHIVE_PROJECTION_STALE",
                });
            }
            return {
                archive: {
                    id: item.archiveId,
                    type: item.type,
                    name: state.name,
                    description: state.description,
                    metadata: state.metadata,
                    createdAt: item.createdAt.toISOString(),
                    updatedAt: state.createdAt.toISOString(),
                },
                currentFileId: item.currentFileId,
                currentFileFormat,
                ...(item.type === "FILE_CONTAINER" && {
                    versionList: item.versionList,
                }),
                conceptList: item.conceptList,
            };
        }),
    );
}
