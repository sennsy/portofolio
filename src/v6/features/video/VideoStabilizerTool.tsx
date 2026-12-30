import { Download, Square, Wand2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FileDropzone } from '../../components/shared/FileDropzone';
import { SliderControl } from '../../components/shared/SliderControl';
import { downloadBlob, formatBytes, formatDuration, stripExtension } from '../../lib/fileUtils';

interface ClipMeta {
  file: File;
  url: string;
  width: number;
  height: number;
  duration: number;
}

// Compute grayscale buffer from canvas image
function toLuma(data: Uint8ClampedArray, count: number): Uint8Array {
  const gray = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const p = i * 4;
    gray[i] = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
  }
  return gray;
}

// Estimate frame-to-frame (dx, dy) translation via SAD block matching on central region
function estimateShift(
  prev: Uint8Array,
  curr: Uint8Array,
  w: number,
  h: number,
  maxShift: number,
): { dx: number; dy: number } {
  let bestDx = 0;
  let bestDy = 0;
  let bestScore = Infinity;

  const marginX = maxShift + 4;
  const marginY = maxShift + 4;
  const xEnd = w - marginX;
  const yEnd = h - marginY;
  if (xEnd <= marginX || yEnd <= marginY) return { dx: 0, dy: 0 };

  for (let dy = -maxShift; dy <= maxShift; dy += 2) {
    for (let dx = -maxShift; dx <= maxShift; dx += 2) {
      let sad = 0;
      for (let y = marginY; y < yEnd; y += 3) {
        const rowP = y * w;
        const rowC = (y + dy) * w;
        for (let x = marginX; x < xEnd; x += 3) {
          sad += Math.abs(prev[rowP + x] - curr[rowC + x + dx]);
        }
      }
      if (sad < bestScore) {
        bestScore = sad;
        bestDx = dx;
        bestDy = dy;
      }
    }
  }

  // Refine +-1px around coarse match
  const cDx = bestDx;
  const cDy = bestDy;
  for (let dy = cDy - 1; dy <= cDy + 1; dy++) {
    for (let dx = cDx - 1; dx <= cDx + 1; dx++) {
      let sad = 0;
      for (let y = marginY; y < yEnd; y += 2) {
        const rowP = y * w;
        const rowC = (y + dy) * w;
        for (let x = marginX; x < xEnd; x += 2) {
          sad += Math.abs(prev[rowP + x] - curr[rowC + x + dx]);
        }
      }
      if (sad < bestScore) {
        bestScore = sad;
        bestDx = dx;
        bestDy = dy;
      }
    }
  }

  return { dx: bestDx, dy: bestDy };
}

function smoothTrajectory(points: number[], radius: number): number[] {
  const out = new Array<number>(points.length);
  for (let i = 0; i < points.length; i++) {
    let sum = 0;
    let wt = 0;
    const sigma = Math.max(1, radius * 0.5);
    for (let k = -radius; k <= radius; k++) {
      const idx = Math.max(0, Math.min(points.length - 1, i + k));
      const g = Math.exp(-(k * k) / (2 * sigma * sigma));
      sum += points[idx] * g;
      wt += g;
    }
    out[i] = sum / wt;
  }
  return out;
}

