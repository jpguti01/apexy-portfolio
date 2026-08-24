import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConversationSidebar } from "./conversation-sidebar";
import type { Conversation } from "@/lib/apex/conversations-store";

vi.mock("next-intl", () => ({
  useLocale: () => "pt-BR",
}));

function conversation(partial: Partial<Conversation>): Conversation {
  const now = Date.now();
  return {
    id: "conv-1",
    title: "Nova conversa",
    mode: null,
    entityRef: null,
    entityLabel: null,
    messages: [],
    createdAt: now,
    updatedAt: now,
    archived: false,
    ...partial,
  };
}

const noop = vi.fn();

describe("ConversationSidebar", () => {
  it("uses patient photo and live patient label in the conversation list", () => {
    render(
      <ConversationSidebar
        conversations={[
          conversation({
            id: "patient-thread",
            mode: "patient",
            entityRef: { type: "patient", id: "patient-1" },
            entityLabel: "Nome antigo",
          }),
        ]}
        entityVisuals={{
          "patient:patient-1": {
            label: "Ana Carolina Pereira",
            avatarUrl: "https://cdn.apexy.app/ana.jpg",
          },
        }}
        activeId="patient-thread"
        onSelect={noop}
        onNew={noop}
        onArchive={noop}
        onUnarchive={noop}
        onDelete={noop}
        onRename={noop}
      />,
    );

    const row = screen.getByText("Ana Carolina Pereira").closest("button");
    if (!row) throw new Error("Expected patient conversation row to render");
    expect(within(row).getByRole("img", { name: "Ana Carolina Pereira" })).toHaveAttribute(
      "src",
      "https://cdn.apexy.app/ana.jpg",
    );
    expect(within(row).getByText("Ana Carolina Pereira")).toBeInTheDocument();
    expect(screen.queryByText("Nome antigo")).not.toBeInTheDocument();
  });

  it("shows an Apex marker when the conversation has no patient selected", () => {
    render(
      <ConversationSidebar
        conversations={[conversation({ id: "free-thread" })]}
        activeId="free-thread"
        onSelect={noop}
        onNew={noop}
        onArchive={noop}
        onUnarchive={noop}
        onDelete={noop}
        onRename={noop}
      />,
    );

    const row = screen
      .getAllByRole("button", { name: /nova conversa/i })
      .find((button) => within(button).queryByRole("img", { name: "Apex" }));

    expect(row).toBeDefined();
  });
});
