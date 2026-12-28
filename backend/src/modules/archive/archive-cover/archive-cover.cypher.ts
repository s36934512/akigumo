const imageProjection = `
    RETURN {containerId:container.id, name:coalesce(container.name, container.id), fileIdList:
        COLLECT {
            MATCH (container)-[edge:CONTAINS]->(file:File)
            WHERE edge.deletedAt IS NULL
            RETURN file.id AS fileId
            ORDER BY EXISTS { MATCH (container)-[:DISPLAY_AS]->(file) } DESC,
                file.createdAt DESC, file.id
        }} AS item
`;

const ownerMatch = `
    MATCH (owner:Archive {id:$archiveId})
    WHERE owner:Work OR owner:Collection OR owner:Series
`;

export const readCover = `
    ${ownerMatch}
    RETURN COLLECT {
        MATCH (owner)-[cover:COVER]->(container:FileContainer)
        WITH container, cover ORDER BY cover.position, container.id
        ${imageProjection}
    } AS imageList
`;

// Only the editor needs a list of selectable descendants.
export const readCandidates = `
    ${ownerMatch}
    MATCH path=(owner)-[:CONTAINS*1..]->(container:Archive:FileContainer)
    WHERE all(edge IN relationships(path) WHERE edge.deletedAt IS NULL)
    WITH container, min([edge IN relationships(path) | [edge.position, endNode(edge).id]]) AS placement
    ORDER BY placement
    ${imageProjection}
`;
