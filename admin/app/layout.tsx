import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import { AuthProvider } from "@mazaa/shared/contexts/AuthContext";
import AnimatedBackground from "@mazaa/shared/components/AnimatedBackground";
import AdminShell from "@/components/AdminShell";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Mazaa Games Admin", template: "%s · Mazaa Games Admin" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`h-full ${nunito.variable}`}>
      <body className={`min-h-full antialiased dev-studio ${nunito.className}`}>
        {/* The same purple faceted background as the player site; dev-studio: the developer portal's colours */}
        <AnimatedBackground />
        <AuthProvider>
          <AdminShell>{children}</AdminShell>
        </AuthProvider>
      </body>
    </html>
  );
}
