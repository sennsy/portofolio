export interface EnhancerParams {
  strength: number; // 0..100 master blend
  exposure: number; // -100..100
  contrast: number; // -100..100
  clarity: number; // 0..100
  sharpness: number; // 0..100
  denoise: number; // 0..100
  warmth: number; // -100..100
  saturation: number; // -100..100
}

export interface UpscalerParams {
  scale: 2 | 4;
  detail: number; // 0..100
  reduceArtifacts: number; // 0..100
}

export interface NightParams {
  intensity: number; // 0..100
  exposure: number; // 0..100
  shadowRecovery: number; // 0..100
  highlightPreserve: number; // 0..100
  denoise: number; // 0..100
  colorBalance: number; // -100..100 (cool to warm)
  detail: number; // 0..100
}

export interface PortraitParams {
  strength: number; // 0..100
  skinSmoothing: number; // 0..100
  lighting: number; // -50..100
  detail: number; // 0..100
  denoise: number; // 0..100
  warmth: number; // -50..50
  faces?: Array<{ x: number; y: number; width: number; height: number }>;
}

export interface ColorTransferParams {
  intensity: number; // 0..100
  preserveLuma: number; // 0..100
}

export interface ImageStats {
  exposure: number; // 0..100 mean luma
  contrast: number; // std dev luma
  saturation: number; // 0..100 avg sat
  temperature: number; // -100..100 (cool..warm)
  shadows: number; // % pixels < 64
  highlights: number; // % pixels > 192
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lumaAt(data: Uint8ClampedArray, idx: number): number {
  return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
}

// Fast separable box blur returning a fresh Float32Array (RGB only, packed w*h*3)
function boxBlurRGB(src: Uint8ClampedArray, w: number, h: number, radius: number): Float32Array {
  const r = Math.max(1, Math.round(radius));
  const tmp = new Float32Array(w * h * 3);
  const out = new Float32Array(w * h * 3);
  const inv = 1 / (2 * r + 1);

  for (let y = 0; y < h; y++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    const rowOff = y * w;
    for (let k = -r; k <= r; k++) {
      const cx = clamp(k, 0, w - 1);
      const si = (rowOff + cx) * 4;
      sr += src[si];
      sg += src[si + 1];
      sb += src[si + 2];
    }
    for (let x = 0; x < w; x++) {
      const di = (rowOff + x) * 3;
      tmp[di] = sr * inv;
      tmp[di + 1] = sg * inv;
      tmp[di + 2] = sb * inv;

      const xAdd = clamp(x + r + 1, 0, w - 1);
      const xSub = clamp(x - r, 0, w - 1);
      const iAdd = (rowOff + xAdd) * 4;
      const iSub = (rowOff + xSub) * 4;
      sr += src[iAdd] - src[iSub];
      sg += src[iAdd + 1] - src[iSub + 1];
      sb += src[iAdd + 2] - src[iSub + 2];
    }
  }

  for (let x = 0; x < w; x++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    for (let k = -r; k <= r; k++) {
      const cy = clamp(k, 0, h - 1);
      const ti = (cy * w + x) * 3;
      sr += tmp[ti];
      sg += tmp[ti + 1];
      sb += tmp[ti + 2];
    }
    for (let y = 0; y < h; y++) {
      const di = (y * w + x) * 3;
      out[di] = sr * inv;
      out[di + 1] = sg * inv;
      out[di + 2] = sb * inv;

      const yAdd = clamp(y + r + 1, 0, h - 1);
      const ySub = clamp(y - r, 0, h - 1);
      const iAdd = (yAdd * w + x) * 3;
      const iSub = (ySub * w + x) * 3;
      sr += tmp[iAdd] - tmp[iSub];
      sg += tmp[iAdd + 1] - tmp[iSub + 1];
      sb += tmp[iAdd + 2] - tmp[iSub + 2];
    }
  }

  return out;
}

// Edge-preserving bilateral filter (fast 5x5 approximation)
function bilateralDenoise(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  amount: number, // 0..1
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  const sigmaColor = 14 + amount * 48;
  const invColor2 = 1 / (2 * sigmaColor * sigmaColor);
  const radius = amount > 0.55 ? 2 : 1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ci = (y * w + x) * 4;
      const cr = src[ci];
      const cg = src[ci + 1];
      const cb = src[ci + 2];
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sw = 0;

      for (let dy = -radius; dy <= radius; dy++) {
        const ny = clamp(y + dy, 0, h - 1);
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = clamp(x + dx, 0, w - 1);
          const ni = (ny * w + nx) * 4;
          const dr = src[ni] - cr;
          const dg = src[ni + 1] - cg;
          const db = src[ni + 2] - cb;
          const d2 = dr * dr + dg * dg + db * db;
          const wt = Math.exp(-d2 * invColor2);
          sr += src[ni] * wt;
          sg += src[ni + 1] * wt;
          sb += src[ni + 2] * wt;
          sw += wt;
        }
      }

