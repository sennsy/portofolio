import * as THREE from 'three';

export interface CupMeshMap {
  badan?: THREE.Mesh;
  cairan_bawah?: THREE.Mesh;
  cairan_atas?: THREE.Mesh;
  tutup?: THREE.Mesh;
  hati?: THREE.Mesh;
  embun?: THREE.Mesh;
  logo_depan?: THREE.Mesh;
  label?: THREE.Mesh;
  es?: THREE.Mesh;
  [key: string]: THREE.Mesh | undefined;
}

function refreshGeometry(mesh: THREE.Mesh) {
  const geo = mesh.geometry;
  geo.attributes.position.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}

/**
 * Eliminates radial and vertical gaps in gelas.glb by measuring the exact
 * badan wall profile and snapping liquid layers, lid, heart ornament, front
 * logo, side sticker label, and condensation droplets tightly into place.
 */
export function tightenCupAssembly(meshes: CupMeshMap): void {
  const badanMesh = meshes.badan;
  if (!badanMesh || !badanMesh.geometry?.attributes?.position) return;

  const bPos = badanMesh.geometry.attributes.position;
  const binSize = 0.0025;
  const outerBins = new Map<number, number>();
  const innerBins = new Map<number, number>();

  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const y = bPos.getY(i);
    const z = bPos.getZ(i);
    const r = Math.hypot(x, z);
    if (y < 0.004 || y > 0.116 || r < 0.024) continue;
    const key = Math.round(y / binSize);
    outerBins.set(key, Math.max(outerBins.get(key) ?? 0, r));
    innerBins.set(key, Math.min(innerBins.get(key) ?? Infinity, r));
  }

  const linearCupR = (y: number) =>
    0.0306 + Math.max(0, y - 0.006) * ((0.0443 - 0.0306) / (0.1155 - 0.006));

  const sampleWall = (
    y: number,
    table: Map<number, number>,
    fallback: (yy: number) => number
  ) => {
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
    return fallback(y);
  };

  const outerAtY = (y: number) => sampleWall(y, outerBins, linearCupR);
  const innerAtY = (y: number) =>
    Math.max(0.028, sampleWall(y, innerBins, (yy) => linearCupR(yy) - 0.0005));

  // 1. Lower liquid sits directly on inner cup floor and hugs side wall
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
    refreshGeometry(meshes.cairan_bawah);
  }

  // 2. Upper liquid/cream meets the lid collar cleanly and overlaps lower liquid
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
        const radialFit = r > expectedR * 0.85 ? targetMaxR / expectedR : 1.0;
        const clampedScale = Math.min(radialFit, targetMaxR / r);
        pos.setXYZ(i, x * clampedScale, ny, z * clampedScale);
      } else {
        pos.setY(i, ny);
      }
    }
    refreshGeometry(meshes.cairan_atas);
  }

  // 3. Lid snaps down over rolled cup rim and cracked heart embeds flush on top
  if (meshes.tutup?.geometry?.attributes?.position) {
    const pos = meshes.tutup.geometry.attributes.position;
    const rScale = 0.962;
    const yDrop = -0.0022;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, pos.getX(i) * rScale, pos.getY(i) + yDrop, pos.getZ(i) * rScale);
    }
    refreshGeometry(meshes.tutup);
  }

  if (meshes.hati?.geometry?.attributes?.position) {
    const pos = meshes.hati.geometry.attributes.position;
    const yDrop = -0.0028;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, pos.getY(i) + yDrop);
    }
    refreshGeometry(meshes.hati);
  }

  // 4. Front logo centered at 0 deg and projected flush onto outer wall
  if (meshes.logo_depan?.geometry?.attributes?.position) {
    const pos = meshes.logo_depan.geometry.attributes.position;
    const angleShift = (14 * Math.PI) / 180;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(x, z) + angleShift;
      const r = outerAtY(y) + 0.00024;
      pos.setXYZ(i, Math.sin(angle) * r, y, Math.cos(angle) * r);
    }
    refreshGeometry(meshes.logo_depan);
  }

  // 5. Side sticker label cleared from centered logo and snapped flush to wall
  if (meshes.label?.geometry?.attributes?.position) {
    const pos = meshes.label.geometry.attributes.position;
    const angleShift = (20 * Math.PI) / 180;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(x, z) + angleShift;
      const r = outerAtY(y) + 0.00032;
      pos.setXYZ(i, Math.sin(angle) * r, y, Math.cos(angle) * r);
    }
    refreshGeometry(meshes.label);
  }

  // 6. Condensation droplets seated flush on outer glass surface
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
    refreshGeometry(meshes.embun);
  }
}
