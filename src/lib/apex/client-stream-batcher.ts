export interface TextDeltaBatcher {
  push(text: string): void;
  flush(): void;
  cancel(): void;
}

export function createTextDeltaBatcher(
  onFlush: (text: string) => void,
  intervalMs = 32,
): TextDeltaBatcher {
  let pending = "";
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (!pending) return;
    const text = pending;
    pending = "";
    onFlush(text);
  };

  return {
    push(text) {
      if (!text) return;
      pending += text;
      if (!timer) timer = setTimeout(flush, intervalMs);
    },
    flush,
    cancel() {
      if (timer) clearTimeout(timer);
      timer = null;
      pending = "";
    },
  };
}