      out[ci] = cr + (sr / sw - cr) * amount;
      out[ci + 1] = cg + (sg / sw - cg) * amount;
      out[ci + 2] = cb + (sb / sw - cb) * amount;
      out[ci + 3] = src[ci + 3];
    }
  }
  return out;
}

export function applyEnhancer(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  params: EnhancerParams,
): Uint8ClampedArray {
  const master = clamp(params.strength / 100, 0, 1);
  if (master === 0) return new Uint8ClampedArray(src);

  let working =
    params.denoise > 1
      ? bilateralDenoise(src, w, h, clamp(params.denoise / 100, 0, 1))
      : new Uint8ClampedArray(src);

  const blurFine = params.sharpness > 1 ? boxBlurRGB(working, w, h, 1) : null;
  const blurClarity = params.clarity > 1 ? boxBlurRGB(working, w, h, 6) : null;

  const expMul = Math.pow(2, (params.exposure / 100) * 1.4);
  const contrastAmt = params.contrast / 100;
  const satMul = 1 + params.saturation / 100;
  const warmShift = (params.warmth / 100) * 28;
  const sharpAmt = (params.sharpness / 100) * 1.65;
  const clarityAmt = (params.clarity / 100) * 0.65;

  const out = new Uint8ClampedArray(src.length);

  for (let i = 0, p = 0; i < working.length; i += 4, p += 3) {
    let r = working[i];
    let g = working[i + 1];
    let b = working[i + 2];

    if (blurFine) {
      r += (r - blurFine[p]) * sharpAmt;
      g += (g - blurFine[p + 1]) * sharpAmt;
      b += (b - blurFine[p + 2]) * sharpAmt;
    }

    if (blurClarity) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const midWeight = 1 - Math.abs(lum / 127.5 - 1);
      const amt = clarityAmt * (0.35 + 0.65 * midWeight);
      r += (r - blurClarity[p]) * amt;
      g += (g - blurClarity[p + 1]) * amt;
      b += (b - blurClarity[p + 2]) * amt;
    }

    r *= expMul;
    g *= expMul;
    b *= expMul;

    if (contrastAmt !== 0) {
      const factor = 1 + contrastAmt * 0.85;
      r = (r - 128) * factor + 128;
      g = (g - 128) * factor + 128;
      b = (b - 128) * factor + 128;
    }

    if (warmShift !== 0) {
      r += warmShift;
      b -= warmShift * 0.9;
    }

    if (satMul !== 1) {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      r = gray + (r - gray) * satMul;
      g = gray + (g - gray) * satMul;
      b = gray + (b - gray) * satMul;
    }

    out[i] = clamp255(src[i] + (clamp255(r) - src[i]) * master);
    out[i + 1] = clamp255(src[i + 1] + (clamp255(g) - src[i + 1]) * master);
    out[i + 2] = clamp255(src[i + 2] + (clamp255(b) - src[i + 2]) * master);
    out[i + 3] = src[i + 3];
  }

  return out;
}

