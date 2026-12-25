import { notFound } from "next/navigation";
import { connection } from "next/server";
import { catalog, type Slug } from "@/demos/shared/catalog";
import { url } from "@/content/brand";
import Shell from "./shell";
import "@/demos/shared/demo.css";

type Props = { params: Promise<{ slug: string }> };

function getSlug(slug: string) {
  if (!Object.hasOwn(catalog, slug)) notFound();
  return slug as Slug;
}

export function generateStaticParams() {
  return Object.keys(catalog).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const slug = getSlug((await params).slug);
  return {
    title: catalog[slug].title + " • Demonstração",
    description: catalog[slug].summary + " Experimente com dados fictícios.",
    alternates: { canonical: url + "/demos/" + slug },
  };
}

export default async function Page({ params }: Props) {
  const slug = getSlug((await params).slug);
  let testActive = false;
  if (slug === "cobranca") {
    await connection();
    try {
      const { whatsapp } = await import("@/server/whatsappService");
      testActive = whatsapp.active();
    } catch {
      // Se a disponibilidade não puder ser verificada, mantenha a conversa direta.
    }
  }
  return <Shell slug={slug} key={slug} testActive={testActive} />;
}
