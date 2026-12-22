import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import Script from "next/script";
import { AuthProvider } from "@mazaa/shared/contexts/AuthContext";
import AnimatedBackground from "@mazaa/shared/components/AnimatedBackground";
import GlobalLogoCard from "@/components/GlobalLogoCard";
import "./globals.css";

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
      <body className={`min-h-full flex flex-col antialiased ${nunito.className}`}>
        {ADSENSE_CLIENT_ID && (
          <Script
            async
            strategy="afterInteractive"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`}
            crossOrigin="anonymous"
          />
        )}
        {/* Fixed animated background — rendered on every page */}
        <AnimatedBackground />
        <AuthProvider>
          <GlobalLogoCard />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
