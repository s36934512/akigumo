export const readLevel = `
    UNWIND $idList AS id
    MATCH (a:Archive {id:id})
    RETURN a.id AS id, a.name AS name, a:FileContainer AS container,
        COLLECT {
            MATCH (a)-[r:CONTAINS]->(child:Archive)
            WHERE r.deletedAt IS NULL
            RETURN child.id AS childId ORDER BY r.position, child.id
        } AS childList,
        COLLECT {
            MATCH (a)-[r:COVER]->(target:FileContainer)
            RETURN target.id AS targetId ORDER BY r.position, target.id
        } AS customList,
        COLLECT {
            MATCH (a)-[edge:CONTAINS]->(file:File)
            WHERE edge.deletedAt IS NULL
            RETURN file.id AS fileId
            ORDER BY EXISTS { MATCH (a)-[:DISPLAY_AS]->(file) } DESC, file.createdAt DESC, file.id
        } AS fileList
`;