// Lanczos-3 kernel for genuine deterministic resampling
function sinc(x: number): number {
  if (x === 0) return 1;
  const px = Math.PI * x;
  return Math.sin(px) / px;
}

function lanczos3(x: number): number {
  const ax = Math.abs(x);
  if (ax >= 3) return 0;
  return sinc(x) * sinc(x / 3);
}

export function applyLanczosUpscale(
  src: Uint8ClampedArray,
  sw: number,
  sh: number,
  params: UpscalerParams,
): { data: Uint8ClampedArray; width: number; height: number } {
  const cleanSrc =
    params.reduceArtifacts > 1
      ? bilateralDenoise(src, sw, sh, clamp((params.reduceArtifacts / 100) * 0.65, 0, 0.7))
      : src;

  const dw = sw * params.scale;
  const dh = sh * params.scale;
  const ratioX = sw / dw;
  const ratioY = sh / dh;

  // Horizontal pass
  const tmp = new Float32Array(dw * sh * 4);
  for (let x = 0; x < dw; x++) {
    const center = (x + 0.5) * ratioX - 0.5;
    const start = Math.floor(center) - 2;
    const weights: number[] = [];
    let wSum = 0;
    for (let k = 0; k < 6; k++) {
      const wt = lanczos3(center - (start + k));
      weights.push(wt);
      wSum += wt;
    }
    const invW = wSum !== 0 ? 1 / wSum : 1;

    for (let y = 0; y < sh; y++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let k = 0; k < 6; k++) {
        const sx = clamp(start + k, 0, sw - 1);
        const si = (y * sw + sx) * 4;
        const wt = weights[k] * invW;
        r += cleanSrc[si] * wt;
        g += cleanSrc[si + 1] * wt;
        b += cleanSrc[si + 2] * wt;
        a += cleanSrc[si + 3] * wt;
      }
      const ti = (y * dw + x) * 4;
      tmp[ti] = r;
      tmp[ti + 1] = g;
      tmp[ti + 2] = b;
      tmp[ti + 3] = a;
    }
  }

  // Vertical pass
  const out = new Uint8ClampedArray(dw * dh * 4);
  for (let y = 0; y < dh; y++) {
    const center = (y + 0.5) * ratioY - 0.5;
    const start = Math.floor(center) - 2;
    const weights: number[] = [];
    let wSum = 0;
    for (let k = 0; k < 6; k++) {
      const wt = lanczos3(center - (start + k));
      weights.push(wt);
      wSum += wt;
    }
    const invW = wSum !== 0 ? 1 / wSum : 1;

    for (let x = 0; x < dw; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let k = 0; k < 6; k++) {
        const sy = clamp(start + k, 0, sh - 1);
        const ti = (sy * dw + x) * 4;
        const wt = weights[k] * invW;
        r += tmp[ti] * wt;
        g += tmp[ti + 1] * wt;
        b += tmp[ti + 2] * wt;
        a += tmp[ti + 3] * wt;
      }
      const di = (y * dw + x) * 4;
      out[di] = clamp255(r);
      out[di + 1] = clamp255(g);
      out[di + 2] = clamp255(b);
      out[di + 3] = clamp255(a);
    }
  }

  if (params.detail > 1) {
    const blur = boxBlurRGB(out, dw, dh, 1);
    const amt = (params.detail / 100) * 1.15;
    for (let i = 0, p = 0; i < out.length; i += 4, p += 3) {
      out[i] = clamp255(out[i] + (out[i] - blur[p]) * amt);
      out[i + 1] = clamp255(out[i + 1] + (out[i + 1] - blur[p + 1]) * amt);
      out[i + 2] = clamp255(out[i + 2] + (out[i + 2] - blur[p + 2]) * amt);
    }
  }

  return { data: out, width: dw, height: dh };
}

