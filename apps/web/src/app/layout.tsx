import { Geist, Geist_Mono } from "next/font/google";
import { rootMetadata, rootViewport } from "@/lib/seo";
import "./globals.css";

/* Fonts. Both are variable fonts, read by src/styles/tokens.css and the Tailwind theme. */
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata = rootMetadata;
export const viewport = rootViewport;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`}>
      <body className="bg-bg text-tx font-sans antialiased" suppressHydrationWarning>{children}</body>
    </html>
  );
}
