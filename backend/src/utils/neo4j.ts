import neo4j from "neo4j-driver";

export function normalizeNeo4jInteger<T>(value: T): T | number {
    return neo4j.isInt(value) ? value.toNumber() : value;
}
