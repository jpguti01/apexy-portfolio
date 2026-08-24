import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: "Redirecionando perfil público | Apexy",
    alternates: { canonical: `/nutricionistas/${slug}` },
    robots: { index: false, follow: true },
  };
}

export default async function ProfessionalProfileAliasPage({
  params,
}: {
  params: Params;
}) {
  const { slug } = await params;
  permanentRedirect(`/nutricionistas/${slug}`);
}
