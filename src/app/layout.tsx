import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { brand, siteUrl } from "@brand";
import { Toaster } from "@/components/ui/Toaster";
import { introSeenScript } from "@/components/brand/intro-script";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${brand.name} — ${brand.tagline}`,
    template: `%s · ${brand.name}`,
  },
  description: brand.description,
  applicationName: brand.name,
  openGraph: {
    siteName: brand.name,
    locale: "id_ID",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: brand.colors["primary-900"],
};

/** Warna brand → CSS variable --brand-*, dipetakan ke Tailwind di globals.css. */
const brandVars = Object.fromEntries(
  Object.entries(brand.colors).map(([key, value]) => [`--brand-${key}`, value]),
) as CSSProperties;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: skrip intro menambah class pada <html> sebelum hidrasi.
    <html lang="id" className={`${fontVariables} h-full`} style={brandVars} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Dijalankan saat HTML di-parse, sebelum paint pertama: sembunyikan intro bila sudah pernah dilihat. */}
        <script dangerouslySetInnerHTML={{ __html: introSeenScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        {/* Tanpa JS: tampilkan semua elemen beranimasi scroll. */}
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
