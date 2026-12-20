"use client";

import { useEffect, useRef, useState } from "react";
import IosDownloadActions from "@/components/IosDownloadActions";
import TimelinePicker from "@/components/TimelinePicker";
import { extractYouTubeId, formatTime } from "@/lib/youtube";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface VideoInfo {
  id: string;
  title: string;
  duration: number;
  thumbnail: string;
  uploader?: string;
}

export default function HomePage() {
  const [url, setUrl] = useState("");
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(30);
  const [mode, setMode] = useState<"crop" | "blur">("crop");
  const [quality, setQuality] = useState<"720p" | "1080p">("1080p");
  const [autoSubtitle, setAutoSubtitle] = useState(false);
  const [subtitleLang, setSubtitleLang] = useState<"auto" | "id" | "en">("auto");

  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [result, setResult] = useState<{ jobId: string; filename: string } | null>(
    null
  );

  const [embedStart, setEmbedStart] = useState(0);
  const [embedKey, setEmbedKey] = useState(0);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    return () => {
      eventSourceRef.current?.close();
    };
  }, []);

  const handleFetchInfo = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setResult(null);

    const trimmed = url.trim();
    if (!extractYouTubeId(trimmed)) {
      setError(
        "Masukkan tautan YouTube yang valid (watch, youtu.be, atau shorts)."
      );
      return;
    }

    try {
      setLoadingInfo(true);
      const res = await fetch(`${API_BASE}/api/info`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Gagal memuat info video.");

      setVideoInfo(data);
      setStartTime(0);
      setEndTime(Math.min(30, data.duration));
      setEmbedStart(0);
      setEmbedKey((k) => k + 1);
    } catch (err) {
      setVideoInfo(null);
      setError((err as Error).message);
    } finally {
      setLoadingInfo(false);
    }
  };

  const handleStartClip = async () => {
    if (!videoInfo) return;
    setError(null);
    setResult(null);
    setProcessing(true);
    setProgress(5);
    setStatusMsg("Mengirim permintaan...");
    eventSourceRef.current?.close();

    try {
      const res = await fetch(`${API_BASE}/api/clip`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          start_time: startTime,
          end_time: endTime,
          mode,
          quality,
          auto_subtitle: autoSubtitle,
          subtitle_language: subtitleLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Gagal memulai proses klip.");

      const jobId: string = data.job_id;
      const es = new EventSource(`${API_BASE}/api/progress/${jobId}`);
      eventSourceRef.current = es;

      es.onmessage = (event) => {
        const payload = JSON.parse(event.data);
        setProgress(payload.progress ?? 0);
        setStatusMsg(payload.message ?? "");

        if (payload.status === "completed") {
          es.close();
          setProcessing(false);
          setResult({
            jobId,
            filename: payload.filename || "youtube_short.mp4",
          });
        } else if (payload.status === "error") {
          es.close();
          setProcessing(false);
          setError(payload.message || "Terjadi kesalahan saat memproses video.");
        }
      };

      es.onerror = () => {
        es.close();
        setProcessing(false);
        setError("Koneksi progres terputus. Coba ulangi.");
      };
    } catch (err) {
      setProcessing(false);
      setError((err as Error).message);
    }
  };

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 pt-6 pb-safe">
      <header className="mb-6 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Short<span className="text-rose-500">Clip</span>
        </h1>
        <p className="text-sm text-zinc-400">
          Potong video YouTube ke format vertikal 9:16 siap simpan di iPhone.
        </p>
      </header>

      <form onSubmit={handleFetchInfo} className="mb-5 space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="url"
            inputMode="url"
            placeholder="Tempel link YouTube (watch, youtu.be, shorts)..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            className="min-h-[48px] flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-4 text-base text-white placeholder:text-zinc-500 focus:border-rose-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loadingInfo}
            className="min-h-[48px] rounded-xl bg-rose-500 px-5 text-sm font-semibold text-white transition active:scale-[0.98] hover:bg-rose-400 disabled:opacity-60"
          >
            {loadingInfo ? "Memuat..." : "Ambil Video"}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-5 rounded-xl border border-red-500/30 bg-red-950/40 p-3.5 text-sm text-red-300">
          {error}
        </div>
      )}

      {videoInfo && (
        <div className="space-y-5">
          <div className="overflow-hidden rounded-2xl bg-zinc-900 ring-1 ring-zinc-800">
            <div className="relative aspect-video w-full bg-black">
              <iframe
                key={embedKey}
                src={`https://www.youtube.com/embed/${videoInfo.id}?playsinline=1&rel=0&start=${Math.floor(embedStart)}`}
                title={videoInfo.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="flex items-start gap-3 p-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={videoInfo.thumbnail}
                alt={videoInfo.title}
                className="h-12 w-20 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-100">
                  {videoInfo.title}
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Durasi total: {formatTime(videoInfo.duration)}
                </p>
              </div>
            </div>
          </div>

          <TimelinePicker
            duration={videoInfo.duration}
            startTime={startTime}
            endTime={endTime}
            onChangeStart={setStartTime}
            onChangeEnd={setEndTime}
            onPreviewStart={() => {
              setEmbedStart(startTime);
              setEmbedKey((k) => k + 1);
            }}
          />

          <div className="grid grid-cols-1 gap-4 rounded-2xl bg-zinc-900/90 p-4 ring-1 ring-zinc-800">
            <div className="space-y-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Mode Rasio 9:16
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode("crop")}
                  className={`min-h-[44px] rounded-xl px-3 text-sm font-medium transition ${
                    mode === "crop"
                      ? "bg-rose-500 text-white"
                      : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                  }`}
                >
                  Smart Crop
                </button>
                <button
                  type="button"
                  onClick={() => setMode("blur")}
                  className={`min-h-[44px] rounded-xl px-3 text-sm font-medium transition ${
                    mode === "blur"
                      ? "bg-rose-500 text-white"
                      : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                  }`}
                >
                  Blurred BG
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Kualitas Ekspor MP4
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(["720p", "1080p"] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuality(q)}
                    className={`min-h-[44px] rounded-xl px-3 text-sm font-medium transition ${
                      quality === q
                        ? "bg-zinc-100 text-zinc-950"
                        : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 border-t border-zinc-800 pt-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="block text-sm font-medium text-zinc-100">
                    Auto-Subtitles (Whisper)
                  </span>
                  <span className="text-xs text-zinc-400">
                    Burn-in teks otomatis ke video 9:16
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoSubtitle}
                  onClick={() => setAutoSubtitle((v) => !v)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                    autoSubtitle ? "bg-rose-500" : "bg-zinc-700"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      autoSubtitle ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {autoSubtitle && (
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: "auto", label: "Otomatis" },
                    { value: "id", label: "Indonesia" },
                    { value: "en", label: "English" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setSubtitleLang(opt.value as "auto" | "id" | "en")
                      }
                      className={`min-h-[40px] rounded-xl px-2 text-xs font-medium transition ${
                        subtitleLang === opt.value
                          ? "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/50"
                          : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {!processing ? (
            <button
              type="button"
              onClick={handleStartClip}
              className="flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 text-base font-bold text-white shadow-lg shadow-rose-500/20 transition active:scale-[0.98]"
            >
              Potong & Konversi ke 9:16
            </button>
          ) : (
            <div className="space-y-2.5 rounded-2xl bg-zinc-900 p-4 ring-1 ring-zinc-800">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-300">{statusMsg}</span>
                <span className="font-mono font-semibold text-rose-400">
                  {progress}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {result && (
            <IosDownloadActions
              downloadUrl={`${API_BASE}/api/download/${result.jobId}`}
              filename={result.filename}
            />
          )}
        </div>
      )}
    </main>
  );
}
