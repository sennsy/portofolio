export interface DesignTemplateDef {
  id: string;
  name: string;
  width: number;
  height: number;
  background: string;
  objects: Array<
    | {
        type: 'rect';
        left: number;
        top: number;
        width: number;
        height: number;
        fill: string;
        rx?: number;
        ry?: number;
      }
    | {
        type: 'circle';
        left: number;
        top: number;
        radius: number;
        fill: string;
      }
    | {
        type: 'text';
        left: number;
        top: number;
        width: number;
        text: string;
        fontSize: number;
        fontFamily: string;
        fontWeight: string | number;
        fill: string;
        textAlign?: 'left' | 'center' | 'right';
      }
  >;
}

export const DESIGN_TEMPLATES: DesignTemplateDef[] = [
  {
    id: 'social-post',
    name: 'Social Post',
    width: 1080,
    height: 1080,
    background: '#f4f2ec',
    objects: [
      { type: 'rect', left: 72, top: 72, width: 936, height: 936, fill: '#141413' },
      { type: 'circle', left: 680, top: 140, radius: 130, fill: '#d94e34' },
      {
        type: 'text',
        left: 140,
        top: 150,
        width: 500,
        text: 'EDITION 06',
        fontSize: 28,
        fontFamily: 'JetBrains Mono',
        fontWeight: 500,
        fill: '#d9d6ce',
      },
      {
        type: 'text',
        left: 140,
        top: 430,
        width: 800,
        text: 'Crafted in quiet detail.',
        fontSize: 112,
        fontFamily: 'Fraunces',
        fontWeight: 500,
        fill: '#f6f5f0',
      },
      {
        type: 'text',
        left: 140,
        top: 850,
        width: 680,
        text: 'Replace this copy with your own announcement or quote.',
        fontSize: 32,
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 400,
        fill: '#b8b5ad',
      },
    ],
  },
  {
    id: 'ig-story',
    name: 'Instagram Story',
    width: 1080,
    height: 1920,
    background: '#161619',
    objects: [
      { type: 'rect', left: 80, top: 120, width: 920, height: 8, fill: '#f0654a' },
      {
        type: 'text',
        left: 80,
        top: 180,
        width: 600,
        text: 'NOW OPEN · 2026',
        fontSize: 30,
        fontFamily: 'JetBrains Mono',
        fontWeight: 500,
        fill: '#a6a5a0',
      },
      {
        type: 'text',
        left: 80,
        top: 660,
        width: 900,
        text: 'Weekend Studio Notes',
        fontSize: 128,
        fontFamily: 'Fraunces',
        fontWeight: 500,
        fill: '#f4f3ee',
      },
      {
        type: 'text',
        left: 80,
        top: 1080,
        width: 820,
        text: 'Add photos, schedules, or event details directly on the canvas.',
        fontSize: 42,
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 400,
        fill: '#c7c6c0',
      },
      { type: 'rect', left: 80, top: 1620, width: 420, height: 96, fill: '#f0654a' },
      {
        type: 'text',
        left: 112,
        top: 1648,
        width: 360,
        text: 'SWIPE UP',
        fontSize: 32,
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 700,
        fill: '#ffffff',
        textAlign: 'center',
      },
    ],
  },
  {
    id: 'poster',
    name: 'Poster',
    width: 1080,
    height: 1520,
    background: '#f6f4ee',
    objects: [
      { type: 'circle', left: 260, top: 280, radius: 280, fill: '#d94e34' },
      { type: 'rect', left: 96, top: 96, width: 888, height: 1328, fill: 'rgba(20,20,19,0.06)' },
      {
        type: 'text',
        left: 110,
        top: 120,
        width: 860,
        text: 'VISUAL EXHIBITION',
        fontSize: 30,
        fontFamily: 'JetBrains Mono',
        fontWeight: 500,
        fill: '#1c1c1a',
      },
      {
        type: 'text',
        left: 110,
        top: 900,
        width: 860,
        text: 'Light & Shadow',
        fontSize: 126,
        fontFamily: 'Fraunces',
        fontWeight: 500,
        fill: '#141413',
      },
      {
        type: 'text',
        left: 110,
        top: 1260,
        width: 860,
        text: 'Saturday · 19:00 · Main Gallery Hall',
        fontSize: 34,
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 500,
        fill: '#4c4b47',
      },
    ],
  },
  {
    id: 'flyer',
    name: 'Flyer',
    width: 1080,
    height: 1400,
    background: '#ffffff',
    objects: [
      { type: 'rect', left: 0, top: 0, width: 1080, height: 500, fill: '#19221d' },
      {
        type: 'text',
        left: 84,
        top: 110,
        width: 900,
        text: 'COMMUNITY WORKSHOP',
        fontSize: 26,
        fontFamily: 'JetBrains Mono',
        fontWeight: 500,
        fill: '#d6dfd6',
      },
      {
        type: 'text',
        left: 84,
        top: 190,
        width: 900,
        text: 'Build Together',
        fontSize: 104,
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 700,
        fill: '#ffffff',
      },
      {
        type: 'text',
        left: 84,
        top: 600,
        width: 912,
        text: 'Hands-on session covering design composition, typography, and digital storytelling.',
        fontSize: 42,
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 400,
        fill: '#232321',
      },
      { type: 'rect', left: 84, top: 1080, width: 912, height: 180, fill: '#f3f1ea' },
      {
        type: 'text',
        left: 120,
        top: 1136,
        width: 840,
        text: 'Location: Creative Space Studio · Free Entry',
        fontSize: 34,
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 600,
        fill: '#141413',
      },
    ],
  },
  {
    id: 'presentation',
    name: 'Slide Cover',
    width: 1280,
    height: 720,
    background: '#0f1012',
    objects: [
      { type: 'rect', left: 0, top: 0, width: 18, height: 720, fill: '#f0654a' },
      {
        type: 'text',
        left: 96,
        top: 150,
        width: 600,
        text: 'PROJECT PROPOSAL · 2026',
        fontSize: 22,
        fontFamily: 'JetBrains Mono',
        fontWeight: 500,
        fill: '#9a9994',
      },
      {
        type: 'text',
        left: 96,
        top: 230,
        width: 1020,
        text: 'Creative Direction & Brand System',
        fontSize: 84,
        fontFamily: 'Fraunces',
        fontWeight: 500,
        fill: '#f5f4ef',
      },
      {
        type: 'text',
        left: 96,
        top: 520,
        width: 680,
        text: 'Prepared by IMMSZKYY Studio',
        fontSize: 26,
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 400,
        fill: '#a6a5a0',
      },
    ],
  },
  {
    id: 'certificate',
    name: 'Certificate',
    width: 1280,
    height: 900,
    background: '#fbfaf6',
    objects: [
      { type: 'rect', left: 48, top: 48, width: 1184, height: 804, fill: 'transparent' },
      { type: 'rect', left: 88, top: 88, width: 1104, height: 6, fill: '#d94e34' },
      {
        type: 'text',
        left: 140,
        top: 155,
        width: 1000,
        text: 'CERTIFICATE OF APPRECIATION',
        fontSize: 28,
        fontFamily: 'JetBrains Mono',
        fontWeight: 500,
        fill: '#6c6a64',
        textAlign: 'center',
      },
      {
        type: 'text',
        left: 140,
        top: 320,
        width: 1000,
        text: 'Recipient Name',
        fontSize: 92,
        fontFamily: 'Fraunces',
        fontWeight: 500,
        fill: '#141413',
        textAlign: 'center',
      },
      {
        type: 'text',
        left: 220,
        top: 490,
        width: 840,
        text: 'For thoughtful contribution, craftsmanship, and participation in the 2026 creative studio program.',
        fontSize: 28,
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 400,
        fill: '#4d4c48',
        textAlign: 'center',
      },
      { type: 'rect', left: 460, top: 710, width: 360, height: 2, fill: '#141413' },
      {
        type: 'text',
        left: 420,
        top: 728,
        width: 440,
        text: 'Authorized Signature',
        fontSize: 20,
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 500,
        fill: '#6c6a64',
        textAlign: 'center',
      },
    ],
  },
];
