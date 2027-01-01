import { isVisibleArchive } from "./archive.js";
import { checkDistinctNames } from "./identifier.js";
import { isActiveRelationship } from "./relationship.js";

export function projectArchiveCurrentFile(archive: string, result: string) {
    const cover = "acfCover";
    const target = "acfTarget";

    const owner = "acfOwner";
    const placement = "acfPlacement";

    const container = "acfContainer";
    const display = "acfDisplay";
    const file = "acfFile";

    checkDistinctNames(
        archive,
        result,
        cover,
        target,
        owner,
        placement,
        container,
        display,
        file,
    );

    return `
        CALL (${archive}) {
            OPTIONAL MATCH
                (${archive})-[${cover}:COVER]->
                (${target}:Archive:FileContainer)

            WHERE NOT ${archive}:FileContainer
                AND ${isVisibleArchive(target, owner, placement)}
                AND ${isActiveRelationship(cover)}

            WITH ${archive}, ${target}, ${cover}
            ORDER BY ${cover}.position, ${target}.id
            LIMIT 1

            WITH CASE
                WHEN ${archive}:FileContainer THEN ${archive}
                ELSE ${target}
            END AS ${container}

            OPTIONAL MATCH
                (${container})-[${display}:DISPLAY_AS]->(${file}:File)

            WHERE ${isActiveRelationship(display)}

            WITH ${file}
            ORDER BY ${file}.id
            LIMIT 1

            RETURN ${file}.id AS ${result}
        }
    `;
}
