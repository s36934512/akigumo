export type StatementRole = "SUBJECT" | "VALUE" | "KEY";

export type StatementParticipant = {
    conceptId: string;
    role: StatementRole;
};

export type StatementRecord = {
    statementId: string;
    statementType: string;
    participantList: StatementParticipant[];
};
