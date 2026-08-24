import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApexChat } from "./apex-chat";

const mocks = vi.hoisted(() => ({ locale: "es" }));

vi.mock("next-intl", () => ({
  useLocale: () => mocks.locale,
  useTranslations: (namespace?: string) => {
    const translate = ((key: string) => namespace ? `${namespace}.${key}` : key) as
      ((key: string) => string) & { has: () => boolean };
    translate.has = () => true;
    return translate;
  },
}));

describe("ApexChat localization", () => {
  beforeEach(() => {
    mocks.locale = "es";
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("renders the complete empty state in Spanish", async () => {
    render(<ApexChat patients={[]} />);

    await waitFor(() => expect(screen.getByText("Apex está escuchando.")).toBeInTheDocument());
    expect(screen.getByText("Pega los datos del paciente o elige un atajo.")).toBeInTheDocument();
    expect(screen.getByText("Cada acción se revisa antes de guardarla.")).toBeInTheDocument();
    expect(screen.getByText("Empieza con un prompt rápido")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Calcular necesidades energéticas" })).toBeInTheDocument();
    expect(screen.getByText("Contexto cargado")).toBeInTheDocument();
    expect(screen.getByText("Herramientas disponibles")).toBeInTheDocument();
    expect(screen.getByText("Registro de auditoría · hoy")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Pega un plan nutricional/)).toBeInTheDocument();
    expect(screen.getByText("Enter para enviar · Shift+Enter para una nueva línea")).toBeInTheDocument();
    expect(screen.getByText("Nueva conversación")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Buscar conversaciones...")).toBeInTheDocument();
  });

  it.each([
    ["pt-BR", "Apex tá ouvindo.", "Contexto carregado", "Nova conversa"],
    ["en", "Apex is listening.", "Loaded context", "New conversation"],
    ["es", "Apex está escuchando.", "Contexto cargado", "Nueva conversación"],
    ["fr", "Apex vous écoute.", "Contexte chargé", "Nouvelle conversation"],
    ["de", "Apex hört zu.", "Geladener Kontext", "Neue Unterhaltung"],
    ["zh-CN", "Apex 正在聆听。", "已加载上下文", "新对话"],
  ] as const)("renders the Apex shell in %s", async (locale, listening, context, newConversation) => {
    mocks.locale = locale;
    render(<ApexChat patients={[]} />);

    await waitFor(() => expect(screen.getByText(listening)).toBeInTheDocument());
    expect(screen.getByText(context)).toBeInTheDocument();
    expect(screen.getByText(newConversation)).toBeInTheDocument();
  });
});
