type Rectangle = Pick<DOMRectReadOnly, "width" | "height" | "left" | "top">;

// The thumbnail uses object-fit: contain. Both the viewport box and dragging
// must use the fitted image, excluding the empty margins.
export function getMinimapGeometry(
    viewport: Rectangle,
    content: Rectangle,
    thumbnail: Pick<HTMLElement, "clientWidth" | "clientHeight">,
    image: Pick<HTMLImageElement, "naturalWidth" | "naturalHeight">,
) {
    const { clientWidth, clientHeight } = thumbnail;
    const { naturalWidth, naturalHeight } = image;
    if (
        !clientWidth ||
        !clientHeight ||
        !naturalWidth ||
        !naturalHeight ||
        !content.width ||
        !content.height ||
        !viewport.width ||
        !viewport.height
    )
        return null;

    const scale = Math.min(
        clientWidth / naturalWidth,
        clientHeight / naturalHeight,
    );
    const width = naturalWidth * scale;
    const height = naturalHeight * scale;
    const scaleX = width / content.width;
    const scaleY = height / content.height;
    const boxWidth = Math.min(width, viewport.width * scaleX);
    const boxHeight = Math.min(height, viewport.height * scaleY);
    const offsetX = Math.max(
        0,
        Math.min((viewport.left - content.left) * scaleX, width - boxWidth),
    );
    const offsetY = Math.max(
        0,
        Math.min((viewport.top - content.top) * scaleY, height - boxHeight),
    );

    return {
        scaleX,
        scaleY,
        boxWidth,
        boxHeight,
        left: (clientWidth - width) / 2 + offsetX,
        top: (clientHeight - height) / 2 + offsetY,
    };
}
