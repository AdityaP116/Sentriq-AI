import ScannerClient from "./ScannerClient";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Scam Scanner — Analyze Messages & Links",
  description:
    "Paste a suspicious SMS, WhatsApp message, or URL to inspect scam indicators, risk score, and recommended safety steps.",
  path: "/scanner",
});

export default function ScannerPage() {
  return <ScannerClient />;
}
