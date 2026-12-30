import {
  applyColorTransfer,
  applyEnhancer,
  applyLanczosUpscale,
  applyNightEnhancement,
  applyPortraitEnhancement,
  type ColorTransferParams,
  type EnhancerParams,
  type NightParams,
  type PortraitParams,
  type UpscalerParams,
} from '../features/photo/imageAlgorithms';

export type WorkerRequest =
  | { id: number; op: 'enhancer'; width: number; height: number; pixels: ArrayBuffer; params: EnhancerParams }
  | { id: number; op: 'upscaler'; width: number; height: number; pixels: ArrayBuffer; params: UpscalerParams }
  | { id: number; op: 'night'; width: number; height: number; pixels: ArrayBuffer; params: NightParams }
  | { id: number; op: 'portrait'; width: number; height: number; pixels: ArrayBuffer; params: PortraitParams }
  | {
      id: number;
      op: 'color';
      width: number;
      height: number;
      pixels: ArrayBuffer;
      refPixels: ArrayBuffer;
      params: ColorTransferParams;
    };

export type WorkerResponse =
  | { id: number; ok: true; width: number; height: number; pixels: ArrayBuffer }
  | { id: number; ok: false; error: string };

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  try {
    const src = new Uint8ClampedArray(msg.pixels);
    let outData: Uint8ClampedArray;
    let outW = msg.width;
    let outH = msg.height;

    switch (msg.op) {
      case 'enhancer':
        outData = applyEnhancer(src, msg.width, msg.height, msg.params);
        break;
      case 'upscaler': {
        const res = applyLanczosUpscale(src, msg.width, msg.height, msg.params);
        outData = res.data;
        outW = res.width;
        outH = res.height;
        break;
      }
      case 'night':
        outData = applyNightEnhancement(src, msg.width, msg.height, msg.params);
        break;
      case 'portrait':
        outData = applyPortraitEnhancement(src, msg.width, msg.height, msg.params);
        break;
      case 'color': {
        const ref = new Uint8ClampedArray(msg.refPixels);
        outData = applyColorTransfer(src, ref, msg.params);
        break;
      }
      default:
        throw new Error('Unknown image worker operation.');
    }

    const buf = outData.buffer.slice(outData.byteOffset, outData.byteOffset + outData.byteLength) as ArrayBuffer;
    const response: WorkerResponse = { id: msg.id, ok: true, width: outW, height: outH, pixels: buf };
    (self as unknown as Worker).postMessage(response, [buf]);
  } catch (err) {
    const response: WorkerResponse = {
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : 'Image processing failed.',
    };
    (self as unknown as Worker).postMessage(response);
  }
};
