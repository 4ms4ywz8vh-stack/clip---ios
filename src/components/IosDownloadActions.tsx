"use client";

import { useState } from "react";

interface IosDownloadActionsProps {
  downloadUrl: string;
  filename: string;
}

export default function IosDownloadActions({
  downloadUrl,
  filename,
}: IosDownloadActionsProps) {
  const [sharing, setSharing] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const handleShareToGallery = async () => {
    setShareNote(null);
    if (typeof navigator === "undefined" || !navigator.share) {
      setShareNote(
        "Browser ini belum mendukung Web Share API. Gunakan tombol Unduh MP4 di atas."
      );
      return;
    }

    try {
      setSharing(true);
      const res = await fetch(downloadUrl);
      if (!res.ok)
        throw new Error("File tidak dapat diambil atau sudah kedaluwarsa.");

      const blob = await res.blob();
      const file = new File([blob], filename, { type: "video/mp4" });

      if (navigator.canShare && !navigator.canShare({ files: [file] })) {
        setShareNote(
          "Perangkat ini tidak mendukung berbagi file video langsung. Gunakan tombol Unduh MP4."
        );
        return;
      }

      await navigator.share({
        files: [file],
        title: filename,
      });
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setShareNote(
          "Gagal membuka menu Bagikan iOS. Silakan gunakan tombol Unduh MP4."
        );
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-emerald-300">
          Klip Siap (H.264 / AAC • 9:16)
        </span>
        <span className="text-[11px] text-emerald-400/80">Auto-hapus 10 mnt</span>
      </div>

      <p className="truncate font-mono text-xs text-zinc-400">{filename}</p>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <a
          href={downloadUrl}
          download={filename}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition active:scale-[0.98] hover:bg-emerald-400"
        >
          Unduh MP4 (Files)
        </a>

        <button
          type="button"
          onClick={handleShareToGallery}
          disabled={sharing}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 text-sm font-semibold text-zinc-950 transition active:scale-[0.98] hover:bg-white disabled:opacity-60"
        >
          {sharing ? "Menyiapkan..." : "Simpan / Bagikan (Galeri)"}
        </button>
      </div>

      {shareNote && (
        <p className="text-xs leading-relaxed text-amber-300">{shareNote}</p>
      )}

      <p className="text-[11px] leading-relaxed text-zinc-400">
        Tip iPhone: ketuk{" "}
        <strong className="text-zinc-200">Simpan / Bagikan</strong> lalu pilih{" "}
        <strong className="text-zinc-200">Simpan Video (Save Video)</strong> agar
        langsung masuk ke aplikasi Foto.
      </p>
    </div>
  );
}
