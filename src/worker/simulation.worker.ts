import type { Model, RunResult } from '../core/types';
import { computeRunResult } from '../core/runResult';

export interface WorkerRequest {
  model: Model;
  bins: number;
  convergencePoints: number;
}

export type WorkerResponse =
  | { type: 'result'; result: RunResult }
  | { type: 'error'; message: string };

// Type the handler param as the base MessageEvent and narrow e.data ourselves;
// typing it as MessageEvent<WorkerRequest> trips strictFunctionTypes on the
// contravariant onmessage slot.
self.onmessage = (e: MessageEvent) => {
  const { model, bins, convergencePoints } = e.data as WorkerRequest;
  try {
    const result = computeRunResult(model, { bins, convergencePoints });
    const response: WorkerResponse = { type: 'result', result };
    (self as unknown as Worker).postMessage(response);
  } catch (err) {
    const response: WorkerResponse = {
      type: 'error',
      message: err instanceof Error ? err.message : 'Simulation failed',
    };
    (self as unknown as Worker).postMessage(response);
  }
};
