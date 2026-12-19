import { access } from "node:fs/promises";
import { HTTPException } from "hono/http-exception";
import pLimit from "p-limit";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";

const nodeSchema = z.object({
    id: z.uuid(),
    name: z.string().nullable(),
    container: z.boolean(),
    childList: z.uuid().array(),
    customList: z.uuid().array(),
    fileList: z.uuid().array(),
});
type CoverNode = z.infer<typeof nodeSchema>;

// Expand each archive at most once, including shared children and cycles.
const readLevel = `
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

async function readCoverTree(archiveId: string) {
    const session = driver.session({ database: "neo4j" });
    try {
        return await session.executeRead(async (tx) => {
            const nodeMap = new Map<string, CoverNode>();
            let idSet = new Set([archiveId]);
            while (idSet.size) {
                const result = await tx.run(readLevel, { idList: [...idSet] });
                const nextSet = new Set<string>();
                for (const record of result.records) {
                    const node = nodeSchema.parse(record.toObject());
                    nodeMap.set(node.id, node);
                    if (!node.container)
                        for (const id of node.childList) nextSet.add(id);
                }
                idSet = new Set([...nextSet].filter((id) => !nodeMap.has(id)));
            }
            return nodeMap;
        });
    } finally {
        await session.close();
    }
}

const limitAccess = pLimit(12);

async function getImagePathMap(nodeMap: Map<string, CoverNode>) {
    const idSet = new Set(
        [...nodeMap.values()].flatMap((node) => node.fileList),
    );
    const imagePathMap = new Map<string, string>();
    const idList = [...idSet];
    for (let start = 0; start < idList.length; start += 500) {
        const fileList = await prisma.file.findMany({
            where: {
                id: { in: idList.slice(start, start + 500) },
                deletedAt: null,
                mimeType: { startsWith: "image/" },
            },
            select: { id: true, physicalPath: true },
        });
        for (const file of fileList) {
            if (file.physicalPath) imagePathMap.set(file.id, file.physicalPath);
        }
    }
    return imagePathMap;
}

export function resolveCoverGroup(
    archiveId: string,
    nodeMap: Map<string, CoverNode>,
    imageSet: Set<string>,
    includeCandidates = false,
) {
    const owner = nodeMap.get(archiveId);
    if (!owner || owner.container)
        throw new HTTPException(404, {
            message: "Archive collection not found",
        });
    const imageMap = new Map<
        string,
        { containerId: string; fileId: string; name: string }
    >();
    for (const node of nodeMap.values()) {
        if (!node.container) continue;
        const fileId = node.fileList.find((id) => imageSet.has(id));
        if (fileId)
            imageMap.set(node.id, {
                containerId: node.id,
                fileId,
                name: node.name ?? node.id,
            });
    }
    function getDescendants(root: string) {
        const visitedSet = new Set<string>();
        const stack = [root];
        while (stack.length) {
            const id = stack.pop();
            if (!id || visitedSet.has(id)) continue;
            visitedSet.add(id);
            const node = nodeMap.get(id);
            if (node && !node.container)
                for (const child of [...node.childList].reverse())
                    stack.push(child);
        }
        return visitedSet;
    }
    const allowedSet = getDescendants(archiveId);
    const getImageList = (idList: Iterable<string>) =>
        [...idList].flatMap((id) => imageMap.get(id) ?? []);
    // The traversal visits each collection before its children in placement order.
    // A nested group can only refer to images reachable from its own owner.
    let coverList: ReturnType<typeof getImageList> = [];
    let custom = false;
    for (const id of allowedSet) {
        const node = nodeMap.get(id);
        if (!node) continue;
        if (node.container) {
            coverList = getImageList([id]);
        } else if (node.customList.length) {
            const scopeSet = id === archiveId ? allowedSet : getDescendants(id);
            coverList = getImageList(
                new Set(node.customList.filter((key) => scopeSet.has(key))),
            );
            custom = id === archiveId && coverList.length > 0;
        }
        if (coverList.length) break;
    }
    return {
        coverList,
        custom,
        ...(includeCandidates && { candidateList: getImageList(allowedSet) }),
    };
}

export async function getArchiveCover(
    archiveId: string,
    includeCandidates = false,
) {
    const nodeMap = await readCoverTree(archiveId);
    const pathMap = await getImagePathMap(nodeMap);
    const validSet = new Set(pathMap.keys());
    const checkedSet = new Set<string>();
    // Only the editor needs all candidate files. Retry resolution if a selected file vanished.
    while (true) {
        const result = resolveCoverGroup(
            archiveId,
            nodeMap,
            validSet,
            includeCandidates,
        );
        const previousCount = validSet.size;
        await Promise.all(
            (result.candidateList ?? result.coverList).map((image) =>
                limitAccess(async () => {
                    if (checkedSet.has(image.fileId)) return;
                    checkedSet.add(image.fileId);
                    const path = pathMap.get(image.fileId);
                    if (!path) return;
                    try {
                        await access(path);
                    } catch {
                        validSet.delete(image.fileId);
                    }
                }),
            ),
        );
        if (validSet.size === previousCount) return result;
    }
}