export function applyNightEnhancement(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  params: NightParams,
): Uint8ClampedArray {
  const master = clamp(params.intensity / 100, 0, 1);
  if (master === 0) return new Uint8ClampedArray(src);

  const denoised =
    params.denoise > 1
      ? bilateralDenoise(src, w, h, clamp((params.denoise / 100) * 0.9, 0, 0.95))
      : new Uint8ClampedArray(src);

  const blurFine = params.detail > 1 ? boxBlurRGB(denoised, w, h, 1) : null;
  const gamma = 1 / (1 + (params.exposure / 100) * 1.15);
  const shadowLift = (params.shadowRecovery / 100) * 1.15;
  const hlKeep = (params.highlightPreserve / 100) * 0.65;
  const wbShift = (params.colorBalance / 100) * 24;
  const detailAmt = (params.detail / 100) * 1.1;

  const out = new Uint8ClampedArray(src.length);

  for (let i = 0, p = 0; i < denoised.length; i += 4, p += 3) {
    let r = denoised[i] / 255;
    let g = denoised[i + 1] / 255;
    let b = denoised[i + 2] / 255;

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const shadowMask = Math.pow(1 - clamp(lum, 0, 1), 2.2);
    const hlMask = Math.pow(clamp(lum, 0, 1), 2.4);

    // Adaptive gamma + shadow boost
    r = Math.pow(clamp(r, 0, 1), gamma);
    g = Math.pow(clamp(g, 0, 1), gamma);
    b = Math.pow(clamp(b, 0, 1), gamma);

    const boost = 1 + shadowLift * shadowMask * 1.4;
    const compress = 1 - hlKeep * hlMask * 0.35;
    const scale = boost * compress;

    r = r * scale * 255;
    g = g * scale * 255;
    b = b * scale * 255;

    // Color balance (cool <-> warm)
    r += wbShift * (1 - hlMask * 0.5);
    b -= wbShift * 0.85 * (1 - hlMask * 0.5);

    if (blurFine) {
      r += (denoised[i] - blurFine[p]) * detailAmt * (1 - shadowMask * 0.55);
      g += (denoised[i + 1] - blurFine[p + 1]) * detailAmt * (1 - shadowMask * 0.55);
      b += (denoised[i + 2] - blurFine[p + 2]) * detailAmt * (1 - shadowMask * 0.55);
    }

    out[i] = clamp255(src[i] + (clamp255(r) - src[i]) * master);
    out[i + 1] = clamp255(src[i + 1] + (clamp255(g) - src[i + 1]) * master);
    out[i + 2] = clamp255(src[i + 2] + (clamp255(b) - src[i + 2]) * master);
    out[i + 3] = src[i + 3];
  }

  return out;
}

