import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ExitButton from "@/components/ExitButton";
import ScrollLogo from "@/components/ScrollLogo";
import { PRIVACY_SECTIONS } from "@/components/siteContent";

export const metadata: Metadata = {
  title: "Privacy Policy – Mazaa Games",
  description: "How Mazaa Games collects, uses, and protects your information.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="poki-bg relative flex flex-col min-h-screen">
      <ExitButton />
      <ScrollLogo />
      <div className="relative z-10 flex flex-col flex-1">
        <main className="flex-1 max-w-screen-md mx-auto w-full px-4 md:px-10 lg:px-16 xl:px-20 pt-40 md:pt-60 pb-16">
          <div className="flex flex-col gap-4">
            {PRIVACY_SECTIONS.map((section) => (
              <div
                key={section.heading}
                className="rounded-2xl p-6 md:p-8"
                style={{
                  background: "rgba(255,255,255,0.97)",
                  boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
                }}
              >
                <h2 className="font-extrabold text-lg mb-3" style={{ color: "#160042" }}>
                  {section.heading}
                </h2>
                <div className="flex flex-col gap-2.5">
                  {section.body.map((p, i) => (
                    <p
                      key={i}
                      className="text-sm font-medium leading-relaxed"
                      style={{ color: "rgba(22,0,66,0.75)" }}
                    >
                      {p}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <p className="text-center text-sm font-semibold mt-10" style={{ color: "rgba(255,247,237,0.7)" }}>
            Questions about this policy? Reach us at{" "}
            <a href="mailto:hello@mazaagames.com" className="hover:underline" style={{ color: "#ff9800" }}>
              hello@mazaagames.com
            </a>
          </p>
        </main>

        <Footer />
      </div>
    </div>
  );
}
