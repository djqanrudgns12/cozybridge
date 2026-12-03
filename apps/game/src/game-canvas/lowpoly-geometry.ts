import * as THREE from 'three';

/** 결정론적 1D 해시 (0..1) */
export function hash1D(n: number): number {
  const s = Math.sin(n * 91.3458 + 1.234) * 47453.5453123;
  return s - Math.floor(s);
}

/** 결정론적 2D 해시 (0..1) */
export function hash2D(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** 부드러운 2D Value Noise (0..1) */
export function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;

  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

/** 다중 옥타브 프랙탈 노이즈 FBM (0..1) */
export function fbm2D(x: number, z: number, octaves: number = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    value += amplitude * valueNoise2D(x * frequency, z * frequency);
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2.05;
  }

  return norm > 0 ? value / norm : 0;
}

export interface OrganicPlaneOptions {
  centerX?: number;
  centerZ?: number;
  jitterX?: number;
  jitterZ?: number;
  /** 경계 정점은 X/Z 지터를 0으로 유지할지 여부 */
  lockBoundary?: boolean;
  /** (x, z) 월드 좌표에 따른 높이 계산 */
  getY?: (x: number, z: number) => number;
  /** 삼각형의 3 꼭짓점으로 삼각형 패싯 색상 계산 */
  getTriColor?: (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    x3: number,
    y3: number,
    z3: number,
    triIndex: number,
    out: THREE.Color,
  ) => void;
}

export interface OrganicPlaneResult {
  geometry: THREE.BufferGeometry;
  baseXZ: Float32Array;
  phases: Float32Array;
  vertexCount: number;
}

/**
 * 바둑판 대각선 줄무늬 없이 대각선 방향을 교차/무작위 분할하는
 * 수밀(watertight) 비인덱스 로우폴리 평면 지오메트리를 생성합니다.
 */
export function createOrganicLowPolyPlane(
  width: number,
  depth: number,
  segX: number,
  segZ: number,
  options: OrganicPlaneOptions = {},
): OrganicPlaneResult {
  const centerX = options.centerX ?? 0;
  const centerZ = options.centerZ ?? 0;
  const jitterX = options.jitterX ?? 0;
  const jitterZ = options.jitterZ ?? 0;
  const lockBoundary = options.lockBoundary ?? false;
  const getY = options.getY ?? (() => 0);

  const cols = segX + 1;
  const rows = segZ + 1;

  // 1. 공유 그리드 정점 생성 (모든 삼각형이 동일 좌표를 참조해 틈새 0)
  const gridX = new Float32Array(cols * rows);
  const gridY = new Float32Array(cols * rows);
  const gridZ = new Float32Array(cols * rows);
  const gridPhase = new Float32Array(cols * rows);

  const stepX = width / segX;
  const stepZ = depth / segZ;
  const startX = centerX - width * 0.5;
  const startZ = centerZ - depth * 0.5;

  for (let iz = 0; iz < rows; iz++) {
    for (let ix = 0; ix < cols; ix++) {
      const idx = iz * cols + ix;
      const baseX = startX + ix * stepX;
      const baseZ = startZ + iz * stepZ;

      const isEdgeX = ix === 0 || ix === segX;
      const isEdgeZ = iz === 0 || iz === segZ;
      const allowJitterX = !lockBoundary || !isEdgeX;
      const allowJitterZ = !lockBoundary || !isEdgeZ;

      const jx = allowJitterX
        ? (hash2D(ix * 13.7 + centerX, iz * 29.3 + centerZ) - 0.5) * jitterX
        : 0;
      const jz = allowJitterZ
        ? (hash2D(iz * 41.1 + centerZ, ix * 17.9 + centerX) - 0.5) * jitterZ
        : 0;

      const wx = baseX + jx;
      const wz = baseZ + jz;
      gridX[idx] = wx;
      gridZ[idx] = wz;
      gridY[idx] = getY(wx, wz);
      gridPhase[idx] = hash2D(ix + 11.3, iz + 37.9) * Math.PI * 2;
    }
  }

  // 2. 셀마다 대각선 방향을 교차+해시로 섞어 비인덱스 삼각형 생성
  const triCount = segX * segZ * 2;
  const vertexCount = triCount * 3;
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const baseXZ = new Float32Array(vertexCount * 2);
  const phases = new Float32Array(vertexCount);

  const tmpColor = new THREE.Color(0xffffff);
  let vCursor = 0;
  let triIdx = 0;

  const pushTri = (i0: number, i1: number, i2: number) => {
    const x1 = gridX[i0]!;
    const y1 = gridY[i0]!;
    const z1 = gridZ[i0]!;
    const x2 = gridX[i1]!;
    const y2 = gridY[i1]!;
    const z2 = gridZ[i1]!;
    const x3 = gridX[i2]!;
    const y3 = gridY[i2]!;
    const z3 = gridZ[i2]!;

    if (options.getTriColor) {
      options.getTriColor(x1, y1, z1, x2, y2, z2, x3, y3, z3, triIdx, tmpColor);
    }

    const indices = [i0, i1, i2];
    for (const gi of indices) {
      const gx = gridX[gi]!;
      const gy = gridY[gi]!;
      const gz = gridZ[gi]!;

      positions[vCursor * 3] = gx;
      positions[vCursor * 3 + 1] = gy;
      positions[vCursor * 3 + 2] = gz;

      colors[vCursor * 3] = tmpColor.r;
      colors[vCursor * 3 + 1] = tmpColor.g;
      colors[vCursor * 3 + 2] = tmpColor.b;

      baseXZ[vCursor * 2] = gx;
      baseXZ[vCursor * 2 + 1] = gz;
      phases[vCursor] = gridPhase[gi]!;
      vCursor++;
    }
    triIdx++;
  };

  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      // +Z가 화면 앞쪽이므로 (a: left-back, b: right-back, c: left-front, d: right-front)
      const a = iz * cols + ix;
      const b = iz * cols + (ix + 1);
      const c = (iz + 1) * cols + ix;
      const d = (iz + 1) * cols + (ix + 1);

      // 대각선 분할 방향을 체크+난수로 섞어 균일 줄무늬 제거 (상향 노멀 +Y 유지: CCW)
      const flip = ((ix + iz) % 2 === 0) !== (hash2D(ix * 7.1, iz * 13.3) > 0.68);
      if (flip) {
        pushTri(a, c, d);
        pushTri(a, d, b);
      } else {
        pushTri(a, c, b);
        pushTri(b, c, d);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (options.getTriColor) {
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  geometry.computeVertexNormals();

  return { geometry, baseXZ, phases, vertexCount };
}

/**
 * 부드러운 원형 그라데이션 텍스처 (스냅 도트, 연기 퍼프, 태양 글로우용)
 * jsdom 등 2D 캔버스 미지원 환경에서는 안전하게 null을 반환합니다.
 */
export function createSoftCircleTexture(
  softEdge: boolean = false,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (softEdge) {
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.65)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
    } else {
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.68, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.86, 'rgba(255,255,255,0.45)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  } catch {
    return null;
  }
}

/**
 * 리지드 멀티프랙탈 노이즈 (알프스/로키 산맥의 날카로운 능선과 계곡 침식 형상, 0..1)
 */
export function ridgedFbm2D(
  x: number,
  z: number,
  octaves: number = 5,
): number {
  let sum = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let weight = 1;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    const n = valueNoise2D(x * frequency + i * 17.3, z * frequency - i * 11.7);
    let signal = 1 - Math.abs(n * 2 - 1);
    signal = signal * signal * weight;
    weight = THREE.MathUtils.clamp(signal * 1.85, 0.15, 1.0);
    sum += signal * amplitude;
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2.12;
  }

  return norm > 0 ? THREE.MathUtils.clamp(sum / norm, 0, 1) : 0;
}

