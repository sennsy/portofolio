import { useCallback, useEffect, useRef } from 'react';
import type { WorkerRequest, WorkerResponse } from '../../workers/imageWorker';

type WithoutId<T> = T extends { id: number } ? Omit<T, 'id'> : never;

export function useImageWorker() {
  const workerRef = useRef<Worker | null>(null);
  const seqRef = useRef(1);
  const pendingRef = useRef(
    new Map<number, { resolve: (res: { width: number; height: number; data: Uint8ClampedArray }) => void; reject: (err: Error) => void }>(),
  );

  useEffect(() => {
    const worker = new Worker(new URL('../../workers/imageWorker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      const entry = pendingRef.current.get(msg.id);
      if (!entry) return;
      pendingRef.current.delete(msg.id);
      if (msg.ok) {
        entry.resolve({
          width: msg.width,
          height: msg.height,
          data: new Uint8ClampedArray(msg.pixels),
        });
      } else {
        entry.reject(new Error(msg.error));
      }
    };
    worker.onerror = (err) => {
      const message = err.message || 'Image worker crashed.';
      for (const entry of pendingRef.current.values()) {
        entry.reject(new Error(message));
      }
      pendingRef.current.clear();
    };
    workerRef.current = worker;
    return () => {
      worker.terminate();
      workerRef.current = null;
      pendingRef.current.clear();
    };
  }, []);

  const run = useCallback(
    (payload: WithoutId<WorkerRequest>, transfers: Transferable[]) =>
      new Promise<{ width: number; height: number; data: Uint8ClampedArray }>((resolve, reject) => {
        const worker = workerRef.current;
        if (!worker) {
          reject(new Error('Worker not initialized.'));
          return;
        }
        const id = seqRef.current++;
        pendingRef.current.set(id, { resolve, reject });
        worker.postMessage({ ...payload, id }, transfers);
      }),
    [],
  );

  return { run };
}
