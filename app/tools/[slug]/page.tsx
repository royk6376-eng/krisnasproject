import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MODULES, MODULE_BY_SLUG } from "@/lib/modules";
import { SITE_URL } from "@/lib/supabase";
import { ModuleRenderer } from "@/components/ModuleRenderer";

export const dynamicParams = false;

export function generateStaticParams() {
  return MODULES.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const mod = MODULE_BY_SLUG[slug];
  if (!mod) return { title: "Not found" };
  const title = `${mod.name.en} · BengalAssist`;
  const description = `${mod.tagline.en} — ${mod.desc.en}`;
  const url = `${SITE_URL}/tools/${mod.slug}/`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "BengalAssist",
      type: "website",
      locale: "en_IN",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function ToolSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const mod = MODULE_BY_SLUG[slug];
  if (!mod) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: mod.name.en,
    alternateName: [mod.name.bn, mod.name.hi],
    description: mod.desc.en,
    url: `${SITE_URL}/tools/${mod.slug}/`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
    isPartOf: { "@type": "WebSite", name: "BengalAssist", url: SITE_URL },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ModuleRenderer slug={mod.slug} />
    </>
  );
}
