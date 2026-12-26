import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface HeartPoseState {
  rotX: number;
  rotY: number;
  rotZ: number;
  /** 0 = bandage snugly stuck on heart, 1 = lifted slightly off before sticking */
  bandageLift: number;
  /** Extra continuous idle yaw (used on Manifesto pose) */
  spin: number;
}

export interface HeartController {
  setPose: (pose: HeartPoseState) => void;
  setSize: (width: number, height: number) => void;
  setActive: (active: boolean) => void;
  dispose: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Generates a small procedural CanvasTexture for the monochrome woven bandage
 * (subtle fabric cross-hatch, matte off-white tone, tiny perforation dots).
 */
function createBandageTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Base monochrome off-white bandage surface
    ctx.fillStyle = '#dcdce0';
    ctx.fillRect(0, 0, size, size);

    // Subtle fabric weave lines
    ctx.strokeStyle = 'rgba(20, 20, 22, 0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 8) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }

    // Center gauze pad zone
    ctx.fillStyle = '#ececef';
    ctx.fillRect(size * 0.3, size * 0.14, size * 0.4, size * 0.72);
    ctx.strokeStyle = 'rgba(25, 25, 28, 0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(size * 0.3, size * 0.14, size * 0.4, size * 0.72);

    // Side perforation dots
    ctx.fillStyle = 'rgba(30, 30, 34, 0.24)';
    const cols = [0.09, 0.17, 0.24, 0.76, 0.83, 0.91];
    for (const cx of cols) {
      for (let ry = 0.2; ry <= 0.82; ry += 0.15) {
        ctx.beginPath();
        ctx.arc(size * cx, size * ry, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createHeartShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -1.05);
  s.bezierCurveTo(0.16, -0.82, 1.18, -0.25, 1.18, 0.42);
  s.bezierCurveTo(1.18, 0.96, 0.62, 1.16, 0.26, 0.86);
  s.bezierCurveTo(0.1, 0.74, 0.04, 0.62, 0, 0.56);
  s.bezierCurveTo(-0.04, 0.62, -0.1, 0.74, -0.26, 0.86);
  s.bezierCurveTo(-0.62, 1.16, -1.18, 0.96, -1.18, 0.42);
  s.bezierCurveTo(-1.18, -0.25, -0.16, -0.82, 0, -1.05);
  return s;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const x = -w / 2;
  const y = -h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function buildHeartAssembly() {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Primary silhouette: glossy black clearcoat heart (THREE.Shape + ExtrudeGeometry + bevel)
  const heartShape = createHeartShape();
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 1,
    bevelSize: 0.16,
    bevelThickness: 0.22,
    curveSegments: 32,
  });
  heartGeo.center();
  heartGeo.computeVertexNormals();

  const heartMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0b0e,
    roughness: 0.12,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.045,
    reflectivity: 1.0,
    envMapIntensity: 1.45,
  });

  const heartMesh = new THREE.Mesh(heartGeo, heartMat);
  root.add(heartMesh);
  disposables.push(heartGeo, heartMat);

  // 2. Secondary rim plate (brushed dark graphite) for silhouette contrast
  const rimGeo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.04,
    curveSegments: 24,
  });
  rimGeo.center();
  rimGeo.scale(1.035, 1.035, 1);

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x2c2c32,
    roughness: 0.46,
    metalness: 0.72,
    envMapIntensity: 1.1,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.z = -0.22;
  root.add(rimMesh);
  disposables.push(rimGeo, rimMat);

  // 3. Bandage assembly (independently animated so it sticks onto the heart at Kontak)
  const bandageGroup = new THREE.Group();
  const bandageTex = createBandageTexture();

  const stripGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.12, 0.36, 0.11), {
    depth: 0.055,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.018,
    bevelThickness: 0.018,
    curveSegments: 12,
  });
  stripGeo.center();
  // Normalize UVs across the strip face so CanvasTexture aligns cleanly
  stripGeo.computeBoundingBox();
  const bb = stripGeo.boundingBox;
  if (bb) {
    const pos = stripGeo.attributes.position;
    const uv = stripGeo.attributes.uv;
    const spanX = Math.max(0.001, bb.max.x - bb.min.x);
    const spanY = Math.max(0.001, bb.max.y - bb.min.y);
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - bb.min.x) / spanX, (pos.getY(i) - bb.min.y) / spanY);
    }
    uv.needsUpdate = true;
  }

  const stripMat = new THREE.MeshStandardMaterial({
    map: bandageTex,
    color: 0xe6e6ea,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.6,
  });

  const stripMesh = new THREE.Mesh(stripGeo, stripMat);
  bandageGroup.add(stripMesh);

  // Subtle raised central gauze pad
  const padGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.42, 0.28, 0.05), {
    depth: 0.026,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.01,
    bevelThickness: 0.008,
    curveSegments: 8,
  });
  padGeo.center();
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xf1f1f4,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.45,
  });
  const padMesh = new THREE.Mesh(padGeo, padMat);
  padMesh.position.z = 0.044;
  bandageGroup.add(padMesh);

  const baseBandagePos = new THREE.Vector3(0.24, 0.16, 0.48);
  bandageGroup.position.copy(baseBandagePos);
  bandageGroup.rotation.set(-0.08, 0.18, -0.52);

  root.add(bandageGroup);
  disposables.push(bandageTex, stripGeo, stripMat, padGeo, padMat);

  return { root, bandageGroup, baseBandagePos, disposables };
}

function createStudioScene(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRt = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRt.texture;
  pmrem.dispose();

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
  keyLight.position.set(3.4, 4.2, 5.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd8d8df, 1.55);
  rimLight.position.set(-4.2, 2.0, -3.5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xa1a1a6, 0.72);
  fillLight.position.set(-2.5, -2.2, 3.8);
  scene.add(fillLight);

  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  camera.position.set(0, 0, 5.4);

  return { scene, camera, envRt };
}

