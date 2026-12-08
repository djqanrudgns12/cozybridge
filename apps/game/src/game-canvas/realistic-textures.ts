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

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff];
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

export type ProceduralRoadSurfaceKind =
  | 'dirt'
  | 'cobble'
  | 'concrete'
  | 'timber'
  | 'sandstone';

/**
 * 시골 흙길 · 구도심 조약돌 · 항만 콘크리트 · 숲길 임도 · 사막 사암도로 실사 텍스처 + 범프맵
 */
export function createRoadSurfaceTextures(
  kind: ProceduralRoadSurfaceKind,
  baseHex: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null {
  const size = 256;
  const c1 = createCanvas(size);
  const c2 = createCanvas(size);
  if (!c1 || !c2) return null;

  const [br, bg, bb] = hexToRgb(baseHex);
  const imgA = c1.ctx.createImageData(size, size);
  const imgB = c2.ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const fine = periodicNoise(u, v, 56, 7.3) - 0.5;
      const coarse = periodicFbm(u, v, 8, 3, 2.9) - 0.5;
      let lumDelta = coarse * 26 + fine * 18;
      let bumpVal = 0.5 + coarse * 0.25 + fine * 0.2;

      if (kind === 'dirt' || kind === 'sandstone') {
        const rut1 = Math.exp(-Math.pow(v - 0.3, 2) * 85);
        const rut2 = Math.exp(-Math.pow(v - 0.7, 2) * 85);
        const edgeDark = Math.exp(-Math.pow(v - 0.04, 2) * 140) + Math.exp(-Math.pow(v - 0.96, 2) * 140);
        const pebble = periodicNoise(u, v, 96, 15.1) > 0.82 ? 16 : 0;
        lumDelta += -(rut1 + rut2) * 18 - edgeDark * 14 + pebble;
        bumpVal += -(rut1 + rut2) * 0.2 + (pebble > 0 ? 0.24 : 0);
      } else if (kind === 'cobble') {
        const row = Math.floor(v * 12);
        const shift = (row % 2) * 0.5;
        const cu = (u * 10 + shift) % 1;
        const cv = (v * 12) % 1;
        const mortar = cu < 0.08 || cu > 0.92 || cv < 0.1 || cv > 0.9;
        const stoneShade = (periodicHash(Math.floor(u * 10 + shift), row, 32, 4.1) - 0.5) * 28;
        lumDelta = mortar ? -32 : stoneShade + fine * 14;
        bumpVal = mortar ? 0.15 : 0.75 + stoneShade * 0.004;
      } else if (kind === 'concrete') {
        const jointX = (u * 4) % 1 < 0.028;
        const jointY = Math.abs(v - 0.5) < 0.012;
        const wear = (Math.exp(-Math.pow(v - 0.28, 2) * 100) + Math.exp(-Math.pow(v - 0.72, 2) * 100)) * -12;
        lumDelta = (jointX || jointY ? -28 : 0) + wear + coarse * 18 + fine * 10;
        bumpVal = jointX || jointY ? 0.2 : 0.65 + fine * 0.15;
      } else if (kind === 'timber') {
        const grain = Math.sin((v * 22 + coarse * 2.2) * Math.PI * 2) * 8;
        const rut1 = Math.exp(-Math.pow(v - 0.3, 2) * 90);
        const rut2 = Math.exp(-Math.pow(v - 0.7, 2) * 90);
        lumDelta += grain - (rut1 + rut2) * 16;
        bumpVal += grain * 0.02 - (rut1 + rut2) * 0.15;
      }

      const idx = (y * size + x) * 4;
      imgA.data[idx] = THREE.MathUtils.clamp(br + lumDelta, 18, 225);
      imgA.data[idx + 1] = THREE.MathUtils.clamp(bg + lumDelta, 18, 225);
      imgA.data[idx + 2] = THREE.MathUtils.clamp(bb + lumDelta, 18, 225);
      imgA.data[idx + 3] = 255;

      const bByte = Math.round(THREE.MathUtils.clamp(bumpVal, 0, 1) * 255);
      imgB.data[idx] = bByte;
      imgB.data[idx + 1] = bByte;
      imgB.data[idx + 2] = bByte;
      imgB.data[idx + 3] = 255;
    }
  }

  c1.ctx.putImageData(imgA, 0, 0);
  c2.ctx.putImageData(imgB, 0, 0);

  const map = new THREE.CanvasTexture(c1.canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(c2.canvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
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
 * 실제 건축 외벽(커튼월 유리 / 벽돌·콘크리트 아파트 / 전원 목조·회벽) PBR 텍스처
 */
export function createBuildingFacadeTexture(
  kind: 'glass' | 'brick' | 'cottage',
  wallHex: number,
  isNight: boolean,
  floors: number,
  cols: number,
): THREE.CanvasTexture | null {
  const size = 256;
  const c = createCanvas(size);
  if (!c) return null;
  const { canvas, ctx } = c;
  const [r, g, b] = hexToRgb(wallHex);

  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, size, size);

  if (kind === 'brick' || kind === 'cottage') {
    // 벽돌 또는 회벽 미세 질감
    const img = ctx.getImageData(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = (periodicNoise(x / size, y / size, 48, 9.1) - 0.5) * 16;
        const brickRow = kind === 'brick' && y % 12 === 0 ? -18 : 0;
        const idx = (y * size + x) * 4;
        img.data[idx] = THREE.MathUtils.clamp(r + n + brickRow, 16, 235);
        img.data[idx + 1] = THREE.MathUtils.clamp(g + n + brickRow, 16, 235);
        img.data[idx + 2] = THREE.MathUtils.clamp(b + n + brickRow, 16, 235);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  // 층별 슬래브/줄눈 + 격자 창문
  const cellW = size / cols;
  const cellH = size / floors;

  for (let row = 0; row < floors; row++) {
    const ry = row * cellH;
    // 층간 콘크리트 스팬드럴
    if (kind === 'glass') {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.55)';
      ctx.fillRect(0, ry, size, Math.max(3, cellH * 0.22));
    }

    for (let col = 0; col < cols; col++) {
      const cx = col * cellW;
      const padX = kind === 'glass' ? cellW * 0.08 : cellW * 0.22;
      const padY = kind === 'glass' ? cellH * 0.24 : cellH * 0.22;
      const wx = cx + padX;
      const wy = ry + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY * 2;

      const litSeed = periodicHash(col + 3, row + 7, 16, 13.7);
      if (isNight) {
        const isLit = litSeed > 0.36;
        ctx.fillStyle = isLit
          ? litSeed > 0.72
            ? '#fde68a'
            : '#f5c76b'
          : '#1b2638';
      } else if (kind === 'glass') {
        const skyShade = Math.round(118 + (1 - row / floors) * 42 + litSeed * 20);
        ctx.fillStyle = `rgb(${Math.round(skyShade * 0.58)}, ${Math.round(skyShade * 0.75)}, ${skyShade})`;
      } else {
        ctx.fillStyle = litSeed > 0.5 ? '#2f3d4c' : '#405163';
      }

      // 창틀
      if (kind !== 'glass') {
        ctx.fillStyle = kind === 'cottage' ? '#ded8cd' : '#cbd5e1';
        ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
        ctx.fillStyle = isNight
          ? litSeed > 0.36
            ? '#fde68a'
            : '#1b2638'
          : '#334155';
      }
      ctx.fillRect(wx, wy, ww, wh);

      // 창문 중앙 십자 멀리온
      ctx.fillStyle = kind === 'glass' ? 'rgba(203, 213, 225, 0.35)' : 'rgba(226, 232, 240, 0.55)';
      ctx.fillRect(wx + ww * 0.48, wy, Math.max(1, ww * 0.05), wh);
      if (kind !== 'glass') {
        ctx.fillRect(wx, wy + wh * 0.48, ww, Math.max(1, wh * 0.06));
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 실사 지붕 기와/슬레이트 텍스처
 */
export function createRoofTileTexture(roofHex: number): THREE.CanvasTexture | null {
  const size = 128;
  const c = createCanvas(size);
  if (!c) return null;
  const { canvas, ctx } = c;
  const [r, g, b] = hexToRgb(roofHex);

  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 16) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, y + 13, size, 3);
    for (let x = 0; x < size; x += 16) {
      const shade = ((x + y) % 32 === 0 ? 1 : -1) * 10;
      ctx.fillStyle = `rgb(${THREE.MathUtils.clamp(r + shade, 10, 230)},${THREE.MathUtils.clamp(g + shade, 10, 230)},${THREE.MathUtils.clamp(b + shade, 10, 230)})`;
      ctx.fillRect(x + 1, y + 1, 14, 12);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 물보라·하얀 포말 스트릭 폭포 텍스처 (UV 스크롤 애니메이션용)
 */
export function createWaterfallTexture(): THREE.CanvasTexture | null {
  const size = 128;
  const c = createCanvas(size);
  if (!c) return null;
  const { canvas, ctx } = c;

  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const streak = periodicNoise(u, v * 0.25, 24, 5.1);
      const foam = periodicFbm(u, v, 8, 3, 2.2);
      const edgeFade = Math.sin(u * Math.PI);
      const alpha = THREE.MathUtils.clamp(
        (0.45 + streak * 0.4 + foam * 0.25) * (0.4 + 0.6 * edgeFade),
        0,
        0.95,
      );
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(195 + foam * 55);
      img.data[idx + 1] = Math.round(225 + foam * 30);
      img.data[idx + 2] = Math.round(242 + foam * 13);
      img.data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 북유럽 겨울 빙판·서리 텍스처 (무광, 균열선)
 */
export function createIceSurfaceTexture(baseHex: number): THREE.CanvasTexture | null {
  const size = 256;
  const c = createCanvas(size);
  if (!c) return null;
  const { canvas, ctx } = c;
  const [r, g, b] = hexToRgb(baseHex);

  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = (periodicFbm(x / size, y / size, 6, 3, 4.7) - 0.5) * 28;
      const idx = (y * size + x) * 4;
      img.data[idx] = THREE.MathUtils.clamp(r + n, 40, 225);
      img.data[idx + 1] = THREE.MathUtils.clamp(g + n, 45, 230);
      img.data[idx + 2] = THREE.MathUtils.clamp(b + n, 55, 235);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = 'rgba(226, 238, 248, 0.32)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(periodicHash(i, 1, 16, 2) * size, periodicHash(i, 2, 16, 3) * size);
    ctx.lineTo(periodicHash(i, 3, 16, 4) * size, periodicHash(i, 4, 16, 5) * size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 뭉게구름·운해용 부드러운 다중 엽상 구름 빌보드 텍스처
 */
export function createCloudBillboardTexture(): THREE.CanvasTexture | null {
  const size = 256;
  const c = createCanvas(size);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.clearRect(0, 0, size, size);
  const lobes: Array<[number, number, number, number]> = [
    [128, 134, 62, 0.72],
    [82, 146, 46, 0.65],
    [174, 146, 46, 0.65],
    [106, 114, 48, 0.68],
    [152, 118, 44, 0.65],
    [52, 156, 32, 0.5],
    [204, 156, 32, 0.5],
  ];

  for (const [lx, ly, lr, alpha] of lobes) {
    const grad = ctx.createRadialGradient(lx, ly - lr * 0.15, lr * 0.1, lx, ly, lr);
    grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    grad.addColorStop(0.55, `rgba(245, 248, 252, ${alpha * 0.65})`);
    grad.addColorStop(1, 'rgba(245, 248, 252, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 현실 민항기 동체 도장 텍스처 (하위 호환 유지)
 */
export function createAirlinerFuselageTexture(
  isNight: boolean,
): THREE.CanvasTexture | null {
  const size = 512;
  const c = createCanvas(size);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#f5f7fa';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#c4cdd9';
  ctx.fillRect(0, 0, size * 0.16, size);
  ctx.fillRect(size * 0.84, 0, size * 0.16, size);

  const sideCenters = [size * 0.25, size * 0.75];
  for (const sx of sideCenters) {
    ctx.fillStyle = '#1b4b8a';
    ctx.fillRect(sx - 16, size * 0.1, 14, size * 0.8);
    ctx.fillStyle = '#d9383a';
    ctx.fillRect(sx - 20, size * 0.1, 4, size * 0.8);
  }

  ctx.fillStyle = isNight ? '#fef08a' : '#1e293b';
  for (const sx of sideCenters) {
    for (let y = size * 0.19; y < size * 0.75; y += 13) {
      ctx.fillRect(sx + 5, y, 7, 7);
    }
  }

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(size * 0.33, size * 0.095, size * 0.34, size * 0.048);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
