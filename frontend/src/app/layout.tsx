import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "../presentation/styles/globals.css";
import { Providers } from "./providers";
import { Toaster } from "sonner";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

function resolveMetadataBase(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) {
    try {
      return new URL(raw);
    } catch {
      // Fallback to local development origin if invalid.
    }
  }
  return new URL("http://localhost:3005");
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: "Acalo Portfolio",
  description: "Senior Software Engineer Portfolio",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning is needed by next-themes to avoid mismatches on first render
    <html lang="es" suppressHydrationWarning>
      <body className={`${inter.variable} antialiased min-h-screen flex flex-col`} suppressHydrationWarning>
        <Providers>
          {children}
        </Providers>
        <Toaster position="top-center" richColors theme="system" />
      </body>
    </html>
  );
}
