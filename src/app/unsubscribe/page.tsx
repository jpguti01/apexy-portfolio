import { UnsubscribeForm } from './unsubscribe-form';

interface SearchParams {
  token?: string;
}

export const metadata = { title: 'Descadastrar — Apexy' };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <main className="mx-auto max-w-md p-12 text-center">
        <h1 className="font-syne text-2xl">Link inválido</h1>
        <p className="mt-3 text-sm opacity-70">
          Este link não tem token. Verifique seu email.
        </p>
      </main>
    );
  }

  // IMPORTANTE: a mutação acontece no POST do form (client-side), NÃO aqui no
  // render. Email prefetchers (Gmail, Outlook SafeLinks) carregam essa página
  // sem clique do usuário — se déssemos opt-out no GET, todo prefetch
  // descadastraria o usuário sem ele querer.
  return (
    <main className="mx-auto max-w-md p-12 text-center">
      <UnsubscribeForm token={token} />
    </main>
  );
}
