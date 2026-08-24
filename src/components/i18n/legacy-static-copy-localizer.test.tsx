import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LegacyStaticCopyLocalizer } from "./legacy-static-copy-localizer";

describe("LegacyStaticCopyLocalizer", () => {
  it.each([
    ["en", "New conversation"],
    ["es", "Nueva conversación"],
    ["fr", "Nouvelle conversation"],
    ["de", "Neue Unterhaltung"],
    ["zh-CN", "新对话"],
  ] as const)("translates static copy to %s", async (locale, expected) => {
    render(
      <>
        <span>Nova conversa</span>
        <LegacyStaticCopyLocalizer locale={locale} />
      </>,
    );

    await waitFor(() => expect(screen.getByText(expected)).toBeInTheDocument());
  });

  it("translates dynamic patient counts", async () => {
    render(
      <>
        <span>6 pacientes vinculados a você</span>
        <LegacyStaticCopyLocalizer locale="es" />
      </>,
    );

    await waitFor(() => expect(screen.getByText("6 pacientes vinculados a ti")).toBeInTheDocument());
  });

  it("translates attributes updated after mount", async () => {
    const { rerender } = render(
      <>
        <button aria-label="Nova conversa">+</button>
        <LegacyStaticCopyLocalizer locale="de" />
      </>,
    );

    await waitFor(() => expect(screen.getByLabelText("Neue Unterhaltung")).toBeInTheDocument());
    rerender(
      <>
        <button aria-label="Fechar">+</button>
        <LegacyStaticCopyLocalizer locale="de" />
      </>,
    );
    await waitFor(() => expect(screen.getByLabelText("Schließen")).toBeInTheDocument());
  });

  it("translates text inserted after mount", async () => {
    const { rerender } = render(
      <>
        <span>Loading</span>
        <LegacyStaticCopyLocalizer locale="fr" />
      </>,
    );

    rerender(
      <>
        <span>Missões da semana</span>
        <LegacyStaticCopyLocalizer locale="fr" />
      </>,
    );
    await waitFor(() => expect(screen.getByText("Missions de la semaine")).toBeInTheDocument());
  });

  it("switches between locales without translating an already translated value", async () => {
    const view = (locale: string) => (
      <>
        <span>Nova conversa</span>
        <div><input placeholder="Buscar conversa..." /></div>
        <LegacyStaticCopyLocalizer locale={locale} />
      </>
    );
    const { rerender } = render(view("es"));

    await waitFor(() => expect(screen.getByText("Nueva conversación")).toBeInTheDocument());
    expect(screen.getByPlaceholderText("Buscar conversaciones...")).toBeInTheDocument();

    rerender(view("de"));
    await waitFor(() => expect(screen.getByText("Neue Unterhaltung")).toBeInTheDocument());
    expect(screen.getByPlaceholderText("Unterhaltungen suchen...")).toBeInTheDocument();

    rerender(view("pt-BR"));
    await waitFor(() => expect(screen.getByText("Nova conversa")).toBeInTheDocument());
    expect(screen.getByPlaceholderText("Buscar conversa...")).toBeInTheDocument();
  });
});
