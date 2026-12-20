"use client";

import { formatTime } from "@/lib/youtube";

interface TimelinePickerProps {
  duration: number;
  startTime: number;
  endTime: number;
  onChangeStart: (val: number) => void;
  onChangeEnd: (val: number) => void;
  onPreviewStart: () => void;
}

const MAX_CLIP_SECONDS = 60;

export default function TimelinePicker({
  duration,
  startTime,
  endTime,
  onChangeStart,
  onChangeEnd,
  onPreviewStart,
}: TimelinePickerProps) {
  const clipLength = Math.max(0, endTime - startTime);
  const leftPct = duration > 0 ? (startTime / duration) * 100 : 0;
  const widthPct = duration > 0 ? ((endTime - startTime) / duration) * 100 : 0;

  const handleStartChange = (nextStart: number) => {
    const safeStart = Math.min(nextStart, Math.max(0, duration - 1));
    onChangeStart(safeStart);
    if (safeStart >= endTime) {
      onChangeEnd(Math.min(duration, safeStart + 10));
    } else if (endTime - safeStart > MAX_CLIP_SECONDS) {
      onChangeEnd(safeStart + MAX_CLIP_SECONDS);
    }
  };

  const handleEndChange = (nextEnd: number) => {
    const safeEnd = Math.max(1, Math.min(nextEnd, duration));
    onChangeEnd(safeEnd);
    if (safeEnd <= startTime) {
      onChangeStart(Math.max(0, safeEnd - 10));
    } else if (safeEnd - startTime > MAX_CLIP_SECONDS) {
      onChangeStart(safeEnd - MAX_CLIP_SECONDS);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl bg-zinc-900/90 p-4 ring-1 ring-zinc-800">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-zinc-200">Rentang Klip</span>
        <span className="rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-400">
          {formatTime(clipLength)} / 01:00 maks
        </span>
      </div>

      <div className="relative h-3 w-full overflow-hidden rounded-full bg-zinc-800">
        <div
          className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all"
          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-zinc-400">
          <label htmlFor="start-slider">Waktu Mulai</label>
          <span className="font-mono font-semibold text-zinc-100">
            {formatTime(startTime)}
          </span>
        </div>
        <input
          id="start-slider"
          type="range"
          min={0}
          max={Math.max(0, duration - 1)}
          step={1}
          value={startTime}
          onChange={(e) => handleStartChange(Number(e.target.value))}
          className="ios-slider w-full"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-zinc-400">
          <label htmlFor="end-slider">Waktu Selesai</label>
          <span className="font-mono font-semibold text-zinc-100">
            {formatTime(endTime)}
          </span>
        </div>
        <input
          id="end-slider"
          type="range"
          min={1}
          max={duration}
          step={1}
          value={endTime}
          onChange={(e) => handleEndChange(Number(e.target.value))}
          className="ios-slider w-full"
        />
      </div>

      <button
        type="button"
        onClick={onPreviewStart}
        className="w-full rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-200 transition active:scale-[0.98] hover:bg-zinc-700"
      >
        Putar Preview dari {formatTime(startTime)}
      </button>
    </div>
  );
}
