import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ExitButton from "@/components/ExitButton";
import ScrollLogo from "@/components/ScrollLogo";
import { ABOUT_EMAIL, ABOUT_STATS, ABOUT_STORY, ABOUT_VALUES } from "@/components/AboutPanel";

export const metadata: Metadata = {
  title: "About Us – Mazaa Games",
  description: "Learn about Mazaa Games' mission to bring free, instant-play browser games to everyone.",
};

export default function AboutPage() {
  return (
    <div className="poki-bg relative flex flex-col min-h-screen">
      <ExitButton />
      <ScrollLogo />
      <div className="relative z-10 flex flex-col flex-1">
        <main className="flex-1 max-w-screen-lg mx-auto w-full px-4 md:px-10 lg:px-16 xl:px-20 pt-40 md:pt-60 pb-16">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-12">
            {ABOUT_STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl p-6 text-center"
                style={{
                  background: "rgba(255,255,255,0.97)",
                  boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
                }}
              >
                <p className="font-extrabold" style={{ fontSize: "clamp(20px, 4vw, 32px)", color: "#ff9800" }}>
                  {stat.value}
                </p>
                <p className="text-xs md:text-sm font-bold mt-1" style={{ color: "rgba(22,0,66,0.7)" }}>
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          {/* Story */}
          <div
            className="rounded-2xl p-6 md:p-8 mb-4"
            style={{ background: "rgba(255,255,255,0.97)", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}
          >
            <h2 className="font-extrabold text-lg mb-3" style={{ color: "#160042" }}>
              Our story
            </h2>
            <p className="text-sm font-medium leading-relaxed" style={{ color: "rgba(22,0,66,0.75)" }}>
              {ABOUT_STORY}
            </p>
          </div>

          {/* Values */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            {ABOUT_VALUES.map((v) => (
              <div
                key={v.heading}
                className="rounded-2xl p-6"
                style={{ background: "rgba(255,255,255,0.97)", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}
              >
                <p className="font-extrabold text-base mb-2" style={{ color: "#160042" }}>
                  {v.heading}
                </p>
                <p className="text-sm font-medium leading-relaxed" style={{ color: "rgba(22,0,66,0.7)" }}>
                  {v.body}
                </p>
              </div>
            ))}
          </div>

          <p className="text-center text-sm font-semibold mt-12" style={{ color: "rgba(255,247,237,0.7)" }}>
            Want to get in touch?{" "}
            <a href={`mailto:${ABOUT_EMAIL}`} className="hover:underline" style={{ color: "#ff9800" }}>
              {ABOUT_EMAIL}
            </a>
          </p>
        </main>

        <Footer />
      </div>
    </div>
  );
}
