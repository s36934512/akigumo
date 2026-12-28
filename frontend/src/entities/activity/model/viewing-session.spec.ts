import { vi } from "vitest";
import { ViewingSession, restorePosition } from "./viewing-session";

afterEach(() => vi.useRealTimers());

it("debounces images and pages, flushes on archive change and never reuses an old file's timestamp", () => {
    vi.useFakeTimers();
    const save = vi.fn(async () => ({ count: 1 }));
    const session = new ViewingSession(save);
    const target = { archiveId: "book", fileId: "cover" };
    expect(save).not.toHaveBeenCalled();
    session.update(target, {});
    session.update({ ...target, fileId: "a" }, {});
    session.update({ ...target, fileId: "b" }, {});
    vi.advanceTimersByTime(399);
    expect(save).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(1);
    expect(save).toHaveBeenLastCalledWith(
        expect.objectContaining({ fileId: "b", sequence: 3, positionMs: null, pageIndex: null }),
    );
    session.update({ ...target, fileId: "pdf" }, { pageIndex: 4 });
    session.update({ ...target, fileId: "pdf" }, { pageIndex: 5 });
    vi.advanceTimersByTime(400);
    expect(save).toHaveBeenCalledTimes(3);
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ pageIndex: 5 }));
    session.update({ archiveId: "other", fileId: "music" }, { positionMs: 0 });
    expect(save).toHaveBeenNthCalledWith(4, expect.objectContaining({ ended: true, pageIndex: 5 }));
    expect(save).toHaveBeenNthCalledWith(
        5,
        expect.objectContaining({ ended: false, positionMs: 0, pageIndex: null }),
    );
    const saved = { fileId: "music", pageIndex: null, positionMs: 12400, completed: false };
    expect(restorePosition("music", saved)).toEqual(saved);
    expect(restorePosition("other", saved)).toBeUndefined();
    session.close();
});
it("saves playback every ten seconds, immediately on pause, finish and close", () => {
    vi.useFakeTimers();
    const save = vi.fn(async () => ({ count: 1 }));
    const session = new ViewingSession(save);
    const target = { archiveId: "film", fileId: "mp4" };
    session.update(target, { positionMs: 0 });
    for (let seconds = 1; seconds <= 19; seconds++) {
        vi.advanceTimersByTime(1000);
        session.update(target, { positionMs: 1000 * seconds });
    }
    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ positionMs: 10000 }));
    session.update(target, { positionMs: 19800, immediate: true });
    session.update(target, { positionMs: 20000, completed: true });
    session.close();
    expect(save).toHaveBeenCalledTimes(5);
    expect(save).toHaveBeenLastCalledWith(
        expect.objectContaining({ positionMs: 20000, completed: true, ended: true }),
    );
});
