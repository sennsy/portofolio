import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { V1_COFFEE_VARIANTS, type V1CoffeeVariant } from './v1-data';
import { tightenCupAssembly, type CupMeshMap } from './cup-tighten';

interface CupScene3DProps {
  activeIndex: number;
  scrollProgress: number;
  onSelectIndex: (index: number) => void;
}

function detectSoftwareGl(): { unavailable: boolean; isSoftware: boolean } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { unavailable: true, isSoftware: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return {
      unavailable: false,
      isSoftware: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu),
    };
  } catch {
    return { unavailable: true, isSoftware: true };
  }
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function createMonochromeLabelTexture(
  item: V1CoffeeVariant,
  maxAniso: number,
  qrImg: HTMLImageElement | null
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 820;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const teeth = 20;
  const toothW = 24;
  ctx.beginPath();
  ctx.moveTo(toothW, 20);
  ctx.lineTo(canvas.width - toothW, 20);
  for (let i = 0; i <= teeth; i++) {
    const y = 20 + (i / teeth) * (canvas.height - 40);
    ctx.lineTo(i % 2 === 0 ? canvas.width - 8 : canvas.width - toothW, y);
  }
  ctx.lineTo(toothW, canvas.height - 20);
  for (let i = teeth; i >= 0; i--) {
    const y = 20 + (i / teeth) * (canvas.height - 40);
    ctx.lineTo(i % 2 === 0 ? 8 : toothW, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#efefef';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(15, 15, 16, 0.25)';
  ctx.stroke();

  const padX = 76;
  const maxW = canvas.width - padX * 2;

  ctx.fillStyle = '#111113';
  ctx.font = '700 54px Poppins, system-ui, sans-serif';
  ctx.fillText(item.displayName.toUpperCase(), padX, 118, maxW);

  ctx.fillStyle = '#4f4f56';
  ctx.font = '500 28px "IBM Plex Mono", monospace';
  ctx.fillText(item.biji, padX, 168, maxW);

  ctx.strokeStyle = 'rgba(17, 17, 19, 0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, 202);
  ctx.lineTo(canvas.width - padX, 202);
  ctx.stroke();

  ctx.fillStyle = '#19191c';
  ctx.font = '400 34px Poppins, system-ui, sans-serif';
  const lines = wrapLines(ctx, item.kalimat, maxW, 3);
  lines.forEach((line, idx) => {
    ctx.fillText(line, padX, 268 + idx * 48);
  });

  const qx = padX;
  const qy = 434;
  const qs = 224;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(qx, qy, qs, qs);
  if (qrImg && qrImg.complete && qrImg.naturalWidth > 0) {
    ctx.drawImage(qrImg, qx + 8, qy + 8, qs - 16, qs - 16);
  } else {
    ctx.strokeStyle = '#111113';
    ctx.lineWidth = 4;
    ctx.strokeRect(qx + 4, qy + 4, qs - 8, qs - 8);
  }

  ctx.fillStyle = '#111113';
  ctx.font = '600 25px "IBM Plex Mono", monospace';
  ctx.fillText('SCAN QR DI /D-ALAY-CAFE', padX, 718);
  ctx.fillStyle = '#4f4f56';
  ctx.font = '400 23px Poppins, system-ui, sans-serif';
  ctx.fillText(item.badge, padX, 756);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createMonochromeLogoTexture(
  img: HTMLImageElement,
  maxAniso: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.filter = 'grayscale(100%) contrast(1.18) brightness(1.06)';
    ctx.drawImage(img, 0, 0, size, size);
    ctx.filter = 'none';
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function CupScene3D({
  activeIndex,
  scrollProgress,
  onSelectIndex,
}: CupScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [modelReady, setModelReady] = useState(false);
  const [dockVisible, setDockVisible] = useState(true);

  const activeIndexRef = useRef(activeIndex);
  const scrollProgressRef = useRef(scrollProgress);
  const apiRef = useRef<{
    applyVariant: (item: V1CoffeeVariant, kick?: boolean) => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
    const item = V1_COFFEE_VARIANTS[activeIndex];
    if (item && apiRef.current) {
      apiRef.current.applyVariant(item, true);
    }
  }, [activeIndex]);

  useEffect(() => {
    scrollProgressRef.current = scrollProgress;
    apiRef.current?.requestRender();
  }, [scrollProgress]);

  useEffect(() => {
    const hostEl = mountRef.current;
    if (!hostEl) return;

    const probe = detectSoftwareGl();
    if (probe.unavailable) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !probe.isSoftware,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      probe.isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(hostEl.clientWidth || 420, hostEl.clientHeight || 460);
    hostEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // Fall back to direct studio rig if PMREM compile is unavailable
    }

    const camera = new THREE.PerspectiveCamera(
      25,
      (hostEl.clientWidth || 420) / (hostEl.clientHeight || 460),
      0.02,
      10
    );
    camera.position.set(0, 0.094, 0.43);
    camera.lookAt(0, 0.072, 0);

    // Balanced monochrome studio lighting rig
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(-1.1, 1.5, 1.0);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xf2f2f5, 0x26262a, 1.0);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xd4d4dc, 1.4);
    rimLight.position.set(1.15, 0.65, -0.95);
    scene.add(rimLight);

    // Soft radial contact shadow directly beneath cup base
    const shCanvas = document.createElement('canvas');
    shCanvas.width = 256;
    shCanvas.height = 256;
    const shCtx = shCanvas.getContext('2d');
    if (shCtx) {
      const grad = shCtx.createRadialGradient(128, 128, 10, 128, 128, 118);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
      grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      shCtx.fillStyle = grad;
      shCtx.fillRect(0, 0, 256, 256);
    }
    const shadowTex = new THREE.CanvasTexture(shCanvas);
    const shadowGeo = new THREE.PlaneGeometry(0.14, 0.11);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0.008, 0.0002, -0.004);
    scene.add(shadowPlane);

    const pivot = new THREE.Group();
    scene.add(pivot);

    const parts: CupMeshMap = {};
    const labelTexCache = new Map<string, THREE.CanvasTexture>();
    const qrCache = new Map<string, HTMLImageElement>();
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let disposed = false;
    let modelLoaded = false;
    let frameId = 0;
    let busy = false;
    let dirty = false;
    let activeItem: V1CoffeeVariant = V1_COFFEE_VARIANTS[activeIndexRef.current];
    let logoTex: THREE.CanvasTexture | null = null;

    const animState = {
      rotY: activeItem.targetRotY,
      targetRotY: activeItem.targetRotY,
      tiltX: 0,
      tiltZ: 0,
      pointerX: 0,
      pointerY: 0,
      targetPointerX: 0,
      targetPointerY: 0,
      kickOffset: 0,
    };

    const tempColor = new THREE.Color();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const renderOnce = () => {
      if (disposed) return;

      const p = Math.max(0, Math.min(1, scrollProgressRef.current));
      const baseItem = V1_COFFEE_VARIANTS[activeIndexRef.current] ?? V1_COFFEE_VARIANTS[0];
      const scrollSpin = reduceMotion ? baseItem.targetRotY : -0.1 + p * Math.PI * 1.45;
      animState.targetRotY = scrollSpin + animState.kickOffset;

      const damp = reduceMotion || probe.isSoftware ? 1 : 0.12;
      animState.rotY += (animState.targetRotY - animState.rotY) * damp;
      animState.pointerX += (animState.targetPointerX - animState.pointerX) * damp;
      animState.pointerY += (animState.targetPointerY - animState.pointerY) * damp;
      animState.tiltX += (animState.pointerY * 0.08 - animState.tiltX) * damp;
      animState.tiltZ += ((reduceMotion ? 0 : Math.sin(p * Math.PI * 2) * 0.04) - animState.tiltZ) * damp;
      animState.kickOffset *= reduceMotion ? 0 : 0.92;

      pivot.rotation.y = animState.rotY + animState.pointerX * 0.24;
      pivot.rotation.x = animState.tiltX;
      pivot.rotation.z = animState.tiltZ;
      pivot.position.y = reduceMotion ? 0 : Math.sin(p * Math.PI) * 0.005;

      renderer.render(scene, camera);

      const moving =
        Math.abs(animState.targetRotY - animState.rotY) > 0.0015 ||
        Math.abs(animState.targetPointerX - animState.pointerX) > 0.002 ||
        Math.abs(animState.targetPointerY - animState.pointerY) > 0.002 ||
        Math.abs(animState.kickOffset) > 0.002;

      if (moving && !probe.isSoftware) {
        dirty = true;
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (busy) {
        dirty = true;
        return;
      }
      busy = true;
      frameId = window.requestAnimationFrame(() => {
        dirty = false;
        renderOnce();
        const done = () => {
          busy = false;
          if (dirty && !disposed) requestRender();
        };
        if (probe.isSoftware) afterDraw(done);
        else done();
      });
    };

    const applyVariant = (item: V1CoffeeVariant, kick = false) => {
      activeItem = item;
      if (!modelLoaded) return;

      if (parts.cairan_bawah) {
        const mat = parts.cairan_bawah.material as THREE.MeshPhysicalMaterial;
        tempColor.set(item.lowTone);
        mat.color.copy(tempColor);
        mat.roughness = item.lowRoughness;
        mat.needsUpdate = true;
      }
      if (parts.cairan_atas) {
        const mat = parts.cairan_atas.material as THREE.MeshPhysicalMaterial;
        tempColor.set(item.hasCream ? item.topTone : item.lowTone);
        mat.color.copy(tempColor);
        mat.roughness = item.hasCream ? 0.42 : item.lowRoughness;
        mat.clearcoat = item.hasCream ? 0.08 : 0.42;
        mat.needsUpdate = true;
      }
      if (parts.label) {
        let qrImg = qrCache.get(item.slug);
        if (!qrImg) {
          qrImg = new Image();
          qrImg.decoding = 'async';
          qrImg.onload = () => {
            if (disposed) return;
            const prev = labelTexCache.get(item.slug);
            const refreshed = createMonochromeLabelTexture(item, maxAniso, qrImg ?? null);
            labelTexCache.set(item.slug, refreshed);
            if (prev) prev.dispose();
            if (activeItem.slug === item.slug && parts.label) {
              const mat = parts.label.material as THREE.MeshStandardMaterial;
              mat.map = refreshed;
              mat.needsUpdate = true;
              requestRender();
            }
          };
          qrImg.src = item.qrPath;
          qrCache.set(item.slug, qrImg);
        }

        let tex = labelTexCache.get(item.slug);
        if (!tex) {
          tex = createMonochromeLabelTexture(item, maxAniso, qrImg);
          labelTexCache.set(item.slug, tex);
        }
        const mat = parts.label.material as THREE.MeshStandardMaterial;
        mat.map = tex;
        mat.transparent = true;
        mat.alphaTest = 0.22;
        mat.polygonOffset = true;
        mat.polygonOffsetFactor = -1;
        mat.polygonOffsetUnits = -1;
        mat.needsUpdate = true;
      }

      if (kick && !reduceMotion) {
        animState.kickOffset += 0.18;
      }
      requestRender();
    };

    apiRef.current = { applyVariant, requestRender };

    // Load monochrome front emblem texture
    const logoImg = new Image();
    logoImg.decoding = 'async';
    logoImg.onload = () => {
      if (disposed) return;
      logoTex = createMonochromeLogoTexture(logoImg, maxAniso);
      if (parts.logo_depan) {
        const mat = parts.logo_depan.material as THREE.MeshStandardMaterial;
        mat.map = logoTex;
        mat.needsUpdate = true;
        requestRender();
      }
    };
    logoImg.src = '/d-alay-cafe/assets/img/logo-emblem.webp';

    const loader = new GLTFLoader();
    loader.load(
      '/d-alay-cafe/assets/model/gelas.glb',
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        root.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          parts[obj.name] = obj;

          if (obj.name === 'badan') {
            obj.material = new THREE.MeshPhysicalMaterial({
              color: 0xf4f4f6,
              roughness: 0.08,
              metalness: 0.04,
              ior: 1.54,
              reflectivity: 0.9,
              transparent: true,
              opacity: 0.22,
              depthWrite: false,
              clearcoat: 1.0,
              clearcoatRoughness: 0.05,
              envMapIntensity: 1.5,
              side: THREE.DoubleSide,
            });
            obj.renderOrder = 4;
          } else if (obj.name === 'cairan_bawah' || obj.name === 'cairan_atas') {
            obj.material = new THREE.MeshPhysicalMaterial({
              color: obj.name === 'cairan_bawah' ? 0x111113 : 0x18181c,
              roughness: 0.2,
              metalness: 0.02,
              clearcoat: 0.35,
              clearcoatRoughness: 0.16,
            });
            obj.renderOrder = 1;
          } else if (obj.name === 'tutup' || obj.name === 'hati') {
            obj.material = new THREE.MeshStandardMaterial({
              color: obj.name === 'tutup' ? 0x1c1c1f : 0x26262a,
              roughness: 0.62,
              metalness: 0.08,
            });
            obj.renderOrder = 2;
          } else if (obj.name === 'es') {
            obj.material = new THREE.MeshPhysicalMaterial({
              color: 0xe6e6ec,
              roughness: 0.1,
              metalness: 0.0,
              transparent: true,
              opacity: 0.42,
              depthWrite: false,
            });
            obj.renderOrder = 3;
          } else if (obj.name === 'embun') {
            obj.material = new THREE.MeshPhysicalMaterial({
              color: 0xffffff,
              roughness: 0.06,
              metalness: 0.0,
              clearcoat: 1.0,
              clearcoatRoughness: 0.04,
              transparent: true,
              opacity: 0.3,
              depthWrite: false,
            });
            obj.renderOrder = 8;
          } else if (obj.name === 'logo_depan') {
            obj.material = new THREE.MeshStandardMaterial({
              map: logoTex,
              roughness: 0.34,
              transparent: true,
              alphaTest: 0.08,
              depthWrite: false,
              polygonOffset: true,
              polygonOffsetFactor: -1,
              polygonOffsetUnits: -1,
              side: THREE.FrontSide,
            });
            obj.renderOrder = 7;
          } else if (obj.name === 'label') {
            obj.material = new THREE.MeshStandardMaterial({
              color: 0xffffff,
              roughness: 0.72,
              metalness: 0.0,
              polygonOffset: true,
              polygonOffsetFactor: -1,
              polygonOffsetUnits: -1,
              side: THREE.FrontSide,
            });
            obj.renderOrder = 6;
          }
        });

        tightenCupAssembly(parts);
        pivot.add(root);
        modelLoaded = true;
        setModelReady(true);
        applyVariant(V1_COFFEE_VARIANTS[activeIndexRef.current], false);
        if (!probe.isSoftware) {
          renderer.compile(scene, camera);
        }
        requestRender();
      },
      undefined,
      () => {
        setModelReady(false);
      }
    );

    const onPointerMove = (e: PointerEvent) => {
      if (reduceMotion || probe.isSoftware) return;
      const rect = hostEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      animState.targetPointerX = Math.max(-1, Math.min(1, nx));
      animState.targetPointerY = Math.max(-1, Math.min(1, ny));
      requestRender();
    };

    const onPointerLeave = () => {
      animState.targetPointerX = 0;
      animState.targetPointerY = 0;
      requestRender();
    };

    const onResize = () => {
      if (disposed || !hostEl.clientWidth || !hostEl.clientHeight) return;
      const w = hostEl.clientWidth;
      const h = hostEl.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    hostEl.addEventListener('pointermove', onPointerMove, { passive: true });
    hostEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      disposed = true;
      apiRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      hostEl.removeEventListener('pointermove', onPointerMove);
      hostEl.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      labelTexCache.forEach((tex) => tex.dispose());
      logoTex?.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === hostEl) {
        hostEl.removeChild(renderer.domElement);
      }
    };
  }, []);

  const current = V1_COFFEE_VARIANTS[activeIndex] ?? V1_COFFEE_VARIANTS[0];

  return (
    <div className="v1-dalay-fixed-col">
      <div className="v1-cup-stage" aria-label={`Model 3D gelas ${current.displayName}`}>
        {!modelReady && (
          <div className="v1-cup-fallback">
            <img src="/d-alay-cafe/assets/img/gelas-depan.webp" alt={current.displayName} />
          </div>
        )}
        <div ref={mountRef} className="v1-cup-canvas-host" />

        <div className="v1-cup-dock-wrap">
          <button
            type="button"
            className="v1-cup-dock-toggle"
            onClick={() => setDockVisible((v) => !v)}
            aria-expanded={dockVisible}
          >
            {dockVisible ? 'Sembunyikan kontrol' : 'Tampilkan varian'}
          </button>
          <div
            className={`v1-cup-dock ${dockVisible ? '' : 'is-hidden'}`}
            role="group"
            aria-label="Pilih varian kopi"
          >
            {V1_COFFEE_VARIANTS.map((variant, idx) => (
              <button
                key={variant.slug}
                type="button"
                className={`v1-cup-btn ${idx === activeIndex ? 'is-active' : ''}`}
                aria-pressed={idx === activeIndex}
                onClick={() => onSelectIndex(idx)}
              >
                {variant.nama}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="v1-cup-caption">
        <span>{current.displayName}</span>
        <span>{current.badge}</span>
      </div>
    </div>
  );
}
