"use client";

import { useState, useEffect } from "react";
import { AdminChatModal } from "./admin-chat-modal";

export function AdminChatShortcut() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const isMac =
        typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform);
      const isMod = isMac ? e.metaKey : e.ctrlKey;
      if (isMod && e.key.toLowerCase() === "j") {
        // Não interfere se foco tá num input que aceita Ctrl+J nativo (raro)
        e.preventDefault();
        setOpen((p) => !p);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return <AdminChatModal open={open} onClose={() => setOpen(false)} />;
}
