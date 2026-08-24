/**
 * Skeleton para `/@handle` enquanto a query SSR resolve.
 * Layout casa com `<CreatorHeader />` + `<CreatorPublicationsGrid />`
 * pra evitar layout shift.
 */
export default function HandleLoading() {
  return (
    <main className="pb-24" aria-busy="true" aria-label="Carregando perfil">
      <header className="px-4 pt-6 pb-4 border-b border-border-subtle">
        <div className="flex items-start gap-4">
          <div className="h-16 w-16 rounded-full bg-app-bg2 animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-32 rounded bg-app-bg2 animate-pulse" />
            <div className="h-3 w-24 rounded bg-app-bg2 animate-pulse" />
            <div className="h-2.5 w-16 rounded bg-app-bg2 animate-pulse" />
          </div>
        </div>
        <div className="mt-4 flex gap-6">
          <div className="h-4 w-24 rounded bg-app-bg2 animate-pulse" />
          <div className="h-4 w-24 rounded bg-app-bg2 animate-pulse" />
          <div className="h-4 w-24 rounded bg-app-bg2 animate-pulse" />
        </div>
      </header>
      <section className="px-4 pt-6">
        <div className="h-4 w-28 rounded bg-app-bg2 animate-pulse mb-3" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[3/4] rounded-card bg-app-bg2 animate-pulse"
            />
          ))}
        </div>
      </section>
    </main>
  );
}
