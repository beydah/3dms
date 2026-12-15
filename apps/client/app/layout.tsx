import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { CartDrawer } from "@/components/CartDrawer";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "3DMS Studio — High-Precision 3D Model Storefront & Print Ops",
  description:
    "Full-stack 3D model management, WebGL mesh inspection, custom STL/GLB print quoting, and secure signed digital delivery.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#09090b] text-zinc-100 selection:bg-cyan-500/30 selection:text-cyan-200">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-white/10 bg-[#09090b] py-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6 lg:px-8">
            <p className="font-mono">
              3DMS Studio v1.0 · Laravel 13 API + Next.js 16 + Three.js WebGL
            </p>
            <p>
              Magic-Byte Verified Uploads · Immutable Order Snapshots · Signed Asset Delivery
            </p>
          </div>
        </footer>
        <CartDrawer />
      </body>
    </html>
  );
}
