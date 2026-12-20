import { z } from "zod";

export const AssociationEventSchema = z.object({
    association: z.object({
        workflowId: z.uuid(),
        archiveIdList: z.uuid().array(),
        conceptIdList: z.uuid().array(),
    }),
});
type AssociationEvent = z.infer<typeof AssociationEventSchema>["association"];

// A terminal status and its SSE can arrive in either order.
export function createAssociationHandler(refresh: (event: AssociationEvent) => void) {
    const recentSet = new Set<string>();
    return (event: AssociationEvent) => {
        if (recentSet.has(event.workflowId)) return;
        recentSet.add(event.workflowId);
        if (recentSet.size > 100) recentSet.delete(recentSet.values().next().value!);
        refresh(event);
    };
}
