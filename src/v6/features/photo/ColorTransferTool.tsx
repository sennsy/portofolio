import { Download, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CompareSlider } from '../../components/shared/CompareSlider';
import { FileDropzone } from '../../components/shared/FileDropzone';
import { SliderControl } from '../../components/shared/SliderControl';
import { downloadBlob, loadImageFromFile, stripExtension } from '../../lib/fileUtils';
import { computeImageStats, type ImageStats } from './imageAlgorithms';
import { useImageWorker } from './useImageWorker';

function canvasFromImage(img: HTMLImageElement, maxDim = 1400): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  return { canvas, ctx };
}

function statsRow(label: string, a: number, b: number, suffix = '') {
  return (
    <div className="flex items-center justify-between py-1.5 text-xs">
      <span className="text-[var(--v6-ink-muted)]">{label}</span>
      <span className="font-mono text-[11px] tabular-nums text-[var(--v6-ink)]">
        {a}{suffix} <span className="text-[var(--v6-ink-subtle)]">→</span> {b}{suffix}
      </span>
    </div>
  );
}

export function ColorTransferTool() {
  const { run } = useImageWorker();
  const [targetName, setTargetName] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [refUrl, setRefUrl] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [targetStats, setTargetStats] = useState<ImageStats | null>(null);
  const [refStats, setRefStats] = useState<ImageStats | null>(null);
  const [intensity, setIntensity] = useState(85);
  const [preserveLuma, setPreserveLuma] = useState(25);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [exportFormat, setExportFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/jpeg');

  const targetCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const refCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const outCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleTarget = async (file: File) => {
    setError('');
    try {
      const img = await loadImageFromFile(file);
      const { canvas, ctx } = canvasFromImage(img, 1400);
      targetCanvasRef.current = canvas;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      setTargetStats(computeImageStats(data));
      setTargetName(stripExtension(file.name));
      setTargetUrl(canvas.toDataURL('image/jpeg', 0.92));
      setResultUrl('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load target image.');
    }
  };

  const handleRef = async (file: File) => {
    setError('');
    try {
      const img = await loadImageFromFile(file);
      const { canvas, ctx } = canvasFromImage(img, 900);
      refCanvasRef.current = canvas;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      setRefStats(computeImageStats(data));
      setRefUrl(canvas.toDataURL('image/jpeg', 0.88));
      setResultUrl('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load reference image.');
    }
  };

  useEffect(() => {
    const t = targetCanvasRef.current;
    const r = refCanvasRef.current;
    if (!t || !r) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setProcessing(true);
      setError('');
      try {
        const tCtx = t.getContext('2d')!;
        const rCtx = r.getContext('2d')!;
        const tImg = tCtx.getImageData(0, 0, t.width, t.height);
        const rImg = rCtx.getImageData(0, 0, r.width, r.height);
        const tBuf = tImg.data.buffer.slice(0) as ArrayBuffer;
        const rBuf = rImg.data.buffer.slice(0) as ArrayBuffer;
        const res = await run(
          {
            op: 'color',
            width: t.width,
            height: t.height,
            pixels: tBuf,
            refPixels: rBuf,
            params: { intensity, preserveLuma },
          },
          [tBuf, rBuf],
        );
        if (cancelled) return;
        const out = outCanvasRef.current ?? document.createElement('canvas');
        out.width = res.width;
        out.height = res.height;
        const oCtx = out.getContext('2d')!;
        oCtx.putImageData(new ImageData(new Uint8ClampedArray(res.data), res.width, res.height), 0, 0);
        outCanvasRef.current = out;
        setResultUrl(out.toDataURL('image/jpeg', 0.92));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Color transfer failed.');
      } finally {
        if (!cancelled) setProcessing(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [targetUrl, refUrl, intensity, preserveLuma, run]);

  const handleExport = () => {
    const out = outCanvasRef.current;
    if (!out) return;
    const ext = exportFormat === 'image/png' ? 'png' : exportFormat === 'image/webp' ? 'webp' : 'jpg';
    out.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${targetName || 'graded'}-color-match.${ext}`);
    }, exportFormat, 0.94);
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--v6-ink-subtle)]">
            01 / Target Photo (A)
          </p>
          {targetUrl ? (
            <div className="relative overflow-hidden rounded-lg border border-[var(--v6-border)] bg-[var(--v6-surface)]">
              <img src={targetUrl} alt="Target photo" className="h-44 w-full object-cover" />
              <button
                type="button"
                onClick={() => {
                  targetCanvasRef.current = null;
                  setTargetUrl('');
                  setTargetStats(null);
                  setResultUrl('');
                }}
                className="absolute top-2 right-2 rounded bg-black/65 px-2 py-1 text-[11px] font-medium text-white"
              >
                Replace
              </button>
            </div>
          ) : (
            <FileDropzone
              compact
              accept="image/*"
              title="Upload target photo"
              description="The image whose colors will be graded."
              buttonLabel="Select Target"
              onFile={handleTarget}
            />
          )}
        </div>

        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--v6-ink-subtle)]">
            02 / Reference Photo (B)
          </p>
          {refUrl ? (
            <div className="relative overflow-hidden rounded-lg border border-[var(--v6-border)] bg-[var(--v6-surface)]">
              <img src={refUrl} alt="Reference color mood" className="h-44 w-full object-cover" />
              <button
                type="button"
                onClick={() => {
                  refCanvasRef.current = null;
                  setRefUrl('');
                  setRefStats(null);
                  setResultUrl('');
                }}
                className="absolute top-2 right-2 rounded bg-black/65 px-2 py-1 text-[11px] font-medium text-white"
              >
                Replace
              </button>
            </div>
          ) : (
            <FileDropzone
              compact
              accept="image/*"
              title="Upload reference photo"
              description="Provides the target palette, warmth, and contrast."
              buttonLabel="Select Reference"
              onFile={handleRef}
            />
          )}
        </div>
      </div>

      {error && <p className="text-xs text-[var(--v6-accent)]">{error}</p>}

      {targetUrl && refUrl && (
        <div className="grid grid-cols-1 gap-8 border-t border-[var(--v6-border)] pt-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {resultUrl ? (
              <CompareSlider
                beforeUrl={targetUrl}
                afterUrl={resultUrl}
                beforeLabel="Original (A)"
                afterLabel={processing ? 'Updating…' : 'Graded'}
              />
            ) : (
              <div className="flex h-72 items-center justify-center rounded-lg border border-[var(--v6-border)] bg-[var(--v6-surface)] text-xs text-[var(--v6-ink-muted)]">
                Computing CIE L*a*b* transfer…
              </div>
            )}
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <div className="space-y-4">
              <SliderControl
                label="Transfer intensity"
                value={intensity}
                min={0}
                max={100}
                suffix="%"
                onChange={setIntensity}
              />
              <SliderControl
                label="Preserve original luminance"
                value={preserveLuma}
                min={0}
                max={100}
                suffix="%"
                onChange={setPreserveLuma}
              />
            </div>

            {targetStats && refStats && (
              <div className="divide-y divide-[var(--v6-border)] border-y border-[var(--v6-border)] py-1">
                <div className="flex items-center justify-between py-2 font-mono text-[10px] uppercase tracking-wider text-[var(--v6-ink-subtle)]">
                  <span>Color Analysis</span>
                  <span>Target → Ref</span>
                </div>
                {statsRow('Exposure', targetStats.exposure, refStats.exposure)}
                {statsRow('Contrast', targetStats.contrast, refStats.contrast)}
                {statsRow('Saturation', targetStats.saturation, refStats.saturation, '%')}
                {statsRow('Temperature', targetStats.temperature, refStats.temperature)}
                {statsRow('Shadows', targetStats.shadows, refStats.shadows, '%')}
                {statsRow('Highlights', targetStats.highlights, refStats.highlights, '%')}
              </div>
            )}

            <div className="flex items-center gap-2">
              <select
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')}
                aria-label="Export image format"
                className="rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] px-2.5 py-2 text-xs text-[var(--v6-ink)]"
              >
                <option value="image/jpeg">JPG</option>
                <option value="image/png">PNG</option>
                <option value="image/webp">WebP</option>
              </select>
              <button
                type="button"
                onClick={handleExport}
                disabled={!resultUrl || processing}
                className="flex flex-1 items-center justify-center gap-2 rounded-md bg-[var(--v6-accent)] px-4 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                Export Result
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setIntensity(85);
                setPreserveLuma(25);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]"
            >
              <RotateCcw className="h-3 w-3" /> Reset sliders
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
