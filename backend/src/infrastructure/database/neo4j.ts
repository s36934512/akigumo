import type { ManagedTransaction } from "neo4j-driver";
import neo4j from "neo4j-driver";

import { env } from "#app/config/env.js";

const { url, username, password } = env.neo4j;

export const driver = neo4j.driver(url, neo4j.auth.basic(username, password));

export const verifyNeo4jConnectivity = async (): Promise<void> => {
    try {
        await driver.verifyConnectivity();

        console.log("Neo4j connection verified.");
    } catch (error) {
        console.error("Neo4j connection failed:", error);
        process.exit(1);
    }
};

export async function executeRead<T>(
    operation: (tx: ManagedTransaction) => Promise<T>,
): Promise<T> {
    const session = driver.session({
        database: "neo4j",
    });

    try {
        return await session.executeRead(operation);
    } finally {
        await session.close();
    }
}

export async function executeWrite<T>(
    operation: (tx: ManagedTransaction) => Promise<T>,
): Promise<T> {
    const session = driver.session({
        database: "neo4j",
    });

    try {
        return await session.executeWrite(operation);
    } finally {
        await session.close();
    }
}
