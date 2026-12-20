import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShortClip — YouTube ke 9:16 untuk iPhone",
  description:
    "Potong video YouTube menjadi format vertikal 9:16 (MP4 H.264/AAC) siap simpan ke Galeri iOS.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ShortClip",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="dark">
      <body className="bg-zinc-950 text-zinc-100 antialiased selection:bg-rose-500/30">
        {children}
      </body>
    </html>
  );
}
