// Only developer-supplied variable names belong here. Bind data as parameters.
export function checkCypherName(name: string) {
    if (typeof name !== "string" || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
        throw new Error("Invalid Cypher variable name");
    }
    return name;
}

// EXISTS can capture outer variables. Callers must choose fresh local names.
export function checkDistinctNames(...nameList: string[]) {
    nameList.forEach(checkCypherName);
    if (new Set(nameList).size !== nameList.length) {
        throw new Error("Conflicting Cypher variable names");
    }
}
