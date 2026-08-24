export type ContextEntityType = "patient" | "lead" | "payment";

export interface ContextRef {
  type: ContextEntityType;
  id: string;
}
