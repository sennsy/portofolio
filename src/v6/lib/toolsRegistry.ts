export type ToolCategory = 'photo' | 'video' | 'design' | 'document';

export type EngineType =
  | 'Local Algorithm'
  | 'Local Canvas + Brush'
  | 'FFmpeg WASM / Fallback'
  | 'Canvas Motion'
  | 'Fabric.js Canvas'
  | 'TipTap Rich Text';

export type ToolStatus = 'Ready' | 'Experimental';

export interface ToolMeta {
  id: string;
  name: string;
  shortName: string;
  category: ToolCategory;
  categoryLabel: string;
  description: string;
  engine: EngineType;
  status: ToolStatus;
  route: string;
  featured?: boolean;
  recommended?: boolean;
  keywords: string[];
  honestNote?: string;
}

export const TOOL_CATEGORIES: {
  id: ToolCategory;
  label: string;
  description: string;
  route: string;
}[] = [
  {
    id: 'photo',
    label: 'Photo Lab',
    description: 'Sharpen, denoise, recover shadows, cut backgrounds, and match color grades pixel by pixel.',
    route: '#/photo-lab',
  },
  {
    id: 'video',
    label: 'Video Lab',
    description: 'Compress video clips with FFmpeg WASM or stabilize handheld footage locally in your browser.',
    route: '#/video-lab',
  },
  {
    id: 'design',
    label: 'Design Studio',
    description: 'Compose posters, stories, flyers, and certificates on a layered vector canvas.',
    route: '#/design-studio',
  },
  {
    id: 'document',
    label: 'Document Studio',
    description: 'Write, format, and convert rich documents with TXT, DOCX, and print-ready PDF support.',
    route: '#/document-studio',
  },
];

