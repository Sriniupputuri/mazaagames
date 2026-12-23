"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import SignInCard from "@/components/SignInCard";
import ExitButton from "@/components/ExitButton";
import ScrollLogo from "@/components/ScrollLogo";
import Footer from "@/components/Footer";

export default function LoginPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      // ?next=/some/path returns the user where they came from (same-site paths only)
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/profile");
    }
  }, [loading, user, router]);

  return (
    <div className="poki-bg relative flex flex-col min-h-screen">
      <ExitButton />
      <ScrollLogo />
      <div className="relative z-10 flex flex-col flex-1">
        <main className="flex-1 max-w-screen-xl mx-auto w-full px-4 md:px-10 lg:px-16 xl:px-20 pt-40 md:pt-60 pb-16 flex items-center justify-center">
          {loading || user ? (
            <div
              className="w-10 h-10 rounded-full border-4 animate-spin"
              style={{ borderColor: "rgba(0,0,0,0.08)", borderTopColor: "#ff9800" }}
            />
          ) : (
            <div className="w-full max-w-[30.5rem]"><SignInCard /></div>
          )}
        </main>

        <Footer />
      </div>
    </div>
  );
}
