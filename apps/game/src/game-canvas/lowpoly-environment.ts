import * as THREE from 'three';
import type { LevelDefinition } from '@cozybridge/content';
import type { ThemeId } from '../styles/design-tokens';
import { fbm2D, hash1D, hash2D } from './lowpoly-geometry';
import {
  createAsphaltRoadTexture,
  createCloudBillboardTexture,
  createTerrainDetailTextures,
} from './realistic-textures';
import {
  getSceneryPresetForLevel,
  resolveThemedSceneryPalette,
  type SceneryPreset,
} from './scenery-presets';
import {
  buildCohesiveRoadAndAbutment,
  buildSceneryBackdrop,
  buildValleyFloor,
  populateSceneryProps,
  type SceneryGridBounds,
  type SceneryPlateau,
  type SceneryUpdater,
  type ThemedPalette,
} from './scenery-props';

export interface Env3DPalette {
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  cloudCoverage: number;
  cloudDensity: number;
  cloudElevation: number;
  fogColor: number;
  ambientColor: number;
  ambientIntensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  waterColor: number;
  waterSunColor: number;
  grassMeadow: number;
  grassDeep: number;
  cliffGranite: number;
  cliffDark: number;
  shoreGravel: number;
  snowCap: number;
  mountainForest: number;
  mountainRock: number;
  treeConiferA: number;
  treeConiferB: number;
  treeTrunk: number;
  gridLine: number;
  gridDot: number;
  memberSteel: number;
  memberDeckSteel: number;
  isNight: boolean;
}

/**
 * 하위 호환용 테마 기본 3D 팔레트 (눈부심 억제한 차분한 톤으로 조정)
 */
