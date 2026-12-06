import SafetyCenterClient from "./SafetyCenterClient";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Safety Center — Emergency Cybercrime Guidance",
  description:
    "Step-by-step emergency actions if you paid a scammer, shared an OTP or UPI PIN, or clicked a phishing link, plus India 1930 helpline resources.",
  path: "/safety-center",
});

export default function SafetyCenterPage() {
  return <SafetyCenterClient />;
}
