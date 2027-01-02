export const GRAPH_OPERATION = {
    UPLOAD_PUBLISH: "1.0.0",
    ARCHIVE_COVER: "1.0.0",
    ARCHIVE_EDIT: "1.0.0",
    ARCHIVE_CREATE: "1.0.0",
    ARCHIVE_DELETE: "1.0.0",
    ARCHIVE_RESTORE: "1.0.0",
    ARCHIVE_UNCOMPRESS: "1.0.0",
    CONCEPT_ASSOCIATION: "1.0.0",
    CONCEPT_EDIT: "1.0.0",
    CONCEPT_CREATE: "1.0.0",
    CONCEPT_DELETE: "1.0.0",
    CONCEPT_EQUIVALENCE: "1.0.0",
    CONCEPT_PAIR: "1.0.0",
    CONTAINS_POSITION: "1.0.0",
    FILE_CREATE_DERIVED: "1.0.0",
    FILE_REGISTRY: "1.0.0",
} as const;

export type GraphOperation = keyof typeof GRAPH_OPERATION;

export type GraphOperationVersion = {
    [K in GraphOperation]: {
        operation: K;
        operationVersion: (typeof GRAPH_OPERATION)[K];
    };
}[GraphOperation];