export const ENV_3D_PALETTES: Record<ThemeId, Env3DPalette> = {
  craft: {
    sunElevationDeg: 30,
    sunAzimuthDeg: 145,
    turbidity: 2.6,
    rayleigh: 1.2,
    mieCoefficient: 0.004,
    mieDirectionalG: 0.78,
    cloudCoverage: 0.36,
    cloudDensity: 0.4,
    cloudElevation: 0.52,
    fogColor: 0xd2e1ec,
    ambientColor: 0xf7efe4,
    ambientIntensity: 0.28,
    sunColor: 0xfff0d4,
    sunIntensity: 1.42,
    hemiSky: 0x9fc4e3,
    hemiGround: 0x574e3d,
    waterColor: 0x2d6d7a,
    waterSunColor: 0xeedfc4,
    grassMeadow: 0x5d7f46,
    grassDeep: 0x456333,
    cliffGranite: 0x6f604d,
    cliffDark: 0x4d4133,
    shoreGravel: 0x8d7d64,
    snowCap: 0xd5dee8,
    mountainForest: 0x456333,
    mountainRock: 0x62605b,
    treeConiferA: 0x2a4a2c,
    treeConiferB: 0x3a5c35,
    treeTrunk: 0x4f3b2b,
    gridLine: 0x1e293b,
    gridDot: 0xfef3c7,
    memberSteel: 0x5c6b78,
    memberDeckSteel: 0x475569,
    isNight: false,
  },
  tactile: {
    sunElevationDeg: 38,
    sunAzimuthDeg: 152,
    turbidity: 2.2,
    rayleigh: 1.0,
    mieCoefficient: 0.003,
    mieDirectionalG: 0.76,
    cloudCoverage: 0.32,
    cloudDensity: 0.38,
    cloudElevation: 0.55,
    fogColor: 0xd4e4f0,
    ambientColor: 0xf7f5f0,
    ambientIntensity: 0.28,
    sunColor: 0xfff5e4,
    sunIntensity: 1.46,
    hemiSky: 0xa4cbe8,
    hemiGround: 0x524c44,
    waterColor: 0x266376,
    waterSunColor: 0xf0e5d2,
    grassMeadow: 0x5c8048,
    grassDeep: 0x446335,
    cliffGranite: 0x6c655c,
    cliffDark: 0x4a453f,
    shoreGravel: 0x8a8072,
    snowCap: 0xd8e1ea,
    mountainForest: 0x446335,
    mountainRock: 0x64686f,
    treeConiferA: 0x29482a,
    treeConiferB: 0x355934,
    treeTrunk: 0x523c2b,
    gridLine: 0x1e293b,
    gridDot: 0xfff7ed,
    memberSteel: 0x64748b,
    memberDeckSteel: 0x475569,
    isNight: false,
  },
  architect: {
    sunElevationDeg: 22,
    sunAzimuthDeg: 135,
    turbidity: 3.4,
    rayleigh: 1.4,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.8,
    cloudCoverage: 0.45,
    cloudDensity: 0.44,
    cloudElevation: 0.46,
    fogColor: 0xd6e0e9,
    ambientColor: 0xf1f5f9,
    ambientIntensity: 0.3,
    sunColor: 0xffeece,
    sunIntensity: 1.32,
    hemiSky: 0xb6cadc,
    hemiGround: 0x4f5761,
    waterColor: 0x28566b,
    waterSunColor: 0xebdec9,
    grassMeadow: 0x526b4c,
    grassDeep: 0x3c5038,
    cliffGranite: 0x656b73,
    cliffDark: 0x474b52,
    shoreGravel: 0x7e848c,
    snowCap: 0xd5dfe8,
    mountainForest: 0x3d5144,
    mountainRock: 0x656b73,
    treeConiferA: 0x2a4134,
    treeConiferB: 0x35503f,
    treeTrunk: 0x4c4037,
    gridLine: 0x1e293b,
    gridDot: 0xe0f2fe,
    memberSteel: 0x526170,
    memberDeckSteel: 0x3b4856,
    isNight: false,
  },
  night: {
    sunElevationDeg: 20,
    sunAzimuthDeg: 140,
    turbidity: 1.2,
    rayleigh: 0.6,
    mieCoefficient: 0.002,
    mieDirectionalG: 0.75,
    cloudCoverage: 0.18,
    cloudDensity: 0.3,
    cloudElevation: 0.5,
    fogColor: 0x111d36,
    ambientColor: 0x6f91c2,
    ambientIntensity: 0.28,
    sunColor: 0xbdd5f7,
    sunIntensity: 0.92,
    hemiSky: 0x2d446e,
    hemiGround: 0x181f2b,
    waterColor: 0x0d2238,
    waterSunColor: 0x94b8e8,
    grassMeadow: 0x263829,
    grassDeep: 0x1b291e,
    cliffGranite: 0x343b47,
    cliffDark: 0x212630,
    shoreGravel: 0x3d4552,
    snowCap: 0x8ea0b5,
    mountainForest: 0x1d2b24,
    mountainRock: 0x353e4d,
    treeConiferA: 0x16291d,
    treeConiferB: 0x1f3627,
    treeTrunk: 0x32261e,
    gridLine: 0x93c5fd,
    gridDot: 0x38bdf8,
    memberSteel: 0x64748b,
    memberDeckSteel: 0x475569,
    isNight: true,
  },
};

export interface EnvironmentLightingSpec {
  fogColor: number;
  fogNear: number;
  fogFar: number;
  ambientColor: number;
  ambientIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  sunColor: number;
  sunIntensity: number;
  fillIntensity: number;
  isNight: boolean;
}

export interface LowPolyEnvironmentHandle {
  group: THREE.Group;
  waterY: number;
  sunDirection: THREE.Vector3;
  preset: SceneryPreset;
  lighting: EnvironmentLightingSpec;
  createEnvScene: () => THREE.Scene;
  update: (elapsedSec: number, deltaSec: number, cameraPos?: THREE.Vector3) => void;
  dispose: () => void;
}

export interface GridDimensions {
  width: number;
  height: number;
  cellSize: number;
}