export function applyPortraitEnhancement(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  params: PortraitParams,
): Uint8ClampedArray {
  const master = clamp(params.strength / 100, 0, 1);
  if (master === 0) return new Uint8ClampedArray(src);

  const smoothAmount = clamp((params.skinSmoothing / 100) * 0.85 + (params.denoise / 100) * 0.3, 0, 0.95);
  const smoothed = smoothAmount > 0.01 ? bilateralDenoise(src, w, h, smoothAmount) : src;
  const blurDetail = params.detail > 1 ? boxBlurRGB(src, w, h, 1) : null;
  const lightMul = 1 + (params.lighting / 100) * 0.35;
  const warmShift = (params.warmth / 50) * 10;
  const detailAmt = (params.detail / 100) * 0.95;

  const hasFaceBoxes = Boolean(params.faces && params.faces.length > 0);
  const out = new Uint8ClampedArray(src.length);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const p = (y * w + x) * 3;
      const sr = src[i];
      const sg = src[i + 1];
      const sb = src[i + 2];

      // YCbCr skin-tone detection
      const cb = 128 - 0.168736 * sr - 0.331264 * sg + 0.5 * sb;
      const cr = 128 + 0.5 * sr - 0.418688 * sg - 0.081312 * sb;
      const isSkinCb = 1 - clamp(Math.abs(cb - 102) / 28, 0, 1);
      const isSkinCr = 1 - clamp(Math.abs(cr - 152) / 26, 0, 1);
      let skinWeight = Math.min(isSkinCb, isSkinCr);

      // Weight toward detected face boxes when FaceDetector API is supported
      if (hasFaceBoxes && params.faces) {
        let insideFace = 0;
        for (const box of params.faces) {
          const cx = box.x + box.width * 0.5;
          const cy = box.y + box.height * 0.5;
          const nx = (x - cx) / Math.max(box.width * 0.65, 1);
          const ny = (y - cy) / Math.max(box.height * 0.72, 1);
          const dist = Math.sqrt(nx * nx + ny * ny);
          if (dist < 1) {
            insideFace = Math.max(insideFace, 1 - Math.pow(dist, 2));
          }
        }
        skinWeight *= 0.25 + 0.75 * insideFace;
      }

      // Smooth skin areas while keeping eyes/hair/non-skin crisp
      let r = sr + (smoothed[i] - sr) * skinWeight * (params.skinSmoothing / 100);
      let g = sg + (smoothed[i + 1] - sg) * skinWeight * (params.skinSmoothing / 100);
      let b = sb + (smoothed[i + 2] - sb) * skinWeight * (params.skinSmoothing / 100);

      // Gentle fill light + subtle warmth
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const fillWeight = 1 - clamp(lum / 255, 0, 1) * 0.65;
      const effLight = 1 + (lightMul - 1) * (0.4 + 0.6 * fillWeight);
      r *= effLight;
      g *= effLight;
      b *= effLight;

      r += warmShift * (0.35 + 0.65 * skinWeight);
      b -= warmShift * 0.75 * (0.35 + 0.65 * skinWeight);

      // Restore crisp micro-detail mostly on non-skin edges (eyes, brows, hair)
      if (blurDetail) {
        const edgeBoost = detailAmt * (1 - skinWeight * 0.65);
        r += (sr - blurDetail[p]) * edgeBoost;
        g += (sg - blurDetail[p + 1]) * edgeBoost;
        b += (sb - blurDetail[p + 2]) * edgeBoost;
      }

      out[i] = clamp255(sr + (clamp255(r) - sr) * master);
      out[i + 1] = clamp255(sg + (clamp255(g) - sg) * master);
      out[i + 2] = clamp255(sb + (clamp255(b) - sb) * master);
      out[i + 3] = src[i + 3];
    }
  }

  return out;
}

// CIE L*a*b* color space helpers for Reinhard color transfer
function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToSrgb(v: number): number {
  const c = clamp(v, 0, 1);
  return (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055) * 255;
}

function fLab(t: number): number {
  return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
}

function fLabInv(t: number): number {
  const t3 = t * t * t;
  return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787;
}

