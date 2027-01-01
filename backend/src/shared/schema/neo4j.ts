import neo4j from "neo4j-driver";
import { z } from "zod";

import { normalizeNeo4jInteger } from "#app/utils/neo4j.js";

export const Neo4jDateSchema = z.preprocess(
    (value) => (neo4j.isDateTime(value) ? value.toStandardDate() : value),
    z.date(),
);

export const Neo4jDateTimeStringSchema = z.preprocess(
    (value) => (neo4j.isDateTime(value) ? value.toString() : value),
    z.string(),
);

export const Neo4jIntegerSchema = z.preprocess(
    (value) => normalizeNeo4jInteger(value),
    z.int(),
);

export const Neo4jNonnegativeIntegerSchema = Neo4jIntegerSchema.pipe(
    z.int().nonnegative(),
);