function extractLandPlateaus(
  level: LevelDefinition | undefined,
  gridConfig: GridDimensions,
): { plateaus: SceneryPlateau[]; waterY: number } {
  const terrain =
    level?.terrain && level.terrain.length > 0
      ? level.terrain
      : [
          { x: 0, y: 9 },
          { x: 1, y: 9 },
          { x: 2, y: 9 },
          { x: 3, y: 9 },
          { x: 4, y: 9 },
          { x: 16, y: 9 },
          { x: 17, y: 9 },
          { x: 18, y: 9 },
          { x: 19, y: 9 },
          { x: 20, y: 9 },
          { x: 5, y: 12 },
          { x: 15, y: 12 },
        ];

  const anchors = level?.anchors ?? [];
  const terrainSet = new Set(terrain.map((t) => `${t.x},${t.y}`));
  const anchorSet = new Set(anchors.map((a) => `${a.x},${a.y}`));

  let maxGridY = -Infinity;
  for (const t of terrain) {
    if (t.y > maxGridY) maxGridY = t.y;
  }

  const elevatedTiles = terrain
    .filter((t) => t.y < maxGridY)
    .sort((a, b) => a.x - b.x || a.y - b.y);

  const plateaus: SceneryPlateau[] = [];

  if (elevatedTiles.length === 0) {
    const sorted = [...terrain].sort((a, b) => a.x - b.x);
    const first = sorted[0]?.x ?? 0;
    const last = sorted[sorted.length - 1]?.x ?? gridConfig.width;
    plateaus.push({
      startX: first - 34,
      endX: last + 34,
      gridY: maxGridY,
      isMainBank: true,
      isSteppingStone: false,
      hasLeftCliff: false,
      hasRightCliff: false,
    });
    const waterY = gridConfig.height - maxGridY - 2.2;
    return { plateaus, waterY };
  }

  const topByX = new Map<number, number>();
  for (const t of elevatedTiles) {
    const prev = topByX.get(t.x);
    if (prev === undefined || t.y < prev) {
      topByX.set(t.x, t.y);
    }
  }

  const sortedX = Array.from(topByX.keys()).sort((a, b) => a - b);
  let runStartIdx = 0;

  for (let i = 1; i <= sortedX.length; i++) {
    const prevX = sortedX[i - 1]!;
    const prevY = topByX.get(prevX)!;
    const currX = sortedX[i];
    const currY = currX !== undefined ? topByX.get(currX) : undefined;

    if (currX === undefined || currX !== prevX + 1 || currY !== prevY) {
      const firstTileX = sortedX[runStartIdx]!;
      const lastTileX = prevX;
      const yVal = prevY;

      const hasLeftOfFirst = terrainSet.has(`${firstTileX - 1},${yVal}`);
      const hasRightOfFirst = terrainSet.has(`${firstTileX + 1},${yVal}`);
      const firstHasAnchor = anchorSet.has(`${firstTileX},${yVal}`);

      const hasLeftOfLast = terrainSet.has(`${lastTileX - 1},${yVal}`);
      const hasRightOfLast = terrainSet.has(`${lastTileX + 1},${yVal}`);
      const lastHasAnchor = anchorSet.has(`${lastTileX},${yVal}`);

      const leftEdge =
        !hasLeftOfFirst && hasRightOfFirst && firstHasAnchor
          ? firstTileX
          : firstTileX - 0.5;
      const rightEdge =
        hasLeftOfLast && !hasRightOfLast && lastHasAnchor
          ? lastTileX
          : lastTileX + 0.5;

      const isMainBank = yVal <= maxGridY - 2 || rightEdge - leftEdge >= 3.5;

      plateaus.push({
        startX: leftEdge,
        endX: rightEdge,
        gridY: yVal,
        isMainBank,
        isSteppingStone: !isMainBank,
        hasLeftCliff: true,
        hasRightCliff: true,
      });

      runStartIdx = i;
    }
  }

  if (plateaus.length > 0) {
    plateaus[0]!.startX = -34;
    plateaus[0]!.hasLeftCliff = false;
    plateaus[plateaus.length - 1]!.endX = gridConfig.width + 34;
    plateaus[plateaus.length - 1]!.hasRightCliff = false;
  }

  const valleyFloorY = gridConfig.height - maxGridY;
  let lowestPlateauTopY = Infinity;
  for (const p of plateaus) {
    const topY = gridConfig.height - p.gridY;
    if (topY < lowestPlateauTopY) lowestPlateauTopY = topY;
  }
  const waterY = Math.min(valleyFloorY + 0.55, lowestPlateauTopY - 0.45);

  return { plateaus, waterY };
}

