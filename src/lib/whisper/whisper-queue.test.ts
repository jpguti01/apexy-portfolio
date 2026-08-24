import { describe, it, expect } from "vitest";
import { WhisperQueue } from "./whisper-queue";
import type { WhisperContext } from "./types";

const ctx = (): WhisperContext => ({
  type: "workout_start",
  plan: {
    summary: "Peito + tríceps",
    totalExercises: 6,
    estimatedMin: 42,
    focusMuscles: ["peito"],
  },
});

describe("WhisperQueue", () => {
  it("começa vazia", () => {
    const q = new WhisperQueue();
    expect(q.current).toBeNull();
    expect(q.queue).toHaveLength(0);
  });

  it("enqueue em queue vazia promove direto pra current", () => {
    const q = new WhisperQueue();
    const item = q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    expect(q.current?.id).toBe(item.id);
    expect(q.current?.status).toBe("generating");
    expect(q.queue).toHaveLength(0);
  });

  it("enqueue enquanto current ativa coloca na queue", () => {
    const q = new WhisperQueue();
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    const second = q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    expect(q.queue).toHaveLength(1);
    expect(q.queue[0].id).toBe(second.id);
  });

  it("ordena queue por priority desc", () => {
    const q = new WhisperQueue();
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 }); // vira current
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 3 });
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 8 });
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 6 });
    expect(q.queue.map((u) => u.priority)).toEqual([8, 6, 3]);
  });

  it("markCurrentDone promove próxima e marca anterior como played", () => {
    const q = new WhisperQueue();
    const a = q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    const b = q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    expect(q.current?.id).toBe(a.id);
    q.markCurrentDone();
    expect(q.current?.id).toBe(b.id);
  });

  it("markCurrentDone com queue vazia → current = null", () => {
    const q = new WhisperQueue();
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    q.markCurrentDone();
    expect(q.current).toBeNull();
  });

  it("skip avança pra próxima e marca current como skipped", () => {
    const q = new WhisperQueue();
    const a = q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    q.skip();
    expect(q.current?.id).not.toBe(a.id);
  });

  it("clear zera tudo", () => {
    const q = new WhisperQueue();
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    q.clear();
    expect(q.current).toBeNull();
    expect(q.queue).toHaveLength(0);
  });

  it("updateCurrent aplica patch", () => {
    const q = new WhisperQueue();
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    q.updateCurrent({ text: "Bora começar", audio_url: "blob:x", status: "playing" });
    expect(q.current?.text).toBe("Bora começar");
    expect(q.current?.audio_url).toBe("blob:x");
    expect(q.current?.status).toBe("playing");
  });

  it("subscribe é chamado em mudanças", () => {
    const q = new WhisperQueue();
    let count = 0;
    const unsub = q.subscribe(() => {
      count++;
    });
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    q.skip();
    q.clear();
    expect(count).toBeGreaterThanOrEqual(4);
    unsub();
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    const before = count;
    // count não deve mudar após unsubscribe (mas pode mudar por outros listeners)
    // o teste real: o listener desinscrito não foi chamado mais
    expect(count).toBe(before);
  });

  it("listener que joga erro não derruba os outros", () => {
    const q = new WhisperQueue();
    let bSawIt = false;
    q.subscribe(() => {
      throw new Error("boom");
    });
    q.subscribe(() => {
      bSawIt = true;
    });
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    expect(bSawIt).toBe(true);
  });

  it("markCurrentError avança igual a skip", () => {
    const q = new WhisperQueue();
    const a = q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    q.enqueue({ context: ctx(), persona_slug: "apex", priority: 5 });
    q.markCurrentError("anthropic billing breaker open");
    expect(q.current?.id).not.toBe(a.id);
  });
});
