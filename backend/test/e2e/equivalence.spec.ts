import { expect, test } from "vitest";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { useBackend } from "../support/http.js";

const { get, submit } = useBackend();

test("equivalence workflow maintains the projection across edge removal and Concept deletion", async () => {
    const nameList = ["Alpha", "Beta", "Gamma"];
    expect(
        (
            await submit(
                "/ontology/registry",
                nameList.map((name) => ({ name })),
            )
        ).status,
    ).toBe("SUCCESS");
    const [a, b, c] = (
        await prisma.concept.findMany({
            where: { name: { in: nameList } },
            orderBy: { name: "asc" },
        })
    ).map((row) => row.id);
    async function read() {
        const result = await get(`/ontology/equivalence?conceptId=${a}`);
        expect(result.status).toBe(200);
        return result.json();
    }
    async function change(action: string, targetIdList: string[]) {
        expect(
            (
                await submit("/ontology/equivalence", {
                    action,
                    itemList: targetIdList.map((targetId) => ({
                        sourceId: b,
                        targetId,
                    })),
                })
            ).status,
        ).toBe("SUCCESS");
    }
    await change("add", [a, c]);
    expect(await read()).toMatchObject({
        memberList: expect.arrayContaining([
            expect.objectContaining({ id: b, direct: true }),
            expect.objectContaining({ id: c, direct: false }),
        ]),
    });
    await change("remove", [a]);
    expect(await read()).toMatchObject({ groupId: null, memberList: [] });
    await change("add", [a]);
    expect(
        (await submit("/ontology", { conceptIdList: [b] }, "DELETE")).status,
    ).toBe("SUCCESS");
    expect(await read()).toMatchObject({ groupId: null, memberList: [] });
});