/**
 * Mounts the live desktop fixed procedural glossy black heart with bandage.
 * DPR capped <= 1.5, pauses automatically when tab hidden or inactive,
 * disposes all GPU resources cleanly on unmount.
 */
export function mountHeartScene(canvas: HTMLCanvasElement): HeartController | null {
  const isSoftwareGl = detectSoftwareGl();

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));

  const { scene, camera, envRt } = createStudioScene(renderer);
  const { root, bandageGroup, baseBandagePos, disposables } = buildHeartAssembly();
  scene.add(root);

  let rafId = 0;
  let active = !document.hidden;
  let disposed = false;
  let lastTime = performance.now();

  const targetPose: HeartPoseState = {
    rotX: 0.12,
    rotY: -0.32,
    rotZ: -0.06,
    bandageLift: 0,
    spin: 0,
  };
  const currentPose: HeartPoseState = { ...targetPose };
  let spinAngle = 0;

  const drawFrame = (now: number) => {
    rafId = 0;
    if (disposed || !active || document.hidden) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    // Smooth pose damping
    const k = 1 - Math.exp(-dt * 8.5);
    currentPose.rotX += (targetPose.rotX - currentPose.rotX) * k;
    currentPose.rotY += (targetPose.rotY - currentPose.rotY) * k;
    currentPose.rotZ += (targetPose.rotZ - currentPose.rotZ) * k;
    currentPose.bandageLift += (targetPose.bandageLift - currentPose.bandageLift) * k;
    currentPose.spin += (targetPose.spin - currentPose.spin) * k;

    spinAngle += currentPose.spin * dt;
    const floatY = Math.sin(now * 0.0012) * 0.06;

    root.position.y = floatY;
    root.rotation.set(
      currentPose.rotX,
      currentPose.rotY + spinAngle,
      currentPose.rotZ
    );

    // Bandage stick animation (lifts slightly away on Kontak entry, presses snug)
    const lift = Math.max(0, currentPose.bandageLift);
    bandageGroup.position.set(
      baseBandagePos.x + lift * 0.18,
      baseBandagePos.y + lift * 0.22,
      baseBandagePos.z + lift * 0.62
    );
    bandageGroup.rotation.set(
      -0.08 + lift * 0.36,
      0.18 - lift * 0.24,
      -0.52 + lift * 0.28
    );

    renderer.render(scene, camera);

    // Pause idle rAF when settled & not spinning? Keep gentle float on GPU; pause on software WebGL
    if (!isSoftwareGl) {
      rafId = requestAnimationFrame(drawFrame);
    }
  };

  const schedule = () => {
    if (disposed || !active || document.hidden || rafId) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(drawFrame);
  };

  const onVisibility = () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      schedule();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    active = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
  const onContextRestored = () => {
    active = !document.hidden;
    schedule();
  };
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  canvas.addEventListener('webglcontextrestored', onContextRestored, false);

  // Initial synchronous draw so software WebGL also renders cleanly
  renderer.render(scene, camera);
  if (!isSoftwareGl) schedule();

  return {
    setPose(pose: HeartPoseState) {
      targetPose.rotX = pose.rotX;
      targetPose.rotY = pose.rotY;
      targetPose.rotZ = pose.rotZ;
      targetPose.bandageLift = pose.bandageLift;
      targetPose.spin = pose.spin;
      if (isSoftwareGl && !disposed) {
        root.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
        bandageGroup.position.set(
          baseBandagePos.x + pose.bandageLift * 0.18,
          baseBandagePos.y + pose.bandageLift * 0.22,
          baseBandagePos.z + pose.bandageLift * 0.62
        );
        renderer.render(scene, camera);
      } else {
        schedule();
      }
    },
    setSize(width: number, height: number) {
      if (disposed || width <= 0 || height <= 0) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    },
    setActive(next: boolean) {
      active = next;
      if (!active && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (active) {
        schedule();
      }
    },
    dispose() {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (rafId) cancelAnimationFrame(rafId);
      disposables.forEach((d) => d.dispose());
      envRt.dispose();
      renderer.dispose();
    },
  };
}

/**
 * Mobile one-shot baker: renders 4 poses into tiny 320px PNG dataURLs using a
 * single temporary WebGL context, then immediately disposes it (NO live WebGL).
 */
export function bakeHeartPoses(poses: readonly HeartPoseState[]): string[] | null {
  const size = 320;
  const offscreen = document.createElement('canvas');
  offscreen.width = size;
  offscreen.height = size;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: offscreen,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
  } catch {
    return null;
  }

  try {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(1);
    renderer.setSize(size, size, false);

    const { scene, camera, envRt } = createStudioScene(renderer);
    const { root, bandageGroup, baseBandagePos, disposables } = buildHeartAssembly();
    scene.add(root);

    const urls = poses.map((pose) => {
      root.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
      bandageGroup.position.set(
        baseBandagePos.x + pose.bandageLift * 0.18,
        baseBandagePos.y + pose.bandageLift * 0.22,
        baseBandagePos.z + pose.bandageLift * 0.62
      );
      bandageGroup.rotation.set(
        -0.08 + pose.bandageLift * 0.36,
        0.18 - pose.bandageLift * 0.24,
        -0.52 + pose.bandageLift * 0.28
      );
      renderer.render(scene, camera);
      return offscreen.toDataURL('image/png');
    });

    disposables.forEach((d) => d.dispose());
    envRt.dispose();
    renderer.dispose();
    renderer.forceContextLoss?.();
    return urls;
  } catch {
    renderer.dispose();
    return null;
  }
}