export interface SmoothHeightmapOptions {
  centerX?: number;
  centerZ?: number;
  uvScale?: number;
  getY: (x: number, z: number) => number;
  getVertexColor: (
    x: number,
    y: number,
    z: number,
    normalY: number,
    out: THREE.Color,
  ) => void;
}

/**
 * 스무스 셰이딩 고해상도 인덱스 높이맵 지오메트리 (현실 산맥·지형용)
 */
export function createSmoothHeightmapGeometry(
  width: number,
  depth: number,
  segX: number,
  segZ: number,
  options: SmoothHeightmapOptions,
): THREE.BufferGeometry {
  const centerX = options.centerX ?? 0;
  const centerZ = options.centerZ ?? 0;
  const uvScale = options.uvScale ?? 0.08;

  const cols = segX + 1;
  const rows = segZ + 1;
  const vertexCount = cols * rows;

  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const colors = new Float32Array(vertexCount * 3);

  const startX = centerX - width * 0.5;
  const startZ = centerZ - depth * 0.5;
  const stepX = width / segX;
  const stepZ = depth / segZ;

  for (let iz = 0; iz < rows; iz++) {
    for (let ix = 0; ix < cols; ix++) {
      const idx = iz * cols + ix;
      const wx = startX + ix * stepX;
      const wz = startZ + iz * stepZ;
      const wy = options.getY(wx, wz);

      positions[idx * 3] = wx;
      positions[idx * 3 + 1] = wy;
      positions[idx * 3 + 2] = wz;

      uvs[idx * 2] = wx * uvScale;
      uvs[idx * 2 + 1] = wz * uvScale;
    }
  }

  const indices: number[] = [];
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * cols + ix;
      const b = iz * cols + (ix + 1);
      const c = (iz + 1) * cols + ix;
      const d = (iz + 1) * cols + (ix + 1);
      indices.push(a, c, d, a, d, b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const normals = geometry.attributes.normal as THREE.BufferAttribute;
  const tmpCol = new THREE.Color();
  for (let i = 0; i < vertexCount; i++) {
    const wx = positions[i * 3]!;
    const wy = positions[i * 3 + 1]!;
    const wz = positions[i * 3 + 2]!;
    const ny = normals.getY(i);
    options.getVertexColor(wx, wy, wz, ny, tmpCol);
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  return geometry;
}
