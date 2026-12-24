import type { Metadata } from "next";
import { HuntLayer } from "@/features/hunt/HuntLayer";
import { Intro } from "@/features/intro/Intro";
import { Loader } from "@/features/loader/Loader";
import { MainMenu } from "@/features/main-menu/MainMenu";
import { JsonLd } from "@/components/seo/JsonLd";
import { event, organization, website } from "@/lib/structured-data";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return (
    <>
      <JsonLd items={[website, organization, event]} />
      <Intro>
        <MainMenu />
      </Intro>
      <HuntLayer />
      <Loader />
    </>
  );
}