export const TOOLS_REGISTRY: ToolMeta[] = [
  {
    id: 'photo-enhancer',
    name: 'Photo Enhancer',
    shortName: 'Enhancer',
    category: 'photo',
    categoryLabel: 'Photo Lab',
    description: 'Adjust sharpness, edge-preserving denoise, clarity, contrast, exposure, and color balance with before-after preview.',
    engine: 'Local Algorithm',
    status: 'Ready',
    route: '#/photo-lab/enhancer',
    featured: true,
    recommended: true,
    keywords: ['sharpen', 'denoise', 'clarity', 'contrast', 'exposure', 'penjernih', 'filter'],
  },
  {
    id: 'image-upscaler',
    name: 'Image Upscaler (2x / 4x)',
    shortName: 'Upscaler',
    category: 'photo',
    categoryLabel: 'Photo Lab',
    description: 'Multi-pass Lanczos resampling with edge-aware detail sharpening for cleaner enlargements up to 4x.',
    engine: 'Local Algorithm',
    status: 'Ready',
    route: '#/photo-lab/upscaler',
    keywords: ['upscale', 'enlarge', 'resolution', '2x', '4x', 'lanczos', 'resize'],
    honestNote: 'Uses deterministic Lanczos resampling and edge-aware sharpening — not generative AI super-resolution.',
  },
  {
    id: 'background-remover',
    name: 'Background Remover',
    shortName: 'Cutout',
    category: 'photo',
    categoryLabel: 'Photo Lab',
    description: 'Remove backgrounds locally using flood-fill color tolerance, soft feathering, and erase/restore brush controls.',
    engine: 'Local Canvas + Brush',
    status: 'Ready',
    route: '#/photo-lab/background',
    featured: true,
    recommended: true,
    keywords: ['background', 'remove', 'transparent', 'png', 'cutout', 'chroma', 'brush'],
    honestNote: 'Uses local color-similarity and edge-flood segmentation with manual brush refinement so it works offline with zero model downloads.',
  },
  {
    id: 'night-enhancement',
    name: 'Night Photo Enhancer',
    shortName: 'Night Fix',
    category: 'photo',
    categoryLabel: 'Photo Lab',
    description: 'Lift dark shadows while protecting bright highlights, reduce high-ISO grain, and rebalance night lighting.',
    engine: 'Local Algorithm',
    status: 'Ready',
    route: '#/photo-lab/night',
    keywords: ['night', 'low light', 'shadow', 'recovery', 'denoise', 'dark'],
  },
  {
    id: 'portrait-enhancement',
    name: 'Portrait Enhancer',
    shortName: 'Portrait',
    category: 'photo',
    categoryLabel: 'Photo Lab',
    description: 'Subtle skin-tone luminance smoothing, balanced fill light, and gentle detail sharpening without altering identity.',
    engine: 'Local Algorithm',
    status: 'Ready',
    route: '#/photo-lab/portrait',
    keywords: ['portrait', 'face', 'skin', 'smooth', 'lighting', 'selfie'],
    honestNote: 'Checks browser FaceDetector API when available; falls back cleanly to skin-chroma weighting across the frame.',
  },
  {
    id: 'color-transfer',
    name: 'Color Grading Transfer',
    shortName: 'Color Match',
    category: 'photo',
    categoryLabel: 'Photo Lab',
    description: 'Transfer the mood, contrast, and palette of a reference image onto your photo using CIE L*a*b* Reinhard color transfer.',
    engine: 'Local Algorithm',
    status: 'Ready',
    route: '#/photo-lab/color',
    featured: true,
    recommended: true,
    keywords: ['color', 'grading', 'lut', 'transfer', 'reinhard', 'reference', 'grade', 'lab'],
  },
  {
    id: 'video-compressor',
    name: 'Video Compressor',
    shortName: 'Compressor',
    category: 'video',
    categoryLabel: 'Video Lab',
    description: 'Resize and compress video clips with High, Balanced, or Small presets, bitrate controls, and audio preservation.',
    engine: 'FFmpeg WASM / Fallback',
    status: 'Ready',
    route: '#/video-lab/compressor',
    featured: true,
    recommended: true,
    keywords: ['video', 'compress', 'mp4', 'webm', 'ffmpeg', 'bitrate', 'size'],
    honestNote: 'Loads single-threaded FFmpeg WASM from CDN on first use (no COOP/COEP headers needed). Falls back to MediaRecorder WebM if CDN is blocked.',
  },
  {
    id: 'video-stabilizer',
    name: 'Video Stabilizer',
    shortName: 'Stabilizer',
    category: 'video',
    categoryLabel: 'Video Lab',
    description: 'Estimate frame-to-frame camera shake via block matching, smooth the motion trajectory, and export stabilized WebM.',
    engine: 'Canvas Motion',
    status: 'Experimental',
    route: '#/video-lab/stabilizer',
    keywords: ['video', 'stabilize', 'shake', 'motion', 'handheld', 'gimbal'],
    honestNote: 'Best for short clips under 20 seconds. Processing speed and memory depend on your browser and device hardware.',
  },
  {
    id: 'design-studio',
    name: 'Design Studio',
    shortName: 'Design',
    category: 'design',
    categoryLabel: 'Design Studio',
    description: 'Create social posts, stories, posters, flyers, slide covers, and certificates with layers, guides, and PNG/JPG/PDF export.',
    engine: 'Fabric.js Canvas',
    status: 'Ready',
    route: '#/design-studio',
    featured: true,
    recommended: true,
    keywords: ['design', 'poster', 'flyer', 'instagram', 'story', 'certificate', 'canvas', 'layers'],
  },
  {
    id: 'document-studio',
    name: 'Document Studio',
    shortName: 'Documents',
    category: 'document',
    categoryLabel: 'Document Studio',
    description: 'Write and format formal letters, reports, proposals, and notes with tables, DOCX import/export, TXT, and PDF printing.',
    engine: 'TipTap Rich Text',
    status: 'Ready',
    route: '#/document-studio',
    featured: true,
    recommended: true,
    keywords: ['document', 'word', 'docx', 'pdf', 'txt', 'letter', 'report', 'proposal', 'notes'],
  },
];

export function getToolById(id: string): ToolMeta | undefined {
  return TOOLS_REGISTRY.find((t) => t.id === id);
}
