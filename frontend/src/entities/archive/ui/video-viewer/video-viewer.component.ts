import type { MediaChange } from "#app/entities/activity";
import { PlaybackDirective } from "../media-viewer/playback.directive";
import {
    Component,
    type ElementRef,
    input,
    type OnDestroy,
    output,
    viewChild,
} from "@angular/core";

@Component({
    selector: "entity-video-viewer",
    imports: [PlaybackDirective],
    host: {
        class: "flex min-h-0 flex-1 flex-col bg-slate-950 text-white",
        "(click)": "$event.stopPropagation()",
        "(dblclick)": "$event.stopPropagation()",
    },
    template: `
        <video
            #video
            [trackPlayback]="positionMs()"
            (playbackChange)="changed.emit($event)"
            class="min-h-0 w-full flex-1 object-contain"
            controls
            playsinline
            preload="metadata"
            [src]="url()"
            [attr.aria-label]="name()"
            (error)="failed.emit()"
            (ratechange)="speed.value = video.playbackRate.toString()"
        ></video>
        <label class="flex items-center justify-end gap-2 px-3 py-2 text-sm">
            播放速度
            <select
                #speed
                class="rounded bg-slate-800 px-2 py-1"
                (change)="setPlaybackRate(speed.value)"
            >
                @for (rate of rateList; track rate) {
                    <option [value]="rate" [selected]="rate === 1">{{ rate }}×</option>
                }
            </select>
        </label>
    `,
})
export class VideoViewerComponent implements OnDestroy {
    readonly url = input.required<string>();
    readonly name = input.required<string>();
    readonly changed = output<MediaChange>();
    readonly positionMs = input<number | null>(null);
    readonly failed = output<void>();

    protected readonly rateList = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
    private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>("video");

    protected setPlaybackRate(value: string) {
        this.video().nativeElement.playbackRate = Number(value);
    }

    ngOnDestroy() {
        const video = this.video().nativeElement;
        video.pause();
        video.removeAttribute("src");
        video.load();
    }
}
