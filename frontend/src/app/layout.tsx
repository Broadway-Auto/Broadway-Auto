import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { Orbitron, Montserrat, Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "../components/ThemeProvider";
import { ThemeToggle } from "../components/ThemeToggle";
import { AuthProvider } from "../components/AuthProvider";
import { FavoritesProvider } from "../components/FavoritesProvider";
import { NavLinksLeft, NavLinksRight } from "../components/NavLinks";
import Image from "next/image";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  weight: "600",
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Broadway Auto | Quality Pre-Owned Vehicles",
  description: "Quality vehicles, transparently priced and carefully inspected. Find your next ride.",
};

const themeScript = `
  (function() {
    var t = localStorage.getItem('broadway-auto-theme');
    document.documentElement.setAttribute('data-theme', (t === 'dark' || t === 'light') ? t : 'light');
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${orbitron.variable} ${montserrat.variable} ${inter.variable} antialiased min-h-screen flex flex-col`}
      >
        <ThemeProvider>
          <AuthProvider>
            <FavoritesProvider>
            <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:supports-[backdrop-filter]:bg-neutral-900/80 sticky top-0 z-10">
              <nav className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
                <div className="flex items-center gap-6">
                  <Link href="/" className="flex items-center gap-2 font-semibold text-lg text-neutral-900 dark:text-neutral-100 tracking-tight">
                    <Image
                      src="/broadway-auto-logo-optimized.svg"
                      alt=""
                      width={57}
                      height={32}
                      className="h-16 w-auto flex-shrink-0 object-contain"
                      unoptimized
                    />
                    {/* Broadway Auto */}
                  </Link>
                  <NavLinksLeft />
                </div>
                <NavLinksRight />
              </nav>
            </header>
            <main className="flex-1">
              {children}
            </main>
            </FavoritesProvider>
            <footer className="border-t border-neutral-200 dark:border-neutral-800 py-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
              © {new Date().getFullYear()} Broadway Auto. All rights reserved.
            </footer>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