export function VideoStabilizerTool() {
  const [clip, setClip] = useState<ClipMeta | null>(null);
  const [smoothing, setSmoothing] = useState(10);
  const [cropZoom, setCropZoom] = useState(10);
  const [fps, setFps] = useState(15);

  const [status, setStatus] = useState<'idle' | 'analyzing' | 'rendering' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [statusNote, setStatusNote] = useState('');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');

  const cancelRef = useRef(false);

  useEffect(() => {
    return () => {
      if (clip?.url) URL.revokeObjectURL(clip.url);
      if (outUrl) URL.revokeObjectURL(outUrl);
    };
  }, [clip?.url, outUrl]);

  const handleFile = (file: File) => {
    if (clip?.url) URL.revokeObjectURL(clip.url);
    if (outUrl) URL.revokeObjectURL(outUrl);
    setOutBlob(null);
    setOutUrl('');
    setStatus('idle');
    setProgress(0);
    setStatusNote('');

    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
      setClip({
        file,
        url,
        width: probe.videoWidth,
        height: probe.videoHeight,
        duration: probe.duration,
      });
    };
    probe.onerror = () => {
      URL.revokeObjectURL(url);
      setStatus('error');
      setStatusNote('Could not read video file.');
    };
  };

  const seekFrame = (video: HTMLVideoElement, time: number): Promise<void> =>
    new Promise((resolve) => {
      const onSeeked = () => {
        video.removeEventListener('seeked', onSeeked);
        resolve();
      };
      video.addEventListener('seeked', onSeeked);
      video.currentTime = time;
    });

  const handleStabilize = async () => {
    if (!clip) return;
    cancelRef.current = false;
    if (outUrl) URL.revokeObjectURL(outUrl);
    setOutBlob(null);
    setOutUrl('');
    setStatus('analyzing');
    setProgress(0);
    setStatusNote('Estimating frame-to-frame camera motion locally…');

    try {
      const maxDur = Math.min(clip.duration, 20);
      const totalFrames = Math.max(2, Math.floor(maxDur * fps));

      const video = document.createElement('video');
      video.src = clip.url;
      video.muted = true;
      video.playsInline = true;
      await new Promise<void>((resolve, reject) => {
        video.onloadeddata = () => resolve();
        video.onerror = () => reject(new Error('Could not decode video.'));
      });

      // Downscaled analysis canvas
      const aw = 144;
      const ah = Math.max(48, Math.round((clip.height / clip.width) * aw));
      const aCanvas = document.createElement('canvas');
      aCanvas.width = aw;
      aCanvas.height = ah;
      const aCtx = aCanvas.getContext('2d', { willReadFrequently: true })!;

      const trajX: number[] = [0];
      const trajY: number[] = [0];
      let prevGray: Uint8Array | null = null;

      for (let i = 0; i < totalFrames; i++) {
        if (cancelRef.current) return;
        const t = Math.min(maxDur - 0.01, i / fps);
        await seekFrame(video, t);
        aCtx.drawImage(video, 0, 0, aw, ah);
        const gray = toLuma(aCtx.getImageData(0, 0, aw, ah).data, aw * ah);
        if (prevGray) {
          const { dx, dy } = estimateShift(prevGray, gray, aw, ah, 10);
          trajX.push(trajX[trajX.length - 1] + dx);
          trajY.push(trajY[trajY.length - 1] + dy);
        }
        prevGray = gray;
        setProgress(Math.round(((i + 1) / totalFrames) * 50));
      }

      const smoothX = smoothTrajectory(trajX, smoothing);
      const smoothY = smoothTrajectory(trajY, smoothing);

      // Output canvas capped at 720p width for browser memory safety
      const outW = Math.min(clip.width, 960);
      const outH = Math.round((clip.height / clip.width) * outW);
      const scaleToOutX = outW / aw;
      const scaleToOutY = outH / ah;
      const maxOffsetPxX = (outW * (cropZoom / 100)) * 0.45;
      const maxOffsetPxY = (outH * (cropZoom / 100)) * 0.45;
      const zoomFactor = 1 + cropZoom / 100;

      const rCanvas = document.createElement('canvas');
      rCanvas.width = outW;
      rCanvas.height = outH;
      const rCtx = rCanvas.getContext('2d')!;

      setStatus('rendering');
      setStatusNote('Rendering stabilized trajectory to WebM…');

      const stream = rCanvas.captureStream(fps);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_200_000 });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
      });
      recorder.start();

      for (let i = 0; i < totalFrames; i++) {
        if (cancelRef.current) {
          recorder.stop();
          return;
        }
        const t = Math.min(maxDur - 0.01, i / fps);
        await seekFrame(video, t);

        const rawOffX = (smoothX[i] - trajX[i]) * scaleToOutX;
        const rawOffY = (smoothY[i] - trajY[i]) * scaleToOutY;
        const offX = Math.max(-maxOffsetPxX, Math.min(maxOffsetPxX, rawOffX));
        const offY = Math.max(-maxOffsetPxY, Math.min(maxOffsetPxY, rawOffY));

        rCtx.fillStyle = '#000';
        rCtx.fillRect(0, 0, outW, outH);
        rCtx.save();
        rCtx.translate(outW / 2 + offX, outH / 2 + offY);
        rCtx.scale(zoomFactor, zoomFactor);
        rCtx.drawImage(video, -outW / 2, -outH / 2, outW, outH);
        rCtx.restore();

        await new Promise((res) => window.setTimeout(res, Math.round(1000 / fps)));
        setProgress(50 + Math.round(((i + 1) / totalFrames) * 50));
      }

      recorder.stop();
      const blob = await donePromise;
      setOutBlob(blob);
      setOutUrl(URL.createObjectURL(blob));
      setProgress(100);
      setStatus('done');
      setStatusNote(
        clip.duration > 20
          ? 'Done — first 20 seconds stabilized to stay within browser memory limits.'
          : 'Stabilized WebM ready to preview and download.',
      );
    } catch (e) {
      setStatus('error');
      setStatusNote(e instanceof Error ? e.message : 'Stabilization failed.');
    }
  };

  if (!clip) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-[var(--v6-border)] bg-[var(--v6-surface)] px-4 py-3 text-xs leading-relaxed text-[var(--v6-ink-muted)]">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--v6-accent)]">Experimental</span>
          <span className="mx-2 text-[var(--v6-border-strong)]">·</span>
          Best for short handheld clips under 20 seconds. Estimates 2D translation shake locally via luminance block matching and exports a muted WebM.
        </div>
        <FileDropzone
          accept="video/*"
          title="Upload a short handheld video to stabilize"
          description="Motion estimation runs locally in your browser Canvas."
          buttonLabel="Select Clip"
          onFile={handleFile}
        />
        {status === 'error' && statusNote && (
          <p className="text-xs text-[var(--v6-accent)]">{statusNote}</p>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-7">
        <div className="overflow-hidden rounded-lg border border-[var(--v6-border)] bg-black">
          <video src={clip.url} controls className="max-h-[42vh] w-full object-contain" />
        </div>

        <p className="font-mono text-[11px] tabular-nums text-[var(--v6-ink-muted)]">
          Input: {clip.width} × {clip.height} · {formatDuration(clip.duration)} · {formatBytes(clip.file.size)}
          {clip.duration > 20 ? ' (first 20s will be processed)' : ''}
        </p>

        {outUrl && outBlob && (
          <div className="space-y-3 rounded-lg border border-[var(--v6-border)] bg-[var(--v6-surface)] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--v6-ink)]">Stabilized output (WebM)</span>
              <span className="font-mono tabular-nums text-[var(--v6-ink-muted)]">{formatBytes(outBlob.size)}</span>
            </div>
            <video src={outUrl} controls className="max-h-[38vh] w-full rounded bg-black object-contain" />
            <button
              type="button"
              onClick={() => downloadBlob(outBlob, `${stripExtension(clip.file.name)}-stabilized.webm`)}
              className="inline-flex items-center gap-2 rounded-md bg-[var(--v6-accent)] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              <Download className="h-3.5 w-3.5" /> Download WebM
            </button>
          </div>
        )}
      </div>

      <aside className="space-y-6 lg:col-span-5">
        <div className="border-b border-[var(--v6-border)] pb-4 text-xs leading-relaxed text-[var(--v6-ink-muted)]">
          <strong className="text-[var(--v6-accent)]">Experimental tool:</strong> Uses local 2D block-matching translation stabilization + Gaussian trajectory smoothing. Audio is omitted during Canvas frame re-recording.
        </div>

        <div className="space-y-4">
          <SliderControl label="Trajectory smoothing" value={smoothing} min={3} max={24} suffix=" frames" onChange={setSmoothing} />
          <SliderControl label="Edge crop zoom" value={cropZoom} min={4} max={24} suffix="%" onChange={setCropZoom} />
          <SliderControl label="Analysis frame rate" value={fps} min={10} max={24} suffix=" fps" onChange={setFps} />
        </div>

        {(status === 'analyzing' || status === 'rendering') && (
          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono text-[11px] text-[var(--v6-ink-muted)]">
              <span>{status === 'analyzing' ? 'Analyzing motion…' : 'Rendering stabilized clip…'}</span>
              <span className="tabular-nums">{progress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--v6-surface-subtle)]">
              <div className="h-full bg-[var(--v6-accent)] transition-[width] duration-150" style={{ width: `${Math.max(2, progress)}%` }} />
            </div>
          </div>
        )}

        {statusNote && (
          <p className={`text-xs leading-relaxed ${status === 'error' ? 'text-[var(--v6-accent)]' : 'text-[var(--v6-ink-muted)]'}`}>
            {statusNote}
          </p>
        )}

        <div className="flex items-center gap-2">
          {status === 'analyzing' || status === 'rendering' ? (
            <button
              type="button"
              onClick={() => {
                cancelRef.current = true;
                setStatus('idle');
                setProgress(0);
                setStatusNote('Cancelled.');
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-md border border-[var(--v6-border-strong)] px-4 py-2.5 text-xs font-medium text-[var(--v6-ink)]"
            >
              <Square className="h-3.5 w-3.5" /> Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStabilize}
              className="flex flex-1 items-center justify-center gap-2 rounded-md bg-[var(--v6-ink)] px-4 py-2.5 text-xs font-medium text-[var(--v6-bg)] hover:opacity-85"
            >
              <Wand2 className="h-3.5 w-3.5" /> Stabilize Clip
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (clip?.url) URL.revokeObjectURL(clip.url);
              setClip(null);
              setOutBlob(null);
              setOutUrl('');
              setStatus('idle');
              setStatusNote('');
            }}
            className="rounded-md border border-[var(--v6-border)] px-3 py-2.5 text-xs font-medium text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]"
          >
            New clip
          </button>
        </div>
      </aside>
    </div>
  );
}
