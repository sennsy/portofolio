import { Download, Eraser, Paintbrush, Pipette, RotateCcw, Sparkles, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FileDropzone } from '../../components/shared/FileDropzone';
import { SliderControl } from '../../components/shared/SliderControl';
import { downloadBlob, loadImageFromFile, stripExtension } from '../../lib/fileUtils';

type BrushMode = 'eyedropper' | 'erase' | 'restore';
type PreviewBg = 'checker' | 'white' | 'black' | 'coral' | 'sage';

const BG_MAP: Record<PreviewBg, string> = {
  checker: 'v6-checkerboard',
  white: 'bg-white',
  black: 'bg-neutral-950',
  coral: 'bg-[#f0d8d2]',
  sage: 'bg-[#d6dfd6]',
};

export function BackgroundRemoverTool() {
  const [fileName, setFileName] = useState('');
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [mode, setMode] = useState<BrushMode>('eyedropper');
  const [tolerance, setTolerance] = useState(36);
  const [feather, setFeather] = useState(14);
  const [brushSize, setBrushSize] = useState(28);
  const [previewBg, setPreviewBg] = useState<PreviewBg>('checker');
  const [historyDepth, setHistoryDepth] = useState(0);
  const [error, setError] = useState('');

  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskRef = useRef<Uint8Array | null>(null); // 0 transparent .. 255 opaque
  const undoStackRef = useRef<Uint8Array[]>([]);
  const drawingRef = useRef(false);

  const renderComposite = useCallback(() => {
    const canvas = displayCanvasRef.current;
    const orig = origCanvasRef.current;
    const mask = maskRef.current;
    if (!canvas || !orig || !mask) return;
    const ctx = canvas.getContext('2d');
    const octx = orig.getContext('2d');
    if (!ctx || !octx) return;

    const w = orig.width;
    const h = orig.height;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const img = octx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let p = 0; p < mask.length; p++) {
      d[p * 4 + 3] = Math.round((d[p * 4 + 3] * mask[p]) / 255);
    }
    ctx.putImageData(img, 0, 0);
  }, []);

  const pushUndo = useCallback(() => {
    if (!maskRef.current) return;
    undoStackRef.current.push(new Uint8Array(maskRef.current));
    if (undoStackRef.current.length > 12) undoStackRef.current.shift();
    setHistoryDepth(undoStackRef.current.length);
  }, []);

  const handleFile = async (file: File) => {
    setError('');
    try {
      const img = await loadImageFromFile(file);
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const ctx = off.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable.');
      ctx.drawImage(img, 0, 0, w, h);

      origCanvasRef.current = off;
      maskRef.current = new Uint8Array(w * h).fill(255);
      undoStackRef.current = [];
      setHistoryDepth(0);
      setFileName(stripExtension(file.name));
      setDims({ w, h });
      requestAnimationFrame(renderComposite);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load image.');
    }
  };

  useEffect(() => {
    if (dims) renderComposite();
  }, [dims, renderComposite]);

  const floodRemove = (seedCoords: Array<[number, number]>) => {
    const orig = origCanvasRef.current;
    const mask = maskRef.current;
    if (!orig || !mask) return;
    const ctx = orig.getContext('2d');
    if (!ctx) return;

    pushUndo();
    const w = orig.width;
    const h = orig.height;
    const data = ctx.getImageData(0, 0, w, h).data;
    const tol = tolerance * 1.9;
    const soft = Math.max(1, feather * 1.6);
    const visited = new Uint8Array(w * h);

    for (const [sx, sy] of seedCoords) {
      const ix = Math.max(0, Math.min(w - 1, Math.round(sx)));
      const iy = Math.max(0, Math.min(h - 1, Math.round(sy)));
      const seedIdx = (iy * w + ix) * 4;
      const sr = data[seedIdx];
      const sg = data[seedIdx + 1];
      const sb = data[seedIdx + 2];

      const stack: number[] = [iy * w + ix];
      while (stack.length > 0) {
        const p = stack.pop()!;
        if (visited[p]) continue;
        visited[p] = 1;

        const i = p * 4;
        const dr = data[i] - sr;
        const dg = data[i + 1] - sg;
        const db = data[i + 2] - sb;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);

        if (dist <= tol) {
          mask[p] = 0;
          const x = p % w;
          const y = (p - x) / w;
          if (x > 0 && !visited[p - 1]) stack.push(p - 1);
          if (x < w - 1 && !visited[p + 1]) stack.push(p + 1);
          if (y > 0 && !visited[p - w]) stack.push(p - w);
          if (y < h - 1 && !visited[p + w]) stack.push(p + w);
        } else if (dist <= tol + soft) {
          const alpha = Math.round(((dist - tol) / soft) * 255);
          if (alpha < mask[p]) mask[p] = alpha;
        }
      }
    }

    renderComposite();
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    return { x, y };
  };

  const paintBrush = (cx: number, cy: number, restore: boolean) => {
    const orig = origCanvasRef.current;
    const mask = maskRef.current;
    if (!orig || !mask) return;
    const w = orig.width;
    const h = orig.height;
    const r = Math.max(2, Math.round(brushSize));
    const r2 = r * r;
    const minX = Math.max(0, Math.floor(cx - r));
    const maxX = Math.min(w - 1, Math.ceil(cx + r));
    const minY = Math.max(0, Math.floor(cy - r));
    const maxY = Math.min(h - 1, Math.ceil(cy + r));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const t = 1 - Math.sqrt(d2) / r;
        const soft = Math.min(1, t * 2.2);
        const p = y * w + x;
        if (restore) {
          mask[p] = Math.min(255, Math.round(mask[p] + (255 - mask[p]) * soft));
        } else {
          mask[p] = Math.max(0, Math.round(mask[p] * (1 - soft)));
        }
      }
    }
    renderComposite();
  };

  const handleAutoRemove = () => {
    if (!dims) return;
    floodRemove([
      [2, 2],
      [dims.w - 3, 2],
      [2, dims.h - 3],
      [dims.w - 3, dims.h - 3],
    ]);
  };

  const handleUndo = () => {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    maskRef.current = prev;
    setHistoryDepth(undoStackRef.current.length);
    renderComposite();
  };

  const handleReset = () => {
    if (!dims) return;
    pushUndo();
    maskRef.current = new Uint8Array(dims.w * dims.h).fill(255);
    renderComposite();
  };

  const handleExport = () => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${fileName || 'cutout'}-transparent.png`);
    }, 'image/png');
  };

  if (!dims) {
    return (
      <div className="space-y-4">
        <FileDropzone
          accept="image/*"
          title="Drop an image to remove its background"
          description="Uses local flood-fill color similarity and manual erase/restore brushes — works offline with zero model downloads."
          buttonLabel="Select Image"
          onFile={handleFile}
        />
        {error && <p className="text-xs text-[var(--v6-accent)]">{error}</p>}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <div
          className={`flex min-h-[380px] items-center justify-center overflow-hidden rounded-lg border border-[var(--v6-border)] p-4 ${BG_MAP[previewBg]}`}
        >
          <canvas
            ref={displayCanvasRef}
            onPointerDown={(e) => {
              const pt = getCanvasPoint(e);
              if (!pt) return;
              if (mode === 'eyedropper') {
                floodRemove([[pt.x, pt.y]]);
                return;
              }
              pushUndo();
              drawingRef.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              paintBrush(pt.x, pt.y, mode === 'restore');
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current || mode === 'eyedropper') return;
              const pt = getCanvasPoint(e);
              if (pt) paintBrush(pt.x, pt.y, mode === 'restore');
            }}
            onPointerUp={(e) => {
              drawingRef.current = false;
              try {
                (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }}
            className={`max-h-[62vh] max-w-full object-contain touch-none ${
              mode === 'eyedropper' ? 'cursor-crosshair' : 'cursor-cell'
            }`}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--v6-ink-muted)]">
          <div className="flex items-center gap-2">
            <span>Preview backdrop:</span>
            {(['checker', 'white', 'black', 'coral', 'sage'] as PreviewBg[]).map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => setPreviewBg(bg)}
                aria-label={`Preview on ${bg} background`}
                className={`h-5 w-5 rounded border transition-transform ${BG_MAP[bg]} ${
                  previewBg === bg ? 'scale-110 border-[var(--v6-accent)] ring-1 ring-[var(--v6-accent)]' : 'border-[var(--v6-border-strong)]'
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-[11px] tabular-nums">
            {dims.w} × {dims.h} px
          </span>
        </div>
      </div>

      <aside className="space-y-6 lg:col-span-4">
        <div className="space-y-2 border-b border-[var(--v6-border)] pb-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--v6-ink-subtle)]">
            Engine Notice
          </p>
          <p className="text-xs leading-relaxed text-[var(--v6-ink-muted)]">
            Local edge flood-fill + brush refinement. Click any background area with the sampler or auto-remove from corners. For complex hair/clutter, refine with Erase/Restore.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={handleAutoRemove}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[var(--v6-ink)] px-4 py-2.5 text-xs font-medium text-[var(--v6-bg)] transition-opacity hover:opacity-85"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Auto-remove corners</span>
          </button>

          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'eyedropper', label: 'Sample', icon: Pipette },
              { id: 'erase', label: 'Erase', icon: Eraser },
              { id: 'restore', label: 'Restore', icon: Paintbrush },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id as BrushMode)}
                className={`flex items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
                  mode === id
                    ? 'border-[var(--v6-ink)] bg-[var(--v6-surface-subtle)] text-[var(--v6-ink)]'
                    : 'border-[var(--v6-border)] text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <SliderControl
            label="Color tolerance"
            value={tolerance}
            min={5}
            max={100}
            onChange={setTolerance}
          />
          <SliderControl
            label="Edge feather"
            value={feather}
            min={1}
            max={50}
            onChange={setFeather}
          />
          <SliderControl
            label="Brush radius"
            value={brushSize}
            min={4}
            max={90}
            suffix=" px"
            onChange={setBrushSize}
          />
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[var(--v6-border)] pt-5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyDepth === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--v6-border)] px-3 py-2 text-xs font-medium text-[var(--v6-ink)] hover:bg-[var(--v6-surface-subtle)] disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--v6-border)] px-3 py-2 text-xs font-medium text-[var(--v6-ink)] hover:bg-[var(--v6-surface-subtle)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => setDims(null)}
            className="inline-flex items-center rounded-md border border-[var(--v6-border)] px-3 py-2 text-xs font-medium text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]"
          >
            New image
          </button>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-[var(--v6-accent)] px-4 py-2.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export Transparent PNG</span>
        </button>
      </aside>
    </div>
  );
}