/**
 * 눈부심 없는 부드러운 정점 컬러 대기 그라데이션 스카이 돔
 * - Sky.js HDR 백라이트 과노출 문제를 원천 차단
 */
function buildSoftGradientSkyDome(
  worldCenterX: number,
  palette: ThemedPalette,
  sunDirection: THREE.Vector3,
  radius: number,
  includeDetails: boolean,
  hasWebGL: boolean,
  disposableTextures: THREE.Texture[],
): THREE.Group {
  const skyGroup = new THREE.Group();
  const geo = new THREE.SphereGeometry(radius, 32, 20);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);

  const cTop = new THREE.Color(palette.skyTop);
  const cMid = new THREE.Color(palette.skyMid);
  const cHorizon = new THREE.Color(palette.skyHorizon);
  const tmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const t = THREE.MathUtils.clamp((y + radius * 0.08) / (radius * 0.72), 0, 1);
    if (t < 0.36) {
      tmp.copy(cHorizon).lerp(cMid, t / 0.36);
    } else {
      tmp.copy(cMid).lerp(cTop, (t - 0.36) / 0.64);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.position.set(worldCenterX, 0, 0);
  skyGroup.add(dome);

  if (includeDetails) {
    if (palette.isNight) {
      // 은은한 달 & 별
      const moonPos = sunDirection.clone().multiplyScalar(radius * 0.72);
      moonPos.x += worldCenterX;
      const moon = new THREE.Mesh(
        new THREE.CircleGeometry(3.4, 20),
        new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false, depthWrite: false }),
      );
      moon.position.copy(moonPos);
      moon.lookAt(worldCenterX, 5, 0);
      skyGroup.add(moon);

      const starCount = 320;
      const starPositions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const theta = hash1D(i * 3 + 1) * Math.PI * 2;
        const phi = hash1D(i * 3 + 2) * Math.PI * 0.42;
        const r = radius * 0.86;
        starPositions[i * 3] = worldCenterX + r * Math.sin(phi) * Math.cos(theta);
        starPositions[i * 3 + 1] = r * Math.cos(phi) + 8;
        starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      skyGroup.add(
        new THREE.Points(
          starGeo,
          new THREE.PointsMaterial({ color: 0xe2e8f0, size: 1.2, fog: false }),
        ),
      );
    } else {
      // 실사형 부드러운 뭉게구름 빌보드 (딱딱한 구체 제거)
      const cloudTex = hasWebGL ? createCloudBillboardTexture() : null;
      if (cloudTex) disposableTextures.push(cloudTex);

      for (let i = 0; i < 12; i++) {
        const mat = new THREE.SpriteMaterial({
          map: cloudTex,
          color: palette.cloudColor,
          transparent: true,
          opacity: cloudTex ? 0.72 : 0.35,
          depthWrite: false,
          fog: false,
        });
        const sp = new THREE.Sprite(mat);
        const cx = worldCenterX + (i - 5.5) * 24 + (hash1D(i * 17) - 0.5) * 8;
        const cy = 26 + hash1D(i * 23) * 18;
        const cz = -92 - hash1D(i * 11) * 38;
        const wScale = 24 + hash1D(i * 19) * 16;
        sp.position.set(cx, cy, cz);
        sp.scale.set(wScale, wScale * 0.44, 1);
        skyGroup.add(sp);
      }
    }
  }

  return skyGroup;
}

/**
 * 도로 바로 뒤가 급경사 하얀 절벽이 되지 않도록 완만한 평탄 테라스를 둔 지형 메쉬
 */
