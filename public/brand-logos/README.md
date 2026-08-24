# Brand Logos HD

Logos das top 30 marcas do catálogo de alimentos para substituir os favicons do Google
(baixa qualidade, ~32–64px) por imagens HD com transparência. Produz visual premium em
chips, modais e brand pages.

## Convenção

- **Filename**: `{brand-slug}.svg` (preferencial) ou `.png` com fundo transparente
- **Slug**: gerado por `brandSlug()` em [src/lib/food-library/brand-domains.ts](../../src/lib/food-library/brand-domains.ts)
  - "Mãe Terra" → `mae-terra`
  - "Gomes da Costa" → `gomes-da-costa`
  - "Cacau Show" → `cacau-show`
- **Tamanho**: viewBox idealmente quadrado (1:1), 256×256+ recomendado
- **Cores**: logo deve renderizar bem em fundo escuro E claro (test em light/dark theme)

## Top 30 marcas a cobrir

Após drop do arquivo, **adicionar o slug em `BRANDS_WITH_LOCAL_LOGO`** em
[src/lib/food-library/brand-domains.ts](../../src/lib/food-library/brand-domains.ts)
para o componente `BrandLogo` priorizar o local sobre o favicon Google.

| # | Marca       | Slug              | Sugestão de fonte |
|---|-------------|-------------------|-------------------|
| 1 | Nestlé      | `nestle`          | site oficial / Wikipedia (CC BY-SA) |
| 2 | Bauducco    | `bauducco`        | site oficial brand-assets |
| 3 | Itambé      | `itambe`          | site oficial press kit |
| 4 | Sadia       | `sadia`           | brfsa.com.br |
| 5 | Yoki        | `yoki`            | site oficial |
| 6 | Danone      | `danone`          | site oficial brand resources |
| 7 | Wickbold    | `wickbold`        | site oficial |
| 8 | Mãe Terra   | `mae-terra`       | site oficial |
| 9 | Piracanjuba | `piracanjuba`     | site oficial |
| 10 | Vigor       | `vigor`          | site oficial |
| 11 | Elma Chips  | `elma-chips`     | pepsico brand center |
| 12 | Seara       | `seara`          | jbs.com.br press |
| 13 | Batavo      | `batavo`         | site oficial |
| 14 | Marilan     | `marilan`        | site oficial |
| 15 | Garoto      | `garoto`         | nestle (parent) |
| 16 | Quaker      | `quaker`         | pepsico brand center |
| 17 | Renata      | `renata`         | site oficial |
| 18 | Polenghi    | `polenghi`       | site oficial |
| 19 | Gomes da Costa | `gomes-da-costa` | site oficial |
| 20 | Growth      | `growth`         | site oficial |
| 21 | Pullman     | `pullman`        | site oficial |
| 22 | Tirolez     | `tirolez`        | site oficial |
| 23 | Italac      | `italac`         | site oficial |
| 24 | Jasmine     | `jasmine`        | site oficial |
| 25 | Lacta       | `lacta`          | mondelez brand center |
| 26 | Nissin      | `nissin`         | nissin.com.br |
| 27 | Arcor       | `arcor`          | site oficial |
| 28 | Aurora      | `aurora`         | site oficial |
| 29 | Cacau Show  | `cacau-show`     | site oficial press |
| 30 | Heinz       | `heinz`          | kraft heinz brand center |

## Como o sistema usa

Componente `BrandLogo` em [src/components/doctor/food-library-manager.tsx](../../src/components/doctor/food-library-manager.tsx)
tenta nesta ordem:

1. **`/brand-logos/{slug}.svg`** (local HD) — se slug está em `BRANDS_WITH_LOCAL_LOGO`
2. **Google Favicon** (`s2/favicons?domain=...&sz=64`) — fallback automático via map de domínios
3. **null** → chip da primeira letra colorida (último recurso)

Sem nenhum arquivo aqui, o catálogo continua funcionando — só vai usar favicons.

## Considerações legais

Logos de marca são **propriedade dos titulares**. Uso nominativo (descrever produto da
marca em catálogo de alimentos com macros públicos) é geralmente OK pela doutrina de
fair use / nominative use, mesmo que a Apex prefira dar credibilidade visual ao produto.

Sempre baixe os assets de:
- Site oficial da marca (seção "Press" / "Brand Assets" / "Imprensa")
- Wikipedia/Wikimedia Commons (verificar licença CC)
- Brand center do grupo controlador (PepsiCo, Mondelez, Nestlé, etc.)

Não use ícones de redes sociais ou capturadas de outros sites — qualidade ruim e risco
de imagem com marca d'água ou modificada.
