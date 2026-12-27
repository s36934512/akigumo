import type {
    StatementParticipant,
    StatementRecord,
    StatementRole,
} from "./statement.type.js";

export type EdgeElement = {
    data: {
        id: string;
        source: string;
        target: string;
        statementId: string;
        statementType: string;
        sourceRole: StatementRole;
        targetRole: StatementRole;
    };
};

export function mapStatementToEdgeList(
    statement: StatementRecord,
): EdgeElement[] {
    const participantMap = new Map(
        statement.participantList.map((participant) => [
            `${participant.role}:${participant.conceptId}`,
            participant,
        ]),
    );

    const participantList = [...participantMap.values()];

    const subjectList = participantList.filter(
        (participant) => participant.role === "SUBJECT",
    );

    const valueList = participantList.filter(
        (participant) => participant.role === "VALUE",
    );

    const keyList = participantList.filter(
        (participant) => participant.role === "KEY",
    );

    const edgeList: EdgeElement[] = [];

    const appendEdge = (
        sourceList: StatementParticipant[],
        targetList: StatementParticipant[],
    ) => {
        for (const source of sourceList) {
            for (const target of targetList) {
                // 不建立 Concept 自己連向自己的 Edge
                if (source.conceptId === target.conceptId) {
                    continue;
                }

                edgeList.push({
                    data: {
                        id: [
                            statement.statementId,
                            source.role,
                            source.conceptId,
                            target.role,
                            target.conceptId,
                        ].join(":"),
                        source: source.conceptId,
                        target: target.conceptId,
                        statementId: statement.statementId,
                        statementType: statement.statementType,
                        sourceRole: source.role,
                        targetRole: target.role,
                    },
                });
            }
        }
    };

    // Subject → Value
    appendEdge(subjectList, valueList);

    // Subject → Key
    appendEdge(subjectList, keyList);

    // Key → Value
    appendEdge(keyList, valueList);

    return edgeList;
}