function buildComfortableBankMesh(
  plateau: SceneryPlateau,
  gridConfig: GridDimensions,
  waterY: number,
  palette: ThemedPalette,
  detailTextures: { albedoDetail: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null,
): {
  mesh: THREE.Mesh;
  sampleSurfaceY: (x: number, z: number) => number;
} {
  const topWorldY = gridConfig.height - plateau.gridY;
  const bottomY = waterY - 4.2;

  const xCoords: number[] = [];
  const rawMinX = plateau.startX;
  const rawMaxX = plateau.endX;

  const addXSteps = (from: number, to: number, step: number) => {
    const count = Math.max(1, Math.ceil((to - from) / step));
    for (let i = 0; i < count; i++) {
      xCoords.push(from + ((to - from) * i) / count);
    }
  };

  if (plateau.hasLeftCliff) {
    xCoords.push(rawMinX - 0.95, rawMinX - 0.35, rawMinX - 0.08, rawMinX);
  } else {
    xCoords.push(rawMinX);
    addXSteps(rawMinX, Math.min(rawMaxX - 1.5, -7), 3.0);
  }

  const denseStart = plateau.hasLeftCliff ? rawMinX : Math.max(rawMinX, -7);
  const denseEnd = plateau.hasRightCliff
    ? rawMaxX
    : Math.min(rawMaxX, gridConfig.width + 7);

  if (denseEnd > denseStart) {
    addXSteps(denseStart, denseEnd, 0.9);
  }

  if (plateau.hasRightCliff) {
    xCoords.push(rawMaxX, rawMaxX + 0.08, rawMaxX + 0.35, rawMaxX + 0.95);
  } else {
    addXSteps(denseEnd, rawMaxX, 3.0);
    xCoords.push(rawMaxX);
  }

  const xs = xCoords
    .sort((a, b) => a - b)
    .filter((v, idx, arr) => idx === 0 || v - arr[idx - 1]! > 0.02);

  const zs = [
    -26, -22, -18.5, -15.5, -12.5, -9.8, -7.4, -5.2, -3.4, -2.0, -1.45, -0.7,
    0, 0.7, 1.45, 2.0, 3.5, 5.5, 7.8, 10.4, 13.4, 16.6, 20.0, 23.0,
  ];

  const cols = xs.length;
  const rows = zs.length;

  const sampleSurfaceY = (x: number, z: number): number => {
    let cliffFactor = 1;
    if (plateau.hasRightCliff) {
      if (x >= rawMaxX + 0.9) cliffFactor = 0;
      else if (x > rawMaxX) {
        const t = (x - rawMaxX) / 0.95;
        cliffFactor = Math.max(0, 1 - Math.pow(t, 0.72));
      }
    }
    if (plateau.hasLeftCliff) {
      if (x <= rawMinX - 0.9) cliffFactor = 0;
      else if (x < rawMinX) {
        const t = (rawMinX - x) / 0.95;
        cliffFactor = Math.min(cliffFactor, Math.max(0, 1 - Math.pow(t, 0.72)));
      }
    }

    if (Math.abs(z) <= 1.55) {
      return bottomY + (topWorldY - bottomY) * cliffFactor;
    }

    let targetY = topWorldY;
    if (z < -1.55) {
      // 도로 뒤쪽 z = -1.55 ~ -7.6 까지는 건물·마당·나무가 편안하게 놓이는 완만한 테라스
      const backDist = -1.55 - z;
      if (backDist < 6.0) {
        const micro = (fbm2D(x * 0.16 + 2.1, z * 0.16 - 4.3, 3) - 0.5) * 0.35;
        targetY = topWorldY + Math.max(0, backDist * 0.08 + micro * (backDist / 6.0));
      } else {
        const slopeDist = backDist - 6.0;
        const gentleHill =
          Math.min(1, slopeDist / 10) * 2.1 +
          (fbm2D(x * 0.13 + 3.2, z * 0.13 - 5.1, 4) - 0.42) *
            Math.min(2.4, slopeDist * 0.22);
        const peakY = topWorldY + 0.48 + Math.max(0, gentleHill);
        if (z < -17.5) {
          const backShoreT = THREE.MathUtils.clamp((-17.5 - z) / 8.5, 0, 1);
          const eased = backShoreT * backShoreT * (3 - 2 * backShoreT);
          targetY = THREE.MathUtils.lerp(peakY, bottomY, eased);
        } else {
          targetY = peakY;
        }
      }
    } else {
      const frontDist = z - 1.55;
      const noise = (fbm2D(x * 0.18 + 7.4, z * 0.16 + 2.1, 3) - 0.5) * 0.45;
      if (frontDist < 6.4) {
        targetY = topWorldY + noise * 0.25 * (frontDist / 6.4);
      } else {
        const shoreT = THREE.MathUtils.clamp((frontDist - 6.4) / 10.2, 0, 1);
        const eased = shoreT * shoreT * (3 - 2 * shoreT);
        targetY = THREE.MathUtils.lerp(topWorldY, bottomY, eased) + noise * (1 - eased);
      }
    }

    const nearEdge =
      (plateau.hasRightCliff && x > rawMaxX - 0.35) ||
      (plateau.hasLeftCliff && x < rawMinX + 0.35);
    if (nearEdge && cliffFactor < 1) {
      targetY = Math.min(targetY, topWorldY + 0.35);
    }

    let outerFade = 1;
    if (!plateau.hasLeftCliff && x < -22) {
      const t = THREE.MathUtils.clamp((-22 - x) / 12, 0, 1);
      outerFade = 1 - t * t * (3 - 2 * t);
    }
    if (!plateau.hasRightCliff && x > gridConfig.width + 22) {
      const t = THREE.MathUtils.clamp((x - (gridConfig.width + 22)) / 12, 0, 1);
      outerFade = Math.min(outerFade, 1 - t * t * (3 - 2 * t));
    }

    const landY = bottomY + (targetY - bottomY) * cliffFactor;
    return bottomY + (landY - bottomY) * outerFade;
  };

  const vertexCount = cols * rows;
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const colors = new Float32Array(vertexCount * 3);

  for (let iz = 0; iz < rows; iz++) {
    for (let ix = 0; ix < cols; ix++) {
      const idx = iz * cols + ix;
      let px = xs[ix]!;
      let pz = zs[iz]!;

      const isRoadZ = Math.abs(pz) <= 1.55;
      const isCliffEdge =
        (plateau.hasRightCliff && Math.abs(px - rawMaxX) < 0.25) ||
        (plateau.hasLeftCliff && Math.abs(px - rawMinX) < 0.25);
      const isOuter = ix === 0 || ix === cols - 1 || iz === 0 || iz === rows - 1;

      if (!isOuter && !isRoadZ) {
        if (!isCliffEdge) {
          px += (hash2D(ix * 11.3, iz * 19.7) - 0.5) * 0.22;
        }
        pz += (hash2D(iz * 31.9, ix * 7.3) - 0.5) * 0.22;
      }

      const py = sampleSurfaceY(px, pz);
      const isCliffSlope =
        (plateau.hasRightCliff && px > rawMaxX + 0.01 && px < rawMaxX + 0.96) ||
        (plateau.hasLeftCliff && px < rawMinX - 0.01 && px > rawMinX - 0.96);
      if (isCliffSlope && !isRoadZ) {
        const ledgeNoise = fbm2D(py * 0.8 + px, pz * 0.55, 3) - 0.5;
        px += ledgeNoise * 0.42;
      }

      positions[idx * 3] = px;
      positions[idx * 3 + 1] = py;
      positions[idx * 3 + 2] = pz;
      uvs[idx * 2] = (px + py * 0.55) * 0.14;
      uvs[idx * 2 + 1] = (pz + py * 0.55) * 0.14;
    }
  }

  const indices: number[] = [];
  for (let iz = 0; iz < rows - 1; iz++) {
    for (let ix = 0; ix < cols - 1; ix++) {
      const a = iz * cols + ix;
      const b = iz * cols + (ix + 1);
      const c = (iz + 1) * cols + ix;
      const d = (iz + 1) * cols + (ix + 1);
      indices.push(a, c, d, a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const normals = geo.attributes.normal as THREE.BufferAttribute;
  const cTop = new THREE.Color(palette.grassTop);
  const cDeep = new THREE.Color(palette.grassDeep);
  const cCliff = new THREE.Color(palette.cliffMain);
  const cDarkCliff = new THREE.Color(palette.cliffDark);
  const cShore = new THREE.Color(palette.shoreColor);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < vertexCount; i++) {
    const px = positions[i * 3]!;
    const py = positions[i * 3 + 1]!;
    const pz = positions[i * 3 + 2]!;
    const ny = normals.getY(i);

    const n = fbm2D(px * 0.25, pz * 0.25, 3);
    if (py < waterY + 0.35) {
      tmpCol.copy(cShore).lerp(cDarkCliff, py < waterY ? 0.55 : 0.18);
    } else if (ny < 0.72) {
      tmpCol.copy(cDarkCliff).lerp(cCliff, n * 0.78);
    } else {
      const hillMix = THREE.MathUtils.clamp((py - topWorldY) / 3.2, 0, 1);
      tmpCol.copy(cTop).lerp(cDeep, hillMix * 0.52 + n * 0.28);
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: detailTextures?.albedoDetail ?? null,
    bumpMap: detailTextures?.bumpMap ?? null,
    bumpScale: 0.28,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return { mesh, sampleSurfaceY };
}

function buildSteppingStoneMesh(
  plateau: SceneryPlateau,
  gridConfig: GridDimensions,
  waterY: number,
  palette: ThemedPalette,
  isCityPier: boolean,
  detailTextures: { albedoDetail: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null,
): THREE.Mesh {
  const topWorldY = gridConfig.height - plateau.gridY;
  const width = Math.max(1.2, plateau.endX - plateau.startX);
  const centerX = (plateau.startX + plateau.endX) * 0.5;
  const height = Math.max(1.2, topWorldY - (waterY - 2.2));

  const geo = isCityPier
    ? new THREE.BoxGeometry(width * 0.85, height, 2.8)
    : new THREE.CylinderGeometry(width * 0.46, width * 0.68, height, 16, 4);

  if (!isCityPier) {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const isTop = vy > height * 0.44;
      const n = fbm2D(vx * 0.9 + 2.1, vy * 0.7 + vz * 0.9, 3) - 0.5;
      const amp = isTop ? 0.05 : 0.24;
      pos.setXYZ(i, vx + n * amp, vy, vz * 1.32 + n * amp);
    }
    geo.computeVertexNormals();
  }

  const mat = new THREE.MeshStandardMaterial({
    color: isCityPier ? palette.abutmentColor : palette.cliffMain,
    map: detailTextures?.albedoDetail ?? null,
    bumpMap: detailTextures?.bumpMap ?? null,
    bumpScale: 0.24,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.22,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(centerX, topWorldY - height * 0.5 - 0.02, 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 22개 스테이지별 테마 일치 + 무눈부심 3D 환경 생성
 */
export function buildLowPolyEnvironment(
  level: LevelDefinition | undefined,
  gridConfig: GridDimensions,
  themeId: ThemeId,
  hasWebGL: boolean = true,
): LowPolyEnvironmentHandle {
  const preset = getSceneryPresetForLevel(level?.id);
  const palette: ThemedPalette = resolveThemedSceneryPalette(preset, themeId);

  const root = new THREE.Group();
  root.name = `Environment_${preset.id}`;

  const { plateaus, waterY } = extractLandPlateaus(level, gridConfig);
  const worldCenterX = gridConfig.width * 0.5;
  const sunDirection = new THREE.Vector3(0.45, 0.58, 0.68).normalize();

  const detailTextures = hasWebGL ? createTerrainDetailTextures() : null;
  const roadTex = hasWebGL ? createAsphaltRoadTexture() : null;
  const disposableTextures: THREE.Texture[] = [];

  // 1. 부드러운 그라데이션 스카이 돔 (과노출 HDR 차단)
  root.add(
    buildSoftGradientSkyDome(
      worldCenterX,
      palette,
      sunDirection,
      240,
      true,
      hasWebGL,
      disposableTextures,
    ),
  );

  const createEnvScene = (): THREE.Scene => {
    const envScene = new THREE.Scene();
    envScene.add(
      buildSoftGradientSkyDome(
        0,
        palette,
        sunDirection,
        36,
        false,
        false,
        disposableTextures,
      ),
    );
    return envScene;
  };

  const minAnchorX =
    level && level.anchors.length > 0
      ? Math.min(...level.anchors.map((a) => a.x))
      : 4;
  const maxAnchorX =
    level && level.anchors.length > 0
      ? Math.max(...level.anchors.map((a) => a.x))
      : gridConfig.width - 4;

  const gridBounds: SceneryGridBounds = {
    width: gridConfig.width,
    height: gridConfig.height,
    minAnchorX,
    maxAnchorX,
  };

  // 2. 바닥 (개울 / 강 / 운하 / 호수 / 항구 / 하부차도 / 복선철도 / 마른협곡 / 구름바다 / 빙판 / 폭포)
  const floorResult = buildValleyFloor(
    preset.floorType,
    waterY,
    worldCenterX,
    gridBounds,
    palette,
    preset.accentBuildingColor,
    sunDirection,
    hasWebGL,
  );
  root.add(floorResult.group);

  // 3. 원경 스카이라인 / 구릉 / 산맥
  root.add(
    buildSceneryBackdrop(
      preset.backdropType,
      worldCenterX,
      waterY,
      palette,
      hasWebGL,
      disposableTextures,
    ),
  );

  // 4. 양안 지형 + 일관된 도로/교대/난간 + 중앙 교각/바위섬
  const sampleFns: Array<((x: number, z: number) => number) | null> = [];
  const isCityPier = preset.category === 'city' || preset.floorType === 'lake';

  plateaus.forEach((p) => {
    const topWorldY = gridConfig.height - p.gridY;
    const width = Math.max(0.8, p.endX - p.startX);
    const centerX = (p.startX + p.endX) * 0.5;

    if (p.isMainBank) {
      const bank = buildComfortableBankMesh(
        p,
        gridConfig,
        waterY,
        palette,
        detailTextures,
      );
      root.add(bank.mesh);
      sampleFns.push(bank.sampleSurfaceY);

      root.add(
        buildCohesiveRoadAndAbutment(
          p,
          gridBounds,
          preset,
          palette,
          roadTex,
          hasWebGL,
          disposableTextures,
        ),
      );
    } else {
      sampleFns.push(null);
      root.add(
        buildSteppingStoneMesh(
          p,
          gridConfig,
          waterY,
          palette,
          isCityPier,
          detailTextures,
        ),
      );
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.22, 2.2),
        new THREE.MeshStandardMaterial({
          color: palette.abutmentColor,
          map: detailTextures?.albedoDetail ?? null,
          bumpMap: detailTextures?.bumpMap ?? null,
          roughness: 0.9,
          envMapIntensity: 0.2,
        }),
      );
      pad.position.set(centerX, topWorldY - 0.01, 0);
      pad.receiveShadow = true;
      root.add(pad);
    }
  });

  // 5. 풍경별 3D 소품 & 생활감 애니메이션
  const propsResult = populateSceneryProps(
    plateaus,
    sampleFns,
    gridBounds,
    waterY,
    preset,
    palette,
    hasWebGL,
    disposableTextures,
  );
  root.add(propsResult.group);

  const updaters: SceneryUpdater[] = [floorResult.updater, propsResult.updater];

  const lighting: EnvironmentLightingSpec = {
    fogColor: palette.fogColor,
    fogNear: palette.fogNear,
    fogFar: palette.fogFar,
    ambientColor: palette.ambientColor,
    ambientIntensity: palette.ambientIntensity,
    hemiSky: palette.hemiSky,
    hemiGround: palette.hemiGround,
    hemiIntensity: palette.hemiIntensity,
    sunColor: palette.sunColor,
    sunIntensity: palette.sunIntensity,
    fillIntensity: palette.fillIntensity,
    isNight: palette.isNight,
  };

  const update = (elapsedSec: number, deltaSec: number, cameraPos?: THREE.Vector3) => {
    for (const u of updaters) {
      u.update(elapsedSec, deltaSec, cameraPos);
    }
  };

  const dispose = () => {
    detailTextures?.albedoDetail.dispose();
    detailTextures?.bumpMap.dispose();
    roadTex?.dispose();
    disposableTextures.forEach((t) => t.dispose());
    updaters.forEach((u) => u.disposeExtra?.());

    root.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.Points ||
        obj instanceof THREE.Sprite
      ) {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
        }
        const disposeMat = (m: THREE.Material) => {
          m.dispose();
        };
        if (Array.isArray(obj.material)) {
          obj.material.forEach(disposeMat);
        } else {
          disposeMat(obj.material);
        }
      }
    });
  };

  return {
    group: root,
    waterY,
    sunDirection,
    preset,
    lighting,
    createEnvScene,
    update,
    dispose,
  };
}
