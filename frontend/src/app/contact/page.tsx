import ContactClient from "./ContactClient";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Contact Us",
  description:
    "Contact the AI Scam Shield team for support, bug reports, false-positive feedback, or privacy questions.",
  path: "/contact",
});

export default function ContactPage() {
  return <ContactClient />;
}
