# 🚀 Apexy Portfolio

[![Portfolio CI](https://github.com/jpguti01/apexy-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/jpguti01/apexy-portfolio/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)
![Portfolio](https://img.shields.io/badge/Portfolio-sanitizado-success)

Uma plataforma web full-stack focada em arquitetura moderna, fluxos inteligentes, experiência do usuário e integração de produto com IA.

Este repositório é uma versão pública e sanitizada da Apexy, preparada para portfólio profissional. O objetivo é mostrar a estrutura técnica, a organização do código e as decisões de engenharia sem expor credenciais, dados privados, documentos internos ou informações sensíveis.

---

## 🎯 Visão Geral

A Apexy reúne fluxos de saúde, fitness, nutrição, marketplace profissional, automações, pagamentos, notificações e áreas administrativas em uma aplicação web moderna.

Este projeto demonstra:

- Construção de uma aplicação full-stack com **Next.js**, **TypeScript** e **Supabase**.
- Organização de múltiplos perfis de usuário, como pacientes, profissionais, administradores e visitantes públicos.
- Integração de módulos de IA, automações, assistentes, memória, revisão e aprovação de ações.
- Cuidado com segurança, privacidade, variáveis de ambiente e publicação responsável no GitHub.
- Uso de testes, documentação, migrations, CI e estrutura escalável de produto.

---

## 🛠️ Tecnologias Utilizadas

| Área | Tecnologias e práticas |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, App Router |
| UI | Tailwind CSS, Framer Motion, Lucide, Recharts |
| Backend | Route Handlers, Server Actions, serviços de domínio em `src/lib` |
| Banco de dados | Supabase, PostgreSQL, Auth, Storage e migrations |
| IA & automações | Integrações preparadas para Anthropic/OpenAI, agentes, memória e revisão |
| Integrações | Pagamentos, webhooks, e-mail, push, mensageria, analytics e observabilidade |
| Qualidade | Vitest, Testing Library, Playwright, ESLint e GitHub Actions |
| Segurança | Sanitização de dados, variáveis de ambiente seguras e acesso server-only |

---

## 🔑 Principais Funcionalidades

- **Autenticação & controle de acesso:** gestão de usuários, papéis e áreas protegidas via Supabase.
- **Portal do paciente:** onboarding, visão diária, nutrição, treinos, progresso, recompensas, assinaturas e privacidade.
- **Portal profissional:** gestão de pacientes, cockpit de acompanhamento, aprovações, geração de planos, marketplace e ganhos.
- **Área administrativa:** dashboards internos, inteligência operacional, especialistas, clínicas, verificação, catálogos e métricas.
- **Marketplace:** descoberta pública de profissionais, páginas de perfil, planos, checkout, avaliações e compartilhamento.
- **Pagamentos & assinaturas:** lógica para checkout, provisionamento, split, repasses, PIX/boleto/cartão e webhooks.
- **Notificações:** fluxos de e-mail, push, lembretes, convites, onboarding e eventos de ciclo de vida.
- **Internacionalização:** textos organizados por idioma em `messages/`.

---

## 🤖 Funcionalidades de IA e Automação

A Apexy foi pensada para usar IA como suporte prático de produto, não apenas como chat genérico.

- Assistente nutricional/coach com contexto do paciente, histórico, memória e ações guiadas.
- Agentes para rascunhos de planos, reengajamento, campanhas, oportunidades e recaps semanais.
- Estruturas de conhecimento e recuperação semântica para contexto clínico e operacional.
- Assistentes de conteúdo para marketplace, receitas, treinos, mídia, capítulos e filas de revisão.
- Guardrails para falhas de billing, prompts sensíveis, ações que exigem aprovação e geração conservadora.
- Auditoria de execuções de agentes, aprovações, alterações de memória e saídas automatizadas.

---

## 🧱 Arquitetura

```txt
Browser / PWA
  -> Next.js App Router
  -> Server Components, Client Components e Server Actions
  -> Route Handlers para APIs, webhooks, crons e callbacks
  -> Supabase SSR client ou admin client server-only
  -> Serviços de domínio em src/lib
  -> Provedores externos: IA, pagamentos, e-mail, push, mensageria e analytics
```

Estrutura principal:

```txt
src/app/        Rotas, layouts, páginas, APIs, webhooks e crons
src/components/ Componentes compartilhados e componentes de domínio
src/lib/        Regras de negócio, IA, billing, integrações, segurança e testes
src/types/      Tipos TypeScript gerados e compartilhados
messages/       Textos internacionalizados da interface
supabase/       Migrations públicas para revisão da modelagem
tests/          Testes unitários, integração e e2e
docs/           Documentação segura de arquitetura, privacidade e auditoria
```

Documentação complementar:

- [Arquitetura](docs/ARCHITECTURE.md)
- [Segurança e Privacidade](docs/SECURITY_AND_PRIVACY.md)
- [Auditoria de Portfólio](docs/PORTFOLIO_AUDIT.md)

---

## 💻 Como Executar o Projeto Localmente

### 1. Clone o repositório

```bash
git clone https://github.com/jpguti01/apexy-portfolio.git
cd apexy-portfolio
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

Crie um arquivo `.env.local` na raiz do projeto:

```bash
cp .env.example .env.local
```

Variáveis mínimas para fluxos com Supabase:

```bash
NEXT_PUBLIC_SUPABASE_URL=sua_url_aqui
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_publica_aqui
SUPABASE_SERVICE_ROLE_KEY=sua_chave_server_only_aqui
```

As demais integrações são opcionais e estão documentadas como placeholders em `.env.example`.

### 4. Inicie o servidor de desenvolvimento

```bash
npm run dev
```

A aplicação ficará disponível em:

```txt
http://localhost:3000
```

---

## ✅ Verificação e Qualidade

Comandos úteis para revisar o projeto:

```bash
npm run typecheck
npm test
npm run check:migrations
```

Para testes end-to-end:

```bash
npm run test:e2e
```

Alguns testes e2e exigem um projeto Supabase configurado e variáveis de ambiente válidas.

---

## 🧪 Scripts Principais

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o ambiente de desenvolvimento |
| `npm run build` | Gera o build de produção |
| `npm run lint` | Executa análise com ESLint |
| `npm run typecheck` | Executa validação TypeScript |
| `npm test` | Executa a suíte Vitest |
| `npm run test:e2e` | Executa testes com Playwright |
| `npm run check:migrations` | Valida organização das migrations |

---

## 🛡️ Segurança & Privacidade

Esta versão passou por um processo de revisão técnica e sanitização antes da publicação.

Foram removidos ou substituídos:

- Arquivos `.env.local`, chaves reais, tokens, segredos de webhook e service-role keys.
- Histórico Git e remotes do projeto privado original.
- Documentos internos de estratégia, vendas, operação, recuperação e execução.
- Seeds e dados demo com aparência de dados pessoais.
- Avatares gerados, caches, builds, estados locais de ferramentas e artefatos grandes.

O objetivo é manter o valor técnico visível para avaliação profissional sem comprometer privacidade, segurança ou informações operacionais.

---

## 📌 Observações para Recrutadores

Este repositório é recomendado para avaliar:

- Capacidade de estruturar aplicações full-stack reais.
- Experiência com Next.js, TypeScript, Supabase e arquitetura de produto.
- Noções de segurança, privacidade, sanitização e publicação responsável.
- Integração de IA e automações em fluxos práticos de aplicação.
- Organização de testes, documentação, migrations e CI.

Esta versão não deve ser implantada em produção sem criação de novos serviços, rotação de segredos, configuração de webhooks e revisão de segurança específica para o ambiente.

---

## 👤 Autor

**João Pedro Gutierrez**

- GitHub: [jpguti01](https://github.com/jpguti01)
- LinkedIn: [joaogutierrez-ai](https://www.linkedin.com/in/joaogutierrez-ai)

---

## 📄 Licença

Código disponibilizado para avaliação de portfólio. Consulte [LICENSE](LICENSE).
