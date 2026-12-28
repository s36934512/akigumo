import { Directive, ElementRef, inject, input, output } from "@angular/core";
import type { MediaChange } from "#app/entities/activity";

@Directive({
    selector: "video[trackPlayback],audio[trackPlayback]",
    host: {
        "(loadedmetadata)": "restoreTime()",
        "(play)": "recordTime(true)",
        "(timeupdate)": "recordTime(false)",
        "(pause)": "recordTime(true)",
        "(ended)": "recordTime(true,true)",
    },
})
export class PlaybackDirective {
    readonly trackPlayback = input<number | null>(null);
    readonly playbackChange = output<MediaChange>();
    private readonly media = inject(ElementRef<HTMLMediaElement>).nativeElement;
    private started = false;

    protected restoreTime() {
        const ms = this.trackPlayback();
        if (ms != null && ms > 0 && ms / 1000 < this.media.duration)
            this.media.currentTime = ms / 1000;
    }

    protected recordTime(immediate: boolean, completed = false) {
        if (!this.media.paused || completed) this.started = true;
        if (!this.started) return;
        this.playbackChange.emit({
            positionMs: Math.round(this.media.currentTime * 1000),
            immediate,
            completed: completed || this.media.ended,
        });
    }
}
