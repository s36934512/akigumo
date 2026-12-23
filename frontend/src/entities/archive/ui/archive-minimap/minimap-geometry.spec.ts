import { getMinimapGeometry } from "./minimap-geometry";

const viewport = { width: 500, height: 250, left: 20, top: 40 };
const content = { width: 1000, height: 500, left: -230, top: -60 };
const thumbnail = { clientWidth: 160, clientHeight: 110 };
const image = { naturalWidth: 2000, naturalHeight: 1000 };

it("maps the visible area inside a letterboxed thumbnail", () => {
    expect(getMinimapGeometry(viewport, content, thumbnail, image)).toEqual({
        scaleX: 0.16,
        scaleY: 0.16,
        boxWidth: 80,
        boxHeight: 40,
        left: 40,
        top: 31,
    });
});

it("clamps a portrait thumbnail and ignores measurements before loading", () => {
    expect(
        getMinimapGeometry(
            viewport,
            { ...content, left: -5000, top: 5000 },
            thumbnail,
            { naturalWidth: 500, naturalHeight: 1000 },
        ),
    ).toMatchObject({ left: 80, top: 0, boxWidth: 27.5, boxHeight: 55 });
    expect(
        getMinimapGeometry(viewport, content, thumbnail, {
            ...image,
            naturalWidth: 0,
        }),
    ).toBeNull();
});
