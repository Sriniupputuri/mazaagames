import type { Metadata } from "next";
import { DEVELOPER_URL } from "@mazaa/shared/lib/urls";
import Link from "next/link";
import Footer from "@/components/Footer";
import ExitButton from "@/components/ExitButton";
import ScrollLogo from "@/components/ScrollLogo";
import { DEV_REQUIREMENTS, DEV_STEPS } from "@/components/siteContent";

export const metadata: Metadata = {
  title: "For Developers – Mazaa Games",
  description: "Upload, test and publish your HTML5 game on Mazaa Games.",
};

export default function DevelopersPage() {
  return (
    <div className="poki-bg relative flex flex-col min-h-screen">
      <ExitButton />
      <ScrollLogo />
      <div className="relative z-10 flex flex-col flex-1">
        <main className="flex-1 max-w-screen-lg mx-auto w-full px-4 md:px-10 lg:px-16 xl:px-20 pt-40 md:pt-60 pb-16">
          {/* Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
            {DEV_STEPS.map((step) => (
              <div
                key={step.heading}
                className="rounded-2xl p-6"
                style={{ background: "rgba(255,255,255,0.97)", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}
              >
                <p className="font-extrabold text-base mb-2" style={{ color: "#160042" }}>
                  {step.heading}
                </p>
                <p className="text-sm font-medium leading-relaxed" style={{ color: "rgba(22,0,66,0.7)" }}>
                  {step.body}
                </p>
              </div>
            ))}
          </div>

          {/* Requirements */}
          <div
            className="rounded-2xl p-6 md:p-8 mb-8"
            style={{ background: "rgba(255,255,255,0.97)", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}
          >
            <h2 className="font-extrabold text-lg mb-4" style={{ color: "#160042" }}>
              Submission requirements
            </h2>
            <ul className="flex flex-col gap-2.5">
              {DEV_REQUIREMENTS.map((req) => (
                <li
                  key={req}
                  className="text-sm font-medium leading-relaxed flex items-start gap-2"
                  style={{ color: "rgba(22,0,66,0.75)" }}
                >
                  <span style={{ color: "#ff9800" }}>&#10003;</span>
                  {req}
                </li>
              ))}
            </ul>
          </div>

          {/* CTA */}
          <div className="flex flex-col items-center gap-4 mt-12">
            <p className="text-lg font-bold" style={{ color: "#fff7ed" }}>
              Ready to submit your game?
            </p>
            <Link
              href={DEVELOPER_URL}
              className="px-10 py-4 rounded-full font-extrabold text-base text-white transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
              style={{
                background: "linear-gradient(135deg,#ff9800,#ff2975)",
                boxShadow: "0 4px 20px rgba(255,152,0,0.45)",
              }}
            >
              Open the developer portal
            </Link>
            <p className="text-sm font-medium" style={{ color: "rgba(255,247,237,0.7)" }}>
              Questions? Email hello@mazaagames.com
            </p>
          </div>
        </main>

        <Footer />
      </div>
    </div>
  );
}
