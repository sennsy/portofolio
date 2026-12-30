import {
  Canvas,
  Circle,
  FabricImage,
  Line,
  Polygon,
  Rect,
  Textbox,
  Triangle,
  type FabricObject,
} from 'fabric';
import {
  ArrowDown,
  ArrowUp,
  Circle as CircleIcon,
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  Image as ImageIcon,
  Lock,
  Minus,
  Redo2,
  RotateCcw,
  Save,
  Square,
  Star,
  Trash2,
  Triangle as TriangleIcon,
  Type,
  Undo2,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PrivacyNote } from '../components/shared/PrivacyNote';
import { DESIGN_TEMPLATES, type DesignTemplateDef } from '../features/design/designTemplates';
import { downloadBlob, downloadDataUrl } from '../lib/fileUtils';

interface LayerItem {
  id: number;
  label: string;
  type: string;
  visible: boolean;
  locked: boolean;
  selected: boolean;
}

interface DesignStudioPageProps {
  onOpenTool: (toolId: string) => void;
}

function getStarPoints(outerR: number, innerR: number, points = 5) {
  const arr: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / points) * i - Math.PI / 2;
    arr.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
  }
  return arr;
}

function getObjectLabel(obj: FabricObject, idx: number): string {
  if (obj.type === 'textbox' || obj.type === 'i-text' || obj.type === 'text') {
    const txt = String((obj as Textbox).text || '').replace(/\s+/g, ' ').trim();
    return txt ? txt.slice(0, 22) : `Text ${idx + 1}`;
  }
  if (obj.type === 'image') return `Image ${idx + 1}`;
  if (obj.type === 'rect') return `Rectangle ${idx + 1}`;
  if (obj.type === 'circle') return `Circle ${idx + 1}`;
  if (obj.type === 'triangle') return `Triangle ${idx + 1}`;
  if (obj.type === 'polygon') return `Star ${idx + 1}`;
  if (obj.type === 'line') return `Line ${idx + 1}`;
  return `Layer ${idx + 1}`;
}

