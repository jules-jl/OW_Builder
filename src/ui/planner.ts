import type { GameData } from "../engine/data";
import type { Plan, PlanInput } from "../engine/plan";

export type WorkerRequest = { type: "init"; data: GameData } | { type: "plan"; id: number; input: PlanInput };
export type WorkerResponse = { id: number; ok: true; plan: Plan } | { id: number; ok: false; error: string };

/**
 * Talks to the engine worker. Only the latest request matters: answers to
 * older ones are ignored, so typing fast never shows an outdated plan.
 */
export class Planner {
  private readonly worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  private lastId = 0;
  private pending = new Map<number, (r: WorkerResponse) => void>();

  constructor(data: GameData) {
    this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const resolve = this.pending.get(event.data.id);
      this.pending.delete(event.data.id);
      resolve?.(event.data);
    };
    this.worker.postMessage({ type: "init", data } satisfies WorkerRequest);
  }

  /** Resolves with the plan, or null when a newer request was made meanwhile. */
  plan(input: PlanInput): Promise<WorkerResponse | null> {
    const id = ++this.lastId;
    return new Promise((resolve) => {
      this.pending.set(id, (response) => resolve(id === this.lastId ? response : null));
      this.worker.postMessage({ type: "plan", id, input } satisfies WorkerRequest);
    });
  }
}
