import { parseConceptMetadata } from "./concept-metadata";

it("distinguishes omitted metadata, JSON values and invalid input", () => {
    expect(parseConceptMetadata(" ")).toEqual({
        valid: true,
        value: undefined,
    });
    for (const value of [false, 0, null, "", [{ a: true }]]) {
        expect(parseConceptMetadata(JSON.stringify(value))).toEqual({
            valid: true,
            value,
        });
    }
    expect(parseConceptMetadata("{").valid).toBe(false);
    expect(parseConceptMetadata("1e999").valid).toBe(false);
});
