export interface AdminChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  actions?: string[];
  pendingActions?: PendingAction[];
  checkpoint?: unknown;
  checkpointSig?: string;
  pendingResolved?: boolean;
  createdAt: string;
}

export interface PendingAction {
  id: string;
  tool: string;
  tool_label: string;
  input: Record<string, unknown>;
  summary: string;
}

export interface UseAdminChatReturn {
  messages: AdminChatMessage[];
  pending: boolean;
  approving: boolean;
  error: string | null;
  send: (text: string) => Promise<void>;
  approveAll: (messageId: string) => Promise<void>;
  discardAll: (messageId: string) => Promise<void>;
  clear: () => void;
}
