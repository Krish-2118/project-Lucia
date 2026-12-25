import type { Metadata } from "next";
import { privacyPolicy } from "@/content/legal";
import { InfoPage } from "@/features/info-pages/InfoPage";
import { LegalText } from "@/features/info-pages/LegalText";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What the HackNITR website collects when you sign in with Google, how it is used, and how to have it deleted.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <InfoPage path="/privacy" title={privacyPolicy.title} intro={privacyPolicy.intro}><LegalText text={privacyPolicy} /></InfoPage>;
}
