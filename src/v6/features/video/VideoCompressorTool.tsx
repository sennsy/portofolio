import { Download, Square, Video } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FileDropzone } from '../../components/shared/FileDropzone';
import { SliderControl } from '../../components/shared/SliderControl';
import { downloadBlob, formatBytes, formatDuration, stripExtension } from '../../lib/fileUtils';

type QualityPreset = 'high' | 'balanced' | 'small';
type OutputFormat = 'mp4' | 'webm';
type ResolutionOpt = 'original' | '1080' | '720' | '480';

interface VideoMeta {
  file: File;
  url: string;
  width: number;
  height: number;
  duration: number;
}

const PRESET_KBPS: Record<QualityPreset, { bitrate: number; crf: number; label: string; desc: string }> = {
  high: { bitrate: 3500, crf: 23, label: 'High', desc: 'Crisper detail, moderate size reduction' },
  balanced: { bitrate: 1800, crf: 28, label: 'Balanced', desc: 'Practical everyday sharing size' },
  small: { bitrate: 850, crf: 33, label: 'Small', desc: 'Maximum compression for quick uploads' },
};

export function VideoCompressorTool() {
  const [meta, setMeta] = useState<VideoMeta | null>(null);
  const [preset, setPreset] = useState<QualityPreset>('balanced');
  const [format, setFormat] = useState<OutputFormat>('mp4');
  const [resolution, setResolution] = useState<ResolutionOpt>('720');
  const [bitrateKbps, setBitrateKbps] = useState<number>(PRESET_KBPS.balanced.bitrate);
  const [keepAudio, setKeepAudio] = useState(true);
  const [enginePreference, setEnginePreference] = useState<'ffmpeg' | 'mediarecorder'>('ffmpeg');

  const [status, setStatus] = useState<'idle' | 'loading' | 'processing' | 'done' | 'error'>('idle');
  const [statusNote, setStatusNote] = useState('');
  const [progress, setProgress] = useState(0);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputUrl, setOutputUrl] = useState('');
  const [usedEngine, setUsedEngine] = useState('');

  const ffmpegRef = useRef<{ terminate: () => void } | null>(null);
  const cancelRef = useRef(false);

  useEffect(() => {
    return () => {
      if (meta?.url) URL.revokeObjectURL(meta.url);
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [meta?.url, outputUrl]);

  const handleFile = (file: File) => {
    if (meta?.url) URL.revokeObjectURL(meta.url);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    setOutputBlob(null);
    setOutputUrl('');
    setStatus('idle');
    setStatusNote('');
    setProgress(0);

    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
      setMeta({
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
      setStatusNote('Could not read video metadata. Try an MP4, WebM, or MOV file.');
    };
  };

  const applyPreset = (p: QualityPreset) => {
    setPreset(p);
    setBitrateKbps(PRESET_KBPS[p].bitrate);
  };

  const targetDims = useMemo(() => {
    if (!meta) return null;
    if (resolution === 'original') return { w: meta.width, h: meta.height };
    const maxH = Number(resolution);
    if (meta.height <= maxH) return { w: meta.width, h: meta.height };
    const ratio = maxH / meta.height;
    const w = Math.round((meta.width * ratio) / 2) * 2;
    const h = Math.round(maxH / 2) * 2;
    return { w, h };
  }, [meta, resolution]);

  const estimatedBytes = useMemo(() => {
    if (!meta || !Number.isFinite(meta.duration)) return 0;
    const audioKbps = keepAudio ? 96 : 0;
    return Math.round((meta.duration * (bitrateKbps + audioKbps) * 1000) / 8);
  }, [meta, bitrateKbps, keepAudio]);

  const runFFmpeg = async () => {
    if (!meta || !targetDims) return;
    setStatus('loading');
    setStatusNote('Loading single-threaded FFmpeg WASM core…');
    setProgress(0);

    const [{ FFmpeg, CORE_URL }, { fetchFile, toBlobURL }] = await Promise.all([
      import('@ffmpeg/ffmpeg'),
      import('@ffmpeg/util'),
    ]);

    if (cancelRef.current) return;

    const ffmpeg = new FFmpeg();
    ffmpegRef.current = ffmpeg;

    ffmpeg.on('progress', ({ progress: p }: { progress: number }) => {
      if (Number.isFinite(p)) {
        setProgress(Math.max(0, Math.min(100, Math.round(p * 100))));
      }
    });

    const coreBase = CORE_URL.replace(/\/ffmpeg-core\.js$/, '');
    const coreURL = await toBlobURL(`${coreBase}/ffmpeg-core.js`, 'text/javascript');
    const wasmURL = await toBlobURL(`${coreBase}/ffmpeg-core.wasm`, 'application/wasm');

    if (cancelRef.current) {
      ffmpeg.terminate();
      return;
    }

    await ffmpeg.load({ coreURL, wasmURL });

    setStatus('processing');
    setStatusNote('Compressing video locally with FFmpeg WASM…');

    const inExt = meta.file.name.includes('.') ? meta.file.name.slice(meta.file.name.lastIndexOf('.')) : '.mp4';
    const inName = `input${inExt}`;
    const outName = `output.${format}`;

    await ffmpeg.writeFile(inName, await fetchFile(meta.file));

    const args: string[] = ['-i', inName];
    if (resolution !== 'original' && targetDims.h < meta.height) {
      args.push('-vf', `scale=${targetDims.w}:${targetDims.h}`);
    }

    if (format === 'mp4') {
      args.push(
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-b:v', `${bitrateKbps}k`,
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
      );
      if (keepAudio) args.push('-c:a', 'aac', '-b:a', '96k');
      else args.push('-an');
    } else {
      args.push(
        '-c:v', 'libvpx',
        '-b:v', `${bitrateKbps}k`,
        '-deadline', 'realtime',
        '-cpu-used', '4',
      );
      if (keepAudio) args.push('-c:a', 'libvorbis', '-b:a', '96k');
      else args.push('-an');
    }

    args.push('-y', outName);
    const exitCode = await ffmpeg.exec(args);
    if (cancelRef.current) return;
    if (exitCode !== 0) throw new Error(`FFmpeg exited with code ${exitCode}.`);

    const data = await ffmpeg.readFile(outName);
    const mime = format === 'mp4' ? 'video/mp4' : 'video/webm';
    const bytes = data instanceof Uint8Array ? new Uint8Array(data) : new TextEncoder().encode(String(data));
    const blob = new Blob([bytes], { type: mime });
    ffmpeg.terminate();
    ffmpegRef.current = null;

    setUsedEngine('FFmpeg WASM (single-threaded)');
    setOutputBlob(blob);
    setOutputUrl(URL.createObjectURL(blob));
    setProgress(100);
    setStatus('done');
    setStatusNote('Compression complete.');
  };

  const runMediaRecorderFallback = async () => {
    if (!meta || !targetDims) return;
    if (typeof MediaRecorder === 'undefined') {
      throw new Error('MediaRecorder API is not supported in this browser.');
    }

    setStatus('processing');
    setStatusNote('Compressing via real-time browser MediaRecorder (WebM fallback)…');
    setProgress(0);

    const video = document.createElement('video');
    video.src = meta.url;
    video.muted = !keepAudio;
    video.playsInline = true;
    await video.play().catch(() => {
      video.muted = true;
      return video.play();
    });
    video.pause();
    video.currentTime = 0;

    const canvas = document.createElement('canvas');
    canvas.width = targetDims.w;
    canvas.height = targetDims.h;
    const ctx = canvas.getContext('2d')!;
    const canvasStream = canvas.captureStream(30);

    let combinedStream = canvasStream;
    if (keepAudio) {
      const cap = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream;
      if (typeof cap === 'function') {
        try {
          const vStream = cap.call(video);
          const audioTracks = vStream.getAudioTracks();
          if (audioTracks.length > 0) {
            combinedStream = new MediaStream([...canvasStream.getVideoTracks(), ...audioTracks]);
          }
        } catch {
          // continue video-only
        }
      }
    }

    const mimeCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
    const recorder = new MediaRecorder(combinedStream, {
      mimeType: chosenMime,
      videoBitsPerSecond: bitrateKbps * 1000,
    });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    const finished = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
      recorder.onerror = () => reject(new Error('MediaRecorder encoding failed.'));
    });

    recorder.start(250);
    await video.play();

    await new Promise<void>((resolve) => {
      const tick = () => {
        if (cancelRef.current || video.ended) {
          recorder.stop();
          video.pause();
          resolve();
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        if (meta.duration > 0) {
          setProgress(Math.min(99, Math.round((video.currentTime / meta.duration) * 100)));
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    if (cancelRef.current) return;
    const blob = await finished;
    setUsedEngine('MediaRecorder WebM fallback');
    setOutputBlob(blob);
    setOutputUrl(URL.createObjectURL(blob));
    setProgress(100);
    setStatus('done');
    setStatusNote('WebM fallback compression complete.');
  };

  const handleCompress = async () => {
    if (!meta) return;
    cancelRef.current = false;
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    setOutputBlob(null);
    setOutputUrl('');

    try {
      if (enginePreference === 'ffmpeg') {
        try {
          await runFFmpeg();
        } catch (ffErr) {
          if (cancelRef.current) return;
          setStatusNote(
            `FFmpeg WASM could not run (${ffErr instanceof Error ? ffErr.message : 'CDN blocked'}). Switching to WebM MediaRecorder fallback…`,
          );
          await runMediaRecorderFallback();
        }
      } else {
        await runMediaRecorderFallback();
      }
    } catch (e) {
      if (cancelRef.current) return;
      setStatus('error');
      setStatusNote(e instanceof Error ? e.message : 'Video compression failed.');
    }
  };

  const handleCancel = () => {
    cancelRef.current = true;
    try {
      ffmpegRef.current?.terminate();
    } catch {
      // ignore
    }
    ffmpegRef.current = null;
    setStatus('idle');
    setProgress(0);
    setStatusNote('Compression cancelled.');
  };

  if (!meta) {
    return (
      <div className="space-y-4">
        <FileDropzone
          accept="video/*"
          title="Upload a video clip to compress"
          description="Loads single-threaded FFmpeg WASM on demand (no server upload). Falls back to WebM MediaRecorder if blocked."
          buttonLabel="Select Video"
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
          <video src={meta.url} controls className="max-h-[46vh] w-full object-contain" />
        </div>

        <dl className="grid grid-cols-2 gap-4 border-y border-[var(--v6-border)] py-4 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-[var(--v6-ink-subtle)]">File size</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[var(--v6-ink)]">{formatBytes(meta.file.size)}</dd>
          </div>
          <div>
            <dt className="text-[var(--v6-ink-subtle)]">Resolution</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[var(--v6-ink)]">{meta.width} × {meta.height}</dd>
          </div>
          <div>
            <dt className="text-[var(--v6-ink-subtle)]">Duration</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[var(--v6-ink)]">{formatDuration(meta.duration)}</dd>
          </div>
          <div>
            <dt className="text-[var(--v6-ink-subtle)]">Est. output</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[var(--v6-accent)]">~{formatBytes(estimatedBytes)}</dd>
          </div>
        </dl>

        {outputUrl && outputBlob && (
          <div className="space-y-3 rounded-lg border border-[var(--v6-border)] bg-[var(--v6-surface)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[var(--v6-ink)]">Compressed output ({usedEngine})</span>
              <span className="font-mono tabular-nums text-[var(--v6-ink-muted)]">
                {formatBytes(meta.file.size)} → {formatBytes(outputBlob.size)} (
                {Math.round((1 - outputBlob.size / Math.max(1, meta.file.size)) * 100)}% saved)
              </span>
            </div>
            <video src={outputUrl} controls className="max-h-[38vh] w-full rounded bg-black object-contain" />
            <button
              type="button"
              onClick={() => {
                const ext = outputBlob.type.includes('mp4') ? 'mp4' : 'webm';
                downloadBlob(outputBlob, `${stripExtension(meta.file.name)}-compressed.${ext}`);
              }}
              className="inline-flex items-center gap-2 rounded-md bg-[var(--v6-accent)] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              <Download className="h-3.5 w-3.5" /> Download compressed video
            </button>
          </div>
        )}
      </div>

      <aside className="space-y-6 lg:col-span-5">
        <div className="space-y-2">
          <span className="text-xs font-medium text-[var(--v6-ink)]">Quality preset</span>
          <div className="grid grid-cols-3 gap-1.5">
            {(['high', 'balanced', 'small'] as QualityPreset[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => applyPreset(p)}
                className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
                  preset === p
                    ? 'border-[var(--v6-ink)] bg-[var(--v6-ink)] text-[var(--v6-bg)]'
                    : 'border-[var(--v6-border)] text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]'
                }`}
              >
                {PRESET_KBPS[p].label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[var(--v6-ink-subtle)]">{PRESET_KBPS[preset].desc}</p>
        </div>

        <SliderControl
          label="Target video bitrate"
          value={bitrateKbps}
          min={300}
          max={6000}
          step={100}
          suffix=" kbps"
          onChange={setBitrateKbps}
        />

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-[var(--v6-ink)]">Resolution</span>
            <select
              value={resolution}
              onChange={(e) => setResolution(e.target.value as ResolutionOpt)}
              className="w-full rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] px-2.5 py-2 text-xs text-[var(--v6-ink)]"
            >
              <option value="original">Original ({meta.width}×{meta.height})</option>
              <option value="1080">Max 1080p</option>
              <option value="720">Max 720p</option>
              <option value="480">Max 480p</option>
            </select>
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-[var(--v6-ink)]">Format</span>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as OutputFormat)}
              className="w-full rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] px-2.5 py-2 text-xs text-[var(--v6-ink)]"
            >
              <option value="mp4">MP4 (H.264)</option>
              <option value="webm">WebM (VP8/VP9)</option>
            </select>
          </label>
        </div>

        <div className="space-y-2 border-y border-[var(--v6-border)] py-4 text-xs">
          <label className="flex items-center justify-between gap-2">
            <span className="text-[var(--v6-ink)]">Preserve audio track</span>
            <input
              type="checkbox"
              checked={keepAudio}
              onChange={(e) => setKeepAudio(e.target.checked)}
              className="h-4 w-4 accent-[var(--v6-accent)]"
            />
          </label>
          <label className="block space-y-1 pt-2">
            <span className="text-[var(--v6-ink-muted)]">Compression engine</span>
            <select
              value={enginePreference}
              onChange={(e) => setEnginePreference(e.target.value as 'ffmpeg' | 'mediarecorder')}
              className="w-full rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] px-2.5 py-2 text-xs text-[var(--v6-ink)]"
            >
              <option value="ffmpeg">FFmpeg WASM (auto-fallback to WebM)</option>
              <option value="mediarecorder">Browser MediaRecorder (fast WebM, real-time)</option>
            </select>
          </label>
        </div>

        {(status === 'loading' || status === 'processing') && (
          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono text-[11px] text-[var(--v6-ink-muted)]">
              <span>{status === 'loading' ? 'Initializing engine…' : 'Encoding…'}</span>
              <span className="tabular-nums">{progress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--v6-surface-subtle)]">
              <div
                className="h-full bg-[var(--v6-accent)] transition-[width] duration-150"
                style={{ width: `${Math.max(2, progress)}%` }}
              />
            </div>
          </div>
        )}

        {statusNote && (
          <p className={`text-xs leading-relaxed ${status === 'error' ? 'text-[var(--v6-accent)]' : 'text-[var(--v6-ink-muted)]'}`}>
            {statusNote}
          </p>
        )}

        <div className="flex items-center gap-2">
          {status === 'loading' || status === 'processing' ? (
            <button
              type="button"
              onClick={handleCancel}
              className="flex flex-1 items-center justify-center gap-2 rounded-md border border-[var(--v6-border-strong)] px-4 py-2.5 text-xs font-medium text-[var(--v6-ink)] hover:bg-[var(--v6-surface-subtle)]"
            >
              <Square className="h-3.5 w-3.5" /> Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCompress}
              className="flex flex-1 items-center justify-center gap-2 rounded-md bg-[var(--v6-ink)] px-4 py-2.5 text-xs font-medium text-[var(--v6-bg)] hover:opacity-85"
            >
              <Video className="h-3.5 w-3.5" /> Compress Video
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (meta?.url) URL.revokeObjectURL(meta.url);
              setMeta(null);
              setOutputBlob(null);
              setOutputUrl('');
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
