import LandingClient from "./LandingClient";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "AI Scam Shield — Detect, Explain & Prevent Digital Scams",
  description:
    "Analyze suspicious messages and URLs with explainable AI, rule-based indicators, and clear safety actions in English, Hindi, and Marathi.",
  path: "/",
});

export default function LandingPage() {
  return <LandingClient />;
}
