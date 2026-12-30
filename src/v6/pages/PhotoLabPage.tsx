import { Download, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CompareSlider } from '../components/shared/CompareSlider';
import { FileDropzone } from '../components/shared/FileDropzone';
import { PrivacyNote } from '../components/shared/PrivacyNote';
import { SliderControl } from '../components/shared/SliderControl';
import { BackgroundRemoverTool } from '../features/photo/BackgroundRemoverTool';
import { ColorTransferTool } from '../features/photo/ColorTransferTool';
import type {
  EnhancerParams,
  NightParams,
  PortraitParams,
  UpscalerParams,
} from '../features/photo/imageAlgorithms';
import { useImageWorker } from '../features/photo/useImageWorker';
import { downloadBlob, loadImageFromFile, stripExtension } from '../lib/fileUtils';

type PhotoTab = 'enhancer' | 'upscaler' | 'background' | 'night' | 'portrait' | 'color';

const TABS: { id: PhotoTab; label: string; toolId: string }[] = [
  { id: 'enhancer', label: 'Enhancer', toolId: 'photo-enhancer' },
  { id: 'upscaler', label: 'Upscaler', toolId: 'image-upscaler' },
  { id: 'background', label: 'Background', toolId: 'background-remover' },
  { id: 'night', label: 'Night Fix', toolId: 'night-enhancement' },
  { id: 'portrait', label: 'Portrait', toolId: 'portrait-enhancement' },
  { id: 'color', label: 'Color Match', toolId: 'color-transfer' },
];

const DEFAULT_ENHANCER: EnhancerParams = {
  strength: 100,
  exposure: 6,
  contrast: 14,
  clarity: 22,
  sharpness: 28,
  denoise: 12,
  warmth: 0,
  saturation: 8,
};

const DEFAULT_UPSCALER: UpscalerParams = {
  scale: 2,
  detail: 35,
  reduceArtifacts: 15,
};

const DEFAULT_NIGHT: NightParams = {
  intensity: 100,
  exposure: 40,
  shadowRecovery: 48,
  highlightPreserve: 55,
  denoise: 36,
  colorBalance: 8,
  detail: 24,
};

const DEFAULT_PORTRAIT: PortraitParams = {
  strength: 100,
  skinSmoothing: 38,
  lighting: 18,
  detail: 25,
  denoise: 20,
  warmth: 6,
};

interface FaceDetectorLike {
  detect(input: HTMLCanvasElement): Promise<Array<{ boundingBox: DOMRectReadOnly }>>;
}

interface PhotoLabPageProps {
  initialTool?: string;
  onNavigate: (hash: string) => void;
  onOpenTool: (toolId: string) => void;
}

export function PhotoLabPage({ initialTool, onNavigate, onOpenTool }: PhotoLabPageProps) {
  const validTab = TABS.find((t) => t.id === initialTool)?.id ?? 'enhancer';
  const [activeTab, setActiveTab] = useState<PhotoTab>(validTab);

  useEffect(() => {
    const matched = TABS.find((t) => t.id === initialTool);
    if (matched) setActiveTab(matched.id);
  }, [initialTool]);

  useEffect(() => {
    const tab = TABS.find((t) => t.id === activeTab);
    if (tab) onOpenTool(tab.toolId);
  }, [activeTab, onOpenTool]);

  const selectTab = (tab: PhotoTab) => {
    setActiveTab(tab);
    onNavigate(`#/photo-lab/${tab}`);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--v6-border)] pb-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--v6-ink-subtle)]">
            Photo Lab
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-[var(--v6-ink)] sm:text-4xl">
            Pixel-level image studio
          </h1>
        </div>
        <PrivacyNote text="Processed locally via Canvas & Web Worker." />
      </div>

      {/* Sub-navigation */}
      <div className="mt-6 flex flex-wrap gap-1.5 border-b border-[var(--v6-border)] pb-5" role="tablist" aria-label="Photo Lab tools">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectTab(tab.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'bg-[var(--v6-ink)] text-[var(--v6-bg)]'
                  : 'text-[var(--v6-ink-muted)] hover:bg-[var(--v6-surface-subtle)] hover:text-[var(--v6-ink)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="mt-8">
        {activeTab === 'background' ? (
          <BackgroundRemoverTool />
        ) : activeTab === 'color' ? (
          <ColorTransferTool />
        ) : (
          <SingleImageProcessor key={activeTab} mode={activeTab} />
        )}
      </div>
    </div>
  );
}

