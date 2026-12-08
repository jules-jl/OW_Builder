/// <reference lib="webworker" />
/** Runs the engine off the main thread: a plan with several styles takes a few seconds. */
import { type Indexed, indexData } from "../engine/data";
import { planMatch } from "../engine/plan";
import type { WorkerRequest, WorkerResponse } from "./planner";

declare const self: DedicatedWorkerGlobalScope;

let data: Indexed | null = null;

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const message = event.data;
  if (message.type === "init") {
    data = indexData(message.data);
    return;
  }
  let response: WorkerResponse;
  try {
    if (!data) throw new Error("Données non chargées");
    response = { id: message.id, ok: true, plan: planMatch(data, message.input) };
  } catch (e) {
    response = { id: message.id, ok: false, error: e instanceof Error ? e.message : String(e) };
  }
  self.postMessage(response);
};
