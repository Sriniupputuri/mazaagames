import { redirect } from "next/navigation";

// The bubbles are the home page now; keep old /bubbles links working.
export default function BubblesRedirect() {
  redirect("/");
}
