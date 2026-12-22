import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import { AuthProvider } from "@mazaa/shared/contexts/AuthContext";
import PortalShell from "@/components/PortalShell";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Mazaa Games for Developers", template: "%s · Mazaa Games for Developers" },
  description: "Upload, test and publish your HTML5 games on Mazaa Games.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`h-full ${nunito.variable}`}>
      <body className={`min-h-full antialiased dev-studio ${nunito.className}`}>
        <AuthProvider>
          <PortalShell>{children}</PortalShell>
        </AuthProvider>
      </body>
    </html>
  );
}
