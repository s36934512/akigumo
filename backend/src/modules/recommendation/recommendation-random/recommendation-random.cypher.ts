// Choose one active placement per archive before sampling, regardless of parent count.
export const candidateQuery = `
 MATCH (p)-[r:CONTAINS]->(a:Archive)
 WHERE (p:Archive OR (p:Root AND p.singletonKey="ROOT")) AND r.deletedAt IS NULL
 AND r.position IS NOT NULL
 AND ($collectionId IS NULL OR (p:Collection AND p.id=$collectionId AND EXISTS {
   MATCH (owner)-[edge:CONTAINS]->(p)
   WHERE (owner:Archive OR (owner:Root AND owner.singletonKey="ROOT")) AND edge.deletedAt IS NULL
 }))
 AND ($conceptId IS NULL OR EXISTS {
 MATCH (a)-[:HAS_CONCEPT]->(c:Concept {id:$conceptId}) WHERE NOT c:Delete
 } OR EXISTS {
 MATCH (a)-[:WITH]->(s:Statement)-[:WITH|ABOUT_KEY]->(c:Concept {id:$conceptId})
 WHERE NOT s:Delete AND NOT c:Delete
 })
 WITH a,head(collect({parentId:p.id,position:r.position})) AS placement
 RETURN a.id AS id,placement,[(a)-[:DISPLAY_AS]->(f:File)|f.id][0] AS currentFileId
`;
