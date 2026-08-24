import type Anthropic from "@anthropic-ai/sdk";
import { CLINICAL_TOOLS } from "./clinical";
import { CRM_TOOLS } from "./crm";
import { FINANCIAL_TOOLS } from "./financial";
import { AUTOFILL_TOOLS } from "./autofill";
import { CONTENT_TOOLS } from "./content";
import { DISCOVERY_TOOLS } from "./discovery";
import { MEMORY_TOOLS } from "./memory";
import { ADMIN_TOOLS } from "./admin";
import type { ApexTool } from "./types";
import type { ToolScope } from "./types";
import type { ApexUserContext } from "../types";

const ALL_TOOLS: ApexTool[] = [
  ...CLINICAL_TOOLS,
  ...CRM_TOOLS,
  ...FINANCIAL_TOOLS,
  ...AUTOFILL_TOOLS,
  ...CONTENT_TOOLS,
  ...DISCOVERY_TOOLS,
  ...MEMORY_TOOLS,
  ...ADMIN_TOOLS,
];

/**
 * Filtra tools por role + ownership do usuário atual.
 * - Tools com ownership='global' são visíveis só pra admin
 * - Tools com ownership='own' são visíveis pra qualquer role permitido
 *   (filtros de posse acontecem dentro de cada execute)
 */
export function getToolsForUser(user: ApexUserContext): ApexTool[] {
  return ALL_TOOLS.filter((t) =>
    t.meta.allowedRoles.includes(user.role) &&
    (t.meta.ownership === "global" ? user.role === "admin" : true)
  );
}

/**
 * Reduz o catálogo enviado ao modelo quando a interface já conhece o domínio.
 * Menos schemas diminuem tokens de entrada e tempo até o primeiro token sem
 * esconder ferramentas dentro do modo selecionado.
 */
export function getToolsForScope(
  user: ApexUserContext,
  scope: ToolScope | null,
): ApexTool[] {
  const allowed = getToolsForUser(user);
  if (!scope) return allowed;

  return allowed.filter(
    (tool) =>
      tool.meta.scope === scope ||
      tool.meta.scope === "general" ||
      (scope === "clinical" && tool.meta.scope === "content"),
  );
}

export function findToolByName(name: string): ApexTool | undefined {
  return ALL_TOOLS.find((t) => t.definition.name === name);
}

/** Set computado uma vez no module load — usado pra decidir gate de pending vs auto. */
export const APPROVAL_TOOL_NAMES: ReadonlySet<string> = new Set(
  ALL_TOOLS.filter((t) => t.meta.gate === "approval").map((t) => t.definition.name),
);

/** Helper pra extrair só as `definition` pra Anthropic SDK */
export function getToolDefinitions(tools: ApexTool[]): Anthropic.Tool[] {
  return tools.map((t) => t.definition);
}
