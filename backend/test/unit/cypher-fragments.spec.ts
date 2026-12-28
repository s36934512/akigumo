import { expect, test } from "vitest";
import {
    hasArchivePlacement,
    isActiveContains,
    isArchiveParent,
    matchRoot,
} from "#app/modules/graph/cypher/archive.js";
import {
    hasArchiveConcept,
    isCurrentStatement,
    matchValueConcept,
} from "#app/modules/graph/cypher/concept.js";

test("root and parent checks require the singleton key", () => {
    expect(matchRoot("top")).toBe('MATCH (top:Root {singletonKey: "ROOT"})');
    expect(isArchiveParent("owner")).toBe(
        '(owner:Archive OR (owner:Root AND owner.singletonKey = "ROOT"))',
    );
    expect(isActiveContains("link")).toBe("link.deletedAt IS NULL");
});

test("placement existence scopes the requested aliases and deletion policy", () => {
    const active = hasArchivePlacement("p", "owner", "edge");
    expect(active).toContain("(owner)-[edge:CONTAINS]->(p)");
    expect(active).toContain(isArchiveParent("owner"));
    expect(active).toContain("edge.deletedAt IS NULL");
    expect(active).not.toContain("$showDeleted");
    expect(hasArchivePlacement("a", "parent", "r", "deleted")).toContain(
        "r.deletedAt IS NOT NULL",
    );
    expect(hasArchivePlacement("a", "parent", "r", "showDeleted")).toContain(
        "($showDeleted OR r.deletedAt IS NULL)",
    );
});

test("concept filters retain direct, key and value paths and bind the ID source", () => {
    const query = hasArchiveConcept("item", "st", "tag", {
        parameter: "conceptId",
    });
    expect(query).toContain("(item)-[:HAS_CONCEPT]->(tag:Concept)");
    expect(query).toContain(
        "(item)-[:WITH]->(st:Statement)-[:WITH|ABOUT_KEY]->(tag:Concept)",
    );
    expect(query.match(/tag.id = \$conceptId/g)).toHaveLength(2);
    expect(query).toContain("NOT st:Delete AND NOT tag:Delete");
    expect(query).not.toMatch(/validTo|showDeleted/);
    expect(hasArchiveConcept("a", "s", "c", { id: "id" })).toContain(
        "c.id = id",
    );
    expect(
        hasArchiveConcept("a", "s", "c", { idList: "ids" }).match(
            /c.id IN ids AND \(\$showDeleted/g,
        ),
    ).toHaveLength(2);
    expect(matchValueConcept("a", "s", "c")).toBe(
        "(a)-[:WITH]->(s)-[:WITH]->(c:Concept)",
    );
    expect(isCurrentStatement("st")).toContain("st.validTo IS NULL");
});

test("fragment aliases reject injected syntax and accidental bindings", () => {
    for (const name of ["", "1a", "x) RETURN x", "a.b", "$id", "`a`"]) {
        expect(() => matchRoot(name)).toThrow();
        expect(() => hasArchivePlacement("a", "p", name)).toThrow();
        expect(() =>
            hasArchiveConcept("a", "s", "c", { parameter: name }),
        ).toThrow();
    }
    expect(() => hasArchivePlacement("p", "p", "r")).toThrow();
    expect(() => hasArchiveConcept("a", "s", "c", { id: "c" })).toThrow();
});
