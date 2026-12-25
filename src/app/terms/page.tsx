import type { Metadata } from "next";
import { terms } from "@/content/legal";
import { InfoPage } from "@/features/info-pages/InfoPage";
import { LegalText } from "@/features/info-pages/LegalText";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using the HackNITR website and playing its egg hunt.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <InfoPage path="/terms" title={terms.title} intro={terms.intro}><LegalText text={terms} /></InfoPage>;
}