function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const x = (0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb) / 0.95047;
  const y = 0.2126729 * lr + 0.7151522 * lg + 0.072175 * lb;
  const z = (0.0193339 * lr + 0.119192 * lg + 0.9503041 * lb) / 1.08883;

  const fx = fLab(x);
  const fy = fLab(y);
  const fz = fLab(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function labToRgb(L: number, a: number, b: number): [number, number, number] {
  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const x = 0.95047 * fLabInv(fx);
  const y = fLabInv(fy);
  const z = 1.08883 * fLabInv(fz);

  const lr = 3.2404542 * x - 1.5371385 * y - 0.4985314 * z;
  const lg = -0.969266 * x + 1.8760108 * y + 0.041556 * z;
  const lb = 0.0556434 * x - 0.2040259 * y + 1.0572252 * z;

  return [clamp255(linearToSrgb(lr)), clamp255(linearToSrgb(lg)), clamp255(linearToSrgb(lb))];
}

function computeLabStats(data: Uint8ClampedArray): {
  mean: [number, number, number];
  std: [number, number, number];
} {
  const n = data.length / 4;
  // Stride sampling for very large images keeps stats instantaneous
  const step = n > 250000 ? 4 : 1;
  let count = 0;
  let sL = 0;
  let sA = 0;
  let sB = 0;

  for (let p = 0; p < n; p += step) {
    const i = p * 4;
    const [L, a, b] = rgbToLab(data[i], data[i + 1], data[i + 2]);
    sL += L;
    sA += a;
    sB += b;
    count++;
  }
  const mL = sL / count;
  const mA = sA / count;
  const mB = sB / count;

  let vL = 0;
  let vA = 0;
  let vB = 0;
  for (let p = 0; p < n; p += step) {
    const i = p * 4;
    const [L, a, b] = rgbToLab(data[i], data[i + 1], data[i + 2]);
    vL += (L - mL) * (L - mL);
    vA += (a - mA) * (a - mA);
    vB += (b - mB) * (b - mB);
  }

  return {
    mean: [mL, mA, mB],
    std: [
      Math.max(Math.sqrt(vL / count), 1e-4),
      Math.max(Math.sqrt(vA / count), 1e-4),
      Math.max(Math.sqrt(vB / count), 1e-4),
    ],
  };
}

export function applyColorTransfer(
  target: Uint8ClampedArray,
  reference: Uint8ClampedArray,
  params: ColorTransferParams,
): Uint8ClampedArray {
  const blend = clamp(params.intensity / 100, 0, 1);
  if (blend === 0) return new Uint8ClampedArray(target);

  const lumaKeep = clamp(params.preserveLuma / 100, 0, 1);
  const tStats = computeLabStats(target);
  const rStats = computeLabStats(reference);

  const ratioL = clamp(rStats.std[0] / tStats.std[0], 0.45, 2.1);
  const ratioA = clamp(rStats.std[1] / tStats.std[1], 0.35, 2.4);
  const ratioB = clamp(rStats.std[2] / tStats.std[2], 0.35, 2.4);

  const out = new Uint8ClampedArray(target.length);

  for (let i = 0; i < target.length; i += 4) {
    const [L, a, b] = rgbToLab(target[i], target[i + 1], target[i + 2]);
    const rawL = (L - tStats.mean[0]) * ratioL + rStats.mean[0];
    const newL = rawL + (L - rawL) * lumaKeep;
    const newA = (a - tStats.mean[1]) * ratioA + rStats.mean[1];
    const newB = (b - tStats.mean[2]) * ratioB + rStats.mean[2];

    const [rr, gg, bb] = labToRgb(newL, newA, newB);
    out[i] = clamp255(target[i] + (rr - target[i]) * blend);
    out[i + 1] = clamp255(target[i + 1] + (gg - target[i + 1]) * blend);
    out[i + 2] = clamp255(target[i + 2] + (bb - target[i + 2]) * blend);
    out[i + 3] = target[i + 3];
  }

  return out;
}

export function computeImageStats(data: Uint8ClampedArray): ImageStats {
  const n = data.length / 4;
  if (n === 0) {
    return { exposure: 0, contrast: 0, saturation: 0, temperature: 0, shadows: 0, highlights: 0 };
  }
  const step = n > 150000 ? 4 : 1;
  let count = 0;
  let sumL = 0;
  let sumSat = 0;
  let sumTemp = 0;
  let shadows = 0;
  let highlights = 0;

  for (let p = 0; p < n; p += step) {
    const i = p * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const l = lumaAt(data, i);
    sumL += l;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    sumSat += mx === 0 ? 0 : (mx - mn) / mx;
    sumTemp += r - b;
    if (l < 64) shadows++;
    if (l > 192) highlights++;
    count++;
  }

  const meanL = sumL / count;
  let varL = 0;
  for (let p = 0; p < n; p += step) {
    const l = lumaAt(data, p * 4);
    varL += (l - meanL) * (l - meanL);
  }

  return {
    exposure: Math.round((meanL / 255) * 100),
    contrast: Math.round((Math.sqrt(varL / count) / 128) * 100),
    saturation: Math.round((sumSat / count) * 100),
    temperature: Math.round(clamp((sumTemp / count / 120) * 100, -100, 100)),
    shadows: Math.round((shadows / count) * 100),
    highlights: Math.round((highlights / count) * 100),
  };
}
