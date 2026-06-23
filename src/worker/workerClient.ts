import type { Model, RunResult } from '../core/types';
import type { WorkerRequest, WorkerResponse } from './simulation.worker';

export interface RunOptions {
  bins?: number;
  convergencePoints?: number;
}

export function runInWorker(model: Model, opts: RunOptions = {}): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./simulation.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (e: MessageEvent) => {
      const data = e.data as WorkerResponse;
      if (data.type === 'result') resolve(data.result);
      else reject(new Error(data.message));
      worker.terminate();
    };
    worker.onerror = (e) => {
      reject(new Error(e.message || 'Worker error'));
      worker.terminate();
    };
    const request: WorkerRequest = {
      model,
      bins: opts.bins ?? 40,
      convergencePoints: opts.convergencePoints ?? 150,
    };
    worker.postMessage(request);
  });
}
