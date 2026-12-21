import {
    afterNextRender,
    afterRenderEffect,
    computed,
    DestroyRef,
    Directive,
    ElementRef,
    inject,
    input,
    signal,
    untracked,
} from "@angular/core";
import { Tooltip } from "@openng/optimus-ui/tooltip";
import type { TooltipPassThroughOptions } from "@openng/optimus-ui/types/tooltip";

const PIXELS_PER_SECOND = 80;
const TOOLTIP_PASS_THROUGH: TooltipPassThroughOptions = {
    root: {
        style: {
            width: "max-content",
            maxWidth: "min(32rem, calc(100vw - 24px))",
        },
    },
    text: {
        style: { whiteSpace: "normal", overflowWrap: "anywhere" },
    },
};

// Apply to a single line of plain text in a width-constrained block or flex item.
@Directive({
    selector: "[sharedOverflowText]",
    hostDirectives: [Tooltip],
    host: {
        style: "overflow: hidden; white-space: nowrap; text-overflow: ellipsis; min-width: 0",
        "[attr.tabindex]": "overflowing() ? 0 : null",
        "(mouseenter)": "setHover(true)",
        "(mouseleave)": "setHover(false)",
        "(focus)": "setFocus(true)",
        "(blur)": "setFocus(false)",
        "(touchstart)": "setTouch(true)",
        "(touchend)": "setTouch(false)",
        "(touchcancel)": "setTouch(false)",
        "(keydown.escape)": "dismissEffect()",
    },
})
export class OverflowTextDirective {
    readonly mode = input<"marquee" | "tooltip">("marquee", {
        alias: "sharedOverflowText",
    });
    protected readonly overflowing = signal(false);
    private readonly element = inject(ElementRef<HTMLElement>).nativeElement;
    private readonly track = this.element.ownerDocument.createElement("span");
    private readonly tooltip = inject(Tooltip);
    private readonly motionPreference =
        this.element.ownerDocument.defaultView?.matchMedia?.(
            "(prefers-reduced-motion: reduce)",
        );
    private animation?: Animation;
    private readonly hovered = signal(false);
    readonly hoveringOverflow = computed(
        () => this.hovered() && this.overflowing(),
    );
    private focused = false;
    private touching = false;
    private dismissed = false;
    private distance = 0;
    private label = "";

    constructor() {
        // Optimus otherwise overwrites the pass-through width when creating the panel.
        this.tooltip.fitContent = false;
        this.tooltip.directivePT.set(TOOLTIP_PASS_THROUGH);
        // Manage activation here so focus and hover never start competing effects.
        this.tooltip.setOption({
            tooltipEvent: null,
            tooltipPosition: "top",
            escape: true,
        });
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            this.track.style.cssText =
                "display: block; overflow: hidden; text-overflow: ellipsis; pointer-events: none";
            this.measureText();
            const resizeObserver =
                typeof ResizeObserver === "undefined"
                    ? undefined
                    : new ResizeObserver(this.measureText);
            resizeObserver?.observe(this.element);
            const textObserver = new MutationObserver(this.measureText);
            textObserver.observe(this.element, {
                childList: true,
                characterData: true,
                subtree: true,
            });
            this.motionPreference?.addEventListener(
                "change",
                this.refreshEffect,
            );

            destroyRef.onDestroy(() => {
                resizeObserver?.disconnect();
                textObserver.disconnect();
                this.motionPreference?.removeEventListener(
                    "change",
                    this.refreshEffect,
                );
                this.resetEffect();
            });
        });
        afterRenderEffect(() => {
            this.mode();
            untracked(this.refreshEffect);
        });
    }

    private readonly measureText = () => {
        // Keep Angular's bound text node intact, including after a textContent replacement.
        const replaced = this.track.parentNode !== this.element;
        if (replaced) {
            this.track.replaceChildren(...Array.from(this.element.childNodes));
            this.element.append(this.track);
        }
        const width = this.element.clientWidth;
        const distance = width
            ? Math.max(0, this.track.scrollWidth - width)
            : 0;
        const label = this.track.textContent;
        if (!replaced && distance === this.distance && label === this.label)
            return;

        this.resetEffect();
        this.label = label;
        this.distance = distance;
        this.overflowing.set(distance > 0);
        this.tooltip.setOption({ tooltipLabel: distance ? label : null });
        this.applyEffect();
    };

    private readonly refreshEffect = () => {
        this.resetEffect();
        this.applyEffect();
    };

    private applyEffect(): void {
        if (this.dismissed || !this.overflowing()) return;
        if (!this.hovered() && !this.focused && !this.touching) return;
        this.showTooltip();
        if (
            this.focused ||
            this.touching ||
            this.mode() === "tooltip" ||
            this.motionPreference?.matches ||
            !this.track.animate
        ) {
            return;
        }

        this.animation = this.track.animate(
            [
                { transform: "translateX(0px)", overflow: "visible" },
                {
                    transform: `translateX(-${this.distance}px)`,
                    overflow: "visible",
                },
            ],
            {
                delay: 400,
                duration: (this.distance * 1000) / PIXELS_PER_SECOND,
                fill: "forwards",
            },
        );
    }

    private showTooltip(): void {
        this.tooltip.setOption({ positionLeft: 0 });
        this.tooltip.activate();
        const panel: HTMLElement | null = this.tooltip.container;
        if (!panel) return;

        // Keep the tooltip above/below the name even when the anchor hugs a viewport edge.
        const anchor = this.element.getBoundingClientRect();
        const viewportWidth =
            this.element.ownerDocument.documentElement.clientWidth;
        const margin = 12;
        const left = anchor.left + (anchor.width - panel.offsetWidth) / 2;
        const maxLeft = viewportWidth - panel.offsetWidth - margin;
        const shift = Math.max(margin, Math.min(left, maxLeft)) - left;
        if (shift) {
            this.tooltip.setOption({ positionLeft: shift });
            this.tooltip.align();
            this.tooltip.getArrowElement().style.left = `${panel.offsetWidth / 2 - shift}px`;
        }
    }

    protected setHover(hovered: boolean): void {
        this.hovered.set(hovered);
        if (hovered) this.dismissed = false;
        if (!this.focused && !this.touching) this.refreshEffect();
    }

    protected setFocus(focused: boolean): void {
        if (focused && !this.element.matches(":focus-visible")) return;
        if (this.focused === focused) return;
        this.focused = focused;
        if (focused) this.dismissed = false;
        this.refreshEffect();
    }

    protected setTouch(touching: boolean): void {
        this.touching = touching;
        if (touching) this.dismissed = false;
        this.refreshEffect();
    }

    protected dismissEffect(): void {
        this.dismissed = true;
        this.resetEffect();
    }

    private resetEffect(): void {
        this.animation?.cancel();
        this.animation = undefined;
        if (this.tooltip.active) this.tooltip.deactivate();
    }
}
