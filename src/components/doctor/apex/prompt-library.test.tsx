import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PromptLibrary } from "./prompt-library";

const mocks = vi.hoisted(() => ({ locale: "es" }));

vi.mock("next-intl", () => ({
  useLocale: () => mocks.locale,
}));

describe("PromptLibrary localization", () => {
  it.each([
    ["en", "Calculate energy needs"],
    ["es", "Calcular necesidades energéticas"],
    ["fr", "Calculer les besoins énergétiques"],
    ["de", "Energiebedarf berechnen"],
    ["zh-CN", "计算能量需求"],
  ] as const)("renders prompt labels in %s", (locale, label) => {
    mocks.locale = locale;
    render(<PromptLibrary entityType="patient" onSelect={vi.fn()} />);
    expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
  });

  it("shows localized text while preserving the detailed clinical prompt", () => {
    mocks.locale = "es";
    const onSelect = vi.fn();
    render(<PromptLibrary entityType="patient" onSelect={onSelect} />);

    fireEvent.click(screen.getByRole("button", { name: "Calcular necesidades energéticas" }));

    expect(onSelect).toHaveBeenCalledWith(
      expect.stringContaining("Ayúdame con: Calcular necesidades energéticas"),
      expect.stringContaining("Mifflin-St Jeor"),
    );
  });
});
