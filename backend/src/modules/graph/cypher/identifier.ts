// Only developer-supplied identifiers are allowed.
// Bind data values as Cypher parameters.
export function checkCypherName(name: string): string {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
        throw new Error(`Invalid Cypher identifier: ${name}`);
    }

    return name;
}

// Prevent accidental variable reuse within generated Cypher fragments.
export function checkDistinctNames(...nameList: string[]): void {
    nameList.forEach(checkCypherName);

    if (new Set(nameList).size !== nameList.length) {
        throw new Error(
            `Conflicting Cypher identifiers: ${nameList.join(", ")}`,
        );
    }
}
