import { expect, test } from "vitest";

import {
    generatePosition,
    generatePositions,
} from "#app/infrastructure/ordering/fractional-index.js";
import { resolveFileProcessingStrategy } from "#app/modules/archive/archive-integration/dispatch/dispatch.strategy.js";
import { mapStatementToEdgeList } from "#app/modules/ontology/ontology-resolver/neighbors/statement.mapper.js";
import { createContentDisposition } from "#app/modules/system/archive/download/download.content-disposition.js";
import { normalizeValue } from "#app/utils/object.js";

test("statement edges deduplicate participants per role and omit self loops", () => {
    const edgeList = mapStatementToEdgeList({
        statementId: "1",
        statementType: "pair",
        participantList: [
            { role: "SUBJECT", conceptId: "a" },
            { role: "KEY", conceptId: "b" },
            { role: "VALUE", conceptId: "c" },
            { role: "VALUE", conceptId: "c" },
            { role: "VALUE", conceptId: "a" },
        ],
    });
    expect(
        edgeList.map(({ data }) => [
            data.source,
            data.target,
            data.sourceRole,
            data.targetRole,
        ]),
    ).toEqual([
        ["a", "c", "SUBJECT", "VALUE"],
        ["a", "b", "SUBJECT", "KEY"],
        ["b", "c", "KEY", "VALUE"],
        ["b", "a", "KEY", "VALUE"],
    ]);
    expect(new Set(edgeList.map((edge) => edge.data.id)).size).toBe(4);
});
test("fractional insertion keeps both anchors and distinct ordered positions", () => {
    const [a, b] = generatePositions(2);
    const list = generatePositions(100, a, b);
    expect(list).toHaveLength(100);
    const all = [a, ...list, generatePosition(list.at(-1)!, b), b];
    expect([...new Set(all)].sort()).toEqual(all);
    expect(generatePositions(0)).toEqual([]);
});
test("metadata normalization sorts object keys but preserves array order and the source", () => {
    const source = { z: [" B ", null, "A"], a: { B: " Sky ", x: 0 } };
    expect(JSON.stringify(normalizeValue(source))).toBe(
        '{"a":{"B":"sky","x":0},"z":["b",null,"a"]}',
    );
    expect(source.z[0]).toBe(" B ");
});
test.each([
    ["ZIP", true, false],
    ["JpG", false, true],
    [null, false, false],
    ["pdf", false, false],
] as const)(
    "processing strategy for %s",
    (ext, shouldUncompress, shouldTranscode) => {
        expect(resolveFileProcessingStrategy(ext)).toEqual({
            shouldUncompress,
            shouldTranscode,
        });
    },
);
test("download header strips CRLF, quotes fallback safely and provides UTF-8 name", () => {
    expect(createContentDisposition('秋"\r\n(1).png')).toBe(
        `attachment; filename="__(1).png"; filename*=UTF-8''%E7%A7%8B%22%281%29.png`,
    );
});
