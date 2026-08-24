// Web Share Target landing.
//
// Quando o paciente compartilha algo de outro app (ex: foto do prato pelo Galeria),
// o Android/Chrome envia POST multipart/form-data pra /compartilhar.
//
// Aqui apenas renderizamos a UI client-side que lê os params via URL query
// (Chrome converte POST em GET com query strings via service worker quando
// configurado). Como fallback simplificado, instruimos o user a abrir Voice/
// Quick Add manualmente — Web Share Target precisa de SW interceptor pra
// receber files, que e' uma extensao futura.

import { ShareLanding } from "./_components/share-landing";

export const dynamic = "force-dynamic";

type CompartilharSearchParams = {
  title?: string;
  text?: string;
  url?: string;
};

export default async function CompartilharPage({
  searchParams,
}: {
  searchParams: Promise<CompartilharSearchParams>;
}) {
  const params = await searchParams;
  return <ShareLanding initialText={params.text ?? params.title ?? ""} initialUrl={params.url ?? ""} />;
}
