/**
 * Renderiza JSON-LD em <script type="application/ld+json">.
 *
 * Server Component — sem hidratacao, sem custo runtime. Use direto no
 * tree de qualquer page/layout SSR. Pra multiplos schemas na mesma
 * pagina, prefira `schemaGraph()` (lib/seo/json-ld) e passa um unico
 * objeto.
 */

type Props = {
  data: Record<string, unknown> | Record<string, unknown>[];
};

export function JsonLd({ data }: Props) {
  const json = JSON.stringify(data);
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