export function DesignStudioPage({ onOpenTool }: DesignStudioPageProps) {
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const historyRef = useRef<string[]>([]);
  const historyIdxRef = useRef(-1);
  const isRestoringRef = useRef(false);

  const [docSize, setDocSize] = useState({ width: 1080, height: 1080 });
  const [zoom, setZoom] = useState(0.5);
  const [bgColor, setBgColor] = useState('#f4f2ec');
  const [layers, setLayers] = useState<LayerItem[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [selectedFill, setSelectedFill] = useState('#141413');
  const [selectedFontSize, setSelectedFontSize] = useState(48);
  const [selectedFontFamily, setSelectedFontFamily] = useState('Plus Jakarta Sans');
  const [selectedOpacity, setSelectedOpacity] = useState(100);
  const [hasSelection, setHasSelection] = useState(false);
  const [isTextSelection, setIsTextSelection] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState('social-post');

  useEffect(() => {
    onOpenTool('design-studio');
  }, [onOpenTool]);

  const refreshLayers = useCallback(() => {
    const fc = fabricRef.current;
    if (!fc) return;
    const active = fc.getActiveObject();
    const objs = fc.getObjects();
    setLayers(
      objs
        .map((obj, idx) => ({
          id: idx,
          label: getObjectLabel(obj, idx),
          type: obj.type || 'object',
          visible: obj.visible !== false,
          locked: Boolean(obj.lockMovementX && obj.lockMovementY),
          selected: obj === active,
        }))
        .reverse(),
    );

    if (active) {
      setHasSelection(true);
      const fill = typeof active.fill === 'string' ? active.fill : '#141413';
      setSelectedFill(fill.startsWith('#') ? fill : '#141413');
      setSelectedOpacity(Math.round((active.opacity ?? 1) * 100));
      if (active.type === 'textbox' || active.type === 'i-text' || active.type === 'text') {
        setIsTextSelection(true);
        const tb = active as Textbox;
        setSelectedFontSize(Math.round(tb.fontSize ?? 48));
        setSelectedFontFamily(tb.fontFamily || 'Plus Jakarta Sans');
      } else {
        setIsTextSelection(false);
      }
    } else {
      setHasSelection(false);
      setIsTextSelection(false);
    }
  }, []);

  const pushHistory = useCallback(() => {
    const fc = fabricRef.current;
    if (!fc || isRestoringRef.current) return;
    const snap = JSON.stringify(fc.toJSON());
    historyRef.current = historyRef.current.slice(0, historyIdxRef.current + 1);
    historyRef.current.push(snap);
    if (historyRef.current.length > 30) {
      historyRef.current.shift();
    } else {
      historyIdxRef.current++;
    }
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(false);
  }, []);

  const fitZoom = useCallback((w: number, h: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const maxW = Math.max(280, stage.clientWidth - 48);
    const maxH = Math.max(320, Math.min(620, window.innerHeight * 0.65));
    const scale = Math.min(maxW / w, maxH / h, 1);
    setZoom(Number(scale.toFixed(2)));
  }, []);

  const loadTemplate = useCallback(
    async (tpl: DesignTemplateDef) => {
      const fc = fabricRef.current;
      if (!fc) return;
      isRestoringRef.current = true;
      fc.clear();
      setDocSize({ width: tpl.width, height: tpl.height });
      setBgColor(tpl.background);
      setActiveTemplate(tpl.id);
      fc.backgroundColor = tpl.background;

      for (const def of tpl.objects) {
        if (def.type === 'rect') {
          fc.add(
            new Rect({
              left: def.left,
              top: def.top,
              width: def.width,
              height: def.height,
              fill: def.fill,
              rx: def.rx ?? 0,
              ry: def.ry ?? 0,
              stroke: tpl.id === 'certificate' && def.fill === 'transparent' ? '#141413' : undefined,
              strokeWidth: tpl.id === 'certificate' && def.fill === 'transparent' ? 3 : 0,
            }),
          );
        } else if (def.type === 'circle') {
          fc.add(
            new Circle({
              left: def.left,
              top: def.top,
              radius: def.radius,
              fill: def.fill,
            }),
          );
        } else if (def.type === 'text') {
          fc.add(
            new Textbox(def.text, {
              left: def.left,
              top: def.top,
              width: def.width,
              fontSize: def.fontSize,
              fontFamily: def.fontFamily,
              fontWeight: def.fontWeight,
              fill: def.fill,
              textAlign: def.textAlign ?? 'left',
              lineHeight: 1.15,
            }),
          );
        }
      }

      fc.renderAll();
      fitZoom(tpl.width, tpl.height);
      isRestoringRef.current = false;
      historyRef.current = [JSON.stringify(fc.toJSON())];
      historyIdxRef.current = 0;
      setCanUndo(false);
      setCanRedo(false);
      refreshLayers();
    },
    [fitZoom, refreshLayers],
  );

  // Initialize Fabric canvas
  useEffect(() => {
    const el = canvasElRef.current;
    if (!el) return;

    const fc = new Canvas(el, {
      width: 1080,
      height: 1080,
      backgroundColor: '#f4f2ec',
      preserveObjectStacking: true,
    });
    fabricRef.current = fc;

    // Simple center alignment snap guides
    let showCenterX = false;
    let showCenterY = false;

    fc.on('object:moving', (opt) => {
      const obj = opt.target;
      if (!obj) return;
      const centerX = fc.getWidth() / 2;
      const centerY = fc.getHeight() / 2;
      const snapThreshold = 14;
      const objCenter = obj.getCenterPoint();

      showCenterX = Math.abs(objCenter.x - centerX) < snapThreshold;
      showCenterY = Math.abs(objCenter.y - centerY) < snapThreshold;
      if (showCenterX) obj.set({ left: (obj.left ?? 0) + (centerX - objCenter.x) });
      if (showCenterY) obj.set({ top: (obj.top ?? 0) + (centerY - objCenter.y) });
    });

    fc.on('after:render', () => {
      if (!showCenterX && !showCenterY) return;
      const ctx = fc.getContext();
      ctx.save();
      ctx.strokeStyle = '#d94e34';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      if (showCenterX) {
        ctx.beginPath();
        ctx.moveTo(fc.getWidth() / 2, 0);
        ctx.lineTo(fc.getWidth() / 2, fc.getHeight());
        ctx.stroke();
      }
      if (showCenterY) {
        ctx.beginPath();
        ctx.moveTo(0, fc.getHeight() / 2);
        ctx.lineTo(fc.getWidth(), fc.getHeight() / 2);
        ctx.stroke();
      }
      ctx.restore();
    });

    fc.on('mouse:up', () => {
      if (showCenterX || showCenterY) {
        showCenterX = false;
        showCenterY = false;
        fc.requestRenderAll();
      }
    });

    const onChange = () => {
      refreshLayers();
      pushHistory();
    };

    fc.on('object:added', onChange);
    fc.on('object:modified', onChange);
    fc.on('object:removed', onChange);
    fc.on('selection:created', refreshLayers);
    fc.on('selection:updated', refreshLayers);
    fc.on('selection:cleared', refreshLayers);

    void loadTemplate(DESIGN_TEMPLATES[0]);

    return () => {
      fc.dispose();
      fabricRef.current = null;
    };
  }, [loadTemplate, pushHistory, refreshLayers]);

  // Apply zoom visually using Fabric zoom + viewport sizing
  useEffect(() => {
    const fc = fabricRef.current;
    if (!fc) return;
    fc.setDimensions({
      width: Math.round(docSize.width * zoom),
      height: Math.round(docSize.height * zoom),
    });
    fc.setZoom(zoom);
    fc.renderAll();
  }, [zoom, docSize]);

  const restoreHistoryAt = useCallback(
    async (index: number) => {
      const fc = fabricRef.current;
      const snap = historyRef.current[index];
      if (!fc || !snap) return;
      isRestoringRef.current = true;
      await fc.loadFromJSON(JSON.parse(snap));
      fc.renderAll();
      isRestoringRef.current = false;
      historyIdxRef.current = index;
      setCanUndo(index > 0);
      setCanRedo(index < historyRef.current.length - 1);
      refreshLayers();
    },
    [refreshLayers],
  );

  const handleUndo = useCallback(() => {
    if (historyIdxRef.current > 0) {
      void restoreHistoryAt(historyIdxRef.current - 1);
    }
  }, [restoreHistoryAt]);

  const handleRedo = useCallback(() => {
    if (historyIdxRef.current < historyRef.current.length - 1) {
      void restoreHistoryAt(historyIdxRef.current + 1);
    }
  }, [restoreHistoryAt]);

  const handleDuplicate = useCallback(async () => {
    const fc = fabricRef.current;
    const active = fc?.getActiveObject();
    if (!fc || !active) return;
    const cloned = await active.clone();
    cloned.set({ left: (active.left ?? 0) + 32, top: (active.top ?? 0) + 32 });
    fc.add(cloned);
    fc.setActiveObject(cloned);
    fc.requestRenderAll();
  }, []);

  const handleDelete = useCallback(() => {
    const fc = fabricRef.current;
    const active = fc?.getActiveObject();
    if (!fc || !active) return;
    fc.remove(active);
    fc.discardActiveObject();
    fc.requestRenderAll();
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const fc = fabricRef.current;
      const active = fc?.getActiveObject();
      if (active && (active as Textbox).isEditing) return;

      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (meta && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        void handleDuplicate();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && active) {
        e.preventDefault();
        handleDelete();
      } else if (active && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 2;
        if (e.key === 'ArrowLeft') active.set({ left: (active.left ?? 0) - step });
        if (e.key === 'ArrowRight') active.set({ left: (active.left ?? 0) + step });
        if (e.key === 'ArrowUp') active.set({ top: (active.top ?? 0) - step });
        if (e.key === 'ArrowDown') active.set({ top: (active.top ?? 0) + step });
        active.setCoords();
        fc?.requestRenderAll();
        pushHistory();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDelete, handleDuplicate, handleRedo, handleUndo, pushHistory]);

  const addText = () => {
    const fc = fabricRef.current;
    if (!fc) return;
    const tb = new Textbox('Double-click to edit', {
      left: docSize.width * 0.2,
      top: docSize.height * 0.42,
      width: docSize.width * 0.6,
      fontSize: 56,
      fontFamily: 'Plus Jakarta Sans',
      fontWeight: 600,
      fill: bgColor === '#141413' || bgColor === '#0f1012' || bgColor === '#161619' ? '#ffffff' : '#141413',
    });
    fc.add(tb);
    fc.setActiveObject(tb);
    fc.requestRenderAll();
  };

  const addShape = (kind: 'rect' | 'circle' | 'triangle' | 'star' | 'line') => {
    const fc = fabricRef.current;
    if (!fc) return;
    let obj: FabricObject;
    const cx = docSize.width / 2 - 110;
    const cy = docSize.height / 2 - 110;
    if (kind === 'rect') {
      obj = new Rect({ left: cx, top: cy, width: 220, height: 180, fill: '#d94e34' });
    } else if (kind === 'circle') {
      obj = new Circle({ left: cx, top: cy, radius: 110, fill: '#2c5b4c' });
    } else if (kind === 'triangle') {
      obj = new Triangle({ left: cx, top: cy, width: 220, height: 200, fill: '#1e1e22' });
    } else if (kind === 'star') {
      obj = new Polygon(getStarPoints(115, 50, 5), { left: cx, top: cy, fill: '#d99026' });
    } else {
      obj = new Line([cx, cy + 80, cx + 320, cy + 80], { stroke: '#141413', strokeWidth: 8, fill: '#141413' });
    }
    fc.add(obj);
    fc.setActiveObject(obj);
    fc.requestRenderAll();
  };

  const handleUploadImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const fc = fabricRef.current;
      if (!fc || typeof reader.result !== 'string') return;
      const img = await FabricImage.fromURL(reader.result);
      const maxDim = Math.min(docSize.width, docSize.height) * 0.65;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      img.set({
        left: docSize.width * 0.18,
        top: docSize.height * 0.18,
        scaleX: scale,
        scaleY: scale,
      });
      fc.add(img);
      fc.setActiveObject(img);
      fc.requestRenderAll();
    };
    reader.readAsDataURL(file);
  };

  const handleBgChange = (color: string) => {
    const fc = fabricRef.current;
    setBgColor(color);
    if (!fc) return;
    fc.backgroundColor = color;
    fc.requestRenderAll();
    pushHistory();
  };

  const updateActiveProp = (patch: Record<string, unknown>) => {
    const fc = fabricRef.current;
    const active = fc?.getActiveObject();
    if (!fc || !active) return;
    active.set(patch);
    fc.requestRenderAll();
    refreshLayers();
    pushHistory();
  };

  const moveLayer = (idx: number, dir: 'up' | 'down') => {
    const fc = fabricRef.current;
    if (!fc) return;
    const obj = fc.getObjects()[idx];
    if (!obj) return;
    if (dir === 'up') fc.bringObjectForward(obj);
    else fc.sendObjectBackwards(obj);
    fc.requestRenderAll();
    refreshLayers();
    pushHistory();
  };

  const toggleLayerVisible = (idx: number) => {
    const fc = fabricRef.current;
    if (!fc) return;
    const obj = fc.getObjects()[idx];
    if (!obj) return;
    obj.set({ visible: obj.visible === false });
    fc.requestRenderAll();
    refreshLayers();
  };

  const toggleLayerLock = (idx: number) => {
    const fc = fabricRef.current;
    if (!fc) return;
    const obj = fc.getObjects()[idx];
    if (!obj) return;
    const nextLocked = !(obj.lockMovementX && obj.lockMovementY);
    obj.set({
      lockMovementX: nextLocked,
      lockMovementY: nextLocked,
      lockRotation: nextLocked,
      lockScalingX: nextLocked,
      lockScalingY: nextLocked,
    });
    fc.requestRenderAll();
    refreshLayers();
  };

  const selectLayer = (idx: number) => {
    const fc = fabricRef.current;
    if (!fc) return;
    const obj = fc.getObjects()[idx];
    if (!obj) return;
    fc.setActiveObject(obj);
    fc.requestRenderAll();
    refreshLayers();
  };

  const exportImage = (format: 'png' | 'jpeg') => {
    const fc = fabricRef.current;
    if (!fc) return;
    fc.discardActiveObject();
    fc.renderAll();
    const dataUrl = fc.toDataURL({
      format,
      quality: 0.94,
      multiplier: 1 / zoom,
    });
    downloadDataUrl(dataUrl, `immszkyy-design.${format === 'jpeg' ? 'jpg' : 'png'}`);
  };

  const exportPDF = async () => {
    const fc = fabricRef.current;
    if (!fc) return;
    fc.discardActiveObject();
    fc.renderAll();
    const dataUrl = fc.toDataURL({
      format: 'jpeg',
      quality: 0.92,
      multiplier: 1 / zoom,
    });
    const { jsPDF } = await import('jspdf');
    const orientation = docSize.width >= docSize.height ? 'landscape' : 'portrait';
    const pdf = new jsPDF({
      orientation,
      unit: 'px',
      format: [docSize.width, docSize.height],
    });
    pdf.addImage(dataUrl, 'JPEG', 0, 0, docSize.width, docSize.height);
    pdf.save('immszkyy-design.pdf');
  };

  const saveProjectJson = () => {
    const fc = fabricRef.current;
    if (!fc) return;
    const payload = {
      version: 1,
      width: docSize.width,
      height: docSize.height,
      background: bgColor,
      canvas: fc.toJSON(),
    };
    downloadBlob(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      'immszkyy-design-project.json',
    );
  };

  const loadProjectJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const fc = fabricRef.current;
      if (!fc || typeof reader.result !== 'string') return;
      try {
        const parsed = JSON.parse(reader.result);
        const w = Number(parsed.width) || 1080;
        const h = Number(parsed.height) || 1080;
        setDocSize({ width: w, height: h });
        setBgColor(parsed.background || '#ffffff');
        await fc.loadFromJSON(parsed.canvas);
        fitZoom(w, h);
        fc.renderAll();
        refreshLayers();
        pushHistory();
      } catch {
        // invalid json ignored safely
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--v6-border)] pb-5">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--v6-ink-subtle)]">
            Design Studio · Fabric.js
          </p>
          <h1 className="mt-1 font-serif text-3xl font-normal tracking-tight text-[var(--v6-ink)]">
            Canvas editor
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PrivacyNote text="Projects save locally as JSON." />
        </div>
      </div>

      {/* Top action bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--v6-border)] pb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={addText} className="inline-flex items-center gap-1.5 rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--v6-ink)] hover:border-[var(--v6-ink)]">
            <Type className="h-3.5 w-3.5" /> Text
          </button>
          <button type="button" onClick={() => imageInputRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--v6-ink)] hover:border-[var(--v6-ink)]">
            <ImageIcon className="h-3.5 w-3.5" /> Image
          </button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUploadImage(f);
              e.target.value = '';
            }}
          />
          <button type="button" onClick={() => addShape('rect')} aria-label="Add rectangle" className="rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] p-1.5 text-[var(--v6-ink)] hover:border-[var(--v6-ink)]"><Square className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => addShape('circle')} aria-label="Add circle" className="rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] p-1.5 text-[var(--v6-ink)] hover:border-[var(--v6-ink)]"><CircleIcon className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => addShape('triangle')} aria-label="Add triangle" className="rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] p-1.5 text-[var(--v6-ink)] hover:border-[var(--v6-ink)]"><TriangleIcon className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => addShape('star')} aria-label="Add star" className="rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] p-1.5 text-[var(--v6-ink)] hover:border-[var(--v6-ink)]"><Star className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => addShape('line')} aria-label="Add line" className="rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] p-1.5 text-[var(--v6-ink)] hover:border-[var(--v6-ink)]"><Minus className="h-3.5 w-3.5" /></button>

          <span className="mx-1 h-4 w-px bg-[var(--v6-border)]" />

          <button type="button" onClick={handleUndo} disabled={!canUndo} aria-label="Undo" className="rounded-md border border-[var(--v6-border)] p-1.5 text-[var(--v6-ink)] disabled:opacity-35"><Undo2 className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={handleRedo} disabled={!canRedo} aria-label="Redo" className="rounded-md border border-[var(--v6-border)] p-1.5 text-[var(--v6-ink)] disabled:opacity-35"><Redo2 className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => void handleDuplicate()} disabled={!hasSelection} aria-label="Duplicate layer" className="rounded-md border border-[var(--v6-border)] p-1.5 text-[var(--v6-ink)] disabled:opacity-35"><Copy className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={handleDelete} disabled={!hasSelection} aria-label="Delete layer" className="rounded-md border border-[var(--v6-border)] p-1.5 text-[var(--v6-ink)] disabled:opacity-35"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={saveProjectJson} className="inline-flex items-center gap-1 rounded-md border border-[var(--v6-border)] px-2.5 py-1.5 text-xs text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]">
            <Save className="h-3.5 w-3.5" /> Save JSON
          </button>
          <button type="button" onClick={() => jsonInputRef.current?.click()} className="inline-flex items-center gap-1 rounded-md border border-[var(--v6-border)] px-2.5 py-1.5 text-xs text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]">
            <FolderOpen className="h-3.5 w-3.5" /> Load
          </button>
          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadProjectJson(f);
              e.target.value = '';
            }}
          />
          <button type="button" onClick={() => exportImage('png')} className="inline-flex items-center gap-1 rounded-md bg-[var(--v6-ink)] px-2.5 py-1.5 text-xs font-medium text-[var(--v6-bg)] hover:opacity-85">
            <Download className="h-3.5 w-3.5" /> PNG
          </button>
          <button type="button" onClick={() => exportImage('jpeg')} className="rounded-md border border-[var(--v6-border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--v6-ink)] hover:bg-[var(--v6-surface-subtle)]">
            JPG
          </button>
          <button type="button" onClick={() => void exportPDF()} className="rounded-md bg-[var(--v6-accent)] px-2.5 py-1.5 text-xs font-medium text-white hover:opacity-90">
            PDF
          </button>
        </div>
      </div>

      {/* Main 3-column workspace */}
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Templates left rail */}
        <aside className="space-y-5 lg:col-span-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--v6-ink-subtle)]">
              Templates
            </p>
            <div className="mt-2.5 flex flex-row flex-wrap gap-1.5 lg:flex-col">
              {DESIGN_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => void loadTemplate(tpl)}
                  className={`rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                    activeTemplate === tpl.id
                      ? 'border-[var(--v6-ink)] bg-[var(--v6-surface-subtle)] font-medium text-[var(--v6-ink)]'
                      : 'border-[var(--v6-border)] text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]'
                  }`}
                >
                  <div>{tpl.name}</div>
                  <div className="font-mono text-[10px] text-[var(--v6-ink-subtle)]">
                    {tpl.width}×{tpl.height}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--v6-border)] pt-4">
            <label className="flex items-center justify-between text-xs text-[var(--v6-ink)]">
              <span>Canvas background</span>
              <input
                type="color"
                value={bgColor}
                onChange={(e) => handleBgChange(e.target.value)}
                className="h-6 w-8 cursor-pointer rounded border border-[var(--v6-border)] bg-transparent"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                const tpl = DESIGN_TEMPLATES.find((t) => t.id === activeTemplate) ?? DESIGN_TEMPLATES[0];
                void loadTemplate({ ...tpl, objects: [] });
              }}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--v6-ink-muted)] hover:text-[var(--v6-accent)]"
            >
              <RotateCcw className="h-3 w-3" /> Clear canvas
            </button>
          </div>
        </aside>

        {/* Stage */}
        <div
          ref={stageRef}
          className="flex min-h-[420px] flex-col items-center justify-center gap-4 overflow-auto rounded-lg border border-[var(--v6-border)] bg-[var(--v6-surface-subtle)] p-6 lg:col-span-7"
        >
          <div className="border border-black/10 bg-white shadow-sm">
            <canvas ref={canvasElRef} />
          </div>

          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[var(--v6-ink-muted)]">
            <span>{docSize.width} × {docSize.height} px</span>
            <button type="button" onClick={() => setZoom((z) => Math.max(0.2, Number((z - 0.1).toFixed(2))))} aria-label="Zoom out" className="rounded p-1 hover:bg-[var(--v6-border)]"><ZoomOut className="h-3.5 w-3.5" /></button>
            <span>{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))} aria-label="Zoom in" className="rounded p-1 hover:bg-[var(--v6-border)]"><ZoomIn className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => fitZoom(docSize.width, docSize.height)} className="font-sans text-xs underline underline-offset-2">Fit</button>
          </div>
        </div>

        {/* Right inspector + Layers */}
        <aside className="space-y-6 lg:col-span-3">
          <div className="space-y-3 border-b border-[var(--v6-border)] pb-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--v6-ink-subtle)]">
              Properties
            </p>
            {!hasSelection ? (
              <p className="text-xs text-[var(--v6-ink-muted)]">
                Select any element on the canvas to adjust color, font, or opacity. Drag near the center for snap guides.
              </p>
            ) : (
              <div className="space-y-3 text-xs">
                <label className="flex items-center justify-between">
                  <span className="text-[var(--v6-ink)]">Fill / color</span>
                  <input
                    type="color"
                    value={selectedFill}
                    onChange={(e) => {
                      setSelectedFill(e.target.value);
                      updateActiveProp({ fill: e.target.value, stroke: e.target.value });
                    }}
                    className="h-6 w-9 cursor-pointer rounded border border-[var(--v6-border)] bg-transparent"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[var(--v6-ink)]">Opacity</span>
                    <span className="font-mono tabular-nums text-[var(--v6-ink-muted)]">{selectedOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={selectedOpacity}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSelectedOpacity(val);
                      updateActiveProp({ opacity: val / 100 });
                    }}
                    className="v6-slider"
                  />
                </label>

                {isTextSelection && (
                  <>
                    <label className="block space-y-1">
                      <span className="text-[var(--v6-ink)]">Font family</span>
                      <select
                        value={selectedFontFamily}
                        onChange={(e) => {
                          setSelectedFontFamily(e.target.value);
                          updateActiveProp({ fontFamily: e.target.value });
                        }}
                        className="w-full rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] px-2 py-1.5 text-xs text-[var(--v6-ink)]"
                      >
                        <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                        <option value="Fraunces">Fraunces (Serif)</option>
                        <option value="JetBrains Mono">JetBrains Mono</option>
                        <option value="Georgia">Georgia</option>
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[var(--v6-ink)]">Font size</span>
                        <span className="font-mono tabular-nums text-[var(--v6-ink-muted)]">{selectedFontSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={16}
                        max={180}
                        value={selectedFontSize}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setSelectedFontSize(val);
                          updateActiveProp({ fontSize: val });
                        }}
                        className="v6-slider"
                      />
                    </label>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--v6-ink-subtle)]">
              Layers ({layers.length})
            </p>
            {layers.length === 0 ? (
              <p className="text-xs text-[var(--v6-ink-muted)]">Canvas is empty.</p>
            ) : (
              <ul className="max-h-72 space-y-1 overflow-y-auto">
                {layers.map((layer) => (
                  <li
                    key={layer.id}
                    className={`flex items-center justify-between gap-1 rounded-md border px-2 py-1.5 text-xs ${
                      layer.selected
                        ? 'border-[var(--v6-ink)] bg-[var(--v6-surface-subtle)] text-[var(--v6-ink)]'
                        : 'border-[var(--v6-border)] text-[var(--v6-ink-muted)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectLayer(layer.id)}
                      className="min-w-0 flex-1 truncate text-left font-medium"
                    >
                      {layer.label}
                    </button>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button type="button" onClick={() => moveLayer(layer.id, 'up')} aria-label="Move layer forward" className="p-0.5 hover:text-[var(--v6-ink)]"><ArrowUp className="h-3 w-3" /></button>
                      <button type="button" onClick={() => moveLayer(layer.id, 'down')} aria-label="Move layer backward" className="p-0.5 hover:text-[var(--v6-ink)]"><ArrowDown className="h-3 w-3" /></button>
                      <button type="button" onClick={() => toggleLayerVisible(layer.id)} aria-label="Toggle visibility" className="p-0.5 hover:text-[var(--v6-ink)]">
                        {layer.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      </button>
                      <button type="button" onClick={() => toggleLayerLock(layer.id)} aria-label="Toggle lock" className="p-0.5 hover:text-[var(--v6-ink)]">
                        {layer.locked ? <Lock className="h-3 w-3 text-[var(--v6-accent)]" /> : <Unlock className="h-3 w-3" />}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
