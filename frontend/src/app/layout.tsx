import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Orbitron, Montserrat, Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "../components/ThemeProvider";
import { ThemeToggle } from "../components/ThemeToggle";
import { AuthProvider } from "../components/AuthProvider";
import { FavoritesProvider } from "../components/FavoritesProvider";
import { ResponsiveNav } from "../components/NavLinks";
import { GOOGLE_SEARCH_URL } from "../config/site";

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

const logoIconLight = "broadway-auto-logo-outline-with-highlight-light.svg";
const logoIconDark = "broadway-auto-logo-outline-with-highlight-dark.svg";

const logoLigatureLight = "ba-ligature-light.svg";
const logoLigatureDark = "ba-ligature-dark.svg";

export const metadata: Metadata = {
  title: "Broadway Auto | Quality Pre-Owned Vehicles",
  description: "Quality vehicles, transparently priced and carefully inspected. Find your next ride.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/ba-ligature-v2.svg", type: "image/svg+xml", sizes: "any" },
    ],
  },
};

const themeScript = `
  (function() {
    var t = localStorage.getItem('broadway-auto-theme');
    document.documentElement.setAttribute('data-theme', (t === 'dark' || t === 'light') ? t : 'dark');
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning data-theme="dark">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${orbitron.variable} ${montserrat.variable} ${inter.variable} antialiased min-h-screen flex flex-col`}
      >
        <ThemeProvider>
          <AuthProvider>
            <FavoritesProvider>
            <header className="border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 sticky top-0 z-20">
              <nav className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
                <ResponsiveNav />
              </nav>
            </header>
            <main className="flex-1 relative">
              {/* Logo background – fills area below header, full color */}
              <div
                className={`pointer-events-none fixed top-16 left-0 right-0 bottom-0 z-0 bg-no-repeat bg-[length:100%_100%] bg-[url('/${logoIconLight}')] dark:bg-[url('/${logoIconDark}')]`}
                aria-hidden
              />
              <div className="relative z-10 min-h-full">
                {children}
              </div>
            </main>
            </FavoritesProvider>
            <footer className="border-t border-border py-6 text-center text-sm text-muted">
              <span>© {new Date().getFullYear()} Broadway Auto. All rights reserved.</span>
              {" · "}
              <a href={GOOGLE_SEARCH_URL} target="_blank" rel="noopener noreferrer" className="hover:text-foreground hover:underline transition-colors">
                Find us on Google
              </a>
            </footer>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
