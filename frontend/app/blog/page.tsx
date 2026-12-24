import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ExitButton from "@/components/ExitButton";
import ScrollLogo from "@/components/ScrollLogo";
import { BLOG_TEXT } from "@/components/siteContent";

// Not linked anywhere until there are posts
export const metadata: Metadata = {
  robots: { index: false },
  title: "Blog – Mazaa Games",
  description: "News, updates, and stories from the Mazaa Games team.",
};

export default function BlogPage() {
  return (
    <div className="poki-bg relative flex flex-col min-h-screen">
      <ExitButton />
      <ScrollLogo />
      <div className="relative z-10 flex flex-col flex-1">
        <main className="flex-1 max-w-screen-md mx-auto w-full px-4 md:px-10 lg:px-16 xl:px-20 pt-40 md:pt-60 pb-16 flex flex-col items-center text-center">
          <div
            className="rounded-2xl p-8 w-full"
            style={{ background: "rgba(255,255,255,0.97)", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}
          >
            <p className="text-sm font-bold mb-2" style={{ color: "#ff9800" }}>
              Blog
            </p>
            <p className="font-extrabold text-2xl mb-3" style={{ color: "#160042" }}>
              Coming soon
            </p>
            <p className="text-sm font-medium mb-6" style={{ color: "rgba(22,0,66,0.7)" }}>
              {BLOG_TEXT}
            </p>
            <a
              href="mailto:hello@mazaagames.com?subject=Blog updates"
              className="text-sm font-bold hover:underline"
              style={{ color: "#ff9800" }}
            >
              hello@mazaagames.com
            </a>
          </div>
        </main>

        <Footer />
      </div>
    </div>
  );
}