function SingleImageProcessor({
  mode,
}: {
  mode: 'enhancer' | 'upscaler' | 'night' | 'portrait';
}) {
  const { run } = useImageWorker();
  const [fileName, setFileName] = useState('');
  const [origUrl, setOrigUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [origDims, setOrigDims] = useState<{ w: number; h: number } | null>(null);
  const [outDims, setOutDims] = useState<{ w: number; h: number } | null>(null);
  const [faceNote, setFaceNote] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [exportFormat, setExportFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');

  const [enhancer, setEnhancer] = useState<EnhancerParams>(DEFAULT_ENHANCER);
  const [upscaler, setUpscaler] = useState<UpscalerParams>(DEFAULT_UPSCALER);
  const [night, setNight] = useState<NightParams>(DEFAULT_NIGHT);
  const [portrait, setPortrait] = useState<PortraitParams>(DEFAULT_PORTRAIT);

  const srcCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const outCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const facesRef = useRef<Array<{ x: number; y: number; width: number; height: number }>>([]);

  const handleFile = async (file: File) => {
    setError('');
    setFaceNote('');
    facesRef.current = [];
    try {
      const img = await loadImageFromFile(file);
      // Cap upscaler source so 4x output stays fast and safe inside browser memory
      const maxDim = mode === 'upscaler' ? 768 : 1600;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);

      srcCanvasRef.current = canvas;
      setFileName(stripExtension(file.name));
      setOrigDims({ w, h });
      setOutDims(null);
      setOrigUrl(canvas.toDataURL('image/jpeg', 0.92));
      setOutUrl('');

      if (mode === 'portrait') {
        const win = window as unknown as { FaceDetector?: new () => FaceDetectorLike };
        if (win.FaceDetector) {
          try {
            const detector = new win.FaceDetector();
            const detected = await detector.detect(canvas);
            facesRef.current = detected.map((d) => ({
              x: d.boundingBox.x,
              y: d.boundingBox.y,
              width: d.boundingBox.width,
              height: d.boundingBox.height,
            }));
            setFaceNote(
              detected.length > 0
                ? `Detected ${detected.length} face region(s) via browser FaceDetector API.`
                : 'No face boxes detected — using skin-chroma weighting across the frame.',
            );
          } catch {
            setFaceNote('FaceDetector unavailable in this context — using skin-chroma weighting.');
          }
        } else {
          setFaceNote('FaceDetector API not supported in this browser — using YCbCr skin-chroma weighting.');
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open image.');
    }
  };

  useEffect(() => {
    const src = srcCanvasRef.current;
    if (!src || !origDims) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setProcessing(true);
      setError('');
      try {
        const ctx = src.getContext('2d')!;
        const imgData = ctx.getImageData(0, 0, src.width, src.height);
        const buf = imgData.data.buffer.slice(0) as ArrayBuffer;

        let res;
        if (mode === 'enhancer') {
          res = await run(
            { op: 'enhancer', width: src.width, height: src.height, pixels: buf, params: enhancer },
            [buf],
          );
        } else if (mode === 'upscaler') {
          res = await run(
            { op: 'upscaler', width: src.width, height: src.height, pixels: buf, params: upscaler },
            [buf],
          );
        } else if (mode === 'night') {
          res = await run(
            { op: 'night', width: src.width, height: src.height, pixels: buf, params: night },
            [buf],
          );
        } else {
          res = await run(
            {
              op: 'portrait',
              width: src.width,
              height: src.height,
              pixels: buf,
              params: { ...portrait, faces: facesRef.current },
            },
            [buf],
          );
        }

        if (cancelled) return;
        const out = outCanvasRef.current ?? document.createElement('canvas');
        out.width = res.width;
        out.height = res.height;
        const oCtx = out.getContext('2d')!;
        oCtx.putImageData(new ImageData(new Uint8ClampedArray(res.data), res.width, res.height), 0, 0);
        outCanvasRef.current = out;
        setOutDims({ w: res.width, h: res.height });
        setOutUrl(out.toDataURL('image/jpeg', 0.92));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Processing failed.');
      } finally {
        if (!cancelled) setProcessing(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [origDims, mode, enhancer, upscaler, night, portrait, run]);

  const handleReset = () => {
    if (mode === 'enhancer') setEnhancer(DEFAULT_ENHANCER);
    else if (mode === 'upscaler') setUpscaler(DEFAULT_UPSCALER);
    else if (mode === 'night') setNight(DEFAULT_NIGHT);
    else setPortrait(DEFAULT_PORTRAIT);
  };

  const handleExport = () => {
    const out = outCanvasRef.current;
    if (!out) return;
    const ext = exportFormat === 'image/png' ? 'png' : exportFormat === 'image/webp' ? 'webp' : 'jpg';
    out.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${fileName || 'image'}-${mode}.${ext}`);
    }, exportFormat, 0.94);
  };

  if (!origDims) {
    const descriptions = {
      enhancer: 'Sharpen details, reduce noise, lift clarity, and balance contrast locally.',
      upscaler: 'Enlarge images 2x or 4x using multi-pass Lanczos-3 resampling and edge-aware sharpening (not generative AI).',
      night: 'Recover low-light shadows, tame high-ISO grain, and protect bright highlights.',
      portrait: 'Natural skin-tone smoothing and balanced fill light without distorting facial structure.',
    };
    return (
      <div className="space-y-4">
        <FileDropzone
          accept="image/*"
          title={`Upload an image for ${mode === 'upscaler' ? 'Lanczos Upscaling' : mode === 'night' ? 'Night Enhancement' : mode === 'portrait' ? 'Portrait Enhancement' : 'Photo Enhancement'}`}
          description={descriptions[mode]}
          buttonLabel="Select Image"
          onFile={handleFile}
        />
        {error && <p className="text-xs text-[var(--v6-accent)]">{error}</p>}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-8">
        {outUrl ? (
          <CompareSlider
            beforeUrl={origUrl}
            afterUrl={outUrl}
            beforeLabel="Original"
            afterLabel={processing ? 'Processing…' : mode === 'upscaler' ? `${upscaler.scale}× Lanczos` : 'Enhanced'}
          />
        ) : (
          <div className="flex h-80 items-center justify-center rounded-lg border border-[var(--v6-border)] bg-[var(--v6-surface)] text-xs text-[var(--v6-ink-muted)]">
            Processing image in Web Worker…
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums text-[var(--v6-ink-muted)]">
          <span>
            Input: {origDims.w} × {origDims.h} px
            {outDims ? ` → Output: ${outDims.w} × ${outDims.h} px` : ''}
          </span>
          <button
            type="button"
            onClick={() => {
              srcCanvasRef.current = null;
              setOrigDims(null);
              setOutDims(null);
              setOrigUrl('');
              setOutUrl('');
            }}
            className="font-sans text-xs text-[var(--v6-ink-muted)] underline underline-offset-4 hover:text-[var(--v6-ink)]"
          >
            Choose another image
          </button>
        </div>

        {error && <p className="text-xs text-[var(--v6-accent)]">{error}</p>}
      </div>

      <aside className="space-y-6 lg:col-span-4">
        {mode === 'upscaler' && (
          <div className="space-y-2 border-b border-[var(--v6-border)] pb-4 text-xs leading-relaxed text-[var(--v6-ink-muted)]">
            <strong className="text-[var(--v6-ink)]">Algorithm notice:</strong> Deterministic Lanczos-3 resampling + unsharp detail pass. Produces crisp edges without claiming generative AI super-resolution.
          </div>
        )}

        {mode === 'portrait' && faceNote && (
          <div className="border-b border-[var(--v6-border)] pb-4 text-xs leading-relaxed text-[var(--v6-ink-muted)]">
            {faceNote}
          </div>
        )}

        <div className="space-y-4">
          {mode === 'enhancer' && (
            <>
              <SliderControl label="Enhancement strength" value={enhancer.strength} min={0} max={100} suffix="%" onChange={(v) => setEnhancer({ ...enhancer, strength: v })} />
              <SliderControl label="Sharpness" value={enhancer.sharpness} min={0} max={100} onChange={(v) => setEnhancer({ ...enhancer, sharpness: v })} />
              <SliderControl label="Denoise" value={enhancer.denoise} min={0} max={100} onChange={(v) => setEnhancer({ ...enhancer, denoise: v })} />
              <SliderControl label="Clarity" value={enhancer.clarity} min={0} max={100} onChange={(v) => setEnhancer({ ...enhancer, clarity: v })} />
              <SliderControl label="Contrast" value={enhancer.contrast} min={-50} max={80} onChange={(v) => setEnhancer({ ...enhancer, contrast: v })} />
              <SliderControl label="Exposure" value={enhancer.exposure} min={-60} max={60} onChange={(v) => setEnhancer({ ...enhancer, exposure: v })} />
              <SliderControl label="Warmth" value={enhancer.warmth} min={-50} max={50} onChange={(v) => setEnhancer({ ...enhancer, warmth: v })} />
              <SliderControl label="Saturation" value={enhancer.saturation} min={-60} max={60} onChange={(v) => setEnhancer({ ...enhancer, saturation: v })} />
            </>
          )}

          {mode === 'upscaler' && (
            <>
              <div className="space-y-2">
                <span className="text-xs font-medium text-[var(--v6-ink)]">Scale factor</span>
                <div className="grid grid-cols-2 gap-2">
                  {([2, 4] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setUpscaler({ ...upscaler, scale: s })}
                      className={`rounded-md border py-2 font-mono text-xs font-medium transition-colors ${
                        upscaler.scale === s
                          ? 'border-[var(--v6-ink)] bg-[var(--v6-ink)] text-[var(--v6-bg)]'
                          : 'border-[var(--v6-border)] text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]'
                      }`}
                    >
                      {s}× ({origDims.w * s}×{origDims.h * s})
                    </button>
                  ))}
                </div>
              </div>
              <SliderControl label="Detail sharpening" value={upscaler.detail} min={0} max={100} onChange={(v) => setUpscaler({ ...upscaler, detail: v })} />
              <SliderControl label="Artifact smoothing" value={upscaler.reduceArtifacts} min={0} max={100} onChange={(v) => setUpscaler({ ...upscaler, reduceArtifacts: v })} />
            </>
          )}

          {mode === 'night' && (
            <>
              <SliderControl label="Master intensity" value={night.intensity} min={0} max={100} suffix="%" onChange={(v) => setNight({ ...night, intensity: v })} />
              <SliderControl label="Low-light exposure" value={night.exposure} min={0} max={100} onChange={(v) => setNight({ ...night, exposure: v })} />
              <SliderControl label="Shadow recovery" value={night.shadowRecovery} min={0} max={100} onChange={(v) => setNight({ ...night, shadowRecovery: v })} />
              <SliderControl label="Highlight preservation" value={night.highlightPreserve} min={0} max={100} onChange={(v) => setNight({ ...night, highlightPreserve: v })} />
              <SliderControl label="Denoise" value={night.denoise} min={0} max={100} onChange={(v) => setNight({ ...night, denoise: v })} />
              <SliderControl label="Color balance" value={night.colorBalance} min={-50} max={50} onChange={(v) => setNight({ ...night, colorBalance: v })} />
              <SliderControl label="Detail boost" value={night.detail} min={0} max={100} onChange={(v) => setNight({ ...night, detail: v })} />
            </>
          )}

          {mode === 'portrait' && (
            <>
              <SliderControl label="Overall strength" value={portrait.strength} min={0} max={100} suffix="%" onChange={(v) => setPortrait({ ...portrait, strength: v })} />
              <SliderControl label="Skin smoothing" value={portrait.skinSmoothing} min={0} max={100} onChange={(v) => setPortrait({ ...portrait, skinSmoothing: v })} />
              <SliderControl label="Fill lighting" value={portrait.lighting} min={-30} max={80} onChange={(v) => setPortrait({ ...portrait, lighting: v })} />
              <SliderControl label="Detail preservation" value={portrait.detail} min={0} max={100} onChange={(v) => setPortrait({ ...portrait, detail: v })} />
              <SliderControl label="Denoise" value={portrait.denoise} min={0} max={100} onChange={(v) => setPortrait({ ...portrait, denoise: v })} />
              <SliderControl label="Warmth" value={portrait.warmth} min={-30} max={40} onChange={(v) => setPortrait({ ...portrait, warmth: v })} />
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--v6-border)] pt-4">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset defaults
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')}
            aria-label="Export format"
            className="rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] px-2.5 py-2 text-xs text-[var(--v6-ink)]"
          >
            <option value="image/jpeg">JPG</option>
            <option value="image/png">PNG</option>
            <option value="image/webp">WebP</option>
          </select>
          <button
            type="button"
            onClick={handleExport}
            disabled={!outUrl || processing}
            className="flex flex-1 items-center justify-center gap-2 rounded-md bg-[var(--v6-accent)] px-4 py-2.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Image</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
