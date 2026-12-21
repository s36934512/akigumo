import { inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";
import { DefaultService } from "#app/shared/api";
import { PostApiV1OntologyPair202 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1OntologyPairBodyItem } from "#app/shared/api/model";
import type { ConceptStatement } from "../model/concept-statement";

interface StatementChange {
    previous?: ConceptStatement;
    next?: Omit<ConceptStatement, "id">;
}

export function injectConceptStatementMutation() {
    const api = inject(DefaultService);
    return injectMutation(() => ({
        mutationFn: async ({ previous, next }: StatementChange) => {
            const taskList: PostApiV1OntologyPairBodyItem[] = [];
            if (previous) {
                taskList.push({
                    targetId: previous.subject.id,
                    retireStatementId: previous.id,
                    removeValueIdList: previous.valueList.map(
                        (item) => item.id,
                    ),
                    pairList: [],
                });
            }
            if (next) {
                const pair = {
                    statement: { id: next.key.id },
                    value: next.valueList.map(({ id }) => ({ id })),
                };
                if (previous?.subject.id === next.subject.id) {
                    taskList[0].pairList.push(pair);
                } else {
                    taskList.push({
                        targetId: next.subject.id,
                        pairList: [pair],
                    });
                }
            }
            return PostApiV1OntologyPair202.parse(
                await api.postApiV1OntologyPair(taskList),
            );
        },
    }));
}
