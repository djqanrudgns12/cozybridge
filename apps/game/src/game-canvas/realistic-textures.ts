import * as THREE from 'three';

function createCanvas(size: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    return { canvas, ctx };
  } catch {
    return null;
  }
}

/** 타일링 가능한 주기적 해시 */
function periodicHash(
  ix: number,
  iy: number,
  period: number,
  seed: number,
): number {
  const wx = ((ix % period) + period) % period;
  const wy = ((iy % period) + period) % period;
  const s = Math.sin(wx * 127.1 + wy * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** 타일링 가능한 주기적 2D Value Noise */
function periodicNoise(
  u: number,
  v: number,
  period: number,
  seed: number,
): number {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = periodicHash(ix, iy, period, seed);
  const b = periodicHash(ix + 1, iy, period, seed);
  const c = periodicHash(ix, iy + 1, period, seed);
  const d = periodicHash(ix + 1, iy + 1, period, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function periodicFbm(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += amp * periodicNoise(u, v, period, seed + i * 19.3);
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * 256x256 심리스 타일링 물결 노멀맵 (Three.js Water.js 실시간 반사 셰이더용)
 */
export function createWaterNormalTexture(): THREE.CanvasTexture | null {
  const size = 256;
  const c = createCanvas(size);
  if (!c) return null;
  const { canvas, ctx } = c;

  const heightField = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const w1 = Math.sin((u * 4 + v * 2) * Math.PI * 2) * 0.2;
      const w2 = Math.cos((u * 3 - v * 5) * Math.PI * 2) * 0.16;
      const w3 = Math.sin((u * 7 + v * 6) * Math.PI * 2) * 0.09;
      const detail = periodicFbm(u, v, 8, 4, 3.1) * 0.72;
      heightField[y * size + x] = w1 + w2 + w3 + detail;
    }
  }

  const img = ctx.createImageData(size, size);
  const strength = 2.6;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX =
        (heightField[y * size + xp]! - heightField[y * size + xm]!) * strength;
      const dY =
        (heightField[yp * size + x]! - heightField[ym * size + x]!) * strength;

      const invLen = 1 / Math.sqrt(dX * dX + dY * dY + 1);
      const nx = -dX * invLen;
      const ny = -dY * invLen;
      const nz = invLen;

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 현실 아스팔트 도로 텍스처 (회흑색 아스팔트 골재 + 타이어 자국 + 흰색/노란 차선)
 */
export function createAsphaltRoadTexture(): THREE.CanvasTexture | null {
  const size = 256;
  const c = createCanvas(size);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#3a3f46';
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const grain = periodicNoise(u, v, 64, 1.7) * 22 - 11;
      const wear = periodicFbm(u, v, 8, 3, 5.2) * 16 - 8;
      const trackDist1 = Math.abs(v - 0.28);
      const trackDist2 = Math.abs(v - 0.72);
      const tireTrack =
        (Math.exp(-trackDist1 * trackDist1 * 120) +
          Math.exp(-trackDist2 * trackDist2 * 120)) *
        -10;
      const delta = grain + wear + tireTrack;

      const idx = (y * size + x) * 4;
      img.data[idx] = THREE.MathUtils.clamp(58 + delta, 25, 115);
      img.data[idx + 1] = THREE.MathUtils.clamp(62 + delta, 28, 120);
      img.data[idx + 2] = THREE.MathUtils.clamp(68 + delta, 32, 128);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // 양측 흰색 실선
  ctx.fillStyle = 'rgba(235, 240, 245, 0.85)';
  ctx.fillRect(0, Math.round(size * 0.08), size, Math.round(size * 0.035));
  ctx.fillRect(0, Math.round(size * 0.885), size, Math.round(size * 0.035));

  // 중앙 노란 점선
  ctx.fillStyle = 'rgba(238, 185, 42, 0.9)';
  const dashY = Math.round(size * 0.482);
  const dashH = Math.round(size * 0.036);
  ctx.fillRect(Math.round(size * 0.08), dashY, Math.round(size * 0.34), dashH);
  ctx.fillRect(Math.round(size * 0.58), dashY, Math.round(size * 0.34), dashH);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 현실 지형·암벽·초원 미세 질감 및 범프맵
 */
export function createTerrainDetailTextures(): {
  albedoDetail: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  const size = 256;
  const c1 = createCanvas(size);
  const c2 = createCanvas(size);
  if (!c1 || !c2) return null;

  const imgAlbedo = c1.ctx.createImageData(size, size);
  const imgBump = c2.ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const coarse = periodicFbm(u, v, 6, 4, 11.4);
      const fine = periodicNoise(u, v, 48, 29.1);
      const strata = Math.sin((v * 8 + coarse * 1.4) * Math.PI * 2) * 0.08;
      const lum = THREE.MathUtils.clamp(
        0.84 + (coarse - 0.5) * 0.28 + (fine - 0.5) * 0.14 + strata,
        0.6,
        1.0,
      );
      const bump = THREE.MathUtils.clamp(
        coarse * 0.65 + fine * 0.35 + strata,
        0,
        1,
      );

      const idx = (y * size + x) * 4;
      const aByte = Math.round(lum * 255);
      imgAlbedo.data[idx] = aByte;
      imgAlbedo.data[idx + 1] = aByte;
      imgAlbedo.data[idx + 2] = aByte;
      imgAlbedo.data[idx + 3] = 255;

      const bByte = Math.round(bump * 255);
      imgBump.data[idx] = bByte;
      imgBump.data[idx + 1] = bByte;
      imgBump.data[idx + 2] = bByte;
      imgBump.data[idx + 3] = 255;
    }
  }

  c1.ctx.putImageData(imgAlbedo, 0, 0);
  c2.ctx.putImageData(imgBump, 0, 0);

  const albedoDetail = new THREE.CanvasTexture(c1.canvas);
  albedoDetail.wrapS = THREE.RepeatWrapping;
  albedoDetail.wrapT = THREE.RepeatWrapping;
  albedoDetail.repeat.set(16, 16);
  albedoDetail.colorSpace = THREE.SRGBColorSpace;
  albedoDetail.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(c2.canvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(16, 16);
  bumpMap.needsUpdate = true;

  return { albedoDetail, bumpMap };
}

/**
 * 현실 민항기 동체 도장 텍스처
 * LatheGeometry (기본 축 Y, 회전 후 +X 방향이 기수):
 *   u = 원주 방향 (0/1 = 하단, 0.25/0.75 = 좌/우 측면, 0.5 = 상단)
 *   v = 길이 방향 (0 = 꼬리, 1 = 기수)
 */
export function createAirlinerFuselageTexture(
  isNight: boolean,
): THREE.CanvasTexture | null {
  const size = 512;
  const c = createCanvas(size);
  if (!c) return null;
  const { canvas, ctx } = c;

  // 순백 상단 동체
  ctx.fillStyle = '#f5f7fa';
  ctx.fillRect(0, 0, size, size);

  // 하단 메탈릭 실버 그레이 벨리 (u near 0 and 1 -> canvas x near 0 and 512)
  ctx.fillStyle = '#c4cdd9';
  ctx.fillRect(0, 0, size * 0.16, size);
  ctx.fillRect(size * 0.84, 0, size * 0.16, size);

  // 항공사 코발트 블루 & 레드 치트라인 (좌/우 측면 u = 0.25, 0.75)
  // Canvas y=0 이 v=1(기수)에 해당 (Three.js flipY=true 기본값 기준 y=0이 상단 v=1)
  const sideCenters = [size * 0.25, size * 0.75];
  for (const sx of sideCenters) {
    ctx.fillStyle = '#1b4b8a';
    ctx.fillRect(sx - 16, size * 0.1, 14, size * 0.8);
    ctx.fillStyle = '#d9383a';
    ctx.fillRect(sx - 20, size * 0.1, 4, size * 0.8);
  }

  // 객실 창문 열 (창문은 동체 중앙~전방 y = 0.18..0.76)
  ctx.fillStyle = isNight ? '#fef08a' : '#1e293b';
  for (const sx of sideCenters) {
    for (let y = size * 0.19; y < size * 0.75; y += 13) {
      ctx.fillRect(sx + 5, y, 7, 7);
    }
  }

  // 기수 조종석 6면 윈드실드 (상단 u ≈ 0.5, 기수 근처 v ≈ 0.86 -> canvas y ≈ 0.14)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(size * 0.33, size * 0.095, size * 0.34, size * 0.048);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const xFrac of [0.42, 0.5, 0.58]) {
    ctx.moveTo(size * xFrac, size * 0.095);
    ctx.lineTo(size * xFrac, size * 0.143);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
