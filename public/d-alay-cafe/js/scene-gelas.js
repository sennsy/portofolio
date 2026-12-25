// D' Alay Café — Three.js 3D Cup Controller (loads ./assets/model/gelas.glb)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function detectSoftwareGl() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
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

function wrapLines(ctx, text, maxWidth, maxLines = 4) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

// Generate crisp serrated sticker CanvasTexture directly from menu.json item + verified QR PNG
function createVariantLabelTexture(item, maxAniso = 4, qrImg = null) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 820;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  const teeth = 20;
  const toothW = 26;
  ctx.beginPath();
  ctx.moveTo(toothW, 20);
  ctx.lineTo(c.width - toothW, 20);
  for (let i = 0; i <= teeth; i++) {
    const y = 20 + (i / teeth) * (c.height - 40);
    ctx.lineTo(i % 2 === 0 ? c.width - 8 : c.width - toothW, y);
  }
  ctx.lineTo(toothW, c.height - 20);
  for (let i = teeth; i >= 0; i--) {
    const y = 20 + (i / teeth) * (c.height - 40);
    ctx.lineTo(i % 2 === 0 ? 8 : toothW, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#F8F2E6';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(43, 23, 13, 0.22)';
  ctx.stroke();

  const padX = 76;
  const maxW = c.width - padX * 2;

  ctx.fillStyle = '#17120F';
  ctx.font = "700 54px 'Young Serif', Georgia, serif";
  ctx.fillText(String(item.displayName || item.nama).toUpperCase(), padX, 118, maxW);

  ctx.fillStyle = '#6B3A1F';
  ctx.font = "500 32px 'DM Sans', system-ui, sans-serif";
  ctx.fillText(`(${item.biji})`, padX, 168, maxW);

  ctx.strokeStyle = 'rgba(43, 23, 13, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, 204);
  ctx.lineTo(c.width - padX, 204);
  ctx.stroke();

  ctx.fillStyle = '#2B170D';
  ctx.font = "400 34px 'DM Sans', system-ui, sans-serif";
  const quoteLines = wrapLines(ctx, item.kalimat, maxW, 3);
  quoteLines.forEach((line, idx) => {
    ctx.fillText(line, padX, 268 + idx * 46);
  });

  // Real verified QR code PNG on sticker
  const qx = padX;
  const qy = 432;
  const qs = 228;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(qx, qy, qs, qs);
  if (qrImg && qrImg.complete && qrImg.naturalWidth > 0) {
    ctx.drawImage(qrImg, qx + 6, qy + 6, qs - 12, qs - 12);
  } else {
    ctx.strokeStyle = '#17120F';
    ctx.lineWidth = 4;
    ctx.strokeRect(qx + 4, qy + 4, qs - 8, qs - 8);
  }

  ctx.fillStyle = '#17120F';
  ctx.font = "600 26px 'DM Sans', system-ui, sans-serif";
  ctx.fillText('SCAN UNTUK BACA LUKA', padX, 718);
  ctx.fillText('& KOMPOSISI BIJI KOPI', padX, 754);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createCupScene(hostEl, { onProgress, onReady, initialItem } = {}) {
  const probe = detectSoftwareGl();
  if (!hostEl || probe.unavailable) {
    if (onReady) onReady(false);
    return {
      ready: false,
      setVariant() {},
      setScrollPose() {},
      setPointerParallax() {},
      dispose() {},
    };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !probe.isSoftware,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    if (onReady) onReady(false);
    return {
      ready: false,
      setVariant() {},
      setScrollPose() {},
      setPointerParallax() {},
      dispose() {},
    };
  }

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  renderer.setPixelRatio(probe.isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setSize(hostEl.clientWidth || 380, hostEl.clientHeight || 460);
  hostEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  } catch {
    // Low-end mobile GPUs may fail PMREM shader compile; continue with directional/hemi lighting
  }

  const camera = new THREE.PerspectiveCamera(
    26,
    (hostEl.clientWidth || 380) / (hostEl.clientHeight || 460),
    0.02,
    10
  );
  camera.position.set(0.0, 0.092, 0.43);
  camera.lookAt(0, 0.072, 0);

  // Single warm key light from TOP-LEFT + soft warm/brown hemisphere fill + rim + subtle back-fill
  const key = new THREE.DirectionalLight(0xfff1d6, 2.7);
  key.position.set(-1.12, 1.42, 0.96);
  scene.add(key);

  const hemi = new THREE.HemisphereLight(0xf6efe2, 0x6b3a1f, 0.95);
  scene.add(hemi);

  const rim = new THREE.DirectionalLight(0xfff4e0, 1.15);
  rim.position.set(1.05, 0.62, -0.95);
  scene.add(rim);

  // Contact shadow disk offset slightly right-down from top-left light
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 256;
  shCanvas.height = 256;
  const shCtx = shCanvas.getContext('2d');
  const grad = shCtx.createRadialGradient(128, 128, 12, 128, 128, 120);
  grad.addColorStop(0, 'rgba(43, 23, 13, 0.44)');
  grad.addColorStop(0.55, 'rgba(43, 23, 13, 0.14)');
  grad.addColorStop(1, 'rgba(43, 23, 13, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 256, 256);
  const shadowTex = new THREE.CanvasTexture(shCanvas);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.145, 0.115),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0.012, 0.0002, -0.006);
  scene.add(shadowPlane);

  const pivot = new THREE.Group();
  scene.add(pivot);

  const parts = {};
  const labelTexCache = new Map();
  const qrImgCache = new Map();
  let modelLoaded = false;
  let activeItem = initialItem || null;
  let frameId = 0;
  let disposed = false;

  const targetState = {
    rotY: -0.14,
    tiltZ: 0.0,
    bobY: 0.0,
    pointerX: 0,
    pointerY: 0,
  };
  const currentState = {
    rotY: -0.14,
    tiltZ: 0.0,
    bobY: 0.0,
    pointerX: 0,
    pointerY: 0,
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const texLoader = new THREE.TextureLoader();
  const logoTex = texLoader.load('./assets/img/logo-emblem.webp', () => {
    requestRender();
  });
  logoTex.colorSpace = THREE.SRGBColorSpace;
  logoTex.anisotropy = maxAniso;

  function applyVariant(item) {
    if (!item) return;
    activeItem = item;
    if (!modelLoaded) return;

    const lowHex = new THREE.Color(item.lowColor || '#160904');
    const topHex = new THREE.Color(item.hasCream ? (item.topColor || '#F4E8C9') : (item.lowColor || '#160904'));
    const lowRough = typeof item.lowRoughness === 'number' ? item.lowRoughness : 0.16;

    if (parts.cairan_bawah) {
      parts.cairan_bawah.material.color.copy(lowHex);
      parts.cairan_bawah.material.roughness = lowRough;
    }
    if (parts.cairan_atas) {
      parts.cairan_atas.visible = true;
      parts.cairan_atas.material.color.copy(topHex);
      parts.cairan_atas.material.roughness = item.hasCream ? 0.44 : lowRough;
      parts.cairan_atas.material.clearcoat = item.hasCream ? 0.08 : 0.46;
    }
    if (parts.label) {
      let qrImg = qrImgCache.get(item.slug);
      if (!qrImg && item.slug) {
        qrImg = new Image();
        qrImg.decoding = 'async';
        qrImg.onload = () => {
          const old = labelTexCache.get(item.slug);
          const refreshed = createVariantLabelTexture(item, maxAniso, qrImg);
          labelTexCache.set(item.slug, refreshed);
          if (old) old.dispose();
          if (activeItem && activeItem.slug === item.slug && parts.label) {
            parts.label.material.map = refreshed;
            parts.label.material.needsUpdate = true;
            requestRender();
          }
        };
        qrImg.src = `./assets/qr/${item.slug}.png`;
        qrImgCache.set(item.slug, qrImg);
      }

      let tex = labelTexCache.get(item.slug);
      if (!tex) {
        tex = createVariantLabelTexture(item, maxAniso, qrImg);
        labelTexCache.set(item.slug, tex);
      }
      parts.label.material.map = tex;
      parts.label.material.transparent = true;
      parts.label.material.alphaTest = 0.25;
      parts.label.material.needsUpdate = true;
    }
    // Gentle spin kick on variant switch (zero flicker)
    if (!reduceMotion) {
      targetState.rotY += 0.22;
    }
    requestRender();
  }

  let busy = false;
  let dirty = false;
  function renderOnce() {
    if (disposed) return;
    const damp = reduceMotion ? 1 : 0.12;
    currentState.rotY += (targetState.rotY - currentState.rotY) * damp;
    currentState.tiltZ += (targetState.tiltZ - currentState.tiltZ) * damp;
    currentState.bobY += (targetState.bobY - currentState.bobY) * damp;
    currentState.pointerX += (targetState.pointerX - currentState.pointerX) * damp;
    currentState.pointerY += (targetState.pointerY - currentState.pointerY) * damp;

    pivot.rotation.y = currentState.rotY + currentState.pointerX * 0.22;
    pivot.rotation.x = currentState.pointerY * 0.08;
    pivot.rotation.z = currentState.tiltZ;
    pivot.position.y = currentState.bobY;

    renderer.render(scene, camera);

    const stillMoving =
      Math.abs(targetState.rotY - currentState.rotY) > 0.001 ||
      Math.abs(targetState.tiltZ - currentState.tiltZ) > 0.001 ||
      Math.abs(targetState.pointerX - currentState.pointerX) > 0.002 ||
      Math.abs(targetState.pointerY - currentState.pointerY) > 0.002;

    if (stillMoving && !probe.isSoftware) {
      dirty = true;
    }
  }

  function requestRender() {
    if (disposed) return;
    if (busy) {
      dirty = true;
      return;
    }
    busy = true;
    frameId = requestAnimationFrame(() => {
      dirty = false;
      renderOnce();
      busy = false;
      if (dirty) requestRender();
    });
  }

  const loader = new GLTFLoader();
  loader.load(
    './assets/model/gelas.glb',
    (gltf) => {
      if (disposed) return;
      const root = gltf.scene;
      root.traverse((obj) => {
        if (!obj.isMesh) return;
        parts[obj.name] = obj;
        if (obj.name === 'badan') {
          obj.material = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            roughness: 0.06,
            metalness: 0.02,
            ior: 1.56,
            reflectivity: 0.92,
            transparent: true,
            opacity: 0.16,
            depthWrite: false,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            envMapIntensity: 1.65,
            side: THREE.FrontSide,
          });
          obj.renderOrder = 4;
        } else if (obj.name === 'es') {
          obj.material = new THREE.MeshPhysicalMaterial({
            color: 0xf4f9fd,
            roughness: 0.08,
            metalness: 0.0,
            clearcoat: 0.9,
            clearcoatRoughness: 0.06,
            transparent: true,
            opacity: 0.52,
            depthWrite: false,
          });
          obj.renderOrder = 3;
        } else if (obj.name === 'embun') {
          obj.material = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            roughness: 0.05,
            metalness: 0.0,
            clearcoat: 1.0,
            clearcoatRoughness: 0.03,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          });
          obj.renderOrder = 8;
        } else if (obj.name === 'logo_depan') {
          obj.material = new THREE.MeshStandardMaterial({
            map: logoTex,
            roughness: 0.35,
            transparent: true,
            alphaTest: 0.08,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            side: THREE.FrontSide,
          });
          obj.renderOrder = 7;
        } else if (obj.name === 'label') {
          obj.renderOrder = 6;
        }
      });
      // Tightening pass: eliminate radial and vertical gaps in gelas.glb
      const tightenCupAssembly = (meshes) => {
        const badanMesh = meshes.badan;
        if (!badanMesh || !badanMesh.geometry?.attributes?.position) return;

        // Build exact outer/inner radius lookup table from badan vertices
        const bPos = badanMesh.geometry.attributes.position;
        const binSize = 0.0025;
        const outerBins = new Map();
        const innerBins = new Map();
        for (let i = 0; i < bPos.count; i++) {
          const x = bPos.getX(i);
          const y = bPos.getY(i);
          const z = bPos.getZ(i);
          const r = Math.hypot(x, z);
          if (y < 0.004 || y > 0.116 || r < 0.024) continue;
          const k = Math.round(y / binSize);
          outerBins.set(k, Math.max(outerBins.get(k) ?? 0, r));
          innerBins.set(k, Math.min(innerBins.get(k) ?? Infinity, r));
        }

        const sampleWall = (y, table, fallback) => {
          const exact = y / binSize;
          const k0 = Math.floor(exact);
          const k1 = Math.ceil(exact);
          const r0 = table.get(k0);
          const r1 = table.get(k1);
          if (r0 !== undefined && r1 !== undefined) {
            return k0 === k1 ? r0 : r0 + (r1 - r0) * (exact - k0);
          }
          if (r0 !== undefined) return r0;
          if (r1 !== undefined) return r1;
          // Linear fallback matching tapered PET cup profile
          return fallback(y);
        };

        const linearCupR = (y) => 0.0306 + Math.max(0, y - 0.006) * ((0.0443 - 0.0306) / (0.1155 - 0.006));
        const outerAtY = (y) => sampleWall(y, outerBins, linearCupR);
        const innerAtY = (y) => Math.max(0.028, sampleWall(y, innerBins, (yy) => linearCupR(yy) - 0.0005));

        const refreshGeo = (mesh) => {
          const g = mesh.geometry;
          g.attributes.position.needsUpdate = true;
          g.computeVertexNormals();
          g.computeBoundingBox();
          g.computeBoundingSphere();
        };

        // 1. Lower liquid: seat flush on cup floor and hug inner wall
        if (meshes.cairan_bawah?.geometry?.attributes?.position) {
          const pos = meshes.cairan_bawah.geometry.attributes.position;
          const oldMinY = 0.0056;
          const oldMaxY = 0.0775;
          const newMinY = 0.0038;
          const newMaxY = 0.079;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);
            const t = Math.max(0, Math.min(1, (y - oldMinY) / (oldMaxY - oldMinY)));
            const ny = newMinY + t * (newMaxY - newMinY);
            const r = Math.hypot(x, z);
            if (r > 0.001) {
              const targetMaxR = innerAtY(ny) - 0.00045;
              const expectedR = 0.0302 + t * (0.0386 - 0.0302);
              const scale = r > expectedR * 0.85 ? targetMaxR / r : 1.0;
              pos.setXYZ(i, x * scale, ny, z * scale);
            } else {
              pos.setY(i, ny);
            }
          }
          refreshGeo(meshes.cairan_bawah);
        }

        // 2. Upper liquid/cream: close the hollow gap beneath the lid and overlap lower liquid
        if (meshes.cairan_atas?.geometry?.attributes?.position) {
          const pos = meshes.cairan_atas.geometry.attributes.position;
          const oldMinY = 0.0765;
          const oldMaxY = 0.111;
          const newMinY = 0.0755;
          const newMaxY = 0.1182;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);
            const t = Math.max(0, Math.min(1, (y - oldMinY) / (oldMaxY - oldMinY)));
            const ny = newMinY + t * (newMaxY - newMinY);
            const r = Math.hypot(x, z);
            if (r > 0.001) {
              const targetMaxR = innerAtY(Math.min(ny, 0.115)) - 0.0004;
              const expectedR = 0.0394 + t * (0.0432 - 0.0394);
              // Keep horizontal ribs while seating cleanly right inside wall
              const radialFit = r > expectedR * 0.85 ? targetMaxR / expectedR : 1.0;
              const clampedScale = Math.min(radialFit, targetMaxR / r);
              pos.setXYZ(i, x * clampedScale, ny, z * clampedScale);
            } else {
              pos.setY(i, ny);
            }
          }
          refreshGeo(meshes.cairan_atas);
        }

        // 3. Lid & cracked heart: seat snugly onto rolled rim with zero overhang gap
        if (meshes.tutup?.geometry?.attributes?.position) {
          const pos = meshes.tutup.geometry.attributes.position;
          const rScale = 0.962;
          const yDrop = -0.0022;
          for (let i = 0; i < pos.count; i++) {
            pos.setXYZ(i, pos.getX(i) * rScale, pos.getY(i) + yDrop, pos.getZ(i) * rScale);
          }
          refreshGeo(meshes.tutup);
        }
        if (meshes.hati?.geometry?.attributes?.position) {
          const pos = meshes.hati.geometry.attributes.position;
          const yDrop = -0.0028;
          for (let i = 0; i < pos.count; i++) {
            pos.setY(i, pos.getY(i) + yDrop);
          }
          refreshGeo(meshes.hati);
        }

        // 4. Front logo: center on front face (0 deg) and snap flush to outer glass wall
        if (meshes.logo_depan?.geometry?.attributes?.position) {
          const pos = meshes.logo_depan.geometry.attributes.position;
          const angleShift = (14 * Math.PI) / 180;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);
            const a = Math.atan2(x, z) + angleShift;
            const r = outerAtY(y) + 0.00024;
            pos.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r);
          }
          refreshGeo(meshes.logo_depan);
        }

        // 5. Side sticker label: shift slightly clear of centered logo and snap flush to glass wall
        if (meshes.label?.geometry?.attributes?.position) {
          const pos = meshes.label.geometry.attributes.position;
          const angleShift = (20 * Math.PI) / 180;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);
            const a = Math.atan2(x, z) + angleShift;
            const r = outerAtY(y) + 0.00032;
            pos.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r);
          }
          refreshGeo(meshes.label);
        }

        // 6. Condensation droplets: pull tightly onto outer surface so none float in air
        if (meshes.embun?.geometry?.attributes?.position) {
          const pos = meshes.embun.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);
            const r = Math.hypot(x, z);
            if (r > 0.001) {
              const wallR = outerAtY(y);
              const protrusion = Math.max(-0.00005, Math.min(0.00045, (r - wallR) * 0.42));
              const scale = (wallR + protrusion) / r;
              pos.setXYZ(i, x * scale, y, z * scale);
            }
          }
          refreshGeo(meshes.embun);
        }
      };

      tightenCupAssembly(parts);

      if (parts.badan) {
        parts.badan.material.side = THREE.DoubleSide;
        parts.badan.material.opacity = 0.2;
        parts.badan.material.needsUpdate = true;
      }
      if (parts.embun) {
        parts.embun.material.opacity = 0.34;
        parts.embun.material.needsUpdate = true;
      }

      pivot.add(root);
      modelLoaded = true;
      if (activeItem) applyVariant(activeItem);
      if (onProgress) onProgress(1);
      if (onReady) onReady(true);
      requestRender();
    },
    (evt) => {
      if (evt.total && onProgress) {
        onProgress(Math.min(0.96, evt.loaded / evt.total));
      }
    },
    () => {
      if (onReady) onReady(false);
    }
  );

  const onResize = () => {
    if (disposed || !hostEl.clientWidth) return;
    const w = hostEl.clientWidth;
    const h = hostEl.clientHeight || Math.round(w * 1.15);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    requestRender();
  };
  window.addEventListener('resize', onResize, { passive: true });

  return {
    ready: true,
    setVariant: applyVariant,
    setScrollPose({ rotY, tiltZ, bobY }) {
      if (typeof rotY === 'number') targetState.rotY = rotY;
      if (typeof tiltZ === 'number') targetState.tiltZ = tiltZ;
      if (typeof bobY === 'number') targetState.bobY = bobY;
      requestRender();
    },
    setPointerParallax(x, y) {
      if (reduceMotion || probe.isSoftware) return;
      targetState.pointerX = x;
      targetState.pointerY = y;
      requestRender();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      labelTexCache.forEach((t) => t.dispose());
      shadowTex.dispose();
      logoTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === hostEl) {
        hostEl.removeChild(renderer.domElement);
      }
    },
  };
}
