import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import { AuthProvider } from "@mazaa/shared/contexts/AuthContext";
import AnimatedBackground from "@mazaa/shared/components/AnimatedBackground";
import "./globals.css";
import { AuthModalHost } from "@/components/AuthModal";
import PageScrollbar from "@/components/PageScrollbar";

const ADSENSE_CLIENT_ID = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mazaa Games – Play Free Online Games",
  description:
    "Play hundreds of free online games including action, puzzle, racing, sports and more. No downloads required – play instantly in your browser.",
  keywords: ["free online games", "browser games", "html5 games", "play games online"],
  openGraph: {
    title: "Mazaa Games – Play Free Online Games",
    description: "Play hundreds of free online games instantly in your browser.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`h-full ${nunito.variable}`}>
      <head>
        {/* The icons come from here: connect early, so they show sooner */}
        <link rel="preconnect" href="https://api.iconify.design" crossOrigin="anonymous" />
        {/* AdSense: the exact tag from AdSense, written into <head> in the page's HTML
            (not added later by JavaScript), so Google's site check can find it. */}
        {ADSENSE_CLIENT_ID && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className={`min-h-full flex flex-col antialiased ${nunito.className}`}>
        <PageScrollbar />
        {/* Fixed animated background — rendered on every page */}
        <AnimatedBackground />
        <AuthProvider>
          {children}
          <AuthModalHost />
        </AuthProvider>
      </body>
    </html>
  );
}
